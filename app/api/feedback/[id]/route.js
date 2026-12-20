// app/api/feedback/[id]/route.js
// GET   /api/feedback/5                              -> one call with its issues
// PATCH /api/feedback/5  {issueId, status}           -> mark an issue OPEN / RESOLVED
import { NextResponse } from 'next/server';
import { getFeedback, setIssueStatus } from '@/lib/service/feedbackService';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const f = await getFeedback(Number(params.id));
  if (!f) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(f);
}

export async function PATCH(request) {
  const { issueId, status } = await request.json();
  const changed = await setIssueStatus(Number(issueId), status);
  if (!changed) return NextResponse.json({ ok: false }, { status: 400 });
  return NextResponse.json({ ok: true });
}
