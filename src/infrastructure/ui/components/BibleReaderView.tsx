import React, { useEffect, useState } from 'react';
import { BookOpen, PlusCircle, Search, StickyNote } from 'lucide-react';
import { BibleVerseRecord, IBibleRepository } from '@application/ports/IBibleRepository';
import { BIBLE_BOOKS } from '@infrastructure/bibles/bibleBooks';

interface BibleReaderViewProps {
  readonly bibleRepo: IBibleRepository;
  readonly onInsertVerse?: (formattedHtml: string) => void;
  readonly onCreateNoteForRef?: (refString: string) => void;
}

export const BibleReaderView: React.FC<BibleReaderViewProps> = ({
  bibleRepo,
  onInsertVerse,
  onCreateNoteForRef,
}) => {
  const [selectedBook, setSelectedBook] = useState<string>('Juan');
  const [chapter, setChapter] = useState<number>(3);
  const [verses, setVerses] = useState<readonly BibleVerseRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<readonly BibleVerseRecord[] | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    bibleRepo
      .getChapter(selectedBook, chapter, 'RVR1909')
      .then((res) => {
        if (active) setVerses(res.verses);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Error cargando capítulo.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bibleRepo, selectedBook, chapter]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const matches = await bibleRepo.searchVerses(searchQuery, 'RVR1909', 40);
      setSearchResults(matches);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error buscando versículos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-stone-900 dark:text-stone-100">
            <BookOpen className="h-5 w-5 text-teal-600" />
            Lector Bíblico Offline (RVR1909)
          </h2>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Texto de Dominio Público disponible 100% sin conexión.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar palabra en la Biblia..."
              className="rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            Buscar
          </button>
          {searchResults && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchResults(null);
              }}
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
            >
              Ver capítulo
            </button>
          )}
        </form>
      </div>

      {!searchResults && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-700 dark:bg-stone-900">
          <select
            aria-label="Libro bíblico"
            value={selectedBook}
            onChange={(e) => {
              setSelectedBook(e.target.value);
              setChapter(1);
            }}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium dark:border-stone-700 dark:bg-stone-800"
          >
            {BIBLE_BOOKS.map((book) => (
              <option key={book.abbrev} value={book.esName}>
                {book.esName}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 text-sm font-medium">
            Capítulo:
            <input
              type="number"
              min={1}
              max={150}
              value={chapter}
              onChange={(e) => setChapter(Math.max(1, Number(e.target.value) || 1))}
              className="w-20 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
            />
          </label>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-stone-500">Cargando Escrituras...</p>
      ) : (
        <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-700 dark:bg-stone-900">
          {(searchResults ?? verses).length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">
              No se encontraron versículos para tu búsqueda.
            </p>
          ) : (
            (searchResults ?? verses).map((v) => {
              const refLabel = `${v.book} ${v.chapter}:${v.verse}`;
              return (
                <div
                  key={`${v.book}-${v.chapter}-${v.verse}`}
                  className="group flex items-start justify-between gap-3 rounded-lg p-2 hover:bg-stone-50 dark:hover:bg-stone-800/60"
                >
                  <p className="font-serif text-base leading-relaxed">
                    <span className="mr-2 font-sans text-xs font-bold text-teal-700 dark:text-teal-400">
                      {searchResults ? refLabel : v.verse}
                    </span>
                    {v.text}
                  </p>
                  <div className="flex shrink-0 items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                    {onInsertVerse && (
                      <button
                        type="button"
                        title="Insertar cita en bosquejo"
                        onClick={() =>
                          onInsertVerse(
                            `<blockquote><p>“${v.text}” — <strong>${refLabel} (RVR1909)</strong></p></blockquote>`,
                          )
                        }
                        className="rounded p-1.5 text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-900/40"
                      >
                        <PlusCircle className="h-4 w-4" />
                      </button>
                    )}
                    {onCreateNoteForRef && (
                      <button
                        type="button"
                        title="Crear nota bíblica en este versículo"
                        onClick={() => onCreateNoteForRef(refLabel)}
                        className="rounded p-1.5 text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-900/40"
                      >
                        <StickyNote className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
};
