/**
 * A small virtual file system for the console: paths, nodes and the errors a
 * shell would give. It knows nothing of the game; `console-files.ts` builds the
 * tree whose files read and write game state.
 *
 * A directory's entries are computed each time it is listed, so a tree built
 * once always shows the game as it is now.
 */
import type { ConsoleContext } from './game-console';

const MESSAGES = {
  ENOENT: 'No such file or directory', EACCES: 'Permission denied', EISDIR: 'Is a directory', ENOTDIR: 'Not a directory',
  EPERM: 'Operation not permitted', EEXIST: 'File exists', ENOSPC: 'No space left on device', EINVAL: 'Invalid argument',
  ENOTEMPTY: 'Directory not empty', EBUSY: 'Device or resource busy',
} as const;
export type FsCode = keyof typeof MESSAGES;
/** `detail` says why, where the bare errno would leave someone guessing. */
export class FsError extends Error {
  constructor(public code: FsCode, public path = '', public detail = '') {
    super(`${path ? `${path}: ` : ''}${MESSAGES[code]}${detail ? ` (${detail})` : ''}`);
  }
}

export interface FsFile {
  kind: 'file';
  read(): string;
  /** Present on a file that can be closed to its reader, and true while it is: `ls -l` shows `----`. */
  locked?(): boolean;
  /** Absent on a read-only file. Throws an FsError to refuse a value. */
  write?(text: string, context: ConsoleContext): void;
  /** Present on a file that can be run by typing its path. */
  exec?(args: string[], context: ConsoleContext): void | Promise<void>;
}
export interface FsDir {
  kind: 'dir';
  entries(): Record<string, FsNode>;
  /** Absent where nothing can be made. */
  create?(name: string, kind: 'file' | 'dir'): FsNode;
  /** Absent where nothing can be removed. Throws an FsError to refuse. */
  remove?(name: string, context: ConsoleContext): void;
  /** One thing rather than a tree of files, so `rm` takes it without `-r`. */
  single?: boolean;
  /** Present where the directory is real storage with a size, for `df`. */
  usage?(): { used: number; limit: number };
}
export type FsNode = FsFile | FsDir;

export const file = (read: () => string, rest: Omit<FsFile, 'kind' | 'read'> = {}): FsFile => ({ kind: 'file', read, ...rest });
export const dir = (entries: () => Record<string, FsNode>, rest: Omit<FsDir, 'kind' | 'entries'> = {}): FsDir => ({ kind: 'dir', entries, ...rest });
/** A directory whose entries never change. */
export const fixedDir = (entries: Record<string, FsNode>) => dir(() => entries);

export const HOME = '/home';
/** An absolute path with `.`, `..`, `~` and doubled slashes worked out. */
export function normalizePath(path: string, cwd = '/'): string {
  const from = path === '~' || path.startsWith('~/') ? `${HOME}${path.slice(1)}` : path.startsWith('/') ? path : `${cwd}/${path}`;
  const parts: string[] = [];
  for (const part of from.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') parts.pop(); else parts.push(part);
  }
  return `/${parts.join('/')}`;
}
export const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1);
export const parentPath = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/';
/** `/home/a` as `~/a`, for the prompt. */
export const tildePath = (path: string) => path === HOME ? '~' : path.startsWith(`${HOME}/`) ? `~${path.slice(HOME.length)}` : path;

/** The node at a normalized path, or null when nothing is there. */
export function lookup(root: FsDir, path: string): FsNode | null {
  let node: FsNode = root;
  for (const part of path.split('/').filter(Boolean)) {
    if (node.kind !== 'dir') throw new FsError('ENOTDIR', path);
    const entries = node.entries();
    if (!Object.hasOwn(entries, part)) return null;
    node = entries[part];
  }
  return node;
}
export function resolveNode(root: FsDir, path: string): FsNode {
  const node = lookup(root, path);
  if (!node) throw new FsError('ENOENT', path);
  return node;
}
export function resolveDir(root: FsDir, path: string): FsDir {
  const node = resolveNode(root, path);
  if (node.kind !== 'dir') throw new FsError('ENOTDIR', path);
  return node;
}
export function resolveFile(root: FsDir, path: string): FsFile {
  const node = resolveNode(root, path);
  if (node.kind !== 'file') throw new FsError('EISDIR', path);
  return node;
}

/** Writes a file, making it first where its directory allows. */
export function writeFile(root: FsDir, path: string, text: string, append: boolean, context: ConsoleContext) {
  let node = lookup(root, path), made: FsDir | undefined;
  if (!node) {
    const parent = resolveDir(root, parentPath(path));
    if (!parent.create) throw new FsError('EACCES', path);
    node = parent.create(baseName(path), 'file'); made = parent;
  }
  if (node.kind !== 'file') throw new FsError('EISDIR', path);
  if (!node.write) throw new FsError('EACCES', path);
  const before = append ? node.read() : '';
  try { node.write(before ? `${before.replace(/\n$/, '')}\n${text}` : text, context); }
  // A file made for a write that was then refused is not left behind empty.
  catch (error) { try { made?.remove?.(baseName(path), context); } catch { /* The refusal is what matters. */ } throw error; }
}

/** A `*` and `?` pattern for one name, as a test. */
export function globMatcher(pattern: string): (name: string) => boolean {
  const source = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]');
  const test = new RegExp(`^${source}$`);
  return name => test.test(name);
}
/** The paths a pattern picks out, spelled the way it was: `actors/*` stays relative. None when nothing matches. */
export function globPaths(root: FsDir, pattern: string, cwd: string): string[] {
  const parts = pattern.split('/'), rooted = parts[0] === '';
  const exists = (path: string) => { try { return lookup(root, normalizePath(path, cwd)); } catch { return null; } };
  let found = [''];
  parts.forEach((part, index) => {
    if (rooted && !index) return;
    const join = (prefix: string, name: string) => index ? `${prefix}/${name}` : name;
    if (!/[*?]/.test(part)) { found = found.map(prefix => join(prefix, part)); return; }
    const matches = globMatcher(part);
    found = found.flatMap(prefix => {
      const node = exists(prefix || (rooted ? '/' : '.'));
      return node?.kind === 'dir' ? Object.keys(node.entries()).filter(matches).sort().map(name => join(prefix, name)) : [];
    });
  });
  return found.filter(path => exists(path));
}

/** `drwx`, `-rw-`, `-r-x`: what `ls -l` shows. */
export const modeOf = (node: FsNode) => node.kind === 'dir' ? `dr${node.create || node.remove ? 'w' : '-'}x` : node.locked?.() ? '----' : `-r${node.write ? 'w' : '-'}${node.exec ? 'x' : '-'}`;
/** A name as `ls` shows it: `dir/`, `runnable*`. */
export const decorate = (name: string, node: FsNode) => node.kind === 'dir' ? `${name}/` : node.exec ? `${name}*` : name;

// ── A directory people can write in, kept in localStorage ────────────────

type Stored = string | { [name: string]: Stored };
const VALID_NAME = /^[^\s/"';>]{1,48}$/;

/**
 * A real, writable directory tree saved under one localStorage key. `seed`
 * is what a first visit finds in it. `run` is how a file `runnable` here is executed.
 */
export function storedDir(key: string, limit: number, seed: () => Record<string, string>, runnable: (name: string) => boolean, run: (text: string, args: string[], context: ConsoleContext) => void | Promise<void>): FsDir {
  let cache: { [name: string]: Stored } | undefined;
  const load = () => {
    if (cache) return cache;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      cache = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved as { [name: string]: Stored } : undefined;
    } catch { cache = undefined; }
    return cache ??= { ...seed() };
  };
  const save = (path: string, change: () => void, undo: () => void) => {
    change();
    const text = JSON.stringify(cache);
    if (text.length > limit) { undo(); throw new FsError('ENOSPC', path, `this directory holds ${Math.round(limit / 1024)} KB`); }
    try { localStorage.setItem(key, text); } catch { /* It still lasts for this visit. */ }
  };
  const view = (tree: { [name: string]: Stored }, path: string): FsDir => dir(() => Object.fromEntries(Object.keys(tree).sort().map(name => {
    const at = `${path}/${name}`, value = tree[name];
    if (typeof value !== 'string') return [name, view(value, at)];
    return [name, file(() => tree[name] as string, {
      write(text) { const before = tree[name]; save(at, () => { tree[name] = text; }, () => { tree[name] = before; }); },
      ...(runnable(name) ? { exec: (args: string[], context: ConsoleContext) => run(tree[name] as string, args, context) } : {}),
    })];
  })), {
    create(name, kind) {
      const at = `${path}/${name}`;
      if (!VALID_NAME.test(name) || name === '.' || name === '..') throw new FsError('EINVAL', at, 'names take no spaces, quotes, slashes, ; or >');
      if (Object.hasOwn(tree, name)) throw new FsError('EEXIST', at);
      save(at, () => { tree[name] = kind === 'dir' ? {} : ''; }, () => { delete tree[name]; });
      return view(tree, path).entries()[name];
    },
    remove(name) {
      const before = tree[name];
      save(`${path}/${name}`, () => { delete tree[name]; }, () => { tree[name] = before; });
    },
  });
  // Looked up afresh each time, so a cleared cache (tests) or another tab's write is picked up on reload.
  return dir(() => view(load(), HOME).entries(), {
    usage: () => ({ used: JSON.stringify(load()).length, limit }),
    create: (name, kind) => view(load(), HOME).create!(name, kind),
    remove: (name, context) => view(load(), HOME).remove!(name, context),
  });
}
