import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, Plus, Minus, X, Timer, ChevronDown } from 'lucide-react';
import { buildTimerPresets } from '../constants';
import { useT } from '../../../i18n/I18nContext';

function format(secs: number): string {
  const abs = Math.abs(secs);
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `${secs < 0 ? '-' : ''}${m}:${String(s).padStart(2, '0')}`;
}

async function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission();
  }
}

function fireNotification(title: string, body: string) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      silent: false,
    });
  }
}

interface Props {
  isOpen: boolean;
  initialSeconds: number;
  onClose: () => void;
}

export default function RestTimer({ isOpen, initialSeconds, onClose }: Props) {
  const t = useT();
  const TIMER_PRESETS = useMemo(() => buildTimerPresets(t), [t]);
  const [remaining, setRemaining] = useState(initialSeconds);
  const [running, setRunning] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const intervalRef = useRef<number | null>(null);
  const firedRef = useRef(false);
  const endTimeRef = useRef<number | null>(null);

  // Inicia o reinicia el timer con un timestamp absoluto para sobrevivir cambios de app.
  useEffect(() => {
    if (!isOpen) return;
    endTimeRef.current = Date.now() + initialSeconds * 1000;
    setRemaining(initialSeconds);
    setRunning(true);
    setMinimized(false);
    firedRef.current = false;
    requestNotificationPermission();
  }, [isOpen, initialSeconds]);

  // Countdown basado en timestamp real — inmune a throttling de tabs en background.
  useEffect(() => {
    if (!isOpen || !running) return;
    intervalRef.current = window.setInterval(() => {
      if (!endTimeRef.current) return;
      const r = Math.round((endTimeRef.current - Date.now()) / 1000);
      setRemaining(r);
      if (r <= 0 && !firedRef.current) {
        firedRef.current = true;
        fireAlarm();
        fireNotification(t('training.restTimer.notifTitle'), t('training.restTimer.notifBody'));
      }
    }, 500);
    return () => { if (intervalRef.current) window.clearInterval(intervalRef.current); };
  }, [isOpen, running]);

  // Recalcula al volver a la app — muestra si te pasaste del descanso.
  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden && endTimeRef.current && isOpen) {
        const r = Math.round((endTimeRef.current - Date.now()) / 1000);
        setRemaining(r);
        if (r <= 0 && !firedRef.current) {
          firedRef.current = true;
          fireAlarm();
          fireNotification(t('training.restTimer.notifTitle'), t('training.restTimer.notifBody'));
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isOpen]);

  if (!isOpen) return null;

  function addSeconds(delta: number) {
    if (endTimeRef.current) endTimeRef.current += delta * 1000;
    setRemaining(r => r + delta);
    if (delta > 0) firedRef.current = false;
  }

  const isOvertime = remaining < 0;
  const pct = endTimeRef.current
    ? Math.max(0, Math.min(100, (remaining / initialSeconds) * 100))
    : 0;

  const timeColor = isOvertime ? 'text-orange-400' : remaining === 0 ? 'text-green-400' : 'text-cyan-300';
  const barColor  = isOvertime ? 'bg-orange-400'  : remaining === 0 ? 'bg-green-400'  : 'bg-cyan-500';

  if (minimized) {
    return (
      <button
        onClick={() => setMinimized(false)}
        className={`fixed bottom-20 right-4 z-30 bg-slate-800 border rounded-2xl px-3 py-2 flex items-center gap-2 shadow-xl active:scale-95 transition-transform ${
          isOvertime ? 'border-orange-500/60' : 'border-slate-700/60'
        }`}
        aria-label={t('training.restTimer.expand')}
      >
        <Timer size={14} className={isOvertime ? 'text-orange-400' : 'text-cyan-400'} />
        <span className={`font-mono font-bold text-base tabular-nums ${timeColor}`}>
          {format(remaining)}
        </span>
        {isOvertime && <span className="text-[10px] text-orange-400 font-bold uppercase">{t('training.restTimer.overtimeBadge')}</span>}
      </button>
    );
  }

  return (
    <div className="fixed bottom-20 left-0 right-0 px-4 z-20">
      <div className="bg-slate-800 border border-slate-700/60 rounded-2xl shadow-2xl max-w-2xl mx-auto overflow-hidden">
        {/* Barra de progreso */}
        <div className="h-1 bg-slate-700">
          <div
            className={`h-1 transition-all duration-500 ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="p-3">
          {/* Header */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Timer size={14} />
              <span className="text-xs uppercase tracking-wide">
                {isOvertime ? t('training.restTimer.overtime') : t('training.restTimer.rest')}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setMinimized(true)} className="text-slate-500 hover:text-slate-300 transition-colors p-0.5" aria-label={t('training.restTimer.minimize')}>
                <ChevronDown size={16} />
              </button>
              <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors p-0.5">
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Tiempo */}
          <div className={`text-center text-5xl font-mono font-bold tracking-tight ${timeColor}`}>
            {format(remaining)}
          </div>
          {isOvertime && (
            <p className="text-center text-xs text-orange-400/80 mt-1">{t('training.restTimer.overtimeMessage')}</p>
          )}

          {/* Controles */}
          <div className="flex gap-2 justify-center mt-3">
            <button
              onClick={() => addSeconds(-15)}
              className="bg-slate-700 hover:bg-slate-600 rounded-xl px-3 py-2 flex items-center gap-1 text-sm transition-colors"
            >
              <Minus size={14} /> 15s
            </button>
            <button
              onClick={() => setRunning(r => !r)}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold rounded-xl px-5 py-2 flex items-center gap-1.5 transition-colors"
            >
              {running ? <Pause size={16} /> : <Play size={16} />}
              {running ? t('training.restTimer.pause') : t('training.restTimer.resume')}
            </button>
            <button
              onClick={() => addSeconds(15)}
              className="bg-slate-700 hover:bg-slate-600 rounded-xl px-3 py-2 flex items-center gap-1 text-sm transition-colors"
            >
              <Plus size={14} /> 15s
            </button>
          </div>

          {/* Presets */}
          <div className="flex flex-wrap gap-1.5 justify-center mt-3">
            {TIMER_PRESETS.map(p => (
              <button
                key={p.label}
                onClick={() => {
                  endTimeRef.current = Date.now() + p.seconds * 1000;
                  setRemaining(p.seconds);
                  firedRef.current = false;
                  setRunning(true);
                }}
                className="text-xs bg-slate-700/60 hover:bg-slate-700 px-2.5 py-1 rounded-lg text-slate-300 transition-colors"
              >
                {p.label} · {format(p.seconds)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

let audioCtx: AudioContext | null = null;

function playTone(freq: number, delay: number) {
  try {
    audioCtx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc  = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const t = audioCtx.currentTime + delay;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.6, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.start(t);
    osc.stop(t + 0.35);
  } catch { /* sin audio disponible */ }
}

function fireAlarm() {
  try { navigator.vibrate?.([400, 100, 400, 100, 600]); } catch { /* noop */ }
  // Tres beeps escalonados en frecuencia
  playTone(880, 0);
  playTone(988, 0.4);
  playTone(1047, 0.8);
}
