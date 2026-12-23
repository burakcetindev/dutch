'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, LayoutDashboard, Layers, Moon, Sun, ArrowUpRight, Info } from 'lucide-react';
import { ThemeProvider, useTheme } from './ThemeProvider';
import { VocabularyProvider, useVocabulary } from './VocabularyProvider';

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { error, notice, reload, loading, pending } = useVocabulary();
  const links = [
    { href: '/', label: 'Overview', icon: LayoutDashboard },
    { href: '/vocabulary', label: 'Word library', icon: BookOpen },
    { href: '/practice', label: 'Practice', icon: Layers },
  ];
  return (
    <div className="app-shell">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-mark">
            nl<span>.</span>
          </span>
          <span>
            Dutch<span className="brand-subtitle">A little, every day.</span>
          </span>
        </Link>
        <div className="nav-caption">YOUR LEARNING SPACE</div>
        <nav aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`nav-link ${pathname === href ? 'active' : ''}`}
              aria-current={pathname === href ? 'page' : undefined}
            >
              <Icon size={19} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="eyebrow">KLEINE STAPPEN</span>
          <p>
            Small steps.
            <br />
            Lasting progress.
          </p>
          <span>Make room for a few new words.</span>
          <Link href="/practice">
            Let’s practice <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="sidebar-bottom">
          <Link href="/about" className="quiet-link">
            <Info size={16} /> About & sources
          </Link>
          <button className="quiet-link" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}{' '}
            {theme === 'dark' ? 'Light appearance' : 'Dark appearance'}
          </button>
          <span className="creator">Made by Burak Cetin</span>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span>Your Dutch, one word at a time.</span>
          <span className="connection">
            <span />
            Personal learning space
          </span>
        </header>
        <main id="content" className="content" tabIndex={-1}>
          {error && (
            <div role="alert" className="message error">
              <span>{error}</span>
              <button disabled={loading || pending.size > 0} onClick={() => void reload()}>
                Retry / refresh
              </button>
            </div>
          )}
          <div aria-live="polite" className={notice ? 'message success' : 'sr-only'}>
            {notice}
          </div>
          {children}
        </main>
        <footer className="page-footer">
          <span>Rustig aan. Je komt er wel.</span>
          <span>Take your time. You’ll get there.</span>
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
