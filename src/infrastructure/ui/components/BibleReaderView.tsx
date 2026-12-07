import React, { useEffect, useState } from 'react';
import { BookOpen, Globe, HardDrive, PlusCircle, Search, StickyNote } from 'lucide-react';
import { BIBLE_VERSION_CATALOG, OFFLINE_DEFAULT_VERSION } from '@domain/value-objects/BibleVersion';
import { Teaching } from '@domain/entities/Teaching';
import { BibleVerseRecord, IBibleRepository } from '@application/ports/IBibleRepository';
import { BIBLE_BOOKS } from '@infrastructure/bibles/bibleBooks';
import { TargetTeachingBar } from './TargetTeachingBar';

interface BibleReaderViewProps {
  readonly bibleRepo: IBibleRepository;
  readonly teachings: readonly Teaching[];
  readonly selectedTeachingId: string;
  readonly onSelectTeachingId: (id: string) => void;
  readonly onCreateTeaching: () => void;
  readonly onInsertVerse?: (formattedHtml: string) => void;
  readonly onCreateNoteForRef?: (refString: string) => void;
}

export const BibleReaderView: React.FC<BibleReaderViewProps> = ({
  bibleRepo,
  teachings,
  selectedTeachingId,
  onSelectTeachingId,
  onCreateTeaching,
  onInsertVerse,
  onCreateNoteForRef,
}) => {
  const [selectedBook, setSelectedBook] = useState<string>('Juan');
  const [chapter, setChapter] = useState<number>(3);
  const [selectedVersion, setSelectedVersion] = useState<string>(OFFLINE_DEFAULT_VERSION);
  const [usedFallback, setUsedFallback] = useState<boolean>(false);
  const [verses, setVerses] = useState<readonly BibleVerseRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<readonly BibleVerseRecord[] | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const activeVersionMeta =
    BIBLE_VERSION_CATALOG.find((v) => v.code === selectedVersion) ?? BIBLE_VERSION_CATALOG[0]!;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    bibleRepo
      .getChapter(selectedBook, chapter, selectedVersion)
      .then((res) => {
        if (active) {
          setVerses(res.verses);
          setUsedFallback(res.usedFallback);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setVerses([]);
          setUsedFallback(false);
          setError(err instanceof Error ? err.message : 'Error cargando capítulo.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bibleRepo, selectedBook, chapter, selectedVersion]);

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
            Lector Bíblico ({activeVersionMeta.code})
          </h2>
          <p className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
            {activeVersionMeta.isOffline ? (
              <HardDrive className="h-3.5 w-3.5 text-teal-600" />
            ) : (
              <Globe className="h-3.5 w-3.5 text-sky-600" />
            )}
            <span>{activeVersionMeta.licenseNotice}</span>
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

      <TargetTeachingBar
        teachings={teachings}
        selectedTeachingId={selectedTeachingId}
        onSelectTeachingId={onSelectTeachingId}
        onCreateTeaching={onCreateTeaching}
      />

      {!searchResults && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-700 dark:bg-stone-900">
          <select
            aria-label="Versión bíblica"
            value={selectedVersion}
            onChange={(e) => setSelectedVersion(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium dark:border-stone-700 dark:bg-stone-800"
          >
            <optgroup label="Offline (Dominio Público)">
              {BIBLE_VERSION_CATALOG.filter((v) => v.isOffline).map((v) => (
                <option key={v.code} value={v.code}>
                  {v.code} — {v.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Online por API (con caché temporal)">
              {BIBLE_VERSION_CATALOG.filter((v) => !v.isOffline).map((v) => (
                <option key={v.code} value={v.code}>
                  {v.code} — {v.name}
                </option>
              ))}
            </optgroup>
          </select>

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

      {usedFallback && !searchResults && (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
        >
          No se pudo consultar {selectedVersion} en línea. Mostrando texto local de respaldo (RVR1909 — Dominio Público).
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
                            `<blockquote><p>“${v.text}” — <strong>${refLabel} (${v.versionCode})</strong></p></blockquote>`,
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
