// app/report/page.js - the feedback report; "Export PDF" prints it (Save as PDF)
import { buildReport, getEnterprises } from '@/lib/service/feedbackService';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';

const Text = ({ value }) =>
  <p style={{ whiteSpace: 'pre-wrap' }}>{value || <span className="muted">-</span>}</p>;

export default async function ReportPage({ searchParams }) {
  const filters = {
    from: searchParams.from || null,
    to: searchParams.to || null,
    enterprise: searchParams.enterprise || null,
  };
  const [report, enterprises] = await Promise.all([buildReport(filters), getEnterprises()]);
  const { totals } = report;
  const period = `${filters.from || 'start'} to ${filters.to || 'today'}`;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="container">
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
        <button className="btn secondary" type="submit">Apply</button>
        <PrintButton />
      </form>

      <div className="report-header">
        <h1>UniCash Billing: Customer Feedback Report</h1>
        <span className="muted">
          Period: {period}{filters.enterprise ? ` · Enterprise: ${filters.enterprise}` : ''} · Prepared: {today}
        </span>
      </div>

      {/* 1. summary */}
      <div className="card">
        <h2>1. Summary</h2>
        <div className="grid4">
          <div className="stat"><div className="num">{totals.enterprises}</div>enterprises</div>
          <div className="stat"><div className="num">{totals.calls}</div>calls</div>
          <div className="stat"><div className="num">{totals.unicash}</div>UniCash system issues</div>
          <div className="stat"><div className="num">{totals.bank}</div>bank issues</div>
          <div className="stat"><div className="num">{totals.high}</div>high severity</div>
          <div className="stat"><div className="num">{totals.open}</div>still open</div>
          <div className="stat"><div className="num">{totals.features}</div>feature requests</div>
          <div className="stat"><div className="num">{totals.avgRating}</div>avg support rating /5</div>
        </div>
      </div>

      {/* 2. per enterprise */}
      <div className="card">
        <h2>2. By enterprise</h2>
        {report.enterprises.length === 0 ? <p className="muted">No data for this period.</p> : (
          <table>
            <thead><tr><th>Enterprise</th><th>Calls</th><th>System issues</th><th>Bank issues</th><th>Open</th><th>Features</th><th>Support /5</th></tr></thead>
            <tbody>
              {report.enterprises.map((e) => (
                <tr key={e.name}>
                  <td>{e.name}</td><td>{e.calls.length}</td><td>{e.unicash}</td><td>{e.bank}</td>
                  <td>{e.open}</td><td>{e.features}</td><td>{e.avgRating}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 3. bank issues by bank and branch */}
      <div className="card">
        <h2>3. Bank issues by bank and branch</h2>
        {report.banks.length === 0 ? <p className="muted">No bank issues reported.</p> : (
          <table>
            <thead><tr><th>Bank</th><th>Branch</th><th>Issues</th><th>Still open</th></tr></thead>
            <tbody>
              {report.banks.map((b) => (
                <tr key={b.bank + b.branch}><td>{b.bank}</td><td>{b.branch}</td><td>{b.count}</td><td>{b.open}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 4. requested features */}
      <div className="card">
        <h2>4. Features requested</h2>
        {report.features.length === 0 ? <p className="muted">No features requested.</p> : (
          <table>
            <thead><tr><th>Feature</th><th>Times asked</th><th>Asked by</th></tr></thead>
            <tbody>
              {report.features.map((x) => (
                <tr key={x.feature}><td>{x.feature}</td><td>{x.count}</td><td>{x.enterprises}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 5. details per enterprise */}
      {report.enterprises.map((e, idx) => (
        <div className={idx === 0 ? 'card page-break' : 'card'} key={'d' + e.name}>
          <h2>5.{idx + 1} {e.name}</h2>
          {e.calls.map((c) => {
            const system = c.issues.filter((i) => i.category === 'UNICASH');
            const bank = c.issues.filter((i) => i.category === 'BANK');
            return (
              <div key={c.id} style={{ marginBottom: 14 }}>
                <p>
                  <b>Contact:</b> {c.contact_name} ({c.contact_phone}) · <b>Call date:</b> {c.call_date_text} ·{' '}
                  <b>Supporter:</b> {c.supporter_name}
                </p>

                <h3>UniCash system issues ({system.length})</h3>
                {system.length === 0 ? <p className="muted">None reported.</p> : (
                  <table>
                    <thead><tr><th>What happened</th><th>Severity</th><th>Status</th></tr></thead>
                    <tbody>
                      {system.map((i) => (
                        <tr key={i.id}>
                          <td style={{ whiteSpace: 'pre-wrap' }}>{i.description}</td>
                          <td><span className={`badge ${i.severity}`}>{i.severity}</span></td>
                          <td><span className={`badge ${i.status}`}>{i.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                <h3>Bank side issues ({bank.length})</h3>
                {bank.length === 0 ? <p className="muted">None reported.</p> : (
                  <table>
                    <thead><tr><th>Bank</th><th>Branch</th><th>Issue</th><th>Severity</th><th>Status</th></tr></thead>
                    <tbody>
                      {bank.map((i) => (
                        <tr key={i.id}>
                          <td>{i.bank_name}</td><td>{i.branch || '-'}</td>
                          <td style={{ whiteSpace: 'pre-wrap' }}>{i.description}</td>
                          <td><span className={`badge ${i.severity}`}>{i.severity}</span></td>
                          <td><span className={`badge ${i.status}`}>{i.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                <h3>Features they need</h3>
                {c.features.length === 0 ? <p className="muted">None requested.</p> : (
                  <ul>{c.features.map((x) => <li key={x.id}>{x.feature}</li>)}</ul>
                )}

                <h3>Good things</h3>
                <Text value={c.good_things} />
                <h3>UniCash support ({c.support_rating ? `${c.support_rating}/5` : 'no rating'})</h3>
                <Text value={c.support_comment} />
              </div>
            );
          })}
        </div>
      ))}
    </main>
  );
}
