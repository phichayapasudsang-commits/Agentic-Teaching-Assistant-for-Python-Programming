import React, { useState, useRef, useEffect } from 'react';
import { AppView, UserProfile } from '../types/index.ts';

interface NotionSidebarProps {
  currentView: AppView;
  onNavigate: (view: AppView, targetTopicId?: string) => void;
  user: UserProfile;
  onLogout: () => void;
  isOpen: boolean;
  onToggle: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  activeTopicId?: string;
}

export const NotionSidebar: React.FC<NotionSidebarProps> = ({
  currentView,
  onNavigate,
  user,
  onLogout,
  isOpen,
  onToggle,
  darkMode,
  onToggleTheme,
  activeTopicId = 'topic-3',
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Close popup menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setShowUserMenu(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Python Learning Modules (Current active progress pathway)
  const activeModules = [
    { id: 'topic-1', title: 'Module 1: Syntax & Variables', progress: '0%', status: 'พร้อมเรียน', color: 'bg-blue-500' },
    { id: 'topic-2', title: 'Module 2: Conditionals & Flow', progress: '0%', status: 'พร้อมเรียน', color: 'bg-blue-500' },
    { id: 'topic-3', title: 'Module 3: Loops & Iteration', progress: '0%', status: 'พร้อมเรียน', color: 'bg-emerald-500' },
  ];

  if (!isOpen) {
    return (
      <aside className="shrink-0 p-2 border-r border-[#E9E9E7] dark:border-[#2E2E2E] bg-[#F7F6F3] dark:bg-[#202020] flex flex-col items-center justify-between h-full z-30 select-none">
        <div className="flex flex-col items-center gap-3">
          <button
            onClick={onToggle}
            title="เปิดแถบด้านข้าง (Open sidebar)"
            className="w-7 h-7 rounded hover:bg-[#EFEFED] dark:hover:bg-[#282828] text-[#787774] dark:text-[#9B9A97] flex items-center justify-center cursor-pointer transition"
          >
            <span className="material-symbols-outlined text-[18px]">dock_to_left</span>
          </button>
          <button
            onClick={() => onNavigate('home')}
            title="หน้าแรก (Home)"
            className={`w-7 h-7 rounded flex items-center justify-center transition cursor-pointer ${
              currentView === 'home'
                ? 'bg-[#EFEFED] dark:bg-[#2B2B2B] text-[#37352F] dark:text-white font-bold'
                : 'text-[#787774] dark:text-[#9B9A97] hover:bg-[#EFEFED] dark:hover:bg-[#282828]'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">home</span>
          </button>
          <button
            onClick={() => onNavigate('topics')}
            title="คลังหัวข้อเรียนรู้"
            className={`w-7 h-7 rounded flex items-center justify-center transition cursor-pointer ${
              currentView === 'topics'
                ? 'bg-[#EFEFED] dark:bg-[#2B2B2B] text-[#37352F] dark:text-white font-bold'
                : 'text-[#787774] dark:text-[#9B9A97] hover:bg-[#EFEFED] dark:hover:bg-[#282828]'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">menu_book</span>
          </button>
        </div>

        {/* Collapsed bottom profile icon */}
        <div className="flex flex-col items-center gap-2">
          {/* Collapsed Streak Indicator */}
          <div
            title={`สตรีกประจำวัน: ${user.streakDays} วัน`}
            className="w-7 h-7 rounded-full bg-amber-50 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-[10px] font-mono font-bold text-amber-700 dark:text-amber-400"
          >
            🔥{user.streakDays}
          </div>

          <button
            onClick={() => onNavigate('account')}
            title={`บัญชี: ${user.fullName} (${user.levelTitle})`}
            className="w-7 h-7 rounded-md bg-[#E8E7E3] dark:bg-[#333333] border border-[#DDDCD7] dark:border-[#444444] text-[#37352F] dark:text-[#E6E6E6] flex items-center justify-center text-xs font-bold cursor-pointer"
          >
            B
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-60 shrink-0 border-r border-[#E9E9E7] dark:border-[#2E2E2E] bg-[#F7F6F3] dark:bg-[#202020] text-[#37352F] dark:text-[#D4D4D4] flex flex-col justify-between h-full select-none text-[13px] z-30 transition-all font-sans">
      {/* Top Header Icons */}
      <div className="p-2.5 pb-2 flex flex-col gap-1.5 shrink-0">
        <div className="flex items-center justify-between px-1 py-1 text-[#787774] dark:text-[#9B9A97]">
          {/* Left: Clean Workspace Identifier */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-5 h-5 rounded-md bg-[#37352F] dark:bg-white text-white dark:text-[#191919] flex items-center justify-center text-[10px] font-mono font-bold shrink-0 shadow-2xs">
              π
            </div>
            <span className="text-xs font-bold text-[#37352F] dark:text-white truncate tracking-tight">
              PyTutor Space
            </span>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              onClick={onToggle}
              title="ยุบแถบด้านข้าง (Collapse sidebar)"
              className="w-6 h-6 rounded-md hover:bg-[#EFEFED] dark:hover:bg-[#282828] flex items-center justify-center transition cursor-pointer text-[#787774] hover:text-[#37352F] dark:hover:text-white"
            >
              <span className="material-symbols-outlined text-[16px]">dock_to_left</span>
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div
          onClick={() => onNavigate('topics')}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-[#EFEFED] dark:hover:bg-[#282828] text-[#787774] dark:text-[#9B9A97] transition cursor-pointer"
        >
          <span className="material-symbols-outlined text-[15px]">search</span>
          <span className="text-xs truncate">ค้นหาหัวข้อ Python...</span>
        </div>

        {/* Primary Navigation */}
        <div className="space-y-0.5 pt-0.5">
          <button
            onClick={() => onNavigate('home')}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md transition text-left cursor-pointer text-xs ${
              currentView === 'home'
                ? 'bg-[#EFEFED] dark:bg-[#282828] font-bold text-[#37352F] dark:text-white'
                : 'hover:bg-[#EFEFED] dark:hover:bg-[#282828] text-[#5A5852] dark:text-[#A8A8A8] font-medium'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">home</span>
            <span>หน้าแรก</span>
          </button>

          <button
            onClick={() => onNavigate('topics')}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md transition text-left cursor-pointer text-xs ${
              currentView === 'topics'
                ? 'bg-[#EFEFED] dark:bg-[#282828] font-bold text-[#37352F] dark:text-white'
                : 'hover:bg-[#EFEFED] dark:hover:bg-[#282828] text-[#5A5852] dark:text-[#A8A8A8] font-medium'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">menu_book</span>
            <span>คลังหัวข้อเรียนรู้</span>
          </button>
        </div>
      </div>

      {/* Middle Scrollable Section: Python Learning Path & Notes */}
      <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-3.5 no-scrollbar">
        {/* Section: Python Learning Modules */}
        <div>
          <div className="flex items-center justify-between text-[10px] font-bold text-[#9B9A97] px-2 py-1 tracking-wider uppercase font-mono">
            <span>เส้นทางเรียนรู้</span>
          </div>
          <div className="space-y-0.5">
            {activeModules.map((mod) => {
              const isActive = currentView === 'learning' && (activeTopicId === mod.id || (activeTopicId === 'session-m1' && mod.id === 'topic-1') || (activeTopicId === 'session-m2' && mod.id === 'topic-2') || (activeTopicId === 'session-m3' && mod.id === 'topic-3'));
              const isDone = mod.status === 'ผ่านแล้ว';
              const isCurrent = mod.status === 'กำลังเรียน';
              return (
                <div
                  key={mod.id}
                  onClick={() => onNavigate('learning', mod.id)}
                  className={`group flex items-center justify-between px-2 py-1.5 rounded-md transition cursor-pointer text-xs ${
                    isActive
                      ? 'bg-[#EFEFED] dark:bg-[#282828] font-bold text-[#37352F] dark:text-white'
                      : 'hover:bg-[#EFEFED] dark:hover:bg-[#282828] text-[#5A5852] dark:text-[#A8A8A8] font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-1">
                    {isDone ? (
                      <span className="material-symbols-outlined text-[14px] text-emerald-600 dark:text-emerald-400 shrink-0">check</span>
                    ) : isCurrent ? (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#D3D1CB] dark:bg-[#555] shrink-0" />
                    )}
                    <span className="truncate group-hover:underline">
                      {mod.title}
                    </span>
                  </div>
                  <span className={`text-[10px] shrink-0 font-mono ${
                    isCurrent
                      ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                      : isDone
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : 'text-[#9B9A97]'
                  }`}>
                    {mod.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section: สรุปทฤษฎี & บันทึก (Theory Notes) */}
        <div className="border-t border-[#E9E9E7]/60 dark:border-[#2E2E2E]/60 pt-2.5">
          <div className="text-[10px] font-bold text-[#9B9A97] px-2 py-1 tracking-wider uppercase font-mono">
            สรุปทฤษฎี & โน้ต
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => onNavigate('learning', 'theory')}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[#787774] dark:text-[#9B9A97] hover:bg-[#EFEFED] dark:hover:bg-[#282828] hover:text-[#37352F] dark:hover:text-white transition text-left cursor-pointer text-xs font-medium"
            >
              <span className="material-symbols-outlined text-[15px]">description</span>
              <span className="truncate">สรุปทฤษฎี 3.2: การวนลูป List</span>
            </button>
            <button
              onClick={() => onNavigate('learning', 'theory')}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[#787774] dark:text-[#9B9A97] hover:bg-[#EFEFED] dark:hover:bg-[#282828] hover:text-[#37352F] dark:hover:text-white transition text-left cursor-pointer text-xs font-medium"
            >
              <span className="material-symbols-outlined text-[15px]">description</span>
              <span className="truncate">ไวยากรณ์ for..in vs while</span>
            </button>
          </div>
        </div>

        {/* Section: ไฟล์โค้ดใน Sandbox (REPL Scripts) */}
        <div className="border-t border-[#E9E9E7]/60 dark:border-[#2E2E2E]/60 pt-2.5">
          <div className="text-[10px] font-bold text-[#9B9A97] px-2 py-1 tracking-wider uppercase font-mono">
            ไฟล์โค้ดของฉัน (Sandbox)
          </div>
          <div className="space-y-0.5">
            <div
              onClick={() => onNavigate('learning', 'editor')}
              className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[#EFEFED] dark:hover:bg-[#282828] text-xs text-[#37352F] dark:text-[#D4D4D4] transition cursor-pointer font-medium"
            >
              <span className="material-symbols-outlined text-[15px] text-emerald-600">terminal</span>
              <span className="truncate font-mono">main.py (REPL ปัจจุบัน)</span>
            </div>
            <div
              onClick={() => onNavigate('learning', 'quiz')}
              className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[#EFEFED] dark:hover:bg-[#282828] text-xs text-[#37352F] dark:text-[#D4D4D4] transition cursor-pointer font-medium"
            >
              <span className="material-symbols-outlined text-[15px] text-[#9B9A97]">code</span>
              <span className="truncate font-mono">checkpoint_q1.py</span>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM USER TAB - Single unified row (ช่องเดียว ไม่ซ้ำซ้อน) */}
      <div className="p-2 border-t border-[#E9E9E7] dark:border-[#2E2E2E] shrink-0 bg-[#F7F6F3] dark:bg-[#202020] relative">
        <div className="flex items-center justify-between gap-1 relative">
          {/* User Profile Button */}
          <div className="relative min-w-0 flex-1" ref={userMenuRef}>
            <button
              onClick={() => {
                setShowUserMenu(!showUserMenu);
                setShowNotifications(false);
              }}
              className="w-full flex items-center gap-2 hover:bg-[#EFEFED] dark:hover:bg-[#282828] p-1 rounded-lg transition cursor-pointer text-left group min-w-0"
              title="เมนูบัญชีและสถิติ (Account & Profile)"
            >
              <div className="w-6 h-6 rounded-md bg-[#E8E7E3] dark:bg-[#333333] border border-[#DDDCD7] dark:border-[#444444] text-[#37352F] dark:text-[#E6E6E6] flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
                B
              </div>
              <div className="min-w-0 flex-1 flex flex-col">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-semibold text-[#37352F] dark:text-[#E6E6E6] truncate leading-tight group-hover:underline">
                    {user.fullName || 'Buatorngg'}
                  </span>
                  <span className="material-symbols-outlined text-[13px] text-[#9B9A97]">expand_more</span>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-[#9B9A97] leading-tight truncate">
                  <span>{user.levelTitle || 'Level 4'}</span>
                  <span>•</span>
                  <span className="text-amber-600 dark:text-amber-400 font-semibold font-mono flex items-center gap-0.5">
                    <span className="material-symbols-outlined text-[11px]" style={{ fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
                    <span>{user.streakDays}d</span>
                  </span>
                </div>
              </div>
            </button>

            {/* User Profile Popup Menu */}
            {showUserMenu && (
              <div className="absolute left-0 bottom-full mb-1 w-56 bg-white dark:bg-[#252525] rounded-xl shadow-xl border border-[#E9E9E7] dark:border-[#333] p-1.5 z-50 text-xs animate-in fade-in duration-100">
                <div className="px-2.5 py-2 border-b border-[#E9E9E7] dark:border-[#333]">
                  <p className="font-bold text-[#37352F] dark:text-white truncate">{user.fullName || 'Buatorngg'}</p>
                  <p className="font-mono text-[10px] text-[#9B9A97] truncate">@{user.username || 'buatorngg'}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      {user.levelTitle || 'Level 4 • Apprentice'}
                    </span>
                    <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-bold bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-200 dark:border-amber-800">
                      🔥 สตรีก {user.streakDays} วัน
                    </span>
                  </div>
                </div>
                <div className="py-1">
                  <button
                    onClick={() => {
                      onNavigate('account');
                      setShowUserMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-[#F7F6F3] dark:hover:bg-[#2E2E2E] text-[#37352F] dark:text-[#E6E6E6] flex items-center gap-2 cursor-pointer font-medium"
                  >
                    <span className="material-symbols-outlined text-[15px]">manage_accounts</span>
                    <span>ตั้งค่าบัญชี & โปรไฟล์</span>
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('home');
                      setShowUserMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-[#F7F6F3] dark:hover:bg-[#2E2E2E] text-[#37352F] dark:text-[#E6E6E6] flex items-center gap-2 cursor-pointer font-medium"
                  >
                    <span className="material-symbols-outlined text-[15px]">home</span>
                    <span>หน้าแรก</span>
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('learning');
                      setShowUserMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-[#F7F6F3] dark:hover:bg-[#2E2E2E] text-[#37352F] dark:text-[#E6E6E6] flex items-center gap-2 cursor-pointer font-medium"
                  >
                    <span className="material-symbols-outlined text-[15px]">terminal</span>
                    <span>ห้องเรียน Socratic AI</span>
                  </button>
                  <button
                    onClick={() => {
                      onLogout();
                      setShowUserMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center gap-2 cursor-pointer font-medium border-t border-[#E9E9E7] dark:border-[#333] mt-1"
                  >
                    <span className="material-symbols-outlined text-[15px]">logout</span>
                    <span>สลับบัญชี / ออกจากระบบ</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions (Right side of single row): Notifications & Theme */}
          <div className="flex items-center gap-0.5 shrink-0">
            {/* Notifications Button with Dropdown */}
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowUserMenu(false);
                }}
                title="การแจ้งเตือน"
                className="relative w-6 h-6 rounded hover:bg-[#EFEFED] dark:hover:bg-[#282828] text-[#787774] dark:text-[#9B9A97] hover:text-[#37352F] dark:hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">notifications</span>
                <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-500 rounded-full" />
              </button>

              {showNotifications && (
                <div className="absolute right-0 bottom-full mb-2 w-64 bg-white dark:bg-[#252525] rounded-xl shadow-xl border border-[#E9E9E7] dark:border-[#333] p-3 z-50 text-xs animate-in fade-in duration-100">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#E9E9E7] dark:border-[#333]">
                    <span className="font-bold text-[#37352F] dark:text-white">การแจ้งเตือน</span>
                    <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">ใหม่ 2 รายการ</span>
                  </div>
                  <div className="py-2 flex flex-col gap-2">
                    <div className="p-2 rounded-lg bg-[#F7F6F3] dark:bg-[#2B2B2B] flex flex-col gap-0.5">
                      <span className="font-semibold text-[#37352F] dark:text-white">🔥 สตรีกต่อเนื่อง 5 วัน!</span>
                      <span className="text-[#787774] dark:text-[#9B9A97] text-[10px]">คุณเรียนอย่างสม่ำเสมอ รับโบนัส +50 XP สำเร็จ</span>
                    </div>
                    <div className="p-2 rounded-lg bg-[#F7F6F3] dark:bg-[#2B2B2B] flex flex-col gap-0.5">
                      <span className="font-semibold text-[#37352F] dark:text-white">📝 Checkpoint Quiz พร้อมแล้ว</span>
                      <span className="text-[#787774] dark:text-[#9B9A97] text-[10px]">แบบทดสอบหัวข้อ 3.2 พร้อมให้ทดสอบสะสม 100 XP</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle Button */}
            <button
              onClick={onToggleTheme}
              title={darkMode ? 'เปลี่ยนเป็นโหมดสว่าง (Light)' : 'เปลี่ยนเป็นโหมดมืด (Dark)'}
              className="w-6 h-6 rounded hover:bg-[#EFEFED] dark:hover:bg-[#282828] text-[#787774] dark:text-[#9B9A97] hover:text-[#37352F] dark:hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">
                {darkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
