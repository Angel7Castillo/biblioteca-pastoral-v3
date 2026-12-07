import React, { useEffect, useState } from 'react';
import { FolderKanban, Save, X } from 'lucide-react';
import { Series } from '@domain/entities/Series';

export const SERIES_COLOR_PALETTE = [
  '#1D4ED8',
  '#B45309',
  '#0F766E',
  '#7C3AED',
  '#BE123C',
  '#15803D',
] as const;

interface SeriesQuickModalProps {
  readonly mode: 'create' | 'edit';
  readonly initialSeries?: Series | null;
  readonly onClose: () => void;
  readonly onSubmit: (input: {
    id?: string;
    title: string;
    description: string;
    color: string;
  }) => Promise<void>;
}

export const SeriesQuickModal: React.FC<SeriesQuickModalProps> = ({
  mode,
  initialSeries,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState(initialSeries?.title ?? '');
  const [description, setDescription] = useState(initialSeries?.description ?? '');
  const [color, setColor] = useState(initialSeries?.color ?? SERIES_COLOR_PALETTE[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        id: initialSeries?.id,
        title: title.trim(),
        description: description.trim(),
        color,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la serie.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'Nueva serie de predicación' : 'Editar serie de predicación'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-[#0f172a]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-5 w-5 text-blue-700 dark:text-amber-300" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {mode === 'create' ? 'Nueva serie de predicación' : 'Editar serie'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar ventana de serie"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="series-modal-title"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nombre de la serie *
            </label>
            <input
              id="series-modal-title"
              type="text"
              required
              minLength={2}
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Romanos: Vida en el Espíritu"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label
              htmlFor="series-modal-desc"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Descripción (opcional)
            </label>
            <input
              id="series-modal-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Resumen o enfoque pastoral de la serie"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Color identificativo
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {SERIES_COLOR_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Color ${hex}`}
                  onClick={() => setColor(hex)}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    color === hex
                      ? 'scale-110 border-slate-900 dark:border-white'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Guardando...' : mode === 'create' ? 'Crear serie' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
