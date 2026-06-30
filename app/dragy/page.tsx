'use client';
import { Navigation } from '@/components/Navigation';
import { DragyHistory } from '@/components/DragyHistory';

export default function DragyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 px-4 py-5 max-w-4xl mx-auto w-full">
        <div className="mb-4">
          <h1 className="text-lg font-bold" style={{ color: 'var(--text)' }}>Dragy Run History</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            All saved runs · Set a baseline to calibrate your predictions
          </p>
        </div>
        <DragyHistory />
      </main>
      <footer className="py-4 text-center text-xs" style={{ color: 'var(--muted)', borderTop: '1px solid var(--border)' }}>
        Roll Race Tool &mdash; Physics predictions are estimates. Calibrate with Dragy data for accuracy.
      </footer>
    </div>
  );
}
