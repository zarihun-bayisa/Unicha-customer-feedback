// app/api/feedback/route.js - REST layer (like the rest folder / @Path in Java)
// GET  /api/feedback?from=&to=&enterprise=   -> list of calls
// POST /api/feedback                          -> save one call with its issues
import { NextResponse } from 'next/server';
import { createFeedback, getFeedbackList } from '@/lib/service/feedbackService';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const p = request.nextUrl.searchParams;
  const rows = await getFeedbackList({
    from: p.get('from'), to: p.get('to'), enterprise: p.get('enterprise'),
  });
  return NextResponse.json(rows);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await createFeedback(body);
    if (!result.ok) return NextResponse.json(result, { status: 400 });
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    console.error('save feedback failed', e);
    return NextResponse.json({ ok: false, errors: ['Server error: ' + e.message] }, { status: 500 });
  }
}
