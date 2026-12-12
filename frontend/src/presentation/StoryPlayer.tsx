import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Heart, Pause, Play, Timer, Volume2, VolumeX } from 'lucide-react';
import { apiAsset } from '../infrastructure/http';
import type { Row } from '../domain/models';
import { emitFeedback } from '../application/feedback';
import { Feedback } from './ui';
import './story-player.css';

const covers: Record<string, string> = {
  'El faro entre la niebla': 'faro.jpg', 'Un nuevo amanecer': 'amanecer.jpg',
  'El bosque tranquilo': 'bosque.jpg', 'Cielo de lavanda': 'cielo.jpg',
};
export const storyCover = (story: Row) => '/aluna/' + (covers[story.title] || 'bosque.jpg');
export function storyAudioUrl(url: unknown): string | undefined {
  if (typeof url !== 'string' || !url) return undefined;
  if (/^\/aluna\/audio\/[\w.-]+\.(mp3|wav|ogg|m4a)$/i.test(url)) return url;
  const localUpload = /^(?:http:\/\/localhost:3000)?\/api(\/story-audio\/[\w-]+\.mp3)$/.exec(url);
  if (localUpload) return apiAsset(localUpload[1]);
  try { const parsed = new URL(url); if (['https:', 'http:'].includes(parsed.protocol)) return parsed.href; } catch { /* invalid */ }
}
const clock = (s: number) => `${Math.floor(Math.max(0,s)/60)}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
export function StoryPlayer({ story, close, favorite, favoriteBusy = false }: {story: Row; close: () => void; favorite: () => void; favoriteBusy?: boolean}) {
  const src = storyAudioUrl(story.url);
  const audio = useRef<HTMLAudioElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const [playing,setPlaying] = useState(false);
  const [position,setPosition] = useState(0);
  const [duration,setDuration] = useState(0);
  const [volume,setVolume] = useState(0.8);
  const [muted,setMuted] = useState(false);
  const [minutes,setMinutes] = useState<number|null>(null);
  const [remaining,setRemaining] = useState<number|null>(null);
  const [reading,setReading] = useState(!src);
  const [message,setMessage] = useState('');
  const [failed,setFailed] = useState(false);
  const [audioLoading,setAudioLoading] = useState(!!src);
  useEffect(() => {
    if (!audioLoading) return;
    const timeout = window.setTimeout(() => {
      setPlaying(false);
      setAudioLoading(false);
      setFailed(true);
      setMessage('No recibimos el audio después de 90 segundos. Puedes reintentarlo o leer la versión en texto.');
    }, 90_000);
    return () => window.clearTimeout(timeout);
  }, [audioLoading]);
  useEffect(() => { if(audio.current) audio.current.volume = volume; },[volume]);
  useEffect(() => { const a=audio.current; return () => { a?.pause(); }; },[]);
  useEffect(() => {
    if (minutes === null) { setRemaining(null); return; }
    const deadline = Date.now() + minutes * 60000;
    setRemaining(minutes*60);
    const id = window.setInterval(() => {
      const left = Math.max(0,Math.ceil((deadline-Date.now())/1000));
      setRemaining(left);
      if(left===0){ audio.current?.pause(); setMinutes(null); setMessage('Temporizador finalizado. Audio pausado.'); }
    },250);
    return () => window.clearInterval(id);
  },[minutes]);
  useEffect(() => { const handle=(e:KeyboardEvent)=>{if(e.key==='Escape' && !(e.target instanceof HTMLSelectElement)) close();}; window.addEventListener('keydown',handle); return ()=>window.removeEventListener('keydown',handle); },[close]);
  async function toggle() {
    const a=audio.current; if(!a) return;
    if(!a.paused){a.pause(); return;}
    try { setMessage(''); await a.play(); }
    catch { setMessage('No se pudo reproducir el audio. Revisa el archivo o la conexión.'); emitFeedback('error','No se pudo reproducir el cuento.',playButton.current || undefined); }
  }
  return <section className="rf21-player" aria-label="Reproductor de cuentos" aria-busy={audioLoading}>
    <button className="rf21-back" onClick={close}><ArrowLeft size={17}/> Volver</button>
    <div className="rf21-player-inner">
      <p className="rf21-category">{story.category}</p><h2 translate="no">{story.title}</h2><p>Narración para tu bienestar</p>
      {src ? <>
        <audio ref={audio} src={src} preload="metadata" muted={muted}
          onLoadStart={()=>setAudioLoading(true)}
          onLoadedMetadata={e=>{const d=e.currentTarget.duration;setDuration(Number.isFinite(d)?d:0);setFailed(false);setAudioLoading(false);setMessage('');}}
          onTimeUpdate={e=>setPosition(e.currentTarget.currentTime)} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
          onEnded={()=>{setPlaying(false);setMinutes(null);setMessage('El cuento ha finalizado.');}}
          onError={()=>{setPlaying(false);setFailed(true);setAudioLoading(false);setMessage('Audio no disponible. Puedes leer la versión en texto.');}} />
        <Feedback state={{ loading: audioLoading }} />
        <input className="rf21-progress" type="range" aria-label="Posición del audio" min={0} max={duration||1} step={0.1} value={position} disabled={!duration} onChange={e=>{const n=Number(e.target.value);if(audio.current)audio.current.currentTime=n;setPosition(n);}}/>
        <div className="rf21-time"><span>{clock(position)}</span><span>{clock(duration)}</span></div>
        <div className="rf21-actions">
          <button aria-label={muted?'Activar audio':'Silenciar audio'} aria-pressed={muted} onClick={()=>setMuted(v=>!v)}>{muted?<VolumeX/>:<Volume2/>}</button>
          <button ref={playButton} className="rf21-play" disabled={failed} aria-label={playing?'Pausar cuento':'Reproducir cuento'} onClick={()=>void toggle()}>{playing?<Pause/>:<Play/>}</button>
          <button disabled={favoriteBusy} aria-label={story.favorite?'Quitar favorito':'Guardar favorito'} aria-pressed={!!story.favorite} onClick={favorite}><Heart fill={story.favorite?'#f472b6':'none'}/></button>
        </div>
        <label className="rf21-volume">Volumen <input type="range" min={0} max={1} step={0.05} value={volume} onChange={e=>{setVolume(Number(e.target.value));setMuted(false);}}/></label>
        <label className="rf21-timer">
          <span><Timer size={17} aria-hidden="true" /> Temporizador</span>
          <select value={minutes ?? ""} onChange={(event) => setMinutes(event.target.value ? Number(event.target.value) : null)}>
            <option value="">Al finalizar</option>
            {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
              <option key={value} value={value}>{value} {value === 1 ? "minuto" : "minutos"}</option>
            ))}
          </select>
        </label>
        {remaining!==null && <p>Tiempo restante: {clock(remaining)}</p>}
        {failed && <button type="button" onClick={()=>{if(!audio.current)return;setFailed(false);setAudioLoading(true);setMessage('');audio.current.load();}}>Reintentar audio</button>}
      </>:<p role="status">Este cuento todavía no tiene audio asociado. Puedes leer la versión en texto.</p>}
      <p role="status" aria-live="polite" className="rf21-message">{message}</p>
      <button className="rf21-read" aria-expanded={reading} onClick={()=>setReading(v=>!v)}><BookOpen size={18}/> {reading?'Ocultar versión en texto':'Leer versión en texto'}</button>
      {reading && <article className="rf21-text" translate="no"><h3>{story.title}</h3><p>{story.body}</p></article>}
    </div>
  </section>;
}
