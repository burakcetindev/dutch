'use client';
import { ViewTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  LayoutDashboard,
  Gamepad2,
  Moon,
  Sun,
  Boxes,
  ChartNoAxesCombined,
  Settings2,
  Flame,
  Sparkles,
} from 'lucide-react';
import { ThemeProvider, useTheme } from './ThemeProvider';
import { VocabularyProvider, useVocabulary } from './VocabularyProvider';
import { XPBar } from '@/src/features/learning/XPBar';
const links = [
  { href: '/', label: 'Adventure', icon: LayoutDashboard },
  { href: '/practice', label: 'Play & learn', icon: Gamepad2 },
  { href: '/vocabulary', label: 'Word library', icon: BookOpen },
  { href: '/packs', label: 'Discover', icon: Boxes },
  { href: '/progress', label: 'Your progress', icon: ChartNoAxesCombined },
  { href: '/settings', label: 'Settings', icon: Settings2 },
];
function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { overview, error, notice, reload, loading, pending } = useVocabulary();
  return (
    <div className="app-shell">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <Sparkles size={25} />
          </span>
          <span>
            Woord<span className="brand-subtitle">YOUR DUTCH ADVENTURE</span>
          </span>
        </Link>
        <span className="nav-caption">A LITTLE PLAY. A LOT OF PROGRESS.</span>
        <nav aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`nav-link ${pathname === href ? 'active' : ''}`}
              aria-current={pathname === href ? 'page' : undefined}
            >
              <Icon size={19} />
              <span>{label}</span>
              {href === '/practice' && !!overview?.collection.due && (
                <span className="nav-count">{overview.collection.due}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-level">{overview && <XPBar game={overview.game} />}</div>
        <div className="sidebar-bottom">
          <Link href="/about" className="quiet-link">
            About & vocabulary sources
          </Link>
          <button className="quiet-link" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span>{theme === 'dark' ? 'Light appearance' : 'Dark appearance'}</span>
          </button>
          <span className="local-label">
            <span />
            Saved on your computer
          </span>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span className="topbar-greeting">
            Small steps. <strong>Big word energy.</strong>
          </span>
          <div className="topbar-pills">
            <Link href="/progress" className="streak-pill">
              <Flame size={16} />
              {overview?.game.streak || 0}
              <span>day streak</span>
            </Link>
            {overview && (
              <div className="header-xp">
                <XPBar game={overview.game} compact />
              </div>
            )}
            <button
              className="mobile-theme icon-button"
              aria-label="Toggle appearance"
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
        <main id="content" className="content" tabIndex={-1}>
          {error && (
            <div role="alert" className="message error">
              <span>{error}</span>
              <button disabled={loading || pending.size > 0} onClick={reload}>
                Retry / refresh
              </button>
            </div>
          )}
          <div aria-live="polite" className={notice ? 'toast-message' : 'sr-only'}>
            {notice && <Sparkles size={17} />}
            <span>{notice}</span>
          </div>
          <ViewTransition name="page-content" share="page-swap" default="none">
            <div key={pathname} className="page-route">
              {children}
            </div>
          </ViewTransition>
        </main>
        <footer className="page-footer">
          <span>Rustig aan. Je komt er wel.</span>
          <span>A little more Dutch, every day.</span>
        </footer>
      </div>
    </div>
  );
}
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <VocabularyProvider>
        <Shell>{children}</Shell>
      </VocabularyProvider>
    </ThemeProvider>
  );
}
