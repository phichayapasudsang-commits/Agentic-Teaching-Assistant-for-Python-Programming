import { useState, useEffect } from 'react';
import { ScreenType, UserProfile } from './types';
import { INITIAL_USER } from './data/curriculum';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomeScreen } from './components/HomeScreen';
import { CatalogScreen } from './components/CatalogScreen';
import { WorkspaceScreen } from './components/WorkspaceScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { PretestScreen } from './components/PretestScreen';
import { AuthScreen } from './components/AuthScreen';
import { ScreenSwitcher } from './components/ScreenSwitcher';
import { AIGeneratorModal } from './components/AIGeneratorModal';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [user, setUser] = useState<UserProfile>(INITIAL_USER);
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [activeTopicId, setActiveTopicId] = useState<string>('loops');
  const [isAIGeneratorOpen, setIsAIGeneratorOpen] = useState(false);

  useEffect(() => {
    if (isDarkTheme) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkTheme]);

  const handleToggleTheme = () => {
    setIsDarkTheme(prev => !prev);
  };

  const handleUpdateUser = (updated: Partial<UserProfile>) => {
    setUser(prev => ({ ...prev, ...updated }));
  };

  const handleSelectTopic = (topicId: string) => {
    setActiveTopicId(topicId);
  };

  const handleLaunchAIChallenge = (title: string) => {
    setActiveTopicId('ai-challenge');
    setCurrentScreen('workspace');
    console.log('Launched custom AI challenge:', title);
  };

  return (
    <div
      className={`h-screen max-h-screen overflow-hidden flex flex-col antialiased transition-colors duration-200 ${
        isDarkTheme ? 'bg-[#121316] text-[#F3F4F6]' : 'bg-[#F8F9FA] text-[#111827]'
      }`}
    >
      {/* Top Navigation */}
      <Header
        currentScreen={currentScreen}
        onNavigate={setCurrentScreen}
        user={user}
        isDarkTheme={isDarkTheme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Screen Render */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col relative">
        {currentScreen === 'home' && (
          <HomeScreen
            onNavigate={setCurrentScreen}
            onSelectTopic={handleSelectTopic}
          />
        )}

        {currentScreen === 'catalog' && (
          <CatalogScreen
            onNavigate={setCurrentScreen}
            onSelectTopic={handleSelectTopic}
            onOpenAIGenerator={() => setIsAIGeneratorOpen(true)}
          />
        )}

        {currentScreen === 'workspace' && (
          <WorkspaceScreen
            onNavigate={setCurrentScreen}
            activeTopicId={activeTopicId}
          />
        )}

        {currentScreen === 'profile' && (
          <ProfileScreen
            onNavigate={setCurrentScreen}
            user={user}
            onUpdateUser={handleUpdateUser}
            isDarkTheme={isDarkTheme}
            onToggleTheme={handleToggleTheme}
          />
        )}

        {currentScreen === 'pretest' && (
          <PretestScreen
            onNavigate={setCurrentScreen}
            onFinishPretest={score => {
              if (score >= 8) {
                handleUpdateUser({ trackProgress: 75 });
              }
            }}
          />
        )}

        {currentScreen === 'login' && (
          <AuthScreen
            onNavigate={setCurrentScreen}
            onLoginSuccess={email => {
              handleUpdateUser({ email });
            }}
          />
        )}
      </div>



      {/* Floating 6-Screen Quick Switcher for seamless previewing & review */}
      <ScreenSwitcher
        currentScreen={currentScreen}
        onSelectScreen={setCurrentScreen}
      />

      {/* Custom AI Challenge Generator Modal */}
      <AIGeneratorModal
        isOpen={isAIGeneratorOpen}
        onClose={() => setIsAIGeneratorOpen(false)}
        onLaunchChallenge={handleLaunchAIChallenge}
      />
    </div>
  );
}
