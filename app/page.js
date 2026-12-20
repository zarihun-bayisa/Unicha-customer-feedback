// app/page.js - list of all feedback calls (server component: reads the DB directly via the service)
import Link from 'next/link';
import { getFeedbackList, getEnterprises } from '@/lib/service/feedbackService';

export const dynamic = 'force-dynamic';

export default async function CallsPage({ searchParams }) {
  const filters = {
    from: searchParams.from || null,
    to: searchParams.to || null,
    enterprise: searchParams.enterprise || null,
  };
  const [rows, enterprises] = await Promise.all([getFeedbackList(filters), getEnterprises()]);

  return (
    <main className="container">
      <h1>Feedback calls</h1>

      <form className="card filters no-print" method="get">
        <div><label>From</label><input type="date" name="from" defaultValue={filters.from || ''} /></div>
        <div><label>To</label><input type="date" name="to" defaultValue={filters.to || ''} /></div>
        <div>
          <label>Enterprise</label>
          <select name="enterprise" defaultValue={filters.enterprise || ''}>
            <option value="">All</option>
            {enterprises.map((e) => <option key={e.id} value={e.name}>{e.name}</option>)}
          </select>
        </div>
        <button className="btn" type="submit">Filter</button>
        <Link className="btn secondary" href="/">Clear</Link>
      </form>

      <div className="card">
        {rows.length === 0 ? (
          <p className="muted">No feedback yet. <Link href="/new">Add the first one</Link>.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Enterprise</th><th>Contact</th><th>Phone</th>
                <th>UniCash issues</th><th>Bank issues</th><th>Features</th><th>Support</th><th>Supporter</th><th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.call_date}</td>
                  <td>{r.enterprise}</td>
                  <td>{r.contact_name}</td>
                  <td>{r.contact_phone}</td>
                  <td>{r.unicash_issues}</td>
                  <td>{r.bank_issues}</td>
                  <td>{r.features}</td>
                  <td>{r.support_rating ? `${r.support_rating}/5` : '-'}</td>
                  <td>{r.supporter_name}</td>
                  <td><Link href={`/feedback/${r.id}`}>Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
