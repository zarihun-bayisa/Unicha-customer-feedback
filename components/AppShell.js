'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

function NavIcon({ type }) {
  const paths = {
    calls: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 8h10M7 12h10M7 16h6" /></>,
    new: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
    report: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[type]}</svg>;
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  if (pathname === '/login') return children;

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  const callsActive = pathname === '/' || pathname.startsWith('/feedback/');

  return (
    <div className="app-shell">
      <aside className="sidebar no-print">
        <Link className="brand" href="/" aria-label="UniCash Feedback home">
          <span className="brand-mark">U</span>
          <span className="brand-copy"><strong>UniCash</strong><small>Feedback workspace</small></span>
        </Link>

        <div className="nav-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <Link href="/" className={callsActive ? 'active' : ''} aria-current={callsActive ? 'page' : undefined}>
            <NavIcon type="calls" /><span>Feedback calls</span>
          </Link>
          <Link href="/new" className={pathname === '/new' ? 'active' : ''} aria-current={pathname === '/new' ? 'page' : undefined}>
            <NavIcon type="new" /><span>New feedback</span><span className="nav-add">+</span>
          </Link>
          <Link href="/report" className={pathname === '/report' ? 'active' : ''} aria-current={pathname === '/report' ? 'page' : undefined}>
            <NavIcon type="report" /><span>Report</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user"><span className="user-avatar">U</span><span><strong>UniCash team</strong><small>Customer support</small></span></div>
          <button className="logout" onClick={logout}>Log out</button>
        </div>
      </aside>
      <div className="main-content">{children}</div>
    </div>
  );
}
