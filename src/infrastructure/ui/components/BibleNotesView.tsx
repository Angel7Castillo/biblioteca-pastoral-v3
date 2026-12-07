import React, { useState } from 'react';
import { Plus, StickyNote, Trash2 } from 'lucide-react';
import { BibleNote } from '@domain/entities/BibleNote';
import { TranslationDictionary } from '@infrastructure/i18n';

interface BibleNotesViewProps {
  readonly notes: readonly BibleNote[];
  readonly initialReference?: string;
  readonly t: TranslationDictionary;
  readonly onCreateNote: (input: { reference: string; content: string; tags: string[] }) => Promise<void>;
  readonly onDeleteNote: (noteId: string) => Promise<void>;
}

export const BibleNotesView: React.FC<BibleNotesViewProps> = ({
  notes,
  initialReference = '',
  t,
  onCreateNote,
  onDeleteNote,
}) => {
  const [reference, setReference] = useState(initialReference || 'Juan 3:16');
  const [content, setContent] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const tags = tagsRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      await onCreateNote({ reference, content, tags });
      setContent('');
      setTagsRaw('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la nota.');
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold text-stone-900 dark:text-stone-100">
          <StickyNote className="h-5 w-5 text-teal-600" />
          Notas Bíblicas Exegéticas
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Registra observaciones exegéticas vinculadas a pasajes bíblicos validados.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-900"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Referencia (ej. Juan 3:16 o Romanos 8:1-4)"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          />
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="Etiquetas separadas por coma (ej. griego, gracia)"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          />
        </div>
        <textarea
          required
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Escribe tu nota exegética o comentario pastoral..."
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            {t.actions.newNote}
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
          {t.empty.notes}
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {notes.map((note) => (
            <article
              key={note.id}
              className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-900"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                  {note.reference.toCanonical()}
                </span>
                <button
                  type="button"
                  aria-label="Eliminar nota"
                  onClick={() => onDeleteNote(note.id)}
                  className="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                {note.content}
              </p>
              {note.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {note.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
