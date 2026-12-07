import React, { useEffect, useState } from 'react';
import {
  Copy,
  FileDown,
  FileText,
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

interface TeachingsWorkspaceViewProps {
  readonly teachings: readonly Teaching[];
  readonly seriesList: readonly Series[];
  readonly selectedTeaching: Teaching | null;
  readonly searchQuery: string;
  readonly t: TranslationDictionary;
  readonly onSearchChange: (q: string) => void;
  readonly onSelectTeaching: (teaching: Teaching) => void;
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
}

export const TeachingsWorkspaceView: React.FC<TeachingsWorkspaceViewProps> = ({
  teachings,
  seriesList,
  selectedTeaching,
  searchQuery,
  t,
  onSearchChange,
  onSelectTeaching,
  onCreateTeaching,
  onSaveTeaching,
  onToggleFavorite,
  onDuplicateTeaching,
  onDeleteTeaching,
  onExportTeaching,
  onOpenPulpit,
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
    setFeedback(null);
  }, [selectedTeaching]);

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

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="space-y-3 lg:col-span-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar bosquejos (FTS)..."
              className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
            />
          </div>
          <button
            type="button"
            onClick={onCreateTeaching}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{t.actions.newTeaching}</span>
          </button>
        </div>

        <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
          {teachings.length === 0 ? (
            <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500 dark:border-stone-700">
              {t.empty.teachings}
            </p>
          ) : (
            teachings.map((item) => {
              const active = selectedTeaching?.id === item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/70 shadow-sm dark:bg-teal-950/40'
                      : 'border-stone-200 bg-white hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:hover:bg-stone-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectTeaching(item)}
                      className="flex-1 text-left"
                    >
                      <p className="font-semibold text-stone-900 dark:text-stone-100">{item.title}</p>
                      <p className="mt-1 text-xs text-stone-500">
                        {t.status[item.status.value]} · {item.wordCount} palabras · ~
                        {item.estimatedMinutes} min
                      </p>
                      {item.preachDate && (
                        <p className="mt-0.5 text-xs font-medium text-teal-700 dark:text-teal-300">
                          {item.preachDate}
                        </p>
                      )}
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
                </div>
              );
            })
          )}
        </div>
      </aside>

      <div className="space-y-4 lg:col-span-8">
        {!selectedTeaching ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white/60 p-8 text-center dark:border-stone-700 dark:bg-stone-900/40">
            <FileText className="h-10 w-10 text-stone-400" />
            <p className="mt-3 text-sm text-stone-600 dark:text-stone-400">
              Selecciona un bosquejo de la lista o crea uno nuevo para comenzar a escribir.
            </p>
            <button
              type="button"
              onClick={onCreateTeaching}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" />
              {t.actions.newTeaching}
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-sm dark:border-stone-700 dark:bg-stone-900">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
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
                  title={t.actions.exportMd}
                  onClick={() => onExportTeaching(selectedTeaching, 'markdown')}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  .MD
                </button>
                <button
                  type="button"
                  title={t.actions.exportDocx}
                  onClick={() => onExportTeaching(selectedTeaching, 'docx')}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  .DOCX
                </button>
                <button
                  type="button"
                  title={t.actions.exportPdf}
                  onClick={() => onExportTeaching(selectedTeaching, 'pdf')}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  PDF
                </button>
                <button
                  type="button"
                  aria-label={t.actions.duplicate}
                  onClick={() => onDuplicateTeaching(selectedTeaching.id)}
                  className="rounded-lg border border-stone-300 p-1.5 hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={t.actions.delete}
                  onClick={() => onDeleteTeaching(selectedTeaching.id)}
                  className="rounded-lg border border-stone-300 p-1.5 text-red-600 hover:bg-red-50 dark:border-stone-700 dark:hover:bg-red-900/30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {feedback && (
              <p role="status" className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                {feedback}
              </p>
            )}

            <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-900">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título del bosquejo o sermón"
                className="w-full border-b border-stone-200 bg-transparent pb-2 text-xl font-bold text-stone-900 focus:border-teal-500 focus:outline-none dark:border-stone-700 dark:text-stone-100"
              />

              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  aria-label="Serie"
                  value={seriesId}
                  onChange={(e) => setSeriesId(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                >
                  <option value="">Sin serie</option>
                  {seriesList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Estado"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TeachingStatusValue)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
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
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={refsRaw}
                  onChange={(e) => setRefsRaw(e.target.value)}
                  placeholder="Pasajes (ej. Juan 3:16, Romanos 8:1-4)"
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                />
                <input
                  type="text"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder="Etiquetas (ej. gracia, evangelio, fe)"
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
                />
              </div>

              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Idea central / resumen pastoral (opcional)"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <HomileticEditor content={content} onChange={setContent} />
          </>
        )}
      </div>
    </div>
  );
};
