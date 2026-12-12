'use client';
import { useEffect } from 'react';

// Starts the app in the browser once the page has loaded.
export default function ScorecardApp() {
  useEffect(() => {
    import('../lib/scorecard').then((m) => m.start());
  }, []);
  return null;
}
