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
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-xs dark:border-blue-900 dark:bg-blue-950/40">
      <div className="flex flex-wrap items-center gap-2">
        <FileText className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-300" />
        <label htmlFor="target-teaching-select" className="font-semibold text-blue-900 dark:text-blue-200">
          Insertar en bosquejo:
        </label>
        {teachings.length > 0 ? (
          <select
            id="target-teaching-select"
            aria-label="Bosquejo destino para insertar"
            value={selectedTeachingId}
            onChange={(e) => onSelectTeachingId(e.target.value)}
            className="max-w-[260px] truncate rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 focus:border-blue-700 focus:outline-none sm:max-w-xs dark:border-blue-800 dark:bg-[#0f172a] dark:text-stone-100"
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
        className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
      >
        <Plus className="h-3.5 w-3.5" />
        Nuevo bosquejo
      </button>
    </div>
  );
};
