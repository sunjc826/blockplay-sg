export type ClipFormat = 'mp4' | 'webm';
export const clipFormatLabel = (format: ClipFormat) => format === 'mp4' ? 'MP4' : 'WebM';

type ReadyClip = {phase:'ready'; url:string; filename:string; audio:boolean; format:ClipFormat; message?:string};

export type ClipState =
  | { phase: 'idle' | 'finishing' }
  | { phase: 'exporting'; format: ClipFormat; percent: number }
  | { phase: 'choosing' | 'starting'; started: number }
  | { phase: 'recording'; started: number; audio: boolean }
  | ReadyClip
  | { phase: 'error'; message: string };

const captureOptions = {
  video: { displaySurface: 'browser', width: { max: 1920 }, height: { max: 1080 }, frameRate: { max: 30 } },
  audio: { echoCancellation: false, suppressLocalAudioPlayback: false },
  preferCurrentTab: true, selfBrowserSurface: 'include',
  monitorTypeSurfaces: 'exclude', surfaceSwitching: 'exclude', systemAudio: 'exclude',
};

function release(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop();
}

function startMediaRecorder(stream: MediaStream, preferred: string) {
  if (MediaRecorder.isTypeSupported?.(preferred)) {
    try {
      const recorder = new MediaRecorder(stream, {mimeType:preferred});
      recorder.start(1000);
      return recorder;
    } catch { /* The advertised encoder may be unavailable at the capture resolution. */ }
  }
  const recorder = new MediaRecorder(stream);
  recorder.start(1000);
  return recorder;
}

/** Lives above the changing menu, fullscreen and game portals for one streamer host. */
export function createClipRecorder(publish: (state: ClipState) => void) {
  let state: ClipState = { phase: 'idle' };
  let generation = 0;
  let recorder: MediaRecorder | null = null;

  let clip: {source:Blob; native:ClipFormat; basename:string; audio:boolean; files:Map<ClipFormat,ReadyClip>} | undefined;
  let exporting: AbortController | undefined;

  function set(next: ClipState) { state = next; publish(next); }

  function clearClip() {
    exporting?.abort();
    exporting = undefined;
    if (clip) for (const file of clip.files.values()) URL.revokeObjectURL(file.url);
    clip = undefined;
  }

  async function prepare(format: ClipFormat) {
    const recording = clip;
    if (!recording || exporting) return;
    const cached = recording.files.get(format);
    if (cached) { set(cached); return; }

    const job = new AbortController();
    exporting = job;
    set({phase:'exporting', format, percent:0});
    const progress = (percent:number) => {
      if (!job.signal.aborted && state.phase === 'exporting' && percent !== state.percent) set({phase:'exporting', format, percent});
    };
    let file: Blob;
    let selected = format;
    let message: string | undefined;
    try {
      const {exportClip} = await import('./streamer-clip-export');
      file = await exportClip(recording.source, format, job.signal, progress);
    } catch {
      if (job.signal.aborted) return;
      message = 'Couldn’t prepare ' + clipFormatLabel(format) + '.';
      const [previous] = recording.files.values();
      if (previous) {
        set({...previous, message:[message, previous.message].filter(Boolean).join(' ')});
        return;
      }
      selected = recording.native;
      try {
        const {exportClip} = await import('./streamer-clip-export');
        file = await exportClip(recording.source, selected, job.signal, () => {}, true);
        message = selected === format ? 'Using the original recorded codecs.' : message + ' WebM is ready to download.';
      } catch {
        file = recording.source;
        message += ' The original recording is available. Seeking may be limited.';
      }
    } finally {
      if (exporting === job) exporting = undefined;
    }
    if (job.signal.aborted) return;
    const ready: ReadyClip = {phase:'ready', format:selected, url:URL.createObjectURL(file),
      filename:recording.basename + '.' + selected, audio:recording.audio, message};
    recording.files.set(selected, ready);
    set(ready);
  }

  function stop() {
    if (state.phase === 'choosing') {
      generation++;
      set({phase:'idle'});
    } else if (recorder?.state === 'recording') {
      set({phase:'finishing'});
      recorder.stop();
    }
  }

  async function start(persona: string) {
    if (state.phase !== 'idle') return;
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
      set({phase:'error', message:'Tab recording is unavailable here. Try desktop Chrome or Edge.'});
      return;
    }
    const request = ++generation;
    set({phase:'choosing', started:Date.now()});
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia(captureOptions);
      if (request !== generation) { release(stream); return; }
      const [video] = stream.getVideoTracks();
      if (!video || video.readyState === 'ended') throw new Error('Capture ended');
      const audio = stream.getAudioTracks().length > 0;
      const preferred = audio ? 'video/mp4;codecs=avc1,mp4a.40.2' : 'video/mp4;codecs=avc1';
      const media = startMediaRecorder(stream, preferred);
      const chunks: Blob[] = [];
      const started = Date.now();
      let interrupted = false;
      media.onstart = () => {
        if (request === generation && state.phase === 'starting') set({phase:'recording', started, audio});
      };
      media.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      media.onerror = () => { interrupted = true; stop(); };
      media.onstop = () => {
        release(media.stream);
        if (request !== generation) return;
        recorder = null;
        if (!chunks.length) {
          set({phase:'error', message:interrupted ? 'Recording was interrupted before a clip was available.' : 'The clip was empty. Try recording for a little longer.'});
          return;
        }
        const type = chunks[0].type || media.mimeType;
        const source = new Blob(chunks, {type});
        chunks.length = 0;
        const native = type.includes('mp4') ? 'mp4' : 'webm';
        const timestamp = new Date(started).toISOString().replace(/[:.]/g, '-');
        clip = {source, native, basename:'blockplay-' + persona + '-' + timestamp, audio, files:new Map()};
        void prepare('mp4');
      };
      video.addEventListener('ended', stop, {once:true});
      recorder = media;
      set({phase:'starting', started});
    } catch (error) {
      if (stream) release(stream);
      if (request !== generation) return;
      recorder = null;
      const denied = error instanceof DOMException && error.name === 'NotAllowedError';
      set({phase:'error', message:denied ? 'Recording didn’t start. Choose the game tab to try again.' : 'Couldn’t record this source. Try sharing the game tab.'});
    }
  }

  function dismiss() {
    if (state.phase !== 'ready' && state.phase !== 'error') return;
    clearClip();
    set({phase:'idle'});
  }

  function dispose() {
    generation++;
    if (recorder) {
      recorder.onstart = recorder.onstop = recorder.ondataavailable = recorder.onerror = null;
      if (recorder.state !== 'inactive') recorder.stop();
      release(recorder.stream);
      recorder = null;
    }
    clearClip();
    state = {phase:'idle'};
  }

  return { start, stop, prepare, dismiss, dispose, choosing: () => state.phase === 'choosing' };
}
