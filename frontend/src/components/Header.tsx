import React from 'react';
import { AppView, UserProfile } from '../types/index.ts';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  user: UserProfile;
  darkMode: boolean;
  onToggleTheme: () => void;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = () => {
  return null;
};
