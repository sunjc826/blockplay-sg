import { useEffect, useState } from 'react';

/** Which build is on screen: the first thing to settle when a change does not seem to have arrived. */
export interface BuildStamp { label: string; detail: string }

export function describeBuild(stamp: { sha?: unknown; depth?: unknown; builtAt?: unknown; dirty?: unknown }, now = Date.now()): BuildStamp | null {
  if (typeof stamp.sha !== 'string' || !stamp.sha) return null;
  const sha = stamp.sha.slice(0, 7), built = typeof stamp.builtAt === 'string' ? Date.parse(stamp.builtAt) : NaN;
  const minutes = Math.max(0, Math.round((now - built) / 60000));
  const age = Number.isNaN(built) ? '' : minutes < 1 ? 'just now' : minutes < 60 ? `${minutes} min ago` : minutes < 1440 ? `${Math.round(minutes / 60)} h ago` : `${Math.round(minutes / 1440)} d ago`;
  return {
    label: `${sha}${stamp.dirty === true ? '*' : ''}${age ? ` · ${age}` : ''}`,
    detail: `Build ${sha}${stamp.dirty === true ? ', with uncommitted changes' : ''}${typeof stamp.depth === 'number' ? `, number ${stamp.depth}` : ''}${Number.isNaN(built) ? '' : `, built ${new Date(built).toLocaleString()}`}`,
  };
}

const LOCAL: BuildStamp = { label: 'local build', detail: 'A local build with no deploy stamp.' };

export function useBuildStamp(): BuildStamp {
  const [stamp, setStamp] = useState<BuildStamp>(import.meta.env.DEV ? { label: 'dev server', detail: 'Served by the dev server from the working tree.' } : LOCAL);
  useEffect(() => {
    if (import.meta.env.DEV) return;
    let live = true;
    fetch(`${import.meta.env.BASE_URL}deploy.json`, { cache: 'no-store' }).then(response => response.json()).then(data => { const next = describeBuild(data); if (live && next) setStamp(next); }).catch(() => { /* No stamp: the local label stands. */ });
    return () => { live = false; };
  }, []);
  return stamp;
}
