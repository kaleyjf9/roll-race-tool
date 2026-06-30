'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const SECTIONS = [
  { id: 'bike',        label: 'Bike' },
  { id: 'gearing',    label: 'Gearing' },
  { id: 'tires',      label: 'Tires' },
  { id: 'conditions', label: 'Conditions' },
  { id: 'dragy',      label: 'Dragy' },
  { id: 'predictions',label: 'Predictions' },
];

interface Props {
  activeSection?: string;
  atTop?: boolean;
}

export function Navigation({ activeSection, atTop = false }: Props) {
  const path = usePathname();
  const isDashboard = path === '/';

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        width: '100%',
        background: atTop ? 'rgba(2,13,13,0.6)' : 'rgba(8,8,8,0.96)',
        backdropFilter: 'blur(12px)',
        borderBottom: atTop ? '1px solid transparent' : '1px solid var(--border)',
        transition: 'background 0.3s, border-color 0.3s',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 1rem' }}>
        {/* Logo */}
        <button
          onClick={() => isDashboard && document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth' })}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          <span style={{ fontSize: '1.1rem', fontWeight: 900, letterSpacing: '-0.02em', color: 'var(--accent)' }}>
            ROLL RACE
          </span>
          <span style={{ fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.2em', color: 'var(--muted)' }}>
            TOOL
          </span>
        </button>

        {/* Nav */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.125rem' }}>
          {isDashboard ? (
            <>
              {SECTIONS.map((s) => {
                const isActive = activeSection === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => scrollTo(s.id)}
                    style={{
                      background: isActive ? 'var(--surface2)' : 'transparent',
                      border: isActive ? '1px solid var(--border)' : '1px solid transparent',
                      borderRadius: '0.375rem',
                      color: isActive ? 'var(--accent)' : 'var(--muted)',
                      cursor: 'pointer',
                      fontSize: '0.78rem',
                      fontWeight: 500,
                      padding: '0.3rem 0.65rem',
                      transition: 'color 0.15s, background 0.15s',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {s.label}
                  </button>
                );
              })}
              <Link
                href="/dragy"
                style={{
                  borderRadius: '0.375rem',
                  color: 'var(--muted)',
                  fontSize: '0.78rem',
                  fontWeight: 500,
                  padding: '0.3rem 0.65rem',
                  textDecoration: 'none',
                  border: '1px solid transparent',
                }}
              >
                History
              </Link>
            </>
          ) : (
            <Link
              href="/"
              style={{
                color: 'var(--accent)',
                fontSize: '0.78rem',
                fontWeight: 600,
                textDecoration: 'none',
                padding: '0.3rem 0.65rem',
              }}
            >
              ← Dashboard
            </Link>
          )}
        </nav>
      </div>

      {/* Active section indicator bar */}
      {isDashboard && activeSection && activeSection !== 'hero' && (
        <div style={{ height: '2px', background: 'var(--border)', position: 'relative' }}>
          {(() => {
            const idx = SECTIONS.findIndex((s) => s.id === activeSection);
            const pct = idx >= 0 ? (idx / (SECTIONS.length - 1)) * 100 : 0;
            return (
              <div
                style={{
                  position: 'absolute',
                  left: `${pct}%`,
                  width: `${100 / SECTIONS.length}%`,
                  height: '100%',
                  background: 'var(--accent)',
                  transition: 'left 0.3s',
                  borderRadius: '1px',
                }}
              />
            );
          })()}
        </div>
      )}
    </header>
  );
}
