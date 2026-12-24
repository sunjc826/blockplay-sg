/**
 * The next district, built while this one is played. An engine takes seconds to set up, and nearly all of that is
 * work on this thread; done at the border it is a frozen screen. Here the same work is a list of small steps, taken
 * a few milliseconds at a time at the start of each frame, before that frame is drawn over whatever they drew.
 * A step that yields 'frame' has something to wait for, and is not asked again until the next one; 'settle' is the same
 * where there is time for it, for what would go on without the wait but hold the frame up. Any other word names the work that ended there, for `longest`.
 */
export type Steps<T = void> = Generator<void | string, T, void>;

/** All the steps at once: an ordinary load, behind the loading screen. */
export function takeAllSteps<T>(steps: Steps<T>): T {
  for (;;) { const step = steps.next(); if (step.done) return step.value; }
}

export interface StepRunner {
  /** Queues work; settles with its result once the last step has been taken. */
  run<T>(steps: Steps<T>): Promise<T>;
  /** Takes steps until `budget` milliseconds have gone. A step is never cut short, so the last can run over. `hurry` does not stop to 'settle'. */
  tick(budget: number, hurry?: boolean): void;
  readonly idle: boolean;
  /** Longest single steps so far, for finding what still needs dividing. */
  readonly longest: readonly { ms: number; after: string }[];
  stop(): void;
}

export function createStepRunner(clock: () => number = () => performance.now()): StepRunner {
  type Job = { steps: Steps<unknown>; resolve(value: unknown): void; reject(error: unknown): void };
  const jobs: Job[] = [], longest: { ms: number; after: string }[] = [];
  let stopped = false, taken = 0;
  return {
    run<T>(steps: Steps<T>) {
      return new Promise<T>((resolve, reject) => { if (!stopped) jobs.push({ steps, resolve: resolve as (value: unknown) => void, reject }); });
    },
    tick(budget, hurry = false) {
      const start = clock();
      while (jobs.length && !stopped) {
        const job = jobs[0], from = clock(); let name = '';
        try {
          const step = job.steps.next(); taken++;
          if (step.done) { jobs.shift(); job.resolve(step.value); }
          else if (step.value === 'frame' || step.value === 'settle' && !hurry) return;
          else if (step.value) name = step.value;
        } catch (error) { jobs.shift(); job.reject(error); }
        const now = clock();
        if (now - from > 4) { longest.push({ ms: Math.round(now - from), after: name || `step ${taken}` }); longest.sort((a, b) => b.ms - a.ms); longest.length = Math.min(longest.length, 60); }
        if (now - start >= budget) return;
      }
    },
    get idle() { return !jobs.length; },
    longest,
    stop() { stopped = true; for (const job of jobs.splice(0)) job.steps.return(undefined); },
  };
}
