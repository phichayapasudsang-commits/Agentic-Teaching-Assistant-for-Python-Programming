import React, { useState } from 'react';
import { useLearningStore } from '../../store/useLearningStore';
import { useAuthStore } from '../../store/useAuthStore';

export const Navbar = () => {
  const reset = useLearningStore(state => state.reset);
  const { user, logout } = useAuthStore();
  const [showDropdown, setShowDropdown] = useState(false);

  return (
    <header className="bg-surface-container/90 backdrop-blur-xl flex justify-between items-center px-gutter h-16 w-full z-50 border-b border-white/10 shadow-sm fixed top-0">
      <div className="flex items-center gap-4">
        <button className="material-symbols-outlined text-primary hover:bg-white/5 transition-colors p-2 rounded-lg">menu</button>
        <h1 
          onClick={reset} 
          className="font-h1 text-h1 font-black text-primary-container dark:text-primary-container tracking-tight cursor-pointer hover:opacity-80"
        >
          PyGuide
        </h1>
      </div>
      <div className="flex items-center gap-4 relative">
        <div className="hidden md:flex items-center gap-6 mr-4">
          <span className="font-label-caps text-label-caps text-primary cursor-pointer">Curriculum</span>
          <span className="font-label-caps text-label-caps text-on-surface-variant hover:text-primary cursor-pointer transition-colors">Documentation</span>
        </div>
        
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setShowDropdown(!showDropdown)}>
          <span className="text-sm font-semibold text-white hidden md:block">{user?.username}</span>
          <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center overflow-hidden border-2 border-primary/20">
            <span className="material-symbols-outlined text-on-primary-container">person</span>
          </div>
        </div>

        {showDropdown && (
          <div className="absolute top-12 right-0 mt-2 w-48 bg-surface-dim border border-white/10 rounded-xl shadow-lg py-2 z-50">
            <button 
              onClick={logout}
              className="w-full text-left px-4 py-2 text-sm text-error hover:bg-white/5 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              Log Out
            </button>
          </div>
        )}
      </div>
    </header>
  );
};