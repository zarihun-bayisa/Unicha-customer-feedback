// middleware.js - runs BEFORE every page and API call (like the AuthenticationFilter in the Java projects)
import { NextResponse } from 'next/server';
import { SESSION_COOKIE, readSession } from '@/lib/auth';

const PUBLIC_PATHS = ['/login', '/api/login'];

export async function middleware(request) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  let user = null;
  try {
    user = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  } catch (e) {
    console.error(e.message);
  }
  if (user) return NextResponse.next();

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ ok: false, errors: ['Please log in again'] }, { status: 401 });
  }
  const url = new URL('/login', request.url);
  url.searchParams.set('next', pathname + search);
  return NextResponse.redirect(url);
}

// everything except Next.js internal files
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
