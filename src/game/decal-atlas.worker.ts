// Worker entry: paints the bullet marks off the main thread, once (see `decal-painters.ts`, started by `fps-impact-material.ts`).
import { paintDecals } from './decal-painters';

const made = paintDecals();
(self as unknown as { postMessage(message: unknown, transfer: Transferable[]): void }).postMessage(made, [made.colour.buffer, made.normal.buffer]);
