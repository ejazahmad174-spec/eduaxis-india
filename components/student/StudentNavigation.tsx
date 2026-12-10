'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const studentLinks = [
  { label: 'Dashboard', href: '/student/dashboard', portalHref: '/student/dashboard' },
  { label: 'Study Materials', href: '/study-materials', portalHref: '/student/study-materials' },
  { label: 'Courses', href: '/courses', portalHref: '/student/courses' },
  { label: 'Mock Tests', href: '/mock-tests', portalHref: '/student/mock-tests' },
  { label: 'Government Jobs & Updates', href: '/career-updates', portalHref: '/student/government-jobs' },
  { label: 'Blogs', href: '/blogs', portalHref: '/student/blogs' },
  { label: 'Current Affairs', href: '/current-affairs', portalHref: '/student/current-affairs' },
];

export default function StudentNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const [shortName, setShortName] = useState('Student');
  const [authState, setAuthState] = useState<'loading' | 'signed-out' | 'anonymous' | 'authenticated'>('loading');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    type NavUser = {
      id: string;
      is_anonymous?: boolean;
      user_metadata?: { full_name?: string };
      email?: string;
    };

    async function updateUser(user: NavUser | null) {
      if (!active) return;
      if (!user) {
        setAuthState('signed-out');
        setShortName('Student');
        return;
      }
      if (user.is_anonymous) {
        setAuthState('anonymous');
        setShortName('Guest');
        return;
      }

      setAuthState('authenticated');
      const { data } = await supabase!
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle();
      if (!active) return;
      const name = data?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Student';
      setShortName(String(name).trim().split(/\s+/)[0] || 'Student');
    }

    if (!supabase) {
      setAuthState('signed-out');
      return () => { active = false; };
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      void updateUser((session?.user as NavUser | undefined) ?? null);
    });
    void supabase.auth.getSession().then(({ data }) => {
      void updateUser((data.session?.user as NavUser | undefined) ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    if (!window.confirm('Are you sure you want to log out?')) return;
    if (!supabase) return;
    setSigningOut(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      window.alert('We could not sign you out. Please try again.');
      setSigningOut(false);
      return;
    }
    router.replace('/student/login');
    router.refresh();
  }

  return (
    <header className="student-site-header">
      <div className="student-topbar">
        <div className="student-header-container">
          <span>Learn. Prepare. Progress. — Your learning journey starts here.</span>
          <span>Learning opportunities across India · Bihar focus</span>
        </div>
      </div>
      <div className="student-brand-row">
        <div className="student-header-container">
          <Link href="/student/dashboard" className="student-brand" aria-label="EduAxis India Student Dashboard">
            <span className="student-brand-mark">E</span>
            <span className="student-brand-copy">
              <strong>EduAxis India</strong>
              <small>LEARN. PREPARE. PROGRESS.</small>
            </span>
          </Link>
          <div className="student-account-actions">
            {authState === 'authenticated' ? (
              <>
                <span className="student-account-greeting">Hello, <strong>{shortName}</strong></span>
                <Link href="/student/profile" className="student-profile-link">My Profile</Link>
                <button type="button" className="student-logout" onClick={handleSignOut} disabled={signingOut}>
                  {signingOut ? 'Signing out…' : 'Logout'}
                </button>
              </>
            ) : (
              <Link href="/student/login" className="student-logout">Student Login</Link>
            )}
          </div>
        </div>
      </div>
      <div className="student-nav-row">
        <div className="student-header-container">
          <nav className="student-nav-links" aria-label="Student navigation">
            {studentLinks.map((item) => {
              const href = authState === 'authenticated' ? item.portalHref : item.href;
              const isActive = pathname === href || (href !== '/student/dashboard' && pathname.startsWith(href + '/'));
              return (
                <Link key={item.label} href={href} aria-current={isActive ? 'page' : undefined} className={isActive ? 'active' : ''}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
      <style jsx>{`
        .student-site-header{background:#fff;color:#102b46;box-shadow:0 3px 14px rgba(16,43,70,.06);position:relative;z-index:20}
        .student-header-container{width:min(1240px,calc(100% - 40px));margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:20px}
        .student-topbar{background:#102b46;color:#e7f0f5;font-size:12px}
        .student-topbar .student-header-container{min-height:38px}
        .student-brand-row .student-header-container{min-height:102px;border-bottom:1px solid #e7ecef}
        .student-brand{display:inline-flex;align-items:center;gap:15px;text-decoration:none;color:#102b46}
        .student-brand-mark{width:64px;height:64px;display:grid;place-items:center;border-radius:17px;background:linear-gradient(145deg,#0c5264,#159b91);color:#fff;font-size:38px;font-weight:850;box-shadow:0 7px 18px rgba(10,105,112,.15)}
        .student-brand-copy{display:flex;flex-direction:column;gap:4px}
        .student-brand-copy strong{font-size:29px;line-height:1.1;font-weight:850;letter-spacing:-.7px}
        .student-brand-copy small{font-size:10px;letter-spacing:2px;color:#7d8b97;font-weight:750}
        .student-account-actions{display:flex;align-items:center;gap:16px}
        .student-account-greeting{color:#526779;font-size:13px}
        .student-account-greeting strong{color:#087f7b}
        .student-profile-link{color:#087f7b;font-size:13px;font-weight:750;text-decoration:none}
        .student-logout{border:1px solid #d6e0e5;background:#fff;color:#102b46;border-radius:9px;padding:12px 18px;font-size:13px;font-weight:800;text-decoration:none;cursor:pointer;white-space:nowrap}
        .student-logout:hover{border-color:#159b91;color:#087f7b}
        .student-logout:disabled{opacity:.65;cursor:wait}
        .student-nav-row .student-header-container{min-height:62px;justify-content:flex-start}
        .student-nav-links{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
        .student-nav-links a{padding:11px 13px;border-radius:9px;color:#526477;text-decoration:none;font-size:14px;font-weight:750;white-space:nowrap;transition:background-color .16s,color .16s}
        .student-nav-links a:hover{background:#e8f7f5;color:#087f7b}
        .student-nav-links a.active{background:transparent;color:#526477}
        @media(max-width:900px){.student-brand-row .student-header-container{min-height:88px}.student-brand-mark{width:54px;height:54px;font-size:31px}.student-brand-copy strong{font-size:24px}.student-nav-row .student-header-container{padding:8px 0}.student-nav-links{gap:3px}.student-nav-links a{font-size:12px;padding:9px 10px}}
        @media(max-width:640px){.student-header-container{width:calc(100% - 28px)}.student-topbar .student-header-container{min-height:34px;font-size:10px}.student-topbar .student-header-container span:last-child{display:none}.student-brand-row .student-header-container{min-height:78px;gap:10px}.student-brand{gap:9px}.student-brand-mark{width:44px;height:44px;border-radius:12px;font-size:26px}.student-brand-copy strong{font-size:19px}.student-brand-copy small{font-size:8px;letter-spacing:1.2px}.student-account-actions{gap:8px}.student-account-greeting{display:none}.student-profile-link{font-size:11px}.student-logout{padding:9px 10px;font-size:11px}.student-nav-row .student-header-container{width:100%;padding:7px 14px;overflow-x:auto}.student-nav-links{flex-wrap:nowrap;width:max-content}.student-nav-links a{font-size:12px;padding:9px 11px}}
      `}</style>
    </header>
  );
}
