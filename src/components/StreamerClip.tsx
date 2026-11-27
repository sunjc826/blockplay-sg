import { useEffect, useState } from 'react';
import { Circle, Download, LoaderCircle, Square, X } from 'lucide-react';
import { clipFormatLabel, type ClipState, type createClipRecorder } from '../lib/streamer-clip';

function RecordingTime({started}: {started:number}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - started) / 1000));
  return <span>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>;
}

export function StreamerClip({clip, recorder, persona}: {clip:ClipState; recorder:ReturnType<typeof createClipRecorder>; persona:string}) {
  switch (clip.phase) {
    case 'idle':
      return <button className="streamer-record" title="Record the game tab. Share tab audio to include sound." onClick={() => void recorder.start(persona)}>
        <Circle size={10} fill="currentColor"/> Record clip
      </button>;
    case 'choosing':
      return <span className="streamer-choosing"><LoaderCircle size={14}/><span role="status">Choose the game tab…</span><RecordingTime started={clip.started}/></span>;
    case 'starting':
      return <button className="streamer-choosing" aria-label="Stop starting clip" onClick={recorder.stop}><Square size={10}/> Starting clip… <RecordingTime started={clip.started}/></button>;
    case 'recording':
      return <button className="streamer-record is-recording" aria-label="Finish clip" title="Finish clip" onClick={recorder.stop}>
        <Square size={10} fill="currentColor"/> Finish <RecordingTime started={clip.started}/>{!clip.audio && ' · Silent'}
      </button>;
    case 'finishing':
      return <span role="status">Finishing clip…</span>;
    case 'exporting':
      return <span role="status">Preparing {clipFormatLabel(clip.format)}… {clip.percent}%</span>;
    case 'ready':
      return <><select className="streamer-clip-format" aria-label="Clip download format" value={clip.format}
        onChange={event => void recorder.prepare(event.target.value === 'webm' ? 'webm' : 'mp4')}>
        <option value="mp4">MP4</option><option value="webm">WebM</option>
      </select><a className="streamer-download" href={clip.url} download={clip.filename}><Download size={14}/> Download {clipFormatLabel(clip.format)}</a>
        {clip.message && <span role="status">{clip.message}</span>}
        <button aria-label="Dismiss finished clip" onClick={recorder.dismiss}><X size={14}/></button></>;
    case 'error':
      return <><span role="status">{clip.message}</span><button aria-label="Dismiss recording message" onClick={recorder.dismiss}><X size={14}/></button></>;
  }
}
