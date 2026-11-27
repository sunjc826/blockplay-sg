import { BlobSource, BufferTarget, Conversion, Input, MP4, Mp4OutputFormat, Output, WEBM, WebMOutputFormat } from 'mediabunny';
import type { ClipFormat } from './streamer-clip';

/** Finalize a normal, indexed file from the recorder's streaming container. */
export async function exportClip(blob: Blob, format: ClipFormat, signal: AbortSignal, progress: (percent:number) => void, preserveCodecs = false) {
  signal.throwIfAborted();
  const input = new Input({source:new BlobSource(blob), formats:[MP4, WEBM]});
  try {
    const output = new Output({
      format:format === 'mp4' ? new Mp4OutputFormat({fastStart:'in-memory'}) : new WebMOutputFormat(),
      target:new BufferTarget(),
    });
    const conversion = await Conversion.init({
      input, output,
      ...(!preserveCodecs && format === 'mp4' ? {video:{codec:'avc'}, audio:{codec:'aac'}} as const : {}),
    });
    signal.throwIfAborted();
    if (!conversion.isValid || conversion.discardedTracks.length) throw new Error('Cannot export all recorded tracks');
    const cancel = () => { void conversion.cancel().catch(() => {}); };
    signal.addEventListener('abort', cancel, {once:true});
    try {
      conversion.onProgress = fraction => progress(Math.round(fraction * 100));
      await conversion.execute();
      return new Blob([output.target.buffer!], {type:'video/' + format});
    } finally {
      signal.removeEventListener('abort', cancel);
    }
  } finally {
    input.dispose();
  }
}
