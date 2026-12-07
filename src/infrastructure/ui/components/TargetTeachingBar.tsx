import React from 'react';
import { FileText, Plus } from 'lucide-react';
import { Teaching } from '@domain/entities/Teaching';

interface TargetTeachingBarProps {
  readonly teachings: readonly Teaching[];
  readonly selectedTeachingId: string;
  readonly onSelectTeachingId: (id: string) => void;
  readonly onCreateTeaching: () => void;
}

export const TargetTeachingBar: React.FC<TargetTeachingBarProps> = ({
  teachings,
  selectedTeachingId,
  onSelectTeachingId,
  onCreateTeaching,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200/80 bg-teal-50/70 px-3.5 py-2.5 text-xs dark:border-teal-900 dark:bg-teal-950/40">
      <div className="flex flex-wrap items-center gap-2">
        <FileText className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300" />
        <label htmlFor="target-teaching-select" className="font-semibold text-teal-900 dark:text-teal-200">
          Insertar en bosquejo:
        </label>
        {teachings.length > 0 ? (
          <select
            id="target-teaching-select"
            aria-label="Bosquejo destino para insertar"
            value={selectedTeachingId}
            onChange={(e) => onSelectTeachingId(e.target.value)}
            className="max-w-[260px] truncate rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 focus:border-teal-600 focus:outline-none sm:max-w-xs dark:border-teal-800 dark:bg-stone-900 dark:text-stone-100"
          >
            {teachings.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-stone-600 dark:text-stone-300">
            Aún no tienes bosquejos creados.
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onCreateTeaching}
        className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-teal-700"
      >
        <Plus className="h-3.5 w-3.5" />
        Nuevo bosquejo
      </button>
    </div>
  );
};
