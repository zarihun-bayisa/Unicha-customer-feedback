// app/feedback/[id]/page.js - one call, printable on its own
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getFeedback } from '@/lib/service/feedbackService';
import PrintButton from '@/components/PrintButton';
import IssueStatusButton from '@/components/IssueStatusButton';

export const dynamic = 'force-dynamic';

export default async function FeedbackDetailPage({ params }) {
  const f = await getFeedback(Number(params.id));
  if (!f) notFound();
  const bank = f.issues.filter((i) => i.category === 'BANK');
  const system = f.issues.filter((i) => i.category === 'UNICASH');

  return (
    <main className="container">
      <div className="no-print" style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <Link className="btn secondary" href="/">Back</Link>
        <PrintButton label="Export this call as PDF" />
      </div>

      <div className="report-header">
        <h1>Feedback call #{f.id}: {f.enterprise}</h1>
        <span className="muted">Call date {f.call_date_text} · Supporter: {f.supporter_name}</span>
      </div>

      <div className="card">
        <h2>Contact</h2>
        <p><b>{f.contact_name}</b> · {f.contact_phone}</p>
      </div>

      <div className="card">
        <h2>UniCash billing system issues ({system.length})</h2>
        {system.length === 0 ? <p className="muted">None reported.</p> : (
          <table>
            <thead><tr><th>What happened</th><th>Severity</th><th>Status</th></tr></thead>
            <tbody>
              {system.map((i) => (
                <tr key={i.id}>
                  <td style={{ whiteSpace: 'pre-wrap' }}>{i.description}</td>
                  <td><span className={`badge ${i.severity}`}>{i.severity}</span></td>
                  <td><IssueStatusButton feedbackId={f.id} issueId={i.id} status={i.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Bank side issues ({bank.length})</h2>
        {bank.length === 0 ? <p className="muted">None reported.</p> : (
          <table>
            <thead><tr><th>Bank</th><th>Branch</th><th>Issue</th><th>Severity</th><th>Status</th></tr></thead>
            <tbody>
              {bank.map((i) => (
                <tr key={i.id}>
                  <td>{i.bank_name}</td>
                  <td>{i.branch || '-'}</td>
                  <td style={{ whiteSpace: 'pre-wrap' }}>{i.description}</td>
                  <td><span className={`badge ${i.severity}`}>{i.severity}</span></td>
                  <td><IssueStatusButton feedbackId={f.id} issueId={i.id} status={i.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Features they need ({f.features.length})</h2>
        {f.features.length === 0 ? <p className="muted">None requested.</p> : (
          <ul>{f.features.map((x) => <li key={x.id}>{x.feature}</li>)}</ul>
        )}
      </div>

      <div className="card">
        <h2>Good things in the system</h2>
        <p style={{ whiteSpace: 'pre-wrap' }}>{f.good_things || <span className="muted">-</span>}</p>
      </div>

      <div className="card">
        <h2>UniCash support</h2>
        <p><b>Rating:</b> {f.support_rating ? `${f.support_rating} / 5` : '-'}</p>
        <p style={{ whiteSpace: 'pre-wrap' }}>{f.support_comment || <span className="muted">-</span>}</p>
      </div>
    </main>
  );
}
