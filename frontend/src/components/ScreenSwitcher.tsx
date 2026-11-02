import React, { useState } from 'react';
import { ScreenType } from '../types';

interface ScreenSwitcherProps {
  currentScreen: ScreenType;
  onSelectScreen: (screen: ScreenType) => void;
}

const SCREENS: { id: ScreenType; label: string; icon: string; num: string }[] = [
  { id: 'home', label: 'Home', icon: 'home', num: '1' },
  { id: 'catalog', label: 'Topics Catalog', icon: 'grid_view', num: '2' },
  { id: 'workspace', label: 'Coding Lab', icon: 'terminal', num: '3' },
  { id: 'profile', label: 'Profile & Settings', icon: 'account_circle', num: '4' },
  { id: 'pretest', label: 'Diagnostic Pretest', icon: 'fact_check', num: '5' },
  { id: 'login', label: 'Auth / Login', icon: 'lock', num: '6' },
];

export const ScreenSwitcher: React.FC<ScreenSwitcherProps> = ({
  currentScreen,
  onSelectScreen,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  if (isCollapsed) {
    return (
      <aside
        aria-label="Screen Switcher Toggle"
        className="fixed bottom-2 right-4 z-50 transition-all"
      >
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/90 hover:bg-black text-white text-[11px] font-semibold shadow-lg backdrop-blur-md border border-white/20 transition-all cursor-pointer hover:scale-105 active:scale-95"
          title="Show Screen Switcher"
        >
          <span className="material-symbols-outlined text-xs">tune</span>
          <span>Screens</span>
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Screen Switcher"
      className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-50 bg-white/95 dark:bg-[#1a1b20]/95 backdrop-blur-md border border-neutral-300/80 dark:border-neutral-700/80 shadow-[0_6px_25px_rgba(0,0,0,0.12)] rounded-full px-2 py-1 flex items-center gap-1 transition-all max-w-[95vw] overflow-x-auto"
    >
      <div className="hidden sm:flex items-center gap-1 pl-1.5 pr-1 text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
        <span>Screens:</span>
      </div>

      <nav aria-label="Available Screens" className="flex items-center gap-1">
        {SCREENS.map(s => {
          const isActive = currentScreen === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectScreen(s.id)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-black text-white font-bold shadow-xs scale-102'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 font-medium'
              }`}
            >
              <span className="font-mono text-[9px] opacity-70">#{s.num}</span>
              <span className="material-symbols-outlined text-[13px] leading-none">{s.icon}</span>
              <span className="hidden md:inline">{s.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <button
        type="button"
        onClick={() => setIsCollapsed(true)}
        className="ml-1 p-1 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
        title="Minimize Switcher"
      >
        <span className="material-symbols-outlined text-xs leading-none">close</span>
      </button>
    </aside>
  );
};
