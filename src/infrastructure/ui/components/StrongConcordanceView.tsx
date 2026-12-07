import React, { useState } from 'react';
import { Languages, PlusCircle, Search } from 'lucide-react';
import { StrongEntry } from '@domain/entities/StrongEntry';
import { Teaching } from '@domain/entities/Teaching';
import { IStrongConcordanceRepository } from '@application/ports/IStrongConcordanceRepository';
import { TargetTeachingBar } from './TargetTeachingBar';

interface StrongConcordanceViewProps {
  readonly strongRepo: IStrongConcordanceRepository;
  readonly teachings: readonly Teaching[];
  readonly selectedTeachingId: string;
  readonly onSelectTeachingId: (id: string) => void;
  readonly onCreateTeaching: () => void;
  readonly onInsertStrong?: (formattedHtml: string) => void;
}

export const StrongConcordanceView: React.FC<StrongConcordanceViewProps> = ({
  strongRepo,
  teachings,
  selectedTeachingId,
  onSelectTeachingId,
  onCreateTeaching,
  onInsertStrong,
}) => {
  const [query, setQuery] = useState<string>('G26');
  const [results, setResults] = useState<readonly StrongEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searched, setSearched] = useState<boolean>(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const items = await strongRepo.search(query, 25);
      setResults(items);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold text-stone-900 dark:text-stone-100">
          <Languages className="h-5 w-5 text-blue-700" />
          Concordancia Strong Offline (Hebreo y Griego)
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Busca por código Strong (ej. G26, H430), transliteración (agape, shalom) o término en español.
        </p>
      </div>

      <TargetTeachingBar
        teachings={teachings}
        selectedTeachingId={selectedTeachingId}
        onSelectTeachingId={onSelectTeachingId}
        onCreateTeaching={onCreateTeaching}
      />

      <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej: G26, H430, agape, gracia..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          Consultar Strong
        </button>
      </form>

      {loading && <p className="py-6 text-center text-sm text-stone-500">Consultando léxico...</p>}

      {!loading && searched && results.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-stone-500 dark:border-slate-700 dark:bg-[#0f172a]">
          No se encontraron entradas Strong para &ldquo;{query}&rdquo;.
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {results.map((entry) => (
          <article
            key={entry.code}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-[#0f172a]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md border border-amber-500/30 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300">
                  {entry.code} · {entry.testament === 'NT' ? 'Griego (NT)' : 'Hebreo (AT)'}
                </span>
                <span className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                  {entry.lemma}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-300">
                {entry.transliteration}
                {entry.pronunciation ? ` (${entry.pronunciation})` : ''}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                {entry.definition}
              </p>
            </div>
            {onInsertStrong && (
              <div className="mt-3 pt-2 border-t border-stone-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    onInsertStrong(
                      `<p><strong>Strong ${entry.code} (${entry.lemma} · ${entry.transliteration}):</strong> ${entry.definition}</p>`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-300"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Insertar en bosquejo
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};
