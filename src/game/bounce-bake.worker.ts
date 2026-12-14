// Worker entry: bakes a district's bounced sunlight off the main thread (see `bounce-bake.ts`, started by `bounce-volume.ts`).
import { bakeBounce, type BounceInput } from './bounce-bake';

const scope = self as unknown as { onmessage: ((event: MessageEvent<{ id: number; input: BounceInput }>) => void) | null; postMessage(message: unknown, transfer: Transferable[]): void };
scope.onmessage = event => {
  const start = performance.now(), out = bakeBounce(event.data.input);
  scope.postMessage({ id: event.data.id, out, ms: performance.now() - start }, [out.mean.buffer, out.lean.buffer]);
};
