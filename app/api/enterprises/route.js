// app/api/enterprises/route.js - GET /api/enterprises -> names for the form's dropdown
import { NextResponse } from 'next/server';
import { getEnterprises } from '@/lib/service/feedbackService';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(await getEnterprises());
}
