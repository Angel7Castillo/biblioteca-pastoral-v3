import React, { useEffect, useState } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react';
import { Teaching } from '@domain/entities/Teaching';
import { TranslationDictionary } from '@infrastructure/i18n';
import { sanitizeHtml } from '../utils/sanitize';

type PulpitTheme = 'light' | 'dark' | 'sepia';

interface PulpitModeViewProps {
  readonly teaching: Teaching;
  readonly t: TranslationDictionary;
  readonly onExit: () => void;
}

const THEME_CLASSES: Record<PulpitTheme, string> = {
  light: 'bg-white text-slate-950',
  dark: 'bg-[#070c1a] text-slate-100',
  sepia: 'bg-amber-50 text-stone-900',
};

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const PulpitModeView: React.FC<PulpitModeViewProps> = ({ teaching, t, onExit }) => {
  const [fontSizePx, setFontSizePx] = useState<number>(22);
  const [theme, setTheme] = useState<PulpitTheme>('light');
  const [durationMinutes, setDurationMinutes] = useState<number>(35);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(35 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const handleDurationChange = (minutes: number) => {
    const clamped = Math.max(15, Math.min(90, minutes));
    setDurationMinutes(clamped);
    setRemainingSeconds(clamped * 60);
    setIsRunning(false);
  };

  const isLowTime = remainingSeconds > 0 && remainingSeconds <= 300;
  const isTimeUp = remainingSeconds === 0;

  return (
    <div
      role="dialog"
      aria-label={t.pulpit.title}
      className={`fixed inset-0 z-50 flex flex-col overflow-hidden ${THEME_CLASSES[theme]}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-current/15 px-6 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 rounded-lg border border-current/20 px-3 py-1.5 text-sm font-medium hover:bg-current/10"
          >
            <X className="h-4 w-4" />
            {t.pulpit.exit}
          </button>
          <span className="hidden text-sm font-semibold opacity-80 sm:inline">{teaching.title}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg border border-current/20 p-1">
            <button
              type="button"
              aria-label="Reducir fuente"
              onClick={() => setFontSizePx((s) => Math.max(16, s - 2))}
              className="rounded p-1 hover:bg-current/10"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-mono">{fontSizePx}px</span>
            <button
              type="button"
              aria-label="Aumentar fuente"
              onClick={() => setFontSizePx((s) => Math.min(40, s + 2))}
              className="rounded p-1 hover:bg-current/10"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-current/20 p-1 text-xs">
            {(['light', 'sepia', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`rounded px-2 py-1 capitalize ${
                  theme === mode ? 'bg-blue-700 text-white' : 'hover:bg-current/10'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-sm ${
              isTimeUp
                ? 'border-red-500 bg-red-600 text-white'
                : isLowTime
                  ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200'
                  : 'border-current/20'
            }`}
          >
            <select
              aria-label={t.pulpit.timerMinutes}
              value={durationMinutes}
              onChange={(e) => handleDurationChange(Number(e.target.value))}
              className="bg-transparent text-xs font-sans focus:outline-none"
            >
              {[15, 25, 30, 35, 45, 60, 75, 90].map((m) => (
                <option key={m} value={m} className="text-stone-900">
                  {m}m
                </option>
              ))}
            </select>
            <span className="font-bold">{formatSeconds(remainingSeconds)}</span>
            <button
              type="button"
              aria-label={isRunning ? t.pulpit.pause : t.pulpit.start}
              onClick={() => setIsRunning((r) => !r)}
              className="rounded p-1 hover:bg-current/10"
            >
              {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              aria-label={t.pulpit.reset}
              onClick={() => handleDurationChange(durationMinutes)}
              className="rounded p-1 hover:bg-current/10"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {(isLowTime || isTimeUp) && (
        <div
          role="status"
          className={`px-6 py-2 text-center text-sm font-semibold ${
            isTimeUp ? 'bg-red-600 text-white' : 'bg-amber-500 text-stone-950'
          }`}
        >
          {isTimeUp ? t.pulpit.timeUp : t.pulpit.warning5Min}
        </div>
      )}

      <main className="flex-1 overflow-y-auto px-6 py-10">
        <article
          className="mx-auto max-w-3xl font-serif leading-relaxed"
          style={{ fontSize: `${fontSizePx}px` }}
        >
          <h1 className="mb-4 font-sans text-3xl font-bold">{teaching.title}</h1>
          {teaching.biblicalReferences.length > 0 && (
            <p className="mb-6 text-base font-medium text-amber-800 dark:text-amber-300">
              {teaching.biblicalReferences.map((r) => r.toCanonical()).join(' · ')}
            </p>
          )}
          <div
            className="space-y-4 [&_blockquote]:border-l-4 [&_blockquote]:border-amber-600 dark:[&_blockquote]:border-amber-400 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:mt-6 [&_h2]:font-sans [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(teaching.content) }}
          />
        </article>
      </main>
    </div>
  );
};
