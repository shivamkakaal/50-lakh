'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    async function checkAuth() {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session && pathname !== '/admin/login') {
        router.push('/admin/login');
      } else if (session && pathname === '/admin/login') {
        router.push('/admin');
      } else {
        setIsAuthenticated(!!session);
        setIsLoading(false);
      }
    }

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        router.push('/admin/login');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [pathname]);

  if (isLoading) {
    return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--navy)' }}><p style={{ color: 'var(--gold)' }}>Verifying access...</p></div>;
  }

  // If on login page, just show the children (no sidebar)
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  // Admin Panel Layout
  return (
    <div className="admin-shell">
      {/* Sidebar / Mobile Top Nav */}
      <aside className="admin-sidebar">
        <div>
          <div style={{ padding: '0 8px', marginBottom: '16px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--gold)', fontSize: '20px', margin: 0 }}>Mission Admin</h2>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', letterSpacing: '1px' }}>Control Panel</span>
          </div>

          <nav className="admin-nav">
            <NavLink href="/admin" active={pathname === '/admin'}>Dashboard</NavLink>
            <NavLink href="/admin/donations" active={pathname === '/admin/donations'}>Donations &amp; QR</NavLink>
            <NavLink href="/admin/levels" active={pathname === '/admin/levels'}>Levels</NavLink>
            <NavLink href="/admin/withdrawals" active={pathname === '/admin/withdrawals'}>Withdrawals</NavLink>
            <NavLink href="/admin/log" active={pathname === '/admin/log'}>Daily Log</NavLink>
          </nav>
        </div>

        <div style={{ padding: '0 8px' }}>
          <button onClick={() => supabase.auth.signOut()} style={{ background: 'transparent', border: 'none', color: '#FC8181', cursor: 'pointer', fontSize: '13px', padding: '6px 0', fontWeight: 600 }}>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        {children}
      </main>
    </div>
  );
}

function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} style={{ 
      padding: '12px 16px', 
      borderRadius: '8px', 
      textDecoration: 'none', 
      color: active ? 'var(--gold)' : 'rgba(255,255,255,0.7)', 
      background: active ? 'rgba(255,213,79,0.1)' : 'transparent',
      fontWeight: active ? 600 : 400,
      fontSize: '14px',
      transition: 'all 0.2s'
    }}>
      {children}
    </Link>
  );
}
