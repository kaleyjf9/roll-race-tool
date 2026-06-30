'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Navigation } from './Navigation';
import { BikeSetup } from './BikeSetup';
import { GearingSetup } from './GearingSetup';
import { TireSetup } from './TireSetup';
import { RaceConditions } from './RaceConditions';
import { DragyInput } from './DragyInput';
import { PredictionOutput } from './PredictionOutput';

// Dynamically import the map so it doesn't SSR (uses browser APIs)
const HeroMap = dynamic(() => import('./HeroMap').then((m) => m.HeroMap), { ssr: false });

const SECTIONS = ['hero', 'bike', 'gearing', 'tires', 'conditions', 'dragy', 'predictions'];

function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <h2
        style={{
          fontSize: 'clamp(1.1rem, 3vw, 1.5rem)',
          fontWeight: 800,
          letterSpacing: '-0.01em',
          color: '#fff',
          lineHeight: 1.1,
        }}
      >
        {title}
      </h2>
      {sub && (
        <p style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.25rem' }}>{sub}</p>
      )}
      <div
        style={{
          marginTop: '0.6rem',
          height: '1px',
          background: 'linear-gradient(to right, var(--accent), transparent)',
          maxWidth: '12rem',
        }}
      />
    </div>
  );
}

export function DashboardClient() {
  const [activeSection, setActiveSection] = useState('hero');
  const [atTop, setAtTop] = useState(true);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
            setAtTop(entry.target.id === 'hero');
          }
        });
      },
      { threshold: 0.35 }
    );

    SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observerRef.current?.observe(el);
    });

    return () => observerRef.current?.disconnect();
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navigation activeSection={activeSection} atTop={atTop} />

      {/* Hero — full screen atmospheric map */}
      <div id="hero">
        <HeroMap />
      </div>

      {/* Content sections */}
      <div style={{ background: 'var(--bg)' }}>

        <section id="bike" className="section-anchor" style={{ padding: '5rem 1rem 4rem', maxWidth: '52rem', margin: '0 auto' }}>
          <SectionHeader
            title="Bike Setup"
            sub="Enter your bike's specs — this is the foundation for every prediction."
          />
          <BikeSetup />
        </section>

        <div style={{ height: '1px', background: 'var(--border)', margin: '0 1rem' }} />

        <section id="gearing" className="section-anchor" style={{ padding: '5rem 1rem 4rem', maxWidth: '52rem', margin: '0 auto' }}>
          <SectionHeader
            title="Gearing"
            sub="Primary drive, sprockets, gear ratios, and tire size — drives the speed-per-gear chart."
          />
          <GearingSetup />
        </section>

        <div style={{ height: '1px', background: 'var(--border)', margin: '0 1rem' }} />

        <section id="tires" className="section-anchor" style={{ padding: '5rem 1rem 4rem', maxWidth: '52rem', margin: '0 auto' }}>
          <SectionHeader
            title="Tire Setup"
            sub="Tire type, PSI, and temperature affect traction score and wheelspin risk."
          />
          <TireSetup />
        </section>

        <div style={{ height: '1px', background: 'var(--border)', margin: '0 1rem' }} />

        <section id="conditions" className="section-anchor" style={{ padding: '5rem 1rem 4rem', maxWidth: '52rem', margin: '0 auto' }}>
          <SectionHeader
            title="Race Conditions"
            sub="ZIP code auto-fills weather. Density altitude and surface condition affect predictions."
          />
          <RaceConditions />
        </section>

        <div style={{ height: '1px', background: 'var(--border)', margin: '0 1rem' }} />

        <section id="dragy" className="section-anchor" style={{ padding: '5rem 1rem 4rem', maxWidth: '52rem', margin: '0 auto' }}>
          <SectionHeader
            title="Dragy / Real-World Data"
            sub="Log your actual times. The app compares them to predictions and builds a calibration factor."
          />
          <DragyInput />
        </section>

        <div style={{ height: '1px', background: 'var(--border)', margin: '0 1rem' }} />

        <section id="predictions" className="section-anchor" style={{ padding: '5rem 1rem 4rem', maxWidth: '52rem', margin: '0 auto' }}>
          <SectionHeader
            title="Race Predictions"
            sub="Physics-based estimates for roll races and standing runs. Toggle Calibrated once you have Dragy data."
          />
          <PredictionOutput />
        </section>

      </div>

      <footer
        style={{
          padding: '2rem 1rem',
          textAlign: 'center',
          fontSize: '0.72rem',
          color: 'var(--muted)',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
        }}
      >
        Roll Race Tool &mdash; Physics predictions are estimates. Calibrate with Dragy data for accuracy.
      </footer>
    </div>
  );
}
