// app/api/login/route.js - POST {username, password} -> sets the session cookie
import { NextResponse } from 'next/server';
import { checkCredentials, createSessionValue, SESSION_COOKIE, SESSION_HOURS } from '@/lib/auth';

export async function POST(request) {
  try {
    const { username, password } = await request.json();
    if (!(await checkCredentials(username, password))) {
      return NextResponse.json({ ok: false, error: 'Wrong username or password' }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, await createSessionValue(username), {
      httpOnly: true,                                  // JavaScript in the page cannot read it
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',   // https only on a real server
      path: '/',
      maxAge: SESSION_HOURS * 3600,
    });
    return res;
  } catch (e) {
    console.error('login failed', e);
    return NextResponse.json({ ok: false, error: 'Server setup error: ' + e.message }, { status: 500 });
  }
}
