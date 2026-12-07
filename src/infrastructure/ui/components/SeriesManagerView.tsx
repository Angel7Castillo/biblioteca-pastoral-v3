import React, { useState } from 'react';
import { FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react';
import { Series } from '@domain/entities/Series';
import { Teaching } from '@domain/entities/Teaching';
import { TranslationDictionary } from '@infrastructure/i18n';
import { SERIES_COLOR_PALETTE, SeriesQuickModal } from './SeriesQuickModal';

interface SeriesManagerViewProps {
  readonly seriesList: readonly Series[];
  readonly teachings: readonly Teaching[];
  readonly t: TranslationDictionary;
  readonly onCreateSeries: (input: { title: string; description: string; color: string }) => Promise<void>;
  readonly onUpdateSeries: (input: { id: string; title: string; description: string; color: string }) => Promise<void>;
  readonly onDeleteSeries: (seriesId: string) => Promise<void>;
  readonly onOpenTeaching: (teaching: Teaching) => void;
}

const PALETTE = SERIES_COLOR_PALETTE;

export const SeriesManagerView: React.FC<SeriesManagerViewProps> = ({
  seriesList,
  teachings,
  t,
  onCreateSeries,
  onUpdateSeries,
  onDeleteSeries,
  onOpenTeaching,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<string>(PALETTE[0]);
  const [error, setError] = useState<string | null>(null);
  const [editingSeries, setEditingSeries] = useState<Series | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await onCreateSeries({ title, description, color });
      setTitle('');
      setDescription('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la serie.');
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold text-stone-900 dark:text-stone-100">
          <FolderKanban className="h-5 w-5 text-blue-700" />
          {t.nav.series} de Predicación
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Agrupa tus bosquejos por serie y controla el progreso. Al eliminar una serie tus bosquejos se conservan intactos.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-12 dark:border-slate-700 dark:bg-[#0f172a]"
      >
        <input
          type="text"
          required
          minLength={2}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título de la serie (ej. Romanos: Vida en el Espíritu)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5 dark:border-slate-700 dark:bg-slate-800"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descripción opcional..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-4 dark:border-slate-700 dark:bg-slate-800"
        />
        <div className="flex flex-wrap items-center gap-1.5 sm:col-span-2">
          {PALETTE.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Color ${hex}`}
              onClick={() => setColor(hex)}
              className={`h-6 w-6 shrink-0 rounded-full border-2 ${
                color === hex ? 'border-stone-900 scale-110 dark:border-white' : 'border-transparent'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
        <button
          type="submit"
          aria-label={t.actions.newSeries}
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800 sm:col-span-1"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {seriesList.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-stone-500 dark:border-slate-700">
          {t.empty.series}
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {seriesList.map((series) => {
            const items = teachings.filter((item) => item.seriesId === series.id);
            const completed = items.filter((item) => item.status.value === 'COMPLETED').length;
            const pct = items.length === 0 ? 0 : Math.round((completed / items.length) * 100);
            return (
              <article
                key={series.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-[#0f172a]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{ backgroundColor: series.color }}
                    />
                    <h3 className="font-bold text-stone-900 dark:text-stone-100">{series.title}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Editar serie ${series.title}`}
                      title={`Editar serie ${series.title}`}
                      onClick={() => setEditingSeries(series)}
                      className="rounded p-1.5 text-stone-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-slate-800 dark:hover:text-amber-300"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Eliminar serie ${series.title}`}
                      onClick={() => onDeleteSeries(series.id)}
                      className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {series.description && (
                  <p className="mt-1.5 text-sm text-stone-500 dark:text-stone-400">
                    {series.description}
                  </p>
                )}

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-medium text-stone-600 dark:text-stone-400">
                    <span>
                      {completed} / {items.length} predicados
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: series.color }}
                    />
                  </div>
                </div>

                {items.length > 0 && (
                  <ul className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 dark:border-slate-800">
                    {items.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onOpenTeaching(item)}
                          className="flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-sm hover:bg-stone-100 dark:hover:bg-stone-800"
                        >
                          <span className="truncate font-medium">{item.title}</span>
                          <span className="text-xs text-stone-500">{item.preachDate ?? 'Sin fecha'}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      )}

      {editingSeries && (
        <SeriesQuickModal
          mode="edit"
          initialSeries={editingSeries}
          onClose={() => setEditingSeries(null)}
          onSubmit={async (input) => {
            if (!input.id) return;
            await onUpdateSeries({
              id: input.id,
              title: input.title,
              description: input.description,
              color: input.color,
            });
          }}
        />
      )}
    </section>
  );
};
