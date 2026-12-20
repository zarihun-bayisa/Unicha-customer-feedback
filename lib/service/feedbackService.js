// lib/service/feedbackService.js - SERVICE layer: rules, validation, transactions
import { pool } from '@/lib/db';
import * as dao from '@/lib/dao/feedbackDao';
import { SEVERITIES, STATUSES } from '@/lib/constants';

const clean = (v) => (typeof v === 'string' ? v.trim() : v);

export function validateFeedback(body) {
  const errors = [];
  const f = {
    enterpriseName: clean(body.enterpriseName),
    contactName: clean(body.contactName),
    contactPhone: clean(body.contactPhone),
    callDate: clean(body.callDate) || new Date().toISOString().slice(0, 10),
    supporterName: clean(body.supporterName),
    goodThings: clean(body.goodThings) || null,
    supportRating: body.supportRating ? Number(body.supportRating) : null,
    supportComment: clean(body.supportComment) || null,
  };
  if (!f.enterpriseName) errors.push('Enterprise name is required');
  if (!f.contactName) errors.push('Contact person name is required');
  if (!f.contactPhone) errors.push('Contact phone is required');
  else if (!/^[+0-9 ()-]{7,20}$/.test(f.contactPhone)) errors.push('Contact phone looks wrong');
  if (!f.supporterName) errors.push('Supporter name is required');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.callDate)) errors.push('Call date must be YYYY-MM-DD');
  if (f.supportRating !== null && !(f.supportRating >= 1 && f.supportRating <= 5)) {
    errors.push('Support rating must be 1 to 5');
  }

  const issues = (Array.isArray(body.issues) ? body.issues : [])
    .map((i) => ({
      category: i.category,
      bankName: i.category === 'BANK' ? clean(i.bankName) || null : null,
      branch: i.category === 'BANK' ? clean(i.branch) || null : null,
      description: clean(i.description),
      severity: i.severity || 'MEDIUM',
      status: i.status || 'OPEN',
    }))
    .filter((i) => i.description || i.bankName || i.branch); // fully empty rows are ignored

  let bankNo = 0, sysNo = 0;
  issues.forEach((i) => {
    const row = i.category === 'BANK' ? `Bank issue ${++bankNo}` : `UniCash issue ${++sysNo}`;
    if (!['BANK', 'UNICASH'].includes(i.category)) errors.push(`${row}: wrong category`);
    if (i.category === 'BANK' && !i.bankName) errors.push(`${row}: which bank?`);
    if (!i.description) errors.push(`${row}: write what happened`);
    if (!SEVERITIES.includes(i.severity)) errors.push(`${row}: wrong severity`);
    if (!STATUSES.includes(i.status)) errors.push(`${row}: wrong status`);
  });

  const features = (Array.isArray(body.features) ? body.features : [])
    .map(clean)
    .filter(Boolean);

  return { feedback: f, issues, features, errors };
}

// saves enterprise + call + issues + features in ONE transaction (all or nothing)
export async function createFeedback(body) {
  const { feedback, issues, features, errors } = validateFeedback(body);
  if (errors.length) return { ok: false, errors };

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const enterpriseId = await dao.upsertEnterprise(client, feedback.enterpriseName);
    const feedbackId = await dao.insertFeedback(client, { ...feedback, enterpriseId });
    for (const issue of issues) await dao.insertIssue(client, feedbackId, issue);
    for (const feature of features) await dao.insertFeature(client, feedbackId, feature);
    await client.query('COMMIT');
    return { ok: true, id: feedbackId };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function getEnterprises() {
  return dao.listEnterprises(pool);
}

export async function getFeedbackList(filters) {
  return dao.listFeedback(pool, filters);
}

export async function getFeedback(id) {
  const f = await dao.findFeedbackById(pool, id);
  if (!f) return null;
  const [issues, features] = await Promise.all([
    dao.findIssuesByFeedbackIds(pool, [f.id]),
    dao.findFeaturesByFeedbackIds(pool, [f.id]),
  ]);
  return { ...f, issues, features };
}

export async function setIssueStatus(issueId, status) {
  if (!STATUSES.includes(status)) return 0;
  return dao.updateIssueStatus(pool, issueId, status);
}

// everything the report page needs, calculated in one place
export async function buildReport(filters) {
  const calls = await dao.listFullFeedback(pool, filters);
  const ids = calls.map((c) => c.id);
  const [issues, features] = await Promise.all([
    dao.findIssuesByFeedbackIds(pool, ids),
    dao.findFeaturesByFeedbackIds(pool, ids),
  ]);

  const byCall = new Map(calls.map((c) => [c.id, { ...c, issues: [], features: [] }]));
  issues.forEach((i) => byCall.get(i.feedback_id)?.issues.push(i));
  features.forEach((x) => byCall.get(x.feedback_id)?.features.push(x));
  const fullCalls = [...byCall.values()];

  const ratings = calls.map((c) => c.support_rating).filter((r) => r);
  const avg = (arr) => (arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '-');

  // per enterprise
  const enterprises = {};
  fullCalls.forEach((c) => {
    const e = (enterprises[c.enterprise] ||= {
      name: c.enterprise, calls: [], bank: 0, unicash: 0, open: 0, features: 0, ratings: [],
    });
    e.calls.push(c);
    c.issues.forEach((i) => {
      if (i.category === 'BANK') e.bank++; else e.unicash++;
      if (i.status === 'OPEN') e.open++;
    });
    e.features += c.features.length;
    if (c.support_rating) e.ratings.push(c.support_rating);
  });
  const enterpriseRows = Object.values(enterprises).map((e) => ({ ...e, avgRating: avg(e.ratings) }));

  // bank issues counted by bank + branch
  const bankCount = {};
  issues.filter((i) => i.category === 'BANK').forEach((i) => {
    const key = `${i.bank_name || '-'}|${i.branch || '-'}`;
    const b = (bankCount[key] ||= { bank: i.bank_name || '-', branch: i.branch || '-', count: 0, open: 0 });
    b.count++;
    if (i.status === 'OPEN') b.open++;
  });
  const banks = Object.values(bankCount).sort((a, b) => b.count - a.count);

  // requested features: same text (ignoring case) counted together, with who asked
  const enterpriseOfCall = new Map(calls.map((c) => [c.id, c.enterprise]));
  const featureCount = {};
  features.forEach((x) => {
    const key = x.feature.toLowerCase().replace(/\s+/g, ' ');
    const r = (featureCount[key] ||= { feature: x.feature, count: 0, enterprises: new Set() });
    r.count++;
    r.enterprises.add(enterpriseOfCall.get(x.feedback_id));
  });
  const featureRows = Object.values(featureCount)
    .map((r) => ({ ...r, enterprises: [...r.enterprises].join(', ') }))
    .sort((a, b) => b.count - a.count);

  return {
    totals: {
      calls: calls.length,
      enterprises: enterpriseRows.length,
      bank: issues.filter((i) => i.category === 'BANK').length,
      unicash: issues.filter((i) => i.category === 'UNICASH').length,
      high: issues.filter((i) => i.severity === 'HIGH').length,
      open: issues.filter((i) => i.status === 'OPEN').length,
      features: features.length,
      avgRating: avg(ratings),
    },
    enterprises: enterpriseRows,
    banks,
    features: featureRows,
  };
}
