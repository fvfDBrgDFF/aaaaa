'use client';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { MessageSquare, PenLine, BarChart3, Timer, ListChecks, TrendingUp, Settings, GraduationCap, LogOut } from 'lucide-react';

const NAV_LINKS = [
  { icon: MessageSquare, label: 'Chat', href: '/dashboard' },
  { icon: PenLine, label: 'Practice', href: '/practice' },
  { icon: BarChart3, label: 'Analyze', href: '/analyze' },
  { icon: Timer, label: 'Exam', href: '/exam' },
  { icon: ListChecks, label: 'Topics', href: '/topics' },
  { icon: TrendingUp, label: 'Progress', href: '/progress' },
  { icon: Settings, label: 'Settings', href: '/settings' },
];

export default function Sidebar({ userEmail }: { userEmail?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  return (
    <>
      {/* Desktop sidebar */}
      <div
        className="sidebar-desktop"
        style={{
          position: 'fixed', left: 0, top: 0, width: '240px', height: '100vh',
          background: '#0F172A', flexDirection: 'column', zIndex: 100,
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        {/* Logo */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid #1E293B', flexShrink: 0 }}>
          <a href="/dashboard" style={{ textDecoration: 'none' }}>
            <span className="ace-sidebar-logo"><GraduationCap size={23} aria-hidden="true" /> AceLevel</span>
            <div className="ace-sidebar-caption">YOUR REVISION WORKSPACE</div>
          </a>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
          {NAV_LINKS.map(link => {
            const isActive = pathname === link.href;
            return (
              <a
                key={link.href}
                href={link.href}
                className="sidebar-nav-link"
                aria-current={isActive ? 'page' : undefined}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  height: '44px', paddingLeft: '20px', paddingRight: '12px',
                  textDecoration: 'none',
                  color: isActive ? 'white' : '#94A3B8',
                  background: isActive ? '#1E293B' : 'transparent',
                  borderLeft: `3px solid ${isActive ? '#3B82F6' : 'transparent'}`,
                  fontSize: '14px', fontWeight: isActive ? '500' : '400',
                  transition: 'color 0.15s',
                }}
              >
                <link.icon size={18} strokeWidth={1.8} aria-hidden="true" />
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Bottom */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid #1E293B', flexShrink: 0 }}>
          {userEmail && (
            <p style={{
              fontSize: '11px', color: '#475569', marginBottom: '8px',
              wordBreak: 'break-all', lineHeight: '1.4',
            }}>
              {userEmail}
            </p>
          )}
          <button
            className="ace-signout"
            onClick={handleSignOut}
            style={{
              background: 'none', border: '1px solid #334155', borderRadius: '8px',
              padding: '7px 14px', fontSize: '13px', color: '#94A3B8',
              cursor: 'pointer', width: '100%', textAlign: 'left',
            }}
          >
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div
        className="mobile-nav"
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          background: '#0F172A', borderTop: '1px solid #1E293B',
          zIndex: 100, height: '56px', alignItems: 'center', justifyContent: 'space-around',
        }}
      >
        {NAV_LINKS.map(link => {
          const isActive = pathname === link.href;
          return (
            <a
              key={link.href}
              href={link.href}
              aria-current={isActive ? 'page' : undefined}
              aria-label={link.label}
              title={link.label}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                textDecoration: 'none',
                color: isActive ? '#3B82F6' : '#94A3B8',
                fontSize: '20px', width: '40px', height: '40px',
              }}
            >
              <link.icon size={20} strokeWidth={1.8} aria-hidden="true" />
              <span className="ace-mobile-label">{link.label}</span>
            </a>
          );
        })}
      </div>
    </>
  );
}
