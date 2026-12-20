// lib/dao/feedbackDao.js - DAO layer: ONLY SQL, no business rules
// (same idea as the dao folder in the UniCash Java projects)

export async function upsertEnterprise(client, name) {
  const { rows } = await client.query(
    `INSERT INTO enterprise (name) VALUES ($1)
     ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [name]
  );
  return rows[0].id;
}

export async function insertFeedback(client, f) {
  const { rows } = await client.query(
    `INSERT INTO feedback (enterprise_id, contact_name, contact_phone, call_date, supporter_name,
                           good_things, support_rating, support_comment)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [f.enterpriseId, f.contactName, f.contactPhone, f.callDate, f.supporterName,
     f.goodThings, f.supportRating, f.supportComment]
  );
  return rows[0].id;
}

export async function insertIssue(client, feedbackId, i) {
  await client.query(
    `INSERT INTO feedback_issue (feedback_id, category, bank_name, branch, description, severity, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [feedbackId, i.category, i.bankName, i.branch, i.description, i.severity, i.status]
  );
}

export async function insertFeature(client, feedbackId, feature) {
  await client.query(
    `INSERT INTO feedback_feature (feedback_id, feature) VALUES ($1, $2)`,
    [feedbackId, feature]
  );
}

export async function listEnterprises(client) {
  const { rows } = await client.query(`SELECT id, name FROM enterprise ORDER BY name`);
  return rows;
}

const FILTER = `
      WHERE ($1::date IS NULL OR f.call_date >= $1::date)
        AND ($2::date IS NULL OR f.call_date <= $2::date)
        AND ($3::text IS NULL OR e.name = $3::text)`;

// list of calls with counts, optional filters
export async function listFeedback(client, { from, to, enterprise } = {}) {
  const { rows } = await client.query(
    `SELECT f.id, e.name AS enterprise, f.contact_name, f.contact_phone,
            to_char(f.call_date, 'YYYY-MM-DD') AS call_date, f.supporter_name, f.support_rating,
            (SELECT COUNT(*) FROM feedback_issue i WHERE i.feedback_id = f.id AND i.category = 'BANK')    AS bank_issues,
            (SELECT COUNT(*) FROM feedback_issue i WHERE i.feedback_id = f.id AND i.category = 'UNICASH') AS unicash_issues,
            (SELECT COUNT(*) FROM feedback_feature x WHERE x.feedback_id = f.id)                         AS features
       FROM feedback f
       JOIN enterprise e ON e.id = f.enterprise_id
      ${FILTER}
      ORDER BY f.call_date DESC, f.id DESC`,
    [from || null, to || null, enterprise || null]
  );
  return rows;
}

export async function findFeedbackById(client, id) {
  const { rows } = await client.query(
    `SELECT f.*, to_char(f.call_date, 'YYYY-MM-DD') AS call_date_text, e.name AS enterprise
       FROM feedback f JOIN enterprise e ON e.id = f.enterprise_id
      WHERE f.id = $1`,
    [id]
  );
  return rows[0] || null;
}

export async function findIssuesByFeedbackIds(client, ids) {
  if (!ids.length) return [];
  const { rows } = await client.query(
    `SELECT * FROM feedback_issue WHERE feedback_id = ANY($1::int[])
      ORDER BY feedback_id, category,
               CASE severity WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END, id`,
    [ids]
  );
  return rows;
}

export async function findFeaturesByFeedbackIds(client, ids) {
  if (!ids.length) return [];
  const { rows } = await client.query(
    `SELECT * FROM feedback_feature WHERE feedback_id = ANY($1::int[]) ORDER BY feedback_id, id`,
    [ids]
  );
  return rows;
}

// full calls (for the report), same filters as listFeedback
export async function listFullFeedback(client, { from, to, enterprise } = {}) {
  const { rows } = await client.query(
    `SELECT f.*, to_char(f.call_date, 'YYYY-MM-DD') AS call_date_text, e.name AS enterprise
       FROM feedback f JOIN enterprise e ON e.id = f.enterprise_id
      ${FILTER}
      ORDER BY e.name, f.call_date, f.id`,
    [from || null, to || null, enterprise || null]
  );
  return rows;
}

export async function updateIssueStatus(client, issueId, status) {
  const { rowCount } = await client.query(
    `UPDATE feedback_issue SET status = $2 WHERE id = $1`, [issueId, status]
  );
  return rowCount;
}
