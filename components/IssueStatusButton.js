'use client';
import { useState } from 'react';

// small button on the detail page: mark an issue RESOLVED / OPEN again
export default function IssueStatusButton({ feedbackId, issueId, status }) {
  const [current, setCurrent] = useState(status);
  const [busy, setBusy] = useState(false);
  const next = current === 'OPEN' ? 'RESOLVED' : 'OPEN';

  async function toggle() {
    setBusy(true);
    const res = await fetch(`/api/feedback/${feedbackId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ issueId, status: next }),
    });
    if (res.ok) setCurrent(next);
    setBusy(false);
  }

  return (
    <>
      <span className={`badge ${current}`}>{current}</span>{' '}
      <button className="btn secondary no-print" disabled={busy} onClick={toggle}
              style={{ padding: '2px 8px', fontSize: 12 }}>
        mark {next.toLowerCase()}
      </button>
    </>
  );
}
