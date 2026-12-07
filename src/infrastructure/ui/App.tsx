import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  FileText,
  FolderKanban,
  Languages,
  Moon,
  ShieldCheck,
  StickyNote,
  Sun,
  UserCog,
} from 'lucide-react';
import { BibleNote } from '@domain/entities/BibleNote';
import { MinisterProfile } from '@domain/entities/MinisterProfile';
import { Series } from '@domain/entities/Series';
import { Teaching } from '@domain/entities/Teaching';
import { TeachingStatusValue } from '@domain/value-objects/TeachingStatus';
import { ExportFormat } from '@application/ports/IDocumentExporter';
import { AppContainer, createAppContainer } from '@main/container';
import {
  getDictionary,
  loadSavedLocale,
  saveLocale,
  SUPPORTED_LOCALES,
  SupportedLocale,
} from '@infrastructure/i18n';
import { TeachingsViewMode, TeachingsWorkspaceView } from './components/TeachingsWorkspaceView';
import { SeriesManagerView } from './components/SeriesManagerView';
import { PreachingCalendarView } from './components/PreachingCalendarView';
import { BibleReaderView } from './components/BibleReaderView';
import { StrongConcordanceView } from './components/StrongConcordanceView';
import { BibleNotesView } from './components/BibleNotesView';
import { BackupAndProfilesView } from './components/BackupAndProfilesView';
import { PulpitModeView } from './components/PulpitModeView';
import { ProfileEditorModal } from './components/ProfileEditorModal';
import { ActiveTab, DesktopSidebar, MobileBottomNav, NavItem } from './components/AppNavigation';
import { downloadExportedDocument, openPrintableDocument, sanitizeHtml } from './utils/sanitize';

export const App: React.FC = () => {
  const [container, setContainer] = useState<AppContainer | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [locale, setLocale] = useState<SupportedLocale>(loadSavedLocale);
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('teachings');
  const [teachingsViewMode, setTeachingsViewMode] = useState<TeachingsViewMode>('list');

  const [profiles, setProfiles] = useState<readonly MinisterProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [seriesList, setSeriesList] = useState<readonly Series[]>([]);
  const [teachings, setTeachings] = useState<readonly Teaching[]>([]);
  const [notes, setNotes] = useState<readonly BibleNote[]>([]);
  const [selectedTeaching, setSelectedTeaching] = useState<Teaching | null>(null);
  const [pulpitTeaching, setPulpitTeaching] = useState<Teaching | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingNoteRef, setPendingNoteRef] = useState<string>('');

  const t = getDictionary(locale);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    createAppContainer()
      .then(async (app) => {
        if (!active) {
          app.close();
          return;
        }
        const allProfiles = await app.profiles.list();
        setContainer(app);
        setProfiles(allProfiles);
        setActiveProfileId(allProfiles[0]?.id ?? '');
      })
      .catch((err: unknown) => {
        if (active) {
          setBootError(err instanceof Error ? err.message : 'Error inicializando SQLite local.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshProfileData = useCallback(
    async (app: AppContainer, userId: string, query: string) => {
      if (!userId) return;
      const [loadedSeries, loadedTeachings, loadedNotes] = await Promise.all([
        app.series.listByUser(userId),
        app.teachings.list({ userId, query: query || undefined }),
        app.notes.list({ userId }),
      ]);
      setSeriesList(loadedSeries);
      setTeachings(loadedTeachings);
      setNotes(loadedNotes);
      setSelectedTeaching((prev) => {
        if (!prev) return loadedTeachings[0] ?? null;
        return loadedTeachings.find((item) => item.id === prev.id) ?? loadedTeachings[0] ?? null;
      });
    },
    [],
  );

  useEffect(() => {
    if (container && activeProfileId) {
      void refreshProfileData(container, activeProfileId, searchQuery);
    }
  }, [container, activeProfileId, searchQuery, refreshProfileData]);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null;

  const handleLocaleChange = (next: SupportedLocale) => {
    setLocale(next);
    saveLocale(next);
  };

  const handleSelectNavTab = (tab: ActiveTab) => {
    if (tab === 'teachings') {
      setTeachingsViewMode('list');
    }
    setActiveTab(tab);
  };

  const handleOpenTeachingEditor = (item: Teaching) => {
    setSelectedTeaching(item);
    setTeachingsViewMode('editor');
    setActiveTab('teachings');
  };

  const handleSelectTargetTeachingId = (id: string) => {
    const found = teachings.find((item) => item.id === id) ?? null;
    setSelectedTeaching(found);
  };

  const handleCreateTeaching = async (preachDate?: string) => {
    if (!container || !activeProfileId) return;
    const created = await container.teachings.create({
      userId: activeProfileId,
      title: 'Nuevo Bosquejo Pastoral',
      content: '<p></p>',
      preachDate: preachDate ?? null,
    });
    await refreshProfileData(container, activeProfileId, searchQuery);
    setSelectedTeaching(created);
    setTeachingsViewMode('editor');
    setActiveTab('teachings');
  };

  const handleSaveTeaching = async (input: {
    id: string;
    title: string;
    content: string;
    summary: string;
    seriesId: string | null;
    status: TeachingStatusValue;
    preachDate: string | null;
    tags: string[];
    biblicalReferences: string[];
  }) => {
    if (!container || !activeProfileId) return;
    const updated = await container.teachings.update({
      ...input,
      userId: activeProfileId,
    });
    await refreshProfileData(container, activeProfileId, searchQuery);
    setSelectedTeaching(updated);
  };

  const handleInsertIntoSelected = async (htmlSnippet: string) => {
    if (!container || !activeProfileId || !selectedTeaching) return;
    const safeSnippet = sanitizeHtml(htmlSnippet);
    const updated = await container.teachings.update({
      id: selectedTeaching.id,
      userId: activeProfileId,
      content: `${selectedTeaching.content}\n${safeSnippet}`,
    });
    await refreshProfileData(container, activeProfileId, searchQuery);
    setSelectedTeaching(updated);
    setTeachingsViewMode('editor');
    setActiveTab('teachings');
  };

  const handleExportTeaching = async (teaching: Teaching, format: ExportFormat) => {
    if (!container) return;
    const series = seriesList.find((s) => s.id === teaching.seriesId) ?? null;
    const exported = await container.exporter.exportTeaching(teaching, format, series, activeProfile);
    if (format === 'pdf' && typeof exported.data === 'string') {
      openPrintableDocument(exported.data);
      return;
    }
    downloadExportedDocument(exported);
  };

  const handleExportBackup = async () => {
    if (!container || !activeProfileId) return;
    const envelope = await container.exportBackup.execute(activeProfileId);
    downloadExportedDocument({
      fileName: `biblioteca-pastoral-v3-backup-${new Date().toISOString().slice(0, 10)}.json`,
      mimeType: 'application/json;charset=utf-8',
      data: JSON.stringify(envelope, null, 2),
    });
  };

  if (bootError) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div role="alert" className="max-w-md rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
          <h1 className="font-bold">Error al iniciar Biblioteca Pastoral</h1>
          <p className="mt-2 text-sm">{bootError}</p>
        </div>
      </main>
    );
  }

  if (!container || !activeProfile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6 dark:bg-[#070c1a]">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Iniciando base de datos local SQLite...
        </p>
      </main>
    );
  }

  const navItems: readonly NavItem[] = [
    { id: 'teachings', label: t.nav.teachings, icon: <FileText className="h-4 w-4" /> },
    { id: 'series', label: t.nav.series, icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'calendar', label: t.nav.calendar, icon: <Calendar className="h-4 w-4" /> },
    { id: 'bible', label: t.nav.bible, icon: <BookOpen className="h-4 w-4" /> },
    { id: 'strong', label: t.nav.strong, icon: <Languages className="h-4 w-4" /> },
    { id: 'notes', label: t.nav.notes, icon: <StickyNote className="h-4 w-4" /> },
    { id: 'backup', label: t.nav.backup, icon: <ShieldCheck className="h-4 w-4" /> },
  ];

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-slate-100 text-slate-900 dark:bg-[#070c1a] dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800/90 dark:bg-[#0f172a]/95">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/icon-192.png"
              alt="Escudo Biblioteca Pastoral"
              className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-amber-500/40"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold leading-tight text-slate-900 dark:text-slate-50">{t.appName}</h1>
                <span className="hidden shrink-0 rounded-full border border-amber-500/30 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 sm:inline dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300">
                  {t.freeBadge}
                </span>
              </div>
              <p className="hidden truncate text-xs text-slate-500 sm:block dark:text-slate-400">{t.tagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <select
                aria-label={t.actions.switchProfile}
                value={activeProfileId}
                onChange={(e) => setActiveProfileId(e.target.value)}
                className="max-w-[140px] truncate rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium sm:max-w-none dark:border-slate-700 dark:bg-slate-900"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Editar datos del perfil ministerial"
                title="Editar datos del perfil ministerial (Autor en PDF)"
                onClick={() => setProfileModalOpen(true)}
                className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-amber-300"
              >
                <UserCog className="h-4 w-4" />
              </button>
            </div>

            <select
              aria-label="Idioma"
              value={locale}
              onChange={(e) => handleLocaleChange(e.target.value as SupportedLocale)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              aria-label="Cambiar tema claro u oscuro"
              onClick={() => setDarkMode((d) => !d)}
              className="rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-amber-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <div className="flex min-w-0 flex-1">
        <DesktopSidebar
          items={navItems}
          activeTab={activeTab}
          collapsed={sidebarCollapsed}
          locale={locale}
          onSelectTab={handleSelectNavTab}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {activeTab === 'teachings' && (
          <TeachingsWorkspaceView
            teachings={teachings}
            seriesList={seriesList}
            selectedTeaching={selectedTeaching}
            viewMode={teachingsViewMode}
            searchQuery={searchQuery}
            t={t}
            onSearchChange={setSearchQuery}
            onOpenTeaching={handleOpenTeachingEditor}
            onBackToList={() => setTeachingsViewMode('list')}
            onCreateTeaching={() => handleCreateTeaching()}
            onSaveTeaching={handleSaveTeaching}
            onToggleFavorite={async (id) => {
              await container.teachings.toggleFavorite(id, activeProfileId);
              await refreshProfileData(container, activeProfileId, searchQuery);
            }}
            onDuplicateTeaching={async (id) => {
              const copy = await container.teachings.duplicate(id, activeProfileId);
              await refreshProfileData(container, activeProfileId, searchQuery);
              setSelectedTeaching(copy);
            }}
            onDeleteTeaching={async (id) => {
              await container.teachings.delete(id, activeProfileId);
              await refreshProfileData(container, activeProfileId, searchQuery);
            }}
            onExportTeaching={handleExportTeaching}
            onOpenPulpit={setPulpitTeaching}
            onCreateSeries={async (input) => {
              const created = await container.series.create({ ...input, userId: activeProfileId });
              await refreshProfileData(container, activeProfileId, searchQuery);
              return created;
            }}
            onUpdateSeries={async (input) => {
              const updated = await container.series.update({ ...input, userId: activeProfileId });
              await refreshProfileData(container, activeProfileId, searchQuery);
              return updated;
            }}
          />
        )}

        {activeTab === 'series' && (
          <SeriesManagerView
            seriesList={seriesList}
            teachings={teachings}
            t={t}
            onCreateSeries={async (input) => {
              await container.series.create({ ...input, userId: activeProfileId });
              await refreshProfileData(container, activeProfileId, searchQuery);
            }}
            onUpdateSeries={async (input) => {
              await container.series.update({ ...input, userId: activeProfileId });
              await refreshProfileData(container, activeProfileId, searchQuery);
            }}
            onDeleteSeries={async (seriesId) => {
              await container.series.delete(seriesId, activeProfileId);
              await refreshProfileData(container, activeProfileId, searchQuery);
            }}
            onOpenTeaching={handleOpenTeachingEditor}
          />
        )}

        {activeTab === 'calendar' && (
          <PreachingCalendarView
            teachings={teachings}
            seriesList={seriesList}
            onOpenTeaching={handleOpenTeachingEditor}
            onCreateOnDate={(isoDate) => void handleCreateTeaching(isoDate)}
          />
        )}

        {activeTab === 'bible' && (
          <BibleReaderView
            bibleRepo={container.bible}
            teachings={teachings}
            selectedTeachingId={selectedTeaching?.id ?? ''}
            onSelectTeachingId={handleSelectTargetTeachingId}
            onCreateTeaching={() => void handleCreateTeaching()}
            onInsertVerse={selectedTeaching ? handleInsertIntoSelected : undefined}
            onCreateNoteForRef={(refStr) => {
              setPendingNoteRef(refStr);
              setActiveTab('notes');
            }}
          />
        )}

        {activeTab === 'strong' && (
          <StrongConcordanceView
            strongRepo={container.strong}
            teachings={teachings}
            selectedTeachingId={selectedTeaching?.id ?? ''}
            onSelectTeachingId={handleSelectTargetTeachingId}
            onCreateTeaching={() => void handleCreateTeaching()}
            onInsertStrong={selectedTeaching ? handleInsertIntoSelected : undefined}
          />
        )}

        {activeTab === 'notes' && (
          <BibleNotesView
            notes={notes}
            teachings={teachings}
            selectedTeachingId={selectedTeaching?.id ?? ''}
            initialReference={pendingNoteRef}
            t={t}
            onSelectTeachingId={handleSelectTargetTeachingId}
            onCreateTeaching={() => void handleCreateTeaching()}
            onCreateNote={async (input) => {
              await container.notes.create({ ...input, userId: activeProfileId });
              await refreshProfileData(container, activeProfileId, searchQuery);
            }}
            onDeleteNote={async (noteId) => {
              await container.notes.delete(noteId, activeProfileId);
              await refreshProfileData(container, activeProfileId, searchQuery);
            }}
            onInsertNote={selectedTeaching ? handleInsertIntoSelected : undefined}
          />
        )}

        {activeTab === 'backup' && (
          <BackupAndProfilesView
            profiles={profiles}
            activeProfile={activeProfile}
            t={t}
            onSelectProfile={setActiveProfileId}
            onCreateProfile={async (input) => {
              const created = await container.profiles.create(input);
              const updated = await container.profiles.list();
              setProfiles(updated);
              setActiveProfileId(created.id);
            }}
            onExportBackup={handleExportBackup}
            onImportBackup={async (jsonText) => {
              const result = await container.importBackup.execute(jsonText, activeProfileId);
              await refreshProfileData(container, activeProfileId, searchQuery);
              return result;
            }}
          />
        )}
          </main>

          <footer className="mt-12 border-t border-slate-200 px-4 py-6 pb-20 text-center text-xs text-slate-500 md:pb-6 dark:border-slate-800 dark:text-slate-400">
            Biblioteca Pastoral · Tech Service — Desarrollo de Aplicaciones · Ángel Castillo · 100% Libre y Gratuito para la Obra Cristiana (Romanos 12:6-8)
          </footer>
        </div>
      </div>

      <MobileBottomNav
        items={navItems}
        activeTab={activeTab}
        locale={locale}
        onSelectTab={handleSelectNavTab}
      />

      {profileModalOpen && (
        <ProfileEditorModal
          profile={activeProfile}
          onClose={() => setProfileModalOpen(false)}
          onSave={async (input) => {
            await container.profiles.update(input);
            const updatedProfiles = await container.profiles.list();
            setProfiles(updatedProfiles);
          }}
        />
      )}

      {pulpitTeaching && (
        <PulpitModeView
          teaching={pulpitTeaching}
          t={t}
          onExit={() => setPulpitTeaching(null)}
        />
      )}
    </div>
  );
};
