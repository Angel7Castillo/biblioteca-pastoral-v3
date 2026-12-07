import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  FileText,
  Pencil,
  Plus,
  Presentation,
  Printer,
  Save,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { Series } from '@domain/entities/Series';
import { Teaching } from '@domain/entities/Teaching';
import { TEACHING_STATUSES, TeachingStatusValue } from '@domain/value-objects/TeachingStatus';
import { ExportFormat } from '@application/ports/IDocumentExporter';
import { TranslationDictionary } from '@infrastructure/i18n';
import { HomileticEditor } from './HomileticEditor';
import { SeriesQuickModal } from './SeriesQuickModal';

export type TeachingsViewMode = 'list' | 'editor';

interface TeachingsWorkspaceViewProps {
  readonly teachings: readonly Teaching[];
  readonly seriesList: readonly Series[];
  readonly selectedTeaching: Teaching | null;
  readonly viewMode: TeachingsViewMode;
  readonly searchQuery: string;
  readonly t: TranslationDictionary;
  readonly onSearchChange: (q: string) => void;
  readonly onOpenTeaching: (teaching: Teaching) => void;
  readonly onBackToList: () => void;
  readonly onCreateTeaching: () => Promise<void>;
  readonly onSaveTeaching: (input: {
    id: string;
    title: string;
    content: string;
    summary: string;
    seriesId: string | null;
    status: TeachingStatusValue;
    preachDate: string | null;
    tags: string[];
    biblicalReferences: string[];
  }) => Promise<void>;
  readonly onToggleFavorite: (id: string) => Promise<void>;
  readonly onDuplicateTeaching: (id: string) => Promise<void>;
  readonly onDeleteTeaching: (id: string) => Promise<void>;
  readonly onExportTeaching: (teaching: Teaching, format: ExportFormat) => Promise<void>;
  readonly onOpenPulpit: (teaching: Teaching) => void;
  readonly onCreateSeries: (input: { title: string; description: string; color: string }) => Promise<Series>;
  readonly onUpdateSeries: (input: { id: string; title: string; description: string; color: string }) => Promise<Series>;
}

export const TeachingsWorkspaceView: React.FC<TeachingsWorkspaceViewProps> = ({
  teachings,
  seriesList,
  selectedTeaching,
  viewMode,
  searchQuery,
  t,
  onSearchChange,
  onOpenTeaching,
  onBackToList,
  onCreateTeaching,
  onSaveTeaching,
  onToggleFavorite,
  onDuplicateTeaching,
  onDeleteTeaching,
  onExportTeaching,
  onOpenPulpit,
  onCreateSeries,
  onUpdateSeries,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [summary, setSummary] = useState('');
  const [seriesId, setSeriesId] = useState<string>('');
  const [status, setStatus] = useState<TeachingStatusValue>('DRAFT');
  const [preachDate, setPreachDate] = useState<string>('');
  const [refsRaw, setRefsRaw] = useState<string>('');
  const [tagsRaw, setTagsRaw] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [seriesModalMode, setSeriesModalMode] = useState<'create' | 'edit' | null>(null);

  useEffect(() => {
    if (!selectedTeaching) return;
    setTitle(selectedTeaching.title);
    setContent(selectedTeaching.content);
    setSummary(selectedTeaching.summary);
    setSeriesId(selectedTeaching.seriesId ?? '');
    setStatus(selectedTeaching.status.value);
    setPreachDate(selectedTeaching.preachDate ?? '');
    setRefsRaw(selectedTeaching.biblicalReferences.map((r) => r.toCanonical()).join(', '));
    setTagsRaw(selectedTeaching.tags.join(', '));
  }, [selectedTeaching?.id, selectedTeaching?.updatedAt]);

  useEffect(() => {
    setFeedback(null);
  }, [selectedTeaching?.id]);

  const handleSave = async () => {
    if (!selectedTeaching) return;
    setSaving(true);
    setFeedback(null);
    try {
      const biblicalReferences = refsRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      const tags = tagsRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      await onSaveTeaching({
        id: selectedTeaching.id,
        title,
        content,
        summary,
        seriesId: seriesId || null,
        status,
        preachDate: preachDate || null,
        tags,
        biblicalReferences,
      });
      setFeedback(t.actions.saved);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Error guardando bosquejo.');
    } finally {
      setSaving(false);
    }
  };

  if (viewMode === 'list' || !selectedTeaching) {
    return (
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-stone-900 dark:text-stone-100">
              <FileText className="h-5 w-5 text-blue-700" />
              {t.nav.teachings}
            </h2>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              Selecciona un bosquejo para editarlo a pantalla completa o crea uno nuevo.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateTeaching}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            {t.actions.newTeaching}
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar bosquejos por título, contenido o etiquetas (FTS)..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0f172a]"
          />
        </div>

        {teachings.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/60 p-8 text-center dark:border-slate-700 dark:bg-[#0f172a]/40">
            <FileText className="h-10 w-10 text-stone-400" />
            <p className="mt-3 text-sm text-stone-600 dark:text-stone-400">{t.empty.teachings}</p>
            <button
              type="button"
              onClick={onCreateTeaching}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              <Plus className="h-4 w-4" />
              {t.actions.newTeaching}
            </button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teachings.map((item) => {
              const series = seriesList.find((s) => s.id === item.seriesId);
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-500/60 dark:border-slate-700 dark:bg-[#0f172a]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenTeaching(item)}
                        className="flex-1 text-left"
                      >
                        <h3 className="font-semibold text-stone-900 hover:text-blue-700 dark:text-stone-100 dark:hover:text-blue-300">
                          {item.title}
                        </h3>
                      </button>
                      <button
                        type="button"
                        aria-label="Marcar favorito"
                        onClick={() => onToggleFavorite(item.id)}
                        className="rounded p-1 text-stone-400 hover:text-amber-500"
                      >
                        <Star
                          className={`h-4 w-4 ${item.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`}
                        />
                      </button>
                    </div>

                    <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
                      {t.status[item.status.value]} · {item.wordCount} palabras · ~{item.estimatedMinutes} min
                    </p>

                    {series && (
                      <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-slate-800 dark:text-stone-300">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: series.color }}
                        />
                        {series.title}
                      </span>
                    )}

                    {item.preachDate && (
                      <p className="mt-1.5 text-xs font-medium text-blue-700 dark:text-blue-300">
                        Fecha: {item.preachDate}
                      </p>
                    )}

                    {item.biblicalReferences.length > 0 && (
                      <p className="mt-1 truncate text-xs text-stone-500 dark:text-stone-400">
                        {item.biblicalReferences.map((r) => r.toCanonical()).join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onOpenTeaching(item)}
                      className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-950"
                    >
                      Editar bosquejo
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={t.actions.pulpitMode}
                        title={t.actions.pulpitMode}
                        onClick={() => onOpenPulpit(item)}
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
                      >
                        <Presentation className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={t.actions.duplicate}
                        title={t.actions.duplicate}
                        onClick={() => onDuplicateTeaching(item.id)}
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={t.actions.delete}
                        title={t.actions.delete}
                        onClick={() => onDeleteTeaching(item.id)}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-[#0f172a]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToList}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:text-stone-200 dark:hover:bg-stone-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a bosquejos
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Guardando...' : t.actions.save}
          </button>
          <button
            type="button"
            onClick={() => onOpenPulpit(selectedTeaching)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-amber-600 dark:hover:bg-amber-700"
          >
            <Presentation className="h-4 w-4" />
            {t.actions.pulpitMode}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            title="Imprimir o exportar en PDF (A4)"
            onClick={() => onExportTeaching(selectedTeaching, 'pdf')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-slate-700 dark:hover:bg-stone-800"
          >
            <Printer className="h-3.5 w-3.5" />
            PDF (A4)
          </button>
          <button
            type="button"
            aria-label={t.actions.duplicate}
            onClick={() => onDuplicateTeaching(selectedTeaching.id)}
            className="rounded-lg border border-slate-300 p-1.5 hover:bg-stone-100 dark:border-slate-700 dark:hover:bg-stone-800"
          >
            <Copy className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={t.actions.delete}
            onClick={async () => {
              await onDeleteTeaching(selectedTeaching.id);
              onBackToList();
            }}
            className="rounded-lg border border-slate-300 p-1.5 text-red-600 hover:bg-red-50 dark:border-slate-700 dark:hover:bg-red-900/30"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {feedback && (
        <p role="status" className="text-xs font-semibold text-blue-700 dark:text-blue-300">
          {feedback}
        </p>
      )}

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-[#0f172a]">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título del bosquejo o sermón"
          className="w-full border-b border-slate-200 bg-transparent pb-2 text-xl font-bold text-stone-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:text-stone-100"
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Serie"
              value={seriesId}
              onChange={(e) => setSeriesId(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Sin serie</option>
              {seriesList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Crear nueva serie"
              title="Crear nueva serie"
              onClick={() => setSeriesModalMode('create')}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-amber-300"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Editar serie seleccionada"
              title={seriesId ? 'Editar serie seleccionada' : 'Selecciona una serie para editarla'}
              disabled={!seriesId}
              onClick={() => setSeriesModalMode('edit')}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-amber-300"
            >
              <Pencil className="h-4 w-4" />
            </button>
          </div>

          <select
            aria-label="Estado"
            value={status}
            onChange={(e) => setStatus(e.target.value as TeachingStatusValue)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            {TEACHING_STATUSES.map((st) => (
              <option key={st} value={st}>
                {t.status[st]}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Fecha de predicación"
            value={preachDate}
            onChange={(e) => setPreachDate(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={refsRaw}
            onChange={(e) => setRefsRaw(e.target.value)}
            placeholder="Pasajes (ej. Juan 3:16, Romanos 8:1-4)"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="Etiquetas (ej. gracia, evangelio, fe)"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <input
          type="text"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Idea central / resumen pastoral (opcional)"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      <HomileticEditor content={content} onChange={setContent} />

      {seriesModalMode && (
        <SeriesQuickModal
          mode={seriesModalMode}
          initialSeries={seriesModalMode === 'edit' ? seriesList.find((s) => s.id === seriesId) ?? null : null}
          onClose={() => setSeriesModalMode(null)}
          onSubmit={async (input) => {
            if (seriesModalMode === 'create') {
              const created = await onCreateSeries({
                title: input.title,
                description: input.description,
                color: input.color,
              });
              setSeriesId(created.id);
              setFeedback(`Serie "${created.title}" creada y asignada. Pulsa Guardar para confirmar el bosquejo.`);
            } else if (input.id) {
              const updated = await onUpdateSeries({
                id: input.id,
                title: input.title,
                description: input.description,
                color: input.color,
              });
              setFeedback(`Serie "${updated.title}" actualizada.`);
            }
          }}
        />
      )}
    </section>
  );
};
