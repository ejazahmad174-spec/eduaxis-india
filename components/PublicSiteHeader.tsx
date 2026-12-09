'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const publicLinks = [
  { label: 'Home', href: '/' },
  { label: 'Courses', href: '/courses' },
  { label: 'Mock Tests', href: '/mock-tests' },
  { label: 'Study Materials', href: '/study-materials' },
  { label: 'Government Jobs & Updates', href: '/government-jobs' },
  { label: 'Blogs', href: '/blogs' },
  { label: 'Current Affairs', href: '/current-affairs' },
];

export default function PublicSiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const updateSession = (user: { is_anonymous?: boolean } | null) => {
      if (active) setSignedIn(!!user && !user.is_anonymous);
    };
    supabase.auth.getSession().then(({ data }) => updateSession(data.session?.user ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      updateSession(session?.user ?? null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="ea-public-header">
      <div className="ea-public-topbar">
        <div className="ea-public-header-wrap">
          <span>Learn. Prepare. Progress. — Your learning journey starts here.</span>
          <span>Learning opportunities across India · Bihar focus</span>
        </div>
      </div>
      <header className="ea-public-nav">
        <div className="ea-public-header-wrap ea-public-nav-inner">
          <Link href="/" className="ea-public-brand" aria-label="EduAxis India home">
            <span className="ea-public-brand-mark">E</span>
            <span className="ea-public-brand-copy">EduAxis India<small>LEARN. PREPARE. PROGRESS.</small></span>
          </Link>

          <button
            type="button"
            className="ea-public-menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="ea-public-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span /><span /><span />
          </button>

          <div id="ea-public-navigation" className={`ea-public-nav-content ${menuOpen ? 'is-open' : ''}`}>
            <nav className="ea-public-links" aria-label="Main navigation">
              {publicLinks.map((item) => {
                const active = item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link key={item.href} href={item.href} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="ea-public-actions">
              <div className="ea-public-social" aria-label="Connect with EduAxis India">
                <a className="ea-social-whatsapp" href="https://whatsapp.com/channel/0029Vb9hfdC9Gv7TbpnRxM3g" target="_blank" rel="noopener noreferrer" aria-label="EduAxis India WhatsApp Channel">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.08 0C5.5 0 .15 5.34.15 11.92c0 2.1.55 4.15 1.6 5.96L.05 24l6.27-1.64a11.9 11.9 0 0 0 5.76 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.49-8.43ZM12.08 21.8a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.72.98.99-3.63-.24-.37a9.87 9.87 0 0 1-1.52-5.27c0-5.46 4.45-9.9 9.91-9.9a9.84 9.84 0 0 1 7.01 2.9 9.84 9.84 0 0 1 2.9 7.01c0 5.46-4.45 9.9-9.92 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.5 1.7.64.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></svg>
                </a>
                <a className="ea-social-instagram" href="https://www.instagram.com/eduaxisindiateam/" target="_blank" rel="noopener noreferrer" aria-label="EduAxis India Instagram">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2.2"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="2.2"/><circle cx="17.7" cy="6.5" r="1.25" fill="currentColor"/></svg>
                </a>
                <a className="ea-social-facebook" href="https://www.facebook.com/eduaxisindia/" target="_blank" rel="noopener noreferrer" aria-label="EduAxis India Facebook">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.56c0-.93.26-1.56 1.6-1.56h1.7V3.14c-.3-.04-1.33-.14-2.53-.14-2.5 0-4.2 1.52-4.2 4.31V9.6H7.25v3.2h2.82V21h3.43Z"/></svg>
                </a>
                <a className="ea-social-telegram" href="https://t.me/eduaxisindia" target="_blank" rel="noopener noreferrer" aria-label="EduAxis India Telegram">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.7 2.4 18.4 21c-.25 1.31-.95 1.64-1.93 1.02l-5.34-3.94-2.58 2.48c-.29.29-.53.53-1.08.53l.38-5.43 9.88-8.93c.43-.38-.1-.6-.67-.22L4.85 14.3.1 12.81c-1.03-.32-1.05-1.03.22-1.53L20.1 3.65c.92-.34 1.73.22 1.6 1.25Z"/></svg>
                </a>
              </div>
              <Link className="ea-public-login" href={signedIn ? '/student/dashboard' : '/student/login'}>
                {signedIn ? 'My Dashboard' : 'Student Login'}
              </Link>
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}
