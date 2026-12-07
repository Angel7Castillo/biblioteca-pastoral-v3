import React, { useState } from 'react';
import { Download, ShieldCheck, Upload, UserPlus, Users } from 'lucide-react';
import { MinisterProfile } from '@domain/entities/MinisterProfile';
import { ImportBackupResult } from '@application/use-cases/ImportBackupUseCase';
import { TranslationDictionary } from '@infrastructure/i18n';

interface BackupAndProfilesViewProps {
  readonly profiles: readonly MinisterProfile[];
  readonly activeProfile: MinisterProfile;
  readonly t: TranslationDictionary;
  readonly onSelectProfile: (profileId: string) => void;
  readonly onCreateProfile: (input: { name: string; churchName?: string; role?: string }) => Promise<void>;
  readonly onExportBackup: () => Promise<void>;
  readonly onImportBackup: (jsonText: string) => Promise<ImportBackupResult>;
}

export const BackupAndProfilesView: React.FC<BackupAndProfilesViewProps> = ({
  profiles,
  activeProfile,
  t,
  onSelectProfile,
  onCreateProfile,
  onExportBackup,
  onImportBackup,
}) => {
  const [name, setName] = useState('');
  const [churchName, setChurchName] = useState('');
  const [importSummary, setImportSummary] = useState<ImportBackupResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await onCreateProfile({ name, churchName: churchName || undefined });
      setName('');
      setChurchName('');
      setStatusMessage('Perfil ministerial creado correctamente.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el perfil.');
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setImportSummary(null);
    try {
      const text = await file.text();
      const result = await onImportBackup(text);
      setImportSummary(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error importando el archivo de respaldo.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <section className="space-y-8">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-[#0f172a]">
        <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900 dark:text-stone-100">
          <ShieldCheck className="h-5 w-5 text-blue-700" />
          Respaldo Completo v3 y Migración v1 / v2 → v3
        </h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          Tus datos viven 100% en tu dispositivo (SQLite local). Exporta respaldos completos o importa tus archivos JSON de Biblioteca Pastoral v1/v2 sin pérdida de datos.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <Download className="h-4 w-4" />
            {t.actions.exportBackup}
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-stone-100 dark:border-slate-700 dark:hover:bg-stone-800">
            <Upload className="h-4 w-4" />
            {t.actions.importBackup}
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileImport}
              className="hidden"
            />
          </label>
        </div>

        {importSummary && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200"
          >
            <p className="font-semibold">
              Migración completada (formato origen v{importSummary.sourceVersion}):
            </p>
            <ul className="mt-1 list-disc pl-5">
              <li>Series importadas: {importSummary.seriesImported}</li>
              <li>
                Bosquejos importados: {importSummary.teachingsImported} (omitidos por duplicado:{' '}
                {importSummary.teachingsSkipped})
              </li>
              <li>
                Notas bíblicas importadas: {importSummary.bibleNotesImported} (omitidas:{' '}
                {importSummary.bibleNotesSkipped})
              </li>
            </ul>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-[#0f172a]">
        <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900 dark:text-stone-100">
          <Users className="h-5 w-5 text-blue-700" />
          Perfiles Ministeriales Locales (Aislamiento Multi-Perfil)
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {profiles.map((profile) => {
            const isActive = profile.id === activeProfile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => onSelectProfile(profile.id)}
                className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
                  isActive
                    ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40'
                    : 'border-slate-200 hover:bg-stone-50 dark:border-slate-700 dark:hover:bg-stone-800'
                }`}
              >
                <div>
                  <p className="font-semibold text-stone-900 dark:text-stone-100">{profile.name}</p>
                  <p className="text-xs text-stone-500">
                    {profile.churchName ?? 'Iglesia Local'} {profile.role ? `· ${profile.role}` : ''}
                  </p>
                </div>
                {isActive && (
                  <span className="rounded-full bg-blue-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                    Activo
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCreateProfile} className="mt-5 grid gap-3 sm:grid-cols-12">
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del nuevo perfil (ej. Maestra Ana)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5 dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="text"
            value={churchName}
            onChange={(e) => setChurchName(e.target.value)}
            placeholder="Iglesia / Ministerio (opcional)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5 dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 sm:col-span-2 dark:bg-blue-700 dark:hover:bg-blue-800"
          >
            <UserPlus className="h-4 w-4" />
            Crear
          </button>
        </form>

        {statusMessage && (
          <p role="status" className="mt-3 text-sm font-medium text-blue-700 dark:text-blue-300">
            {statusMessage}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-red-600">
            {error}
          </p>
        )}
      </div>
    </section>
  );
};
