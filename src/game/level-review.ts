import { isRegionId, type RegionId } from './region-ids';
import { isSnapshotKey, MAX_SNAPSHOTS, parseSnapshot, snapshotKey, type ReviewMapSnapshot } from './level-snapshot';
import type { MapBounds } from './minimap';

export const REVIEW_STORAGE_KEY = 'blockplay.level-review.v1';
export const MAX_REVIEW_BYTES = 2_000_000;
export type ReviewCollection = 'level' | 'asset';
export interface ReviewView { yaw: number; pitch: number; zoom: number; pan?: { x: number; y: number } }
export interface ReviewSurface { y: number; meshPath: number[]; view: ReviewView }
/** Orbit camera over a district: the point looked at (world metres), angles in radians and the distance to it. */
export interface ReviewSceneView { x: number; y: number; z: number; yaw: number; pitch: number; distance: number }
/** A district pin placed on the built 3D scene: world height of the surface, and the view it was placed from. */
export interface ReviewSpace { y: number; view: ReviewSceneView }
/** A drawn annotation on a district: a path people take, an area, or a line of sight between two places. */
export type ReviewShapeKind = 'route' | 'zone' | 'sightline';
/** What the drawing claims: how the level is now, something wrong with it, or a change put up for a decision. */
export type ReviewShapeTone = 'existing' | 'problem' | 'proposal';
export const REVIEW_SHAPE_KINDS: readonly ReviewShapeKind[] = ['route', 'zone', 'sightline'];
export const REVIEW_SHAPE_TONES: readonly ReviewShapeTone[] = ['existing', 'problem', 'proposal'];
export const MAX_SHAPE_POINTS = 48;
/** World metres. `y` is the height of the point; without it the point lies on the ground. */
export interface ReviewShapePoint { x: number; z: number; y?: number }
export interface ReviewShape { kind: ReviewShapeKind; tone: ReviewShapeTone; points: ReviewShapePoint[] }
export type ReviewVerdict = 'agree' | 'disagree' | 'rework';
export const REVIEW_VERDICTS: readonly ReviewVerdict[] = ['agree', 'disagree', 'rework'];
export interface ReviewAnchor { x: number; z: number; level: string; surface?: ReviewSurface; space?: ReviewSpace; shape?: ReviewShape }
export type ReviewAuthor = 'designer' | 'ai';
export type ReviewStatus = 'open' | 'resolved';
export type ReviewEvent = { id: string; at: string; author: ReviewAuthor; body: string; status?: ReviewStatus; verdict?: ReviewVerdict };
export interface ReviewThread {
  id: string;
  district?: RegionId;
  asset?: string;
  title: string;
  kind: 'discussion' | 'design-note';
  anchor: ReviewAnchor;
  mapRevision: string;
  events: ReviewEvent[];
}
/** `maps` holds the flat map of each version of a district that threads were written on, keyed by its fingerprint. */
export interface ReviewDocument { format: 'blockplay-level-review' | 'blockplay-asset-review'; version: 1; threads: ReviewThread[]; maps?: Record<string, ReviewMapSnapshot> }
export const emptyReview = (collection: ReviewCollection = 'level'): ReviewDocument => ({ format: collection === 'asset' ? 'blockplay-asset-review' : 'blockplay-level-review', version: 1, threads: [] });
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const string = (value: unknown, max: number): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const id = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
const author = (value: unknown): value is ReviewAuthor => value === 'designer' || value === 'ai';

/** Parse into fresh, whitelisted objects; an invalid file never partially imports. */
export function parseReview(raw: string): ReviewDocument {
  if (raw.length > MAX_REVIEW_BYTES || new TextEncoder().encode(raw).byteLength > MAX_REVIEW_BYTES) throw new Error('Review file is too large (2 MB maximum).');
  const data: unknown = JSON.parse(raw);
  if (!record(data) || !['blockplay-level-review', 'blockplay-asset-review'].includes(String(data.format)) || data.version !== 1 || !Array.isArray(data.threads) || data.threads.length > 500) throw new Error('Expected a version 1 Blockplay level review with at most 500 threads.');
  const assets = data.format === 'blockplay-asset-review';
  const threadIds = new Set<string>(), eventIds = new Set<string>();
  const threads = data.threads.map((t): ReviewThread => {
    if (!record(t) || !id(t.id) || threadIds.has(t.id) || !(assets ? t.district === undefined && typeof t.asset === 'string' && /^[a-z][a-z0-9-]{0,39}\/[a-z0-9-]{1,80}$/.test(t.asset) : isRegionId(t.district) && t.asset === undefined) || !string(t.title, 160) || !['discussion', 'design-note'].includes(String(t.kind)) || !string(t.mapRevision, 100) || !record(t.anchor) || typeof t.anchor.x !== 'number' || typeof t.anchor.z !== 'number' || !Number.isFinite(t.anchor.x) || !Number.isFinite(t.anchor.z) || Math.abs(t.anchor.x) > 100000 || Math.abs(t.anchor.z) > 100000 || !string(t.anchor.level, 100) || !Array.isArray(t.events) || !t.events.length || t.events.length > 500) throw new Error('Invalid or duplicate thread, anchor, or event list.');
    let surface: ReviewSurface | undefined;
    if (t.anchor.surface !== undefined) {
      const p = t.anchor.surface;
      if (!assets || !record(p) || typeof p.y !== 'number' || !Number.isFinite(p.y) || Math.abs(p.y) > 100000 || !Array.isArray(p.meshPath) || p.meshPath.length > 32 || !p.meshPath.every(i => Number.isInteger(i) && i >= 0 && i <= 100000) || !record(p.view) || !['yaw', 'pitch', 'zoom'].every(k => typeof p.view === 'object' && p.view !== null && typeof (p.view as Record<string, unknown>)[k] === 'number' && Number.isFinite((p.view as Record<string, number>)[k])) || Math.abs(Number(p.view.yaw)) > 1000 || Math.abs(Number(p.view.pitch)) > Math.PI / 2 || Number(p.view.zoom) < .4 || Number(p.view.zoom) > 8) throw new Error('Invalid model surface or saved view.');
      const pan = p.view.pan;
      if (pan !== undefined && (!record(pan) || !['x', 'y'].every(k => typeof pan[k] === 'number' && Number.isFinite(pan[k]) && Math.abs(Number(pan[k])) <= 10))) throw new Error('Invalid model camera pan.');
      surface = { y: p.y, meshPath: [...p.meshPath], view: { yaw: Number(p.view.yaw), pitch: Number(p.view.pitch), zoom: Number(p.view.zoom), ...(record(pan) ? { pan: { x: Number(pan.x), y: Number(pan.y) } } : {}) } };
    }
    let space: ReviewSpace | undefined;
    if (t.anchor.space !== undefined) {
      const p = t.anchor.space, v = record(p) ? p.view : undefined, finite = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= max;
      if (assets || !record(p) || !finite(p.y, 100000) || !record(v) || !finite(v.x, 100000) || !finite(v.y, 100000) || !finite(v.z, 100000) || !finite(v.yaw, 1000) || !finite(v.pitch, Math.PI / 2) || !finite(v.distance, 100000) || v.distance <= 0) throw new Error('Invalid 3D district position or saved view.');
      space = { y: p.y, view: { x: v.x, y: v.y, z: v.z, yaw: v.yaw, pitch: v.pitch, distance: v.distance } };
    }
    let shape: ReviewShape | undefined;
    if (t.anchor.shape !== undefined) {
      const p = t.anchor.shape, finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 100000;
      if (assets || !record(p) || !REVIEW_SHAPE_KINDS.includes(p.kind as ReviewShapeKind) || !REVIEW_SHAPE_TONES.includes(p.tone as ReviewShapeTone) || !Array.isArray(p.points) || p.points.length < (p.kind === 'zone' ? 3 : 2) || p.points.length > (p.kind === 'sightline' ? 2 : MAX_SHAPE_POINTS)
        || !p.points.every(q => record(q) && finite(q.x) && finite(q.z) && (q.y === undefined || finite(q.y)))) throw new Error('Invalid drawn route, area or sightline.');
      shape = { kind: p.kind as ReviewShapeKind, tone: p.tone as ReviewShapeTone, points: (p.points as ReviewShapePoint[]).map(q => ({ x: q.x, z: q.z, ...(q.y === undefined ? {} : { y: q.y }) })) };
    }
    if (assets && !surface && (t.anchor.x !== 0 || t.anchor.z !== 0)) throw new Error('Whole-model notes must use a zero anchor.');
    threadIds.add(t.id);
    const events = t.events.map((e): ReviewEvent => {
      if (!record(e) || !id(e.id) || eventIds.has(e.id) || !author(e.author) || !string(e.body, 8000) || typeof e.at !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(e.at) || !Number.isFinite(Date.parse(e.at)) || (e.status !== undefined && e.status !== 'open' && e.status !== 'resolved') || (e.verdict !== undefined && (assets || !REVIEW_VERDICTS.includes(e.verdict as ReviewVerdict)))) throw new Error('Invalid or duplicate comment. Comments need an author, UTC date and text.');
      eventIds.add(e.id);
      return { id: e.id, at: e.at, author: e.author, body: e.body, ...(e.status ? { status: e.status } : {}), ...(e.verdict ? { verdict: e.verdict as ReviewVerdict } : {}) };
    });
    return { id: t.id, ...(assets ? { asset: t.asset as string } : { district: t.district as RegionId }), title: t.title, kind: t.kind as ReviewThread['kind'], mapRevision: t.mapRevision, anchor: { x: t.anchor.x, z: t.anchor.z, level: t.anchor.level, ...(surface ? { surface } : {}), ...(space ? { space } : {}), ...(shape ? { shape } : {}) }, events: sortEvents(events) };
  });
  const maps: Record<string, ReviewMapSnapshot> = {};
  if (data.maps !== undefined) {
    if (assets || !record(data.maps) || Object.keys(data.maps).length > MAX_SNAPSHOTS) throw new Error('Invalid level snapshots in the review file.');
    for (const [key, value] of Object.entries(data.maps)) {
      const snapshot = parseSnapshot(value);
      if (!snapshot || !isSnapshotKey(key) || snapshotKey(snapshot) !== key) throw new Error('Invalid level snapshot in the review file.');
      maps[key] = snapshot;
    }
  }
  return { format: assets ? 'blockplay-asset-review' : 'blockplay-level-review', version: 1, threads, ...(Object.keys(maps).length ? { maps } : {}) };
}
export const sortEvents = (events: readonly ReviewEvent[]) => [...events].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
/** The designer's latest decision on a thread, if they have given one. */
export const threadVerdict = (thread: ReviewThread): ReviewVerdict | undefined => sortEvents(thread.events).reduce<ReviewVerdict | undefined>((verdict, event) => event.author === 'designer' && event.verdict ? event.verdict : verdict, undefined);
/** Length of a drawn route or sightline in metres, heights included; the perimeter of an area. */
export function shapeLength(shape: ReviewShape) {
  const points = shape.kind === 'zone' ? [...shape.points, shape.points[0]] : shape.points;
  let length = 0;
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z, (points[i].y ?? 0) - (points[i - 1].y ?? 0));
  return length;
}
/** Threads one author started in one sitting. Nothing stores this: it is read from when each thread began. */
export interface ReviewSession { id: string; author: ReviewAuthor; from: string; to: string; title: string; threads: ReviewThread[] }
const SESSION_GAP_MS = 12 * 3600_000;
/**
 * Groups threads into review sessions, oldest first: a thread joins its author's current session when it began
 * within twelve hours of that session's previous thread. A pass pushed in one go is one session; replies and
 * verdicts stay with the thread they answer.
 */
export function reviewSessions(threads: readonly ReviewThread[]): ReviewSession[] {
  const started = threads.map(thread => ({ thread, first: sortEvents(thread.events)[0] })).sort((a, b) => a.first.at.localeCompare(b.first.at));
  const sessions: ReviewSession[] = [], current = new Map<ReviewAuthor, ReviewSession>();
  for (const { thread, first } of started) {
    const open = current.get(first.author);
    if (open && Date.parse(first.at) - Date.parse(open.to) <= SESSION_GAP_MS) { open.threads.push(thread); open.to = first.at; continue; }
    const title = thread.title.replace(/^start here:\s*/i, '');
    const session: ReviewSession = { id: `${first.author}@${first.at}`, author: first.author, from: first.at, to: first.at, title: title[0].toUpperCase() + title.slice(1), threads: [thread] };
    sessions.push(session); current.set(first.author, session);
  }
  return sessions;
}
export const threadStatus = (thread: ReviewThread): ReviewStatus => sortEvents(thread.events).reduce<ReviewStatus>((status, event) => event.status ?? status, 'open');

/** Append-only union: repeat imports are harmless; edits to existing IDs are rejected. */
export function mergeReviews(...documents: ReviewDocument[]): ReviewDocument {
  const format = documents[0]?.format ?? 'blockplay-level-review';
  if (documents.some(d => d.format !== format)) throw new Error('Map and model reviews use separate collections. Import this file in the matching workspace.');
  const threads = new Map<string, ReviewThread>();
  for (const document of documents) for (const thread of parseReview(JSON.stringify(document)).threads) {
    const previous = threads.get(thread.id);
    if (!previous) { threads.set(thread.id, { ...thread, events: [...thread.events] }); continue; }
    const { events: oldEvents, ...oldHeader } = previous;
    const { events, ...header } = thread;
    if (JSON.stringify(oldHeader) !== JSON.stringify(header)) throw new Error(`Thread ${thread.id} has conflicting locations or titles. Preserve the original and create a new thread for a moved pin.`);
    const combined = new Map(oldEvents.map(event => [event.id, event]));
    for (const event of events) {
      const old = combined.get(event.id);
      if (old && JSON.stringify(old) !== JSON.stringify(event)) throw new Error(`Comment ${event.id} was edited. Add a reply with a new ID instead.`);
      combined.set(event.id, event);
    }
    threads.set(thread.id, { ...previous, events: sortEvents([...combined.values()]) });
  }
  // A snapshot is never edited, so the first copy of a key stands. Over the limit, the ones no thread points at go first.
  const maps = new Map<string, ReviewMapSnapshot>();
  for (const document of documents) for (const [key, snapshot] of Object.entries(document.maps ?? {})) if (!maps.has(key)) maps.set(key, snapshot);
  const all = [...threads.values()], used = (key: string, snapshot: ReviewMapSnapshot) => all.some(t => t.mapRevision === key || (t.district === snapshot.district && t.mapRevision === snapshot.schematic));
  const kept = [...maps].sort((a, b) => Number(used(...b)) - Number(used(...a)) || b[1].seen.localeCompare(a[1].seen)).slice(0, MAX_SNAPSHOTS);
  // Threads matter more than old maps: if the board is nearly full, the least useful snapshots give way.
  const pack = () => JSON.stringify({ format, version: 1, threads: all, ...(kept.length ? { maps: Object.fromEntries(kept) } : {}) });
  let packed = pack();
  while (kept.length && packed.length > MAX_REVIEW_BYTES * .9) { kept.pop(); packed = pack(); }
  return parseReview(packed);
}
/** The snapshot a thread was written on, if the board kept one. A thread from before snapshots carries the older
 * fingerprint, and takes the earliest snapshot of its district that was taken while that fingerprint still held. */
export function threadSnapshot(thread: ReviewThread, maps: ReviewDocument['maps']): { key: string; snapshot: ReviewMapSnapshot } | undefined {
  if (!maps || !thread.district) return undefined;
  if (maps[thread.mapRevision]) return { key: thread.mapRevision, snapshot: maps[thread.mapRevision] };
  let best: { key: string; snapshot: ReviewMapSnapshot } | undefined;
  for (const [key, snapshot] of Object.entries(maps)) if (snapshot.district === thread.district && snapshot.schematic === thread.mapRevision && (!best || snapshot.seen < best.snapshot.seen)) best = { key, snapshot };
  return best;
}

/** The older fingerprint: the schematic only, not the buildings. Threads from before level snapshots carry it; see level-snapshot.ts for the one that covers what the map draws. */
export function mapRevision(map: { bounds: MapBounds; mapRoads: unknown; decor: unknown; stamps: unknown }) {
  const source = JSON.stringify([map.bounds, map.mapRoads, map.decor, map.stamps]);
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
  return `schematic-${(hash >>> 0).toString(16)}`;
}
export function reviewPoint(x: number, z: number, bounds: MapBounds) {
  return { x: Math.round(Math.max(bounds.minX, Math.min(bounds.maxX, x)) * 10) / 10, z: Math.round(Math.max(bounds.minZ, Math.min(bounds.maxZ, z)) * 10) / 10 };
}
export function reviewBrief(document: ReviewDocument, target: string) {
  return [`Design review: ${target}`, 'Please reply by thread ID. Explain intent, tradeoffs and how to verify each proposal. Add events; preserve existing IDs and coordinates. Resolve only after the designer reviews the change.', ...document.threads.filter(t => (t.asset ?? t.district) === target).map(t => `\n[${t.id}] ${t.title} (${threadStatus(t)})\n${t.kind} · x=${t.anchor.x}, z=${t.anchor.z}${t.anchor.surface ? ` · y=${t.anchor.surface.y} · mesh path ${t.anchor.surface.meshPath.join("/")} · view ${JSON.stringify(t.anchor.surface.view)}` : ""}${t.anchor.space ? ` · y=${t.anchor.space.y} (placed on the 3D scene) · view ${JSON.stringify(t.anchor.space.view)}` : ""}${t.anchor.shape ? ` · ${t.anchor.shape.tone} ${t.anchor.shape.kind} through ${t.anchor.shape.points.map(p => `(${p.x}, ${p.z}${p.y === undefined ? '' : `, y=${p.y}`})`).join(' ')}` : ""} · ${t.anchor.level} · ${t.mapRevision}\n${sortEvents(t.events).map(e => `${e.author === 'ai' ? 'AI developer' : 'Designer'} · ${e.at}${e.status ? ` · ${e.status}` : ''}${e.verdict ? ` · verdict: ${e.verdict}` : ''}\n${e.body}`).join('\n\n')}`)].join('\n');
}

/**
 * How a thread is marked on the map: a drawing of one of three tones, a pin, or nothing. A thread about the whole
 * district or about a plan sheet carries a placeholder anchor, and a pin drawn there would only stack on its
 * neighbours and suggest a place nobody meant.
 */
export type ReviewMark = ReviewShapeTone | 'pin' | 'general';
export const threadMark = (thread: ReviewThread): ReviewMark =>
  thread.anchor.shape ? thread.anchor.shape.tone : !thread.asset && !thread.anchor.space && /^(whole district|plan view)\b/i.test(thread.anchor.level) ? 'general' : 'pin';
