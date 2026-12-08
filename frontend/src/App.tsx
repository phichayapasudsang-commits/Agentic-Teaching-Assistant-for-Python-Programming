/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { AppView, UserProfile, Badge } from './types/index.ts';
import { api } from './services/api.ts';
import { NotionSidebar } from './components/NotionSidebar.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { TopicsView } from './components/TopicsView.tsx';
import { LearningView } from './components/LearningView.tsx';
import { AccountView } from './components/AccountView.tsx';
import { LoginView } from './components/LoginView.tsx';

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>(() =>
    api.auth.hasStoredSession() ? 'home' : 'login',
  );
  const [user, setUser] = useState<UserProfile | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [initializationError, setInitializationError] = useState('');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);

  // Sync hash routing e.g. #home, #topics, #learning, #account, #login
  useEffect(() => {
    const parseHash = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (hash === 'pretest') {
        setCurrentView('learning');
        window.location.hash = 'learning';
        return;
      }
      const validViews: AppView[] = ['home', 'topics', 'learning', 'account', 'login'];
      if (validViews.includes(hash as AppView)) {
        setCurrentView(hash as AppView);
      }
    };

    parseHash();
    window.addEventListener('hashchange', parseHash);
    return () => window.removeEventListener('hashchange', parseHash);
  }, []);

  // Initialize data and theme
  useEffect(() => {
    const init = async () => {
      try {
        const u = await api.auth.getCurrentUser();
        if (!u) {
          setCurrentView('login');
          return;
        }
        setUser(u);
        setBadges(await api.badges.list());

        const isDark = u.themePreference === 'dark';
        setDarkMode(isDark);
        document.documentElement.classList.toggle('dark', isDark);
      } catch (error) {
        setInitializationError(error instanceof Error ? error.message : 'Unable to load your account');
      }
    };
    init();
  }, []);

  const [targetTopicId, setTargetTopicId] = useState<string>('topic-3');

  const navigateTo = (view: AppView, targetTopic?: string) => {
    setCurrentView(view);
    if (targetTopic) {
      setTargetTopicId(targetTopic);
      if (targetTopic.startsWith('session-')) api.sessions.setActiveSessionId(targetTopic);
    }
    try {
      if (window.location.hash !== `#${view}`) {
        window.location.hash = view;
      }
    } catch (_) {}
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (_) {}
  };

  const handleToggleTheme = () => {
    const newDark = !darkMode;
    setDarkMode(newDark);
    if (newDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (user) {
      api.auth.updateProfile({ themePreference: newDark ? 'dark' : 'light' });
    }
  };

  const handleThemeSelect = (theme: 'auto' | 'light' | 'dark') => {
    const isDark =
      theme === 'dark' ||
      (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (user) {
      const updated = { ...user, themePreference: theme };
      setUser(updated);
      api.auth.updateProfile({ themePreference: theme });
    }
  };

  const handleLoginSuccess = async (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    const isDark = loggedInUser.themePreference === 'dark'
      || (loggedInUser.themePreference === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setDarkMode(isDark);
    document.documentElement.classList.toggle('dark', isDark);
    try {
      setBadges(await api.badges.list());
    } catch {
      setBadges([]);
    }
    setCurrentView('home');
    window.location.hash = 'home';
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } catch {
    } finally {
      setUser(null);
      setBadges([]);
      setCurrentView('login');
      window.location.hash = 'login';
    }
  };

  if (!user) {
    if (currentView === 'login') {
      return <LoginView onLoginSuccess={handleLoginSuccess} onNavigate={navigateTo} />;
    }
    if (initializationError) {
      return (
        <div className="min-h-screen bg-[#09090b] text-neutral-100 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-red-300">{initializationError}</p>
          <button onClick={() => window.location.reload()} className="text-xs underline underline-offset-4">
            Retry connection
          </button>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[#09090b] text-neutral-100 flex items-center justify-center">
        <div className="flex items-center gap-2 text-neutral-400 font-mono text-xs">
          <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
          <span>Checking your PyTutor session...</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-[#FBFBFA] dark:bg-[#191919] text-[#37352F] dark:text-[#E6E6E6] font-sans antialiased selection:bg-[#37352F]/15 selection:text-[#37352F] dark:selection:bg-white/20 dark:selection:text-white flex flex-row h-screen overflow-hidden transition-colors duration-150"
    >
      <NotionSidebar
        currentView={currentView}
        onNavigate={navigateTo}
        user={user}
        onLogout={handleLogout}
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        activeTopicId={targetTopicId}
      />

      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        <Header
          currentView={currentView}
          onNavigate={navigateTo}
          user={user}
          darkMode={darkMode}
          onToggleTheme={handleToggleTheme}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        />

        <main className="w-full flex-1 flex flex-col min-h-0 overflow-hidden">
          {currentView === 'home' && <HomeView onNavigate={navigateTo} />}
          {currentView === 'topics' && <TopicsView onNavigate={navigateTo} />}
          {currentView === 'learning' && (
            <LearningView
              key={targetTopicId}
              onNavigate={navigateTo}
              targetTopicId={targetTopicId}
              editorFontSize={user.editorFontSize}
            />
          )}
          {currentView === 'account' && (
            <AccountView
              user={user}
              badges={badges}
              onUpdateUser={setUser}
              onNavigate={navigateTo}
              onThemeSelect={handleThemeSelect}
            />
          )}
          {currentView === 'login' && (
            <LoginView onLoginSuccess={handleLoginSuccess} onNavigate={navigateTo} />
          )}
        </main>
      </div>
    </div>
  );
}
