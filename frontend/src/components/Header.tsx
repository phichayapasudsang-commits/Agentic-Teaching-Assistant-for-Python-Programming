import React from 'react';
import { ScreenType, UserProfile } from '../types';

interface HeaderProps {
  currentScreen: ScreenType;
  onNavigate: (screen: ScreenType) => void;
  user: UserProfile;
  isDarkTheme: boolean;
  onToggleTheme: () => void;
  onOpenNotifications?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentScreen,
  onNavigate,
  user,
  isDarkTheme,
  onToggleTheme,
}) => {
  return (
    <header className="sticky top-0 z-50 bg-[#F8F9FA]/90 backdrop-blur-md border-b border-neutral-200/80 shrink-0">
      <div className="h-14 w-full px-4 sm:px-6 max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand & Tabs */}
        <div className="flex items-center gap-6 sm:gap-8">
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 group text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105 font-mono text-xs font-bold">
              <svg
                className="w-4 h-4 text-white"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <polyline points="4 17 10 11 4 5" />
                <line x1="12" x2="20" y1="19" y2="19" />
              </svg>
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-neutral-950">
              PyTutor Agent
            </span>
          </button>

          {/* Navigation Tabs */}
          <nav
            aria-label="Main Navigation"
            className="flex items-center gap-1.5 p-1 bg-neutral-100/80 rounded-full border border-neutral-200/60"
          >
            <button
              onClick={() => onNavigate('home')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs transition-all cursor-pointer ${
                currentScreen === 'home'
                  ? 'font-semibold bg-black text-white shadow-sm'
                  : 'font-medium text-neutral-600 hover:text-neutral-950 hover:bg-white'
              }`}
            >
              <svg
                className={`w-3.5 h-3.5 ${currentScreen === 'home' ? 'text-white' : 'text-neutral-500'}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span>Home</span>
            </button>

            <button
              onClick={() => onNavigate('catalog')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs transition-all cursor-pointer ${
                currentScreen === 'catalog' || currentScreen === 'workspace'
                  ? 'font-semibold bg-black text-white shadow-sm'
                  : 'font-medium text-neutral-600 hover:text-neutral-950 hover:bg-white'
              }`}
            >
              <svg
                className={`w-4 h-4 ${
                  currentScreen === 'catalog' || currentScreen === 'workspace'
                    ? 'text-white'
                    : 'text-neutral-500'
                }`}
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
              <span>Learning</span>
            </button>
          </nav>
        </div>

        {/* Right Utility Controls & User Profile */}
        <div className="flex items-center gap-3">
          {/* Streak Badge */}
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-neutral-200 bg-white text-xs font-semibold text-neutral-800 shadow-xs cursor-default"
            title={`Daily Streak: ${user.streakDays} Days`}
          >
            <span className="material-symbols-outlined text-sm text-neutral-900 leading-none">
              local_fire_department
            </span>
            <span className="font-mono text-[11px] font-bold">{user.streakDays}</span>
          </div>

          {/* Theme Toggle Button */}
          <button
            onClick={onToggleTheme}
            id="theme-toggle"
            title="Toggle Light/Dark Theme"
            aria-label="Toggle Light/Dark Theme"
            className="w-9 h-9 rounded-full border border-neutral-200 bg-white hover:bg-neutral-100 transition-colors flex items-center justify-center text-neutral-700 shadow-xs cursor-pointer"
          >
            {isDarkTheme ? (
              <span className="material-symbols-outlined text-[17px]">dark_mode</span>
            ) : (
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="12" cy="12" r="5" />
                <line x1="12" x2="12" y1="1" y2="3" />
                <line x1="12" x2="12" y1="21" y2="23" />
                <line x1="4.22" x2="5.64" y1="4.22" y2="5.64" />
                <line x1="18.36" x2="19.78" y1="18.36" y2="19.78" />
                <line x1="1" x2="3" y1="12" y2="12" />
                <line x1="21" x2="23" y1="12" y2="12" />
                <line x1="4.22" x2="5.64" y1="19.78" y2="18.36" />
                <line x1="18.36" x2="19.78" y1="5.64" y2="4.22" />
              </svg>
            )}
          </button>

          {/* Notifications Button */}
          <button
            className="relative w-9 h-9 rounded-full flex items-center justify-center text-neutral-600 hover:bg-neutral-100 transition-colors border border-neutral-200 bg-white shadow-xs cursor-pointer"
            title="Notifications"
            aria-label="Notifications"
            onClick={() => alert('No new unread notifications. Streak active!')}
          >
            <svg
              className="w-4 h-4 text-neutral-700"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.75"
              viewBox="0 0 24 24"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white" />
          </button>

          <div className="h-5 w-px bg-neutral-200 mx-0.5" />

          {/* Profile Avatar & Menu Link */}
          <button
            onClick={() => onNavigate('profile')}
            className={`relative flex items-center cursor-pointer group rounded-full transition-transform active:scale-95 ${
              currentScreen === 'profile' ? 'ring-2 ring-black' : ''
            }`}
            title="Open Account & Profile"
          >
            <div className="w-9 h-9 rounded-full bg-neutral-900 text-white flex items-center justify-center font-bold text-xs ring-2 ring-white shadow-sm overflow-hidden">
              <svg
                className="w-4 h-4 text-white"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.75"
                viewBox="0 0 24 24"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <span
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white"
              title="Student Status: Active"
            />
          </button>
        </div>
      </div>
    </header>
  );
};
