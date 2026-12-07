import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Series } from '@domain/entities/Series';
import { Teaching } from '@domain/entities/Teaching';

interface PreachingCalendarViewProps {
  readonly teachings: readonly Teaching[];
  readonly seriesList: readonly Series[];
  readonly onOpenTeaching: (teaching: Teaching) => void;
  readonly onCreateOnDate: (isoDate: string) => void;
}

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export const PreachingCalendarView: React.FC<PreachingCalendarViewProps> = ({
  teachings,
  seriesList,
  onOpenTeaching,
  onCreateOnDate,
}) => {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const seriesColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of seriesList) {
      map.set(s.id, s.color);
    }
    return map;
  }, [seriesList]);

  const monthLabel = new Date(year, month, 1).toLocaleDateString('es-ES', {
    month: 'long',
    year: 'numeric',
  });

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<{ day: number | null; iso: string | null }> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push({ day: null, iso: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, iso });
  }

  const goPrev = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNext = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-stone-900 dark:text-stone-100">
          <CalendarIcon className="h-5 w-5 text-teal-600" />
          Calendario de Predicación
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={goPrev}
            className="rounded-lg border border-stone-300 p-2 hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[160px] text-center text-sm font-semibold capitalize">
            {monthLabel}
          </span>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={goNext}
            className="rounded-lg border border-stone-300 p-2 hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-700 dark:bg-stone-900">
        <div className="grid grid-cols-7 border-b border-stone-200 bg-stone-50 text-center text-xs font-semibold uppercase tracking-wide text-stone-500 dark:border-stone-700 dark:bg-stone-800">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-2">
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map((cell, idx) => {
            const dayItems = cell.iso
              ? teachings.filter((item) => item.preachDate === cell.iso)
              : [];
            return (
              <div
                key={idx}
                className="min-h-[96px] border-b border-r border-stone-100 p-1.5 dark:border-stone-800"
              >
                {cell.day !== null && cell.iso !== null && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">
                        {cell.day}
                      </span>
                      <button
                        type="button"
                        title={`Programar sermón el ${cell.iso}`}
                        onClick={() => onCreateOnDate(cell.iso!)}
                        className="rounded p-0.5 text-stone-400 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-900/40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-1 space-y-1">
                      {dayItems.map((item) => {
                        const badgeColor =
                          (item.seriesId && seriesColorMap.get(item.seriesId)) || '#0F766E';
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onOpenTeaching(item)}
                            className="block w-full truncate rounded px-1.5 py-0.5 text-left text-xs font-medium text-white hover:opacity-90"
                            style={{ backgroundColor: badgeColor }}
                          >
                            {item.title}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
