'use client';
import { useMemo } from 'react';
import { ComposableMap, Geographies, Geography, Marker, Graticule } from 'react-simple-maps';
import { useStore } from '@/store/useStore';

const GEO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

// Preset atmospheric locations — famous motorcycle spots worldwide
const PRESET_PINGS = [
  { name: 'Sturgis, SD',        lon: -103.51, lat: 44.41, dim: false },
  { name: 'Daytona, FL',        lon: -81.02,  lat: 29.21, dim: false },
  { name: 'Laguna Seca, CA',    lon: -121.75, lat: 36.58, dim: false },
  { name: 'Austin, TX',         lon: -97.74,  lat: 30.27, dim: false },
  { name: 'Road Atlanta, GA',   lon: -83.81,  lat: 34.23, dim: false },
  { name: 'Las Vegas, NV',      lon: -115.14, lat: 36.17, dim: false },
  { name: 'Isle of Man',        lon: -4.48,   lat: 54.23, dim: true  },
  { name: 'Nürburgring, DE',    lon: 6.94,    lat: 50.33, dim: true  },
  { name: 'Dubai, UAE',         lon: 55.30,   lat: 25.20, dim: true  },
  { name: 'Tokyo, JP',          lon: 139.69,  lat: 35.69, dim: true  },
  { name: 'Melbourne, AU',      lon: 144.96,  lat: -37.81,dim: true  },
  { name: 'São Paulo, BR',      lon: -46.63,  lat: -23.55,dim: true  },
];

interface Ping {
  lon: number;
  lat: number;
  label: string;
  dim: boolean;
  delay: number;
}

function PingMarker({ lon, lat, dim, delay }: { lon: number; lat: number; dim: boolean; delay: number }) {
  const color = dim ? '#c2410c' : '#f97316';
  const ringColor = dim ? '#c2410c' : '#fb923c';
  const style = (extra?: React.CSSProperties): React.CSSProperties => ({
    animationDelay: `${delay}s`,
    ...extra,
  });

  return (
    <Marker coordinates={[lon, lat]}>
      <circle
        className="ping-ring-1"
        r={4}
        fill="none"
        stroke={ringColor}
        strokeWidth={1.2}
        style={style()}
      />
      <circle
        className="ping-ring-2"
        r={4}
        fill="none"
        stroke={ringColor}
        strokeWidth={0.7}
        style={style({ opacity: 0.5 })}
      />
      <circle
        className="ping-dot"
        r={2.5}
        fill={color}
        style={style({ filter: `drop-shadow(0 0 3px ${color})` })}
      />
    </Marker>
  );
}

export function HeroMap() {
  const { dragyRuns, bikeSetup } = useStore();

  const pings: Ping[] = useMemo(() => {
    const userPings: Ping[] = dragyRuns
      .filter((r) => r.lat != null && r.lon != null)
      .map((r, i) => ({
        lon: r.lon!,
        lat: r.lat!,
        label: r.location || r.zipCode,
        dim: false,
        delay: (i * 0.4) % 3,
      }));

    const presetPings: Ping[] = PRESET_PINGS.map((p, i) => ({
      lon: p.lon,
      lat: p.lat,
      label: p.name,
      dim: p.dim,
      delay: (i * 0.31) % 3,
    }));

    // Merge, deduplicate by proximity
    return [...presetPings, ...userPings];
  }, [dragyRuns]);

  const totalRuns = dragyRuns.length;
  const bestSixtyToThirty = dragyRuns
    .map((r) => r.results.sixtyTo130)
    .filter((v): v is number => v != null)
    .sort((a, b) => a - b)[0];

  return (
    <section
      id="hero"
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        background: '#020d0d',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Map fills the entire hero */}
      <div style={{ position: 'absolute', inset: 0, opacity: 0.85 }}>
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: 145, center: [-20, 20] }}
          style={{ width: '100%', height: '100%' }}
        >
          {/* Subtle lat/lon grid */}
          <Graticule stroke="#071c1c" strokeWidth={0.4} />

          <Geographies geography={GEO_URL}>
            {({ geographies }: { geographies: { rsmKey: string }[] }) =>
              geographies.map((geo) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  style={{
                    default: { fill: '#0a1f1a', stroke: '#0e3530', strokeWidth: 0.5, outline: 'none' },
                    hover:   { fill: '#0a1f1a', outline: 'none' },
                    pressed: { fill: '#0a1f1a', outline: 'none' },
                  }}
                />
              ))
            }
          </Geographies>

          {pings.map((p, i) => (
            <PingMarker key={i} lon={p.lon} lat={p.lat} dim={p.dim} delay={p.delay} />
          ))}
        </ComposableMap>
      </div>

      {/* Top vignette */}
      <div
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, height: '30%',
          background: 'linear-gradient(to bottom, #020d0d 0%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />
      {/* Bottom vignette */}
      <div
        style={{
          position: 'absolute',
          bottom: 0, left: 0, right: 0, height: '35%',
          background: 'linear-gradient(to top, #080808 0%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />
      {/* Side vignettes */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at center, transparent 40%, #020d0d 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Content overlay */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '5rem 1.5rem 2rem',
          textAlign: 'center',
        }}
      >
        {/* Eyebrow */}
        <div
          className="hero-fade"
          style={{
            fontSize: '0.65rem',
            letterSpacing: '0.3em',
            color: 'var(--accent)',
            fontWeight: 700,
            textTransform: 'uppercase',
            marginBottom: '1rem',
          }}
        >
          Motorcycle Performance Predictor
        </div>

        {/* Title */}
        <h1
          className="hero-fade-1"
          style={{
            fontSize: 'clamp(2.5rem, 8vw, 5.5rem)',
            fontWeight: 900,
            letterSpacing: '-0.02em',
            lineHeight: 1,
            color: '#fff',
            marginBottom: '1rem',
            textShadow: '0 0 60px rgba(249,115,22,0.25)',
          }}
        >
          ROLL RACE
          <br />
          <span style={{ color: 'var(--accent)' }}>TOOL</span>
        </h1>

        {/* Tagline */}
        <p
          className="hero-fade-2"
          style={{
            fontSize: 'clamp(0.85rem, 2vw, 1.1rem)',
            color: '#6b7280',
            maxWidth: '38ch',
            lineHeight: 1.6,
            marginBottom: '2.5rem',
          }}
        >
          Gearing calculators, physics-based race predictions,
          and real-world calibration from your Dragy data.
        </p>

        {/* Stats row */}
        <div
          className="hero-fade-2"
          style={{
            display: 'flex',
            gap: '2rem',
            marginBottom: '2.5rem',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <Stat value={PRESET_PINGS.length + totalRuns} label="Locations Active" />
          <Stat value={totalRuns} label={totalRuns === 1 ? 'Run Logged' : 'Runs Logged'} />
          {bestSixtyToThirty != null ? (
            <Stat value={`${bestSixtyToThirty.toFixed(3)}s`} label="Best 60–130" />
          ) : (
            <Stat value={`${bikeSetup.hp} hp`} label={`${bikeSetup.year} ${bikeSetup.make}`} />
          )}
        </div>

        {/* CTA */}
        <a
          className="hero-fade-3"
          href="#bike"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'var(--accent)',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.875rem',
            letterSpacing: '0.05em',
            padding: '0.75rem 1.75rem',
            borderRadius: '0.5rem',
            textDecoration: 'none',
            transition: 'background 0.15s',
          }}
        >
          Build Your Bike
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </a>
      </div>

      {/* Scroll cue */}
      <div
        style={{
          position: 'absolute',
          bottom: '1.5rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          color: '#374151',
          fontSize: '0.65rem',
          letterSpacing: '0.15em',
          textTransform: 'uppercase',
        }}
      >
        Scroll to explore
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          fontSize: 'clamp(1.4rem, 3vw, 2rem)',
          fontWeight: 800,
          color: '#fff',
          fontVariantNumeric: 'tabular-nums',
          lineHeight: 1,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: '0.65rem', color: '#4b5563', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: '0.25rem' }}>
        {label}
      </div>
    </div>
  );
}
