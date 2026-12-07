import React, { useEffect, useState } from 'react';
import {
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { SupportedLocale } from '@infrastructure/i18n';

export type ActiveTab = 'teachings' | 'series' | 'calendar' | 'bible' | 'strong' | 'notes' | 'backup';

export interface NavItem {
  readonly id: ActiveTab;
  readonly label: string;
  readonly icon: React.ReactNode;
}

interface NavUiStrings {
  readonly more: string;
  readonly moreTitle: string;
  readonly collapse: string;
  readonly expand: string;
  readonly close: string;
}

const NAV_UI_STRINGS: Record<SupportedLocale, NavUiStrings> = {
  es: { more: 'Más', moreTitle: 'Más secciones', collapse: 'Contraer menú lateral', expand: 'Expandir menú lateral', close: 'Cerrar menú' },
  en: { more: 'More', moreTitle: 'More sections', collapse: 'Collapse sidebar', expand: 'Expand sidebar', close: 'Close menu' },
  pt: { more: 'Mais', moreTitle: 'Mais seções', collapse: 'Recolher menu lateral', expand: 'Expandir menu lateral', close: 'Fechar menu' },
  de: { more: 'Mehr', moreTitle: 'Weitere Bereiche', collapse: 'Seitenleiste einklappen', expand: 'Seitenleiste ausklappen', close: 'Menü schließen' },
  fr: { more: 'Plus', moreTitle: 'Plus de sections', collapse: 'Réduire le menu', expand: 'Développer le menu', close: 'Fermer le menu' },
  hi: { more: 'अधिक', moreTitle: 'अन्य अनुभाग', collapse: 'साइडबार संक्षिप्त करें', expand: 'साइडबार विस्तृत करें', close: 'मेनू बंद करें' },
};

const MOBILE_PRIMARY_IDS: readonly ActiveTab[] = ['teachings', 'bible', 'calendar', 'strong'];
const MOBILE_SECONDARY_IDS: readonly ActiveTab[] = ['series', 'notes', 'backup'];

interface DesktopSidebarProps {
  readonly items: readonly NavItem[];
  readonly activeTab: ActiveTab;
  readonly collapsed: boolean;
  readonly locale: SupportedLocale;
  readonly onSelectTab: (tab: ActiveTab) => void;
  readonly onToggleCollapse: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  items,
  activeTab,
  collapsed,
  locale,
  onSelectTab,
  onToggleCollapse,
}) => {
  const ui = NAV_UI_STRINGS[locale];

  return (
    <aside
      aria-label="Navegación principal"
      className={`sticky top-[61px] hidden h-[calc(100vh-61px)] shrink-0 flex-col border-r border-slate-200 bg-white/95 transition-[width] duration-200 md:flex dark:border-slate-800/90 dark:bg-[#0f172a]/95 ${
        collapsed ? 'w-16' : 'w-56'
      }`}
    >
      <div className={`flex items-center border-b border-slate-100 p-2 dark:border-slate-800/80 ${collapsed ? 'justify-center' : 'justify-end'}`}>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-label={collapsed ? ui.expand : ui.collapse}
          title={collapsed ? ui.expand : ui.collapse}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden p-2">
        {items.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              title={collapsed ? item.label : undefined}
              className={`inline-flex min-h-[40px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                collapsed ? 'justify-center' : 'justify-start'
              } ${
                isActive
                  ? 'bg-blue-700 text-white shadow-sm dark:bg-blue-600'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80'
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>
    </aside>
  );
};

interface MobileBottomNavProps {
  readonly items: readonly NavItem[];
  readonly activeTab: ActiveTab;
  readonly locale: SupportedLocale;
  readonly onSelectTab: (tab: ActiveTab) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  items,
  activeTab,
  locale,
  onSelectTab,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const ui = NAV_UI_STRINGS[locale];

  const primaryItems = MOBILE_PRIMARY_IDS
    .map((id) => items.find((item) => item.id === id))
    .filter((item): item is NavItem => item !== undefined);

  const secondaryItems = MOBILE_SECONDARY_IDS
    .map((id) => items.find((item) => item.id === id))
    .filter((item): item is NavItem => item !== undefined);

  const isSecondaryActive = MOBILE_SECONDARY_IDS.includes(activeTab);

  useEffect(() => {
    if (!moreOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moreOpen]);

  const handleSelectSecondary = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMoreOpen(false);
  };

  return (
    <>
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden dark:border-slate-800 dark:bg-[#0f172a]/95"
      >
        {primaryItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMoreOpen(false);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition ${
                isActive
                  ? 'text-blue-700 dark:text-amber-300'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <span className={`rounded-full px-2.5 py-0.5 ${isActive ? 'bg-blue-50 dark:bg-amber-500/15' : ''}`}>
                {item.icon}
              </span>
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen((prev) => !prev)}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition ${
            isSecondaryActive || moreOpen
              ? 'text-blue-700 dark:text-amber-300'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <span className={`rounded-full px-2.5 py-0.5 ${isSecondaryActive || moreOpen ? 'bg-blue-50 dark:bg-amber-500/15' : ''}`}>
            <MoreHorizontal className="h-4 w-4" />
          </span>
          <span className="max-w-full truncate">{ui.more}</span>
        </button>
      </nav>

      {moreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ui.moreTitle}
          className="fixed inset-0 z-50 flex items-end bg-black/50 md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl border-t border-slate-200 bg-white p-4 pb-6 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{ui.moreTitle}</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={ui.close}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {secondaryItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSecondary(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                      isActive
                        ? 'bg-blue-700 text-white shadow-sm dark:bg-blue-600'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
