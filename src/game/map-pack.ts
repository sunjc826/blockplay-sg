/**
 * How what a build works out for a district is stored (baked-map.ts). Its street ground, nearly all of it: each piece's corners once, every column of numbers as the
 * step from the corner before, then which corner each triangle's own is. Whole numbers of the units below, in as few bytes
 * as each needs, which gzip then packs to about a megabyte a district from the 25 it takes when laid. Its shade (the exposure field as it is) and its cuts take some tens of kilobytes more.
 */
import type { Answers, StoredCuts, StoredShade } from './baked-answers';
import type { Steps } from './district-standby';

/** Name, numbers, and how many of them a corner has: a geometry's attributes. */
export type GroundAttributes = [string, Float32Array, number][];
export interface GroundPlaces { trees: { x: number; z: number; species: number }[]; bollards: { x: number; z: number }[] }
export interface Ground { pieces: Map<string, GroundAttributes>; places: Map<string, GroundPlaces> }
interface PieceHeader { id: string; corners: number; own: number; attributes: [string, number][]; bytes: number }
interface MapHeader { format: number; places: [string, GroundPlaces][]; pieces: PieceHeader[]; shade?: Omit<StoredShade, 'field'>; cuts?: StoredCuts }
export interface PackedPiece extends PieceHeader { data: Uint8Array }

const FORMAT = 2;
/** Heights the exposure field is taken at (`EXPOSURE_HEIGHTS`). */
export const EXPOSURE_LAYERS = 9;
/** Parts of a metre (a quarter of a millimetre), of a normal, of a texture's length and of a colour. */
const UNIT: Record<string, number> = { position: 4096, normal: 1024, uv: 2048, color: 4096 };

export function packMap({ pieces, places, shade, cuts }: Ground & Answers): Uint8Array {
  const headers: PieceHeader[] = [], parts: Uint8Array[] = [];
  for (const [id, attributes] of pieces) {
    const corners = attributes[0][1].length / attributes[0][2], bytes: number[] = [], columns: number[][] = [];
    const put = (n: number) => { while (n > 127) { bytes.push(n & 127 | 128); n >>>= 7; } bytes.push(n); };
    for (const [name, , size] of attributes) { if (!UNIT[name]) throw new Error(`The ground's ${name} has no unit`); for (let c = 0; c < size; c++) columns.push([]); }
    const seen = new Map<string, number>(), codes: number[] = [];
    for (let i = 0; i < corners; i++) {
      const own = attributes.flatMap(([name, numbers, size]) => Array.from({ length: size }, (_, c) => Math.round(numbers[i * size + c] * UNIT[name]))), key = own.join(), at = seen.get(key);
      if (at !== undefined) { codes.push(seen.size - at); continue; }
      codes.push(0); seen.set(key, seen.size); own.forEach((n, c) => columns[c].push(n));
    }
    for (const column of columns) { let last = 0; for (const n of column) { const step = n - last; put((step << 1 ^ step >> 31) >>> 0); last = n; } }
    codes.forEach(put);
    headers.push({ id, corners, own: seen.size, attributes: attributes.map(([name, , size]) => [name, size]), bytes: bytes.length }); parts.push(Uint8Array.from(bytes));
  }
  if (shade) parts.push(shade.field);
  const header = new TextEncoder().encode(JSON.stringify({ format: FORMAT, places: [...places], pieces: headers, ...(shade && { shade: { marks: shade.marks, width: shade.width, depth: shade.depth } }), cuts } satisfies MapHeader));
  const out = new Uint8Array(4 + header.length + parts.reduce((sum, p) => sum + p.length, 0)); new DataView(out.buffer).setUint32(0, header.length, true); out.set(header, 4);
  let at = 4 + header.length; for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

/** What is in a stored map, its ground's pieces still packed. Throws on anything else. */
export function openMap(bytes: Uint8Array): { pieces: PackedPiece[]; places: [string, GroundPlaces][]; answers: Answers } {
  let at = 4 + new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(4, at))) as MapHeader;
  if (header.format !== FORMAT) throw new Error(`Its format is ${header.format}, not ${FORMAT}`);
  const pieces = header.pieces.map(piece => { const data = bytes.subarray(at, at += piece.bytes); return { ...piece, data }; });
  const { shade, cuts } = header, field = shade && bytes.slice(at, at += shade.width * shade.depth * EXPOSURE_LAYERS * 4);
  if (at !== bytes.length) throw new Error(`It is ${bytes.length} bytes long, not ${at}`);
  return { pieces, places: header.places, answers: { ...(shade && { shade: { ...shade, field: field! } }), ...(cuts && { cuts }) } };
}

/** A piece as it is laid, able to stop between parts of it. */
export function* unpackPieceSteps({ data, own, corners, attributes }: PackedPiece): Steps<GroundAttributes> {
  let at = 0;
  const next = () => { let n = data[at++]; if (n < 128) return n; n &= 127; for (let shift = 7; ; shift += 7) { const b = data[at++]; n |= (b & 127) << shift; if (b < 128) return n >>> 0; } };
  const columns: Float32Array[][] = [];
  for (const [name, size] of attributes) {
    const unit = 1 / UNIT[name], these: Float32Array[] = []; columns.push(these);
    for (let c = 0; c < size; c++) {
      const column = new Float32Array(own); let last = 0; these.push(column);
      for (let i = 0; i < own; i++) { const n = next(); last += n >>> 1 ^ -(n & 1); column[i] = last * unit; }
    }
    yield 'ground unpacked';
  }
  const out = attributes.map(([name, size]) => [name, new Float32Array(corners * size), size] as GroundAttributes[number]); let known = 0;
  for (let i = 0; i < corners; i++) {
    const back = next(), from = back ? known - back : known++;
    for (let a = 0; a < out.length; a++) { const [, numbers, size] = out[a], these = columns[a]; for (let c = 0; c < size; c++) numbers[i * size + c] = these[c][from]; }
    if (i % 60_000 === 59_999) yield 'ground unpacked';
  }
  return out;
}
