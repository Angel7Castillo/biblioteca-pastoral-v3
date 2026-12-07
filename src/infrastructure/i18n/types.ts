export type SupportedLocale = 'es' | 'en' | 'pt' | 'de' | 'fr' | 'hi';

export interface TranslationDictionary {
  readonly appName: string;
  readonly tagline: string;
  readonly freeBadge: string;
  readonly nav: {
    readonly teachings: string;
    readonly series: string;
    readonly calendar: string;
    readonly bible: string;
    readonly strong: string;
    readonly notes: string;
    readonly backup: string;
  };
  readonly actions: {
    readonly newTeaching: string;
    readonly newSeries: string;
    readonly newNote: string;
    readonly save: string;
    readonly saved: string;
    readonly delete: string;
    readonly cancel: string;
    readonly duplicate: string;
    readonly pulpitMode: string;
    readonly exportMd: string;
    readonly exportDocx: string;
    readonly exportPdf: string;
    readonly exportBackup: string;
    readonly importBackup: string;
    readonly insertInEditor: string;
    readonly switchProfile: string;
  };
  readonly status: {
    readonly DRAFT: string;
    readonly IN_PROGRESS: string;
    readonly COMPLETED: string;
    readonly ARCHIVED: string;
  };
  readonly empty: {
    readonly teachings: string;
    readonly series: string;
    readonly notes: string;
  };
  readonly pulpit: {
    readonly title: string;
    readonly exit: string;
    readonly timerMinutes: string;
    readonly start: string;
    readonly pause: string;
    readonly reset: string;
    readonly warning5Min: string;
    readonly timeUp: string;
  };
}
