'use client';
// app/new/page.js - the form the supporter fills during / after the call
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BANK_SUGGESTIONS, SEVERITIES } from '@/lib/constants';

const emptyBankIssue = () => ({ category: 'BANK', bankName: '', branch: '', description: '', severity: 'MEDIUM', status: 'OPEN' });
const emptySystemIssue = () => ({ category: 'UNICASH', description: '', severity: 'MEDIUM', status: 'OPEN' });

function SeverityStatus({ issue, update }) {
  return (
    <>
      <select value={issue.severity} onChange={(e) => update('severity', e.target.value)}>
        {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select value={issue.status} onChange={(e) => update('status', e.target.value)}>
        <option>OPEN</option><option>RESOLVED</option>
      </select>
    </>
  );
}

export default function NewFeedbackPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    enterpriseName: '', contactName: '', contactPhone: '',
    callDate: new Date().toISOString().slice(0, 10), supporterName: '',
    goodThings: '', supportRating: '', supportComment: '',
  });
  const [bankIssues, setBankIssues] = useState([emptyBankIssue()]);
  const [systemIssues, setSystemIssues] = useState([emptySystemIssue()]);
  const [features, setFeatures] = useState(['']);
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const updater = (list, setList, n) => (key, value) =>
    setList(list.map((x, k) => (k === n ? { ...x, [key]: value } : x)));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors([]);
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, issues: [...bankIssues, ...systemIssues], features }),
    });
    const data = await res.json().catch(() => ({ errors: ['Unexpected server answer'] }));
    setSaving(false);
    if (res.ok) router.push(`/feedback/${data.id}`);
    else {
      setErrors(data.errors || ['Save failed']);
      window.scrollTo(0, 0);
    }
  }

  return (
    <main className="container"><form onSubmit={submit}>
      <h1>New feedback call</h1>
      {errors.length > 0 && (
        <div className="errors"><ul>{errors.map((x) => <li key={x}>{x}</li>)}</ul></div>
      )}

      {/* 1 */}
      <div className="card">
        <h2>1. Enterprise and contact</h2>
        <div className="grid2">
          <div className="field"><label>Enterprise name *</label>
            <input value={form.enterpriseName} onChange={set('enterpriseName')} placeholder="e.g. Bati Water Supply" /></div>
          <div className="field"><label>Call date *</label>
            <input type="date" value={form.callDate} onChange={set('callDate')} /></div>
          <div className="field"><label>Contact person name *</label>
            <input value={form.contactName} onChange={set('contactName')} /></div>
          <div className="field"><label>Contact phone *</label>
            <input value={form.contactPhone} onChange={set('contactPhone')} placeholder="09xxxxxxxx" /></div>
          <div className="field"><label>Supporter (who called) *</label>
            <input value={form.supporterName} onChange={set('supporterName')} /></div>
        </div>
      </div>

      {/* 2 */}
      <div className="card">
        <h2>2. UniCash billing system issues</h2>
        <p className="muted">Example: &quot;Customer paid but the bill status did not change to paid.&quot;</p>
        {systemIssues.map((issue, n) => (
          <div className="issue-row sys" key={n}>
            <textarea placeholder="What happened? (date, contract / bill number, error message...)"
                      value={issue.description}
                      onChange={(e) => updater(systemIssues, setSystemIssues, n)('description', e.target.value)} />
            <SeverityStatus issue={issue} update={updater(systemIssues, setSystemIssues, n)} />
            <button type="button" className="btn danger"
                    onClick={() => setSystemIssues(systemIssues.filter((_, k) => k !== n))}>x</button>
          </div>
        ))}
        <button type="button" className="btn secondary"
                onClick={() => setSystemIssues([...systemIssues, emptySystemIssue()])}>+ Add system issue</button>
      </div>

      {/* 3 */}
      <div className="card">
        <h2>3. Bank side issues</h2>
        <datalist id="bank-list">{BANK_SUGGESTIONS.map((b) => <option key={b} value={b} />)}</datalist>
        {bankIssues.map((issue, n) => {
          const update = updater(bankIssues, setBankIssues, n);
          return (
            <div className="issue-row bank" key={n}>
              <input list="bank-list" placeholder="Which bank?" value={issue.bankName}
                     onChange={(e) => update('bankName', e.target.value)} />
              <input placeholder="Which branch?" value={issue.branch}
                     onChange={(e) => update('branch', e.target.value)} />
              <textarea placeholder="What issue occurred? (date, amount, bill number...)" value={issue.description}
                        onChange={(e) => update('description', e.target.value)} />
              <SeverityStatus issue={issue} update={update} />
              <button type="button" className="btn danger"
                      onClick={() => setBankIssues(bankIssues.filter((_, k) => k !== n))}>x</button>
            </div>
          );
        })}
        <button type="button" className="btn secondary"
                onClick={() => setBankIssues([...bankIssues, emptyBankIssue()])}>+ Add bank issue</button>
      </div>

      {/* 4 */}
      <div className="card">
        <h2>4. Features they need (optional)</h2>
        <p className="muted">Example: &quot;SMS when the bill is generated&quot;, &quot;report of unpaid bills per kebele&quot;.</p>
        {features.map((f, n) => (
          <div key={n} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input value={f} placeholder="Feature to add to the system"
                   onChange={(e) => setFeatures(features.map((x, k) => (k === n ? e.target.value : x)))} />
            <button type="button" className="btn danger"
                    onClick={() => setFeatures(features.filter((_, k) => k !== n))}>x</button>
          </div>
        ))}
        <button type="button" className="btn secondary" onClick={() => setFeatures([...features, ''])}>+ Add feature</button>
      </div>

      {/* 5 */}
      <div className="card">
        <h2>5. Good things in the system</h2>
        <textarea value={form.goodThings} onChange={set('goodThings')} placeholder="What works well for them?" />
      </div>

      {/* 6 */}
      <div className="card">
        <h2>6. How UniCash support supported them</h2>
        <div className="field" style={{ maxWidth: 260 }}>
          <label>Support rating (1 = very poor, 5 = excellent)</label>
          <select value={form.supportRating} onChange={set('supportRating')}>
            <option value="">-- not given --</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <textarea value={form.supportComment} onChange={set('supportComment')}
                  placeholder="Response speed, was the problem solved, what should improve" />
      </div>

      <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save feedback'}</button>
      <p className="muted">Empty rows are ignored.</p>
    </form></main>
  );
}
