import React, { useState } from 'react';
import { UserProfile, Badge, AppView } from '../types/index.ts';
import { api } from '../services/api.ts';

interface AccountViewProps {
  user: UserProfile;
  badges: Badge[];
  onUpdateUser: (updated: UserProfile) => void;
  onNavigate: (view: AppView) => void;
  onThemeSelect: (theme: 'auto' | 'light' | 'dark') => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  user,
  badges,
  onUpdateUser,
  onNavigate,
  onThemeSelect,
}) => {
  const [activeTab, setActiveTab] = useState<'account' | 'learning' | 'settings' | 'credentials'>('account');

  // Form states
  const [fullName, setFullName] = useState(user.fullName);
  const [username, setUsername] = useState(user.username);
  const [email, setEmail] = useState(user.email);
  const [bio, setBio] = useState(user.bio);
  const [saveToast, setSaveToast] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);

  // Password modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwToast, setPwToast] = useState('');

  const persistProfile = async (updates: Partial<UserProfile>, successMessage = 'บันทึกการตั้งค่าแล้ว') => {
    try {
      const updated = await api.auth.updateProfile(updates);
      onUpdateUser(updated);
      setSaveFailed(false);
      setSaveToast(successMessage);
    } catch (error) {
      setSaveFailed(true);
      setSaveToast(error instanceof Error ? error.message : 'บันทึกข้อมูลไม่สำเร็จ');
    }
    setTimeout(() => setSaveToast(''), 3000);
  };

  const handleSaveChanges = async () => persistProfile({ fullName, username, email, bio }, 'บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว!');

  const handleToggle2FA = async () => persistProfile({ twoFactorEnabled: !user.twoFactorEnabled });

  const handleToggleSocraticMode = async () => persistProfile({ socraticModeEnabled: !user.socraticModeEnabled });

  const handleToggleEmailNotifs = async () => persistProfile({ emailNotificationsEnabled: !user.emailNotificationsEnabled });

  const handleFontSizeChange = async (delta: number) => {
    const newSize = Math.max(12, Math.min(22, user.editorFontSize + delta));
    await persistProfile({ editorFontSize: newSize });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) {
      setPwToast('รหัสผ่านใหม่ไม่ตรงกัน');
      return;
    }
    try {
      await api.auth.changePassword(currentPw, newPw);
      setPwToast('อัปเดตรหัสผ่านสำเร็จ!');
      setTimeout(() => {
        setShowPasswordModal(false);
        setCurrentPw('');
        setNewPw('');
        setConfirmPw('');
        setPwToast('');
      }, 1500);
    } catch (error) {
      setPwToast(error instanceof Error ? error.message : 'เปลี่ยนรหัสผ่านไม่สำเร็จ');
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-8 md:py-10">
      {/* Toast Notice */}
      {saveToast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-mono border animate-fade-in ${saveFailed ? 'bg-red-700 text-white border-red-800' : 'bg-black dark:bg-white text-white dark:text-black border-neutral-700'}`}>
          <span className={`material-symbols-outlined text-sm ${saveFailed ? 'text-white' : 'text-emerald-400'}`} style={{ fontVariationSettings: "'FILL' 1" }}>
            {saveFailed ? 'error' : 'check_circle'}
          </span>
          <span>{saveToast}</span>
        </div>
      )}

      {/* Standardized Page Header (Consistent across views) */}
      <div className="mb-6 pb-4 border-b border-[#E9E9E7] dark:border-[#2E2E2E]">
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#787774] dark:text-[#9B9A97] font-mono">
          USER PROFILE & SETTINGS
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#37352F] dark:text-white tracking-tight mt-0.5">
          โปรไฟล์และสถิติการเรียน
        </h1>
        <p className="text-xs sm:text-sm text-[#787774] dark:text-[#9B9A97] mt-0.5 max-w-2xl leading-relaxed">
          จัดการข้อมูลส่วนตัว ความคืบหน้าการฝึกฝน และเหรียญรางวัลสะสมทั้งหมดของคุณ
        </p>
      </div>

      {/* Primary Dashboard Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
        {/* Left Vertical Navigation Sidebar */}
        <aside className="lg:col-span-3 flex flex-col gap-6">
          {/* Profile Capsule Card */}
          <div className="bg-white dark:bg-[#121316] rounded-2xl p-5 shadow-xs border border-neutral-200/60 dark:border-[#27272a] flex items-center gap-3.5">
            <div className="relative shrink-0">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-neutral-900 text-white flex items-center justify-center font-bold text-sm shadow-inner">
                {user.fullName.split(' ').map(n => n[0]).join('') || 'AM'}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#121316]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                  {user.fullName}
                </h2>
                <span className="material-symbols-outlined text-[14px] text-emerald-500">verified</span>
              </div>
              <p className="font-mono text-xs text-neutral-500 dark:text-neutral-400 truncate">@{user.username}</p>
              <span className="inline-block mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                {user.levelTitle}
              </span>
            </div>
          </div>

          {/* Vertical Nav Menu */}
          <nav className="bg-white dark:bg-[#121316] rounded-2xl p-2.5 shadow-xs border border-neutral-200/60 dark:border-[#27272a] flex flex-col gap-1">
            <div className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">
              เมนูหลัก
            </div>

            <button
              onClick={() => setActiveTab('account')}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-all w-full text-left cursor-pointer ${
                activeTab === 'account'
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-black shadow-xs'
                  : 'text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#18181b]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px]">person</span>
                <span>โปรไฟล์และบัญชี</span>
              </div>
              {activeTab === 'account' && <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-black" />}
            </button>

            <button
              onClick={() => setActiveTab('learning')}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-all w-full text-left cursor-pointer ${
                activeTab === 'learning'
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-black shadow-xs'
                  : 'text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#18181b]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px]">school</span>
                <span>บทเรียนและความคืบหน้า</span>
              </div>
              <span className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-neutral-100 dark:bg-[#18181b] border border-transparent dark:border-[#27272a] text-neutral-700 dark:text-neutral-300">
                {user.currentTrackProgress}%
              </span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-all w-full text-left cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-black shadow-xs'
                  : 'text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#18181b]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px]">tune</span>
                <span>การตั้งค่าระบบ</span>
              </div>
              {activeTab === 'settings' && <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-black" />}
            </button>

            <button
              onClick={() => setActiveTab('credentials')}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-all w-full text-left cursor-pointer ${
                activeTab === 'credentials'
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-black shadow-xs'
                  : 'text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#18181b]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px]">military_tech</span>
                <span>เหรียญรางวัล & ใบประกาศ</span>
              </div>
              <span className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-neutral-100 dark:bg-[#18181b] border border-transparent dark:border-[#27272a] text-neutral-700 dark:text-neutral-300">
                {badges.filter(b => b.unlocked).length}/{badges.length}
              </span>
            </button>
          </nav>

          {/* Quick Stats Capsule in Left Rail */}
          <div className="bg-white dark:bg-[#121316] rounded-2xl p-5 shadow-xs border border-neutral-200/60 dark:border-[#27272a] flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider">สรุปสถิติ</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-500 font-semibold">
                {user.streakDays} วันต่อเนื่อง
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-[#18181b] border border-transparent dark:border-[#27272a]">
                <div className="text-base font-mono font-bold text-neutral-900 dark:text-white">{user.solvedKatas}</div>
                <div className="text-[11px] text-neutral-500">โจทย์ที่ผ่าน (Katas)</div>
              </div>
              <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-[#18181b] border border-transparent dark:border-[#27272a]">
                <div className="text-base font-mono font-bold text-neutral-900 dark:text-white">{user.replHours}h</div>
                <div className="text-[11px] text-neutral-500">เวลาเขียนโค้ด (REPL)</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="lg:col-span-9 flex flex-col gap-6">
          {/* SECTION 1: Account Profile */}
          {activeTab === 'account' && (
            <section className="bg-white dark:bg-[#121316] rounded-2xl p-6 sm:p-8 shadow-xs border border-neutral-200/60 dark:border-[#27272a] flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-neutral-100 dark:border-[#27272a] gap-2">
                <div>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider font-mono">
                    โปรไฟล์บัญชี
                  </span>
                  <h3 className="text-xl font-bold text-neutral-900 dark:text-white mt-0.5">
                    ข้อมูลส่วนตัวและความปลอดภัย
                  </h3>
                </div>
                <button
                  onClick={handleSaveChanges}
                  className="px-4 py-2 rounded-full font-medium text-xs bg-neutral-900 dark:bg-white text-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all shadow-xs active:scale-95 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <span className="material-symbols-outlined text-[16px]">save</span>
                  <span>บันทึกข้อมูล</span>
                </button>
              </div>

              {/* Form Content: Personal Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">ชื่อ - นามสกุล</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="bg-neutral-50 dark:bg-[#18181b] text-neutral-900 dark:text-white text-sm px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-[#27272a] focus:ring-1 focus:ring-white outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">ชื่อผู้ใช้ (Username)</label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-neutral-400 font-mono text-sm">@</span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-[#18181b] text-neutral-900 dark:text-white font-mono text-sm pl-7 pr-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-[#27272a] focus:ring-1 focus:ring-white outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">ที่อยู่อีเมล</label>
                  <div className="flex gap-3">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="flex-1 bg-neutral-50 dark:bg-[#18181b] text-neutral-900 dark:text-white text-sm px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-[#27272a] focus:ring-1 focus:ring-white outline-none"
                    />
                    <span className={`inline-flex items-center px-3 py-1 rounded-xl bg-neutral-100 dark:bg-[#18181b] border border-transparent dark:border-[#27272a] font-mono text-xs font-semibold ${user.isEmailVerified ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-500 dark:text-neutral-400'}`}>
                      <span className="material-symbols-outlined text-[16px] mr-1">{user.isEmailVerified ? 'verified' : 'schedule'}</span>
                      {user.isEmailVerified ? 'ยืนยันแล้ว' : 'ยังไม่ยืนยัน'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">ประวัติย่อและความสนใจ</label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="bg-neutral-50 dark:bg-[#18181b] text-neutral-900 dark:text-white text-sm px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-[#27272a] focus:ring-1 focus:ring-white outline-none resize-none"
                  />
                </div>
              </div>

              {/* Password & Security Subsection */}
              <div className="pt-4 border-t border-neutral-100 dark:border-[#27272a] flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">รหัสผ่านและการยืนยันตัวตน</h4>
                    <p className="text-xs text-neutral-500">ข้อมูลประจำตัวและการเข้ารหัสความปลอดภัย</p>
                  </div>
                  <button
                    onClick={() => setShowPasswordModal(true)}
                    className="px-3.5 py-1.5 rounded-full border border-neutral-200 dark:border-[#27272a] text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#18181b] transition-colors cursor-pointer"
                  >
                    เปลี่ยนรหัสผ่าน
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-neutral-50 dark:bg-[#18181b] border border-transparent dark:border-[#27272a]">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[20px] text-neutral-700 dark:text-neutral-300">
                      lock_reset
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-neutral-900 dark:text-white">การยืนยันตัวตนสองชั้น (2FA)</div>
                      <div className="text-[11px] text-neutral-500">เปิดใช้งาน Authenticator App สำหรับเข้าสู่ระบบ</div>
                    </div>
                  </div>
                  <button
                    onClick={handleToggle2FA}
                    className={`font-mono text-xs font-semibold px-3 py-1 rounded-full cursor-pointer transition ${
                      user.twoFactorEnabled
                        ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-neutral-200 dark:bg-[#27272a] text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {user.twoFactorEnabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 2: Classes / Learning Progress */}
          {activeTab === 'learning' && (
            <section className="bg-white dark:bg-[#121316] rounded-2xl p-6 sm:p-8 shadow-xs border border-neutral-200/60 dark:border-[#27272a] flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-neutral-100 dark:border-[#27272a] gap-2">
                <div>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider font-mono">
                    โมดูลที่ลงทะเบียน
                  </span>
                  <h3 className="text-xl font-bold text-neutral-900 dark:text-white mt-0.5">
                    ความคืบหน้าการเรียนและหลักสูตร
                  </h3>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono">
                  <span className="text-neutral-500">ชั่วโมงเรียน: <strong className="text-neutral-900 dark:text-white">{user.replHours} ชม.</strong></span>
                  <span className="text-neutral-500">โจทย์ที่ผ่าน: <strong className="text-neutral-900 dark:text-white">{user.solvedKatas}</strong></span>
                </div>
              </div>

              {/* Curriculum Progress Card */}
              <div className="p-5 rounded-2xl bg-neutral-50 dark:bg-[#18181b] border border-transparent dark:border-[#27272a] flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">เส้นทางปัจจุบัน</div>
                    <h4 className="text-base font-semibold text-neutral-900 dark:text-white">Python Core Fundamentals</h4>
                  </div>
                  <span className="font-mono font-bold text-lg text-neutral-900 dark:text-white">{user.currentTrackProgress}%</span>
                </div>
                <div className="w-full h-2.5 bg-neutral-200 dark:bg-[#27272a] rounded-full overflow-hidden p-0.5">
                  <div className="h-full bg-black dark:bg-white rounded-full transition-all" style={{ width: `${user.currentTrackProgress}%` }} />
                </div>
                <div className="flex items-center justify-between text-xs text-neutral-500 font-mono">
                  <span>ความคืบหน้าจากเซสชันที่บันทึก</span>
                  <span>{user.currentTrackProgress}%</span>
                </div>
              </div>

              {/* Current Active Lesson Highlight */}
              <div className="p-4 rounded-xl border border-neutral-200/80 dark:border-[#27272a] bg-transparent dark:bg-[#18181b]/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-neutral-100 dark:bg-[#27272a] flex items-center justify-center text-neutral-900 dark:text-white shrink-0">
                    <span className="material-symbols-outlined text-[18px]">code</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-[#27272a] text-neutral-800 dark:text-neutral-200">
                        บทเรียนปัจจุบัน
                      </span>
                      <span className="text-xs text-neutral-500">ประมาณ 15 นาที</span>
                    </div>
                    <div className="text-sm font-semibold text-neutral-900 dark:text-white mt-0.5">
                      Module 3 • Lesson 2: Writing Loops
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('learning')}
                  className="shrink-0 bg-neutral-900 dark:bg-white text-white dark:text-black font-semibold text-xs px-4 py-2 rounded-full hover:bg-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  <span>เรียนต่อทันที</span>
                  <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                </button>
              </div>
            </section>
          )}

          {/* SECTION 3: Settings & Preferences */}
          {activeTab === 'settings' && (
            <section className="bg-white dark:bg-[#121316] rounded-2xl p-6 sm:p-8 shadow-xs border border-neutral-200/60 dark:border-[#27272a] flex flex-col gap-6">
              <div className="pb-4 border-b border-neutral-100 dark:border-[#27272a]">
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider font-mono">
                  การตั้งค่าผู้ใช้
                </span>
                <h3 className="text-xl font-bold text-neutral-900 dark:text-white mt-0.5">
                  การตั้งค่า Editor และ AI ผู้ช่วยสอน
                </h3>
              </div>

              <div className="flex flex-col divide-y divide-neutral-100 dark:divide-[#27272a]">
                {/* Editor Font Size */}
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">ขนาดตัวอักษรของ Code Editor</h4>
                    <p className="text-xs text-neutral-500">ปรับขนาดตัวอักษรของ Sandbox และโค้ดตัวอย่าง</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleFontSizeChange(-1)}
                      className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-[#18181b] hover:bg-neutral-200 dark:hover:bg-[#27272a] border border-transparent dark:border-[#27272a] text-neutral-900 dark:text-white flex items-center justify-center font-bold font-mono text-xs cursor-pointer"
                    >
                      -
                    </button>
                    <div className="px-3.5 py-1 rounded-xl bg-neutral-100 dark:bg-[#18181b] border border-transparent dark:border-[#27272a] font-mono text-sm font-bold text-neutral-900 dark:text-white min-w-[60px] text-center">
                      {user.editorFontSize}px
                    </div>
                    <button
                      onClick={() => handleFontSizeChange(1)}
                      className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-[#18181b] hover:bg-neutral-200 dark:hover:bg-[#27272a] border border-transparent dark:border-[#27272a] text-neutral-900 dark:text-white flex items-center justify-center font-bold font-mono text-xs cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Socratic Mode */}
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">โหมดการสอนแบบ Socratic AI</h4>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-semibold font-mono border border-emerald-500/30">
                        แนะนำ
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500">AI ผู้ช่วยจะตั้งคำถามนำทางความคิดและให้คำใบ้ก่อนบอกโค้ดเฉลยโดยตรง</p>
                  </div>
                  <button
                    onClick={handleToggleSocraticMode}
                    className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer ${
                      user.socraticModeEnabled ? 'bg-black dark:bg-white' : 'bg-neutral-200 dark:bg-[#27272a]'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white dark:bg-black shadow-xs transition-transform absolute top-1 ${
                        user.socraticModeEnabled ? 'right-1' : 'left-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Theme Mode Sync */}
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">ธีมการแสดงผล</h4>
                    <p className="text-xs text-neutral-500">ปรับตามระบบ, โหมดสว่าง หรือโหมดมืด</p>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-[#18181b] border border-transparent dark:border-[#27272a] rounded-full">
                    {[
                      { key: 'auto', label: 'อัตโนมัติ' },
                      { key: 'light', label: 'สว่าง' },
                      { key: 'dark', label: 'มืด' },
                    ].map(({ key, label }) => (
                      <button
                        key={key}
                        onClick={() => onThemeSelect(key as any)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold capitalize transition cursor-pointer ${
                          user.themePreference === key
                            ? 'bg-white dark:bg-[#27272a] text-neutral-900 dark:text-white shadow-xs'
                            : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notifications */}
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">การแจ้งเตือนอีเมลและสตรีก</h4>
                    <p className="text-xs text-neutral-500">รับการแจ้งเตือนฝึกทำโจทย์ประจำวันเพื่อรักษาสถิติต่อเนื่อง</p>
                  </div>
                  <button
                    onClick={handleToggleEmailNotifs}
                    className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer ${
                      user.emailNotificationsEnabled ? 'bg-black dark:bg-white' : 'bg-neutral-200 dark:bg-[#27272a]'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white dark:bg-black shadow-xs transition-transform absolute top-1 ${
                        user.emailNotificationsEnabled ? 'right-1' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 4: Badges & Certificates */}
          {activeTab === 'credentials' && (
            <section className="bg-white dark:bg-[#121316] rounded-2xl p-6 sm:p-8 shadow-xs border border-neutral-200/60 dark:border-[#27272a] flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-neutral-100 dark:border-[#27272a] gap-2">
                <div>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider font-mono">
                    ความสำเร็จและความเชี่ยวชาญ
                  </span>
                  <h3 className="text-xl font-bold text-neutral-900 dark:text-white mt-0.5">
                    เหรียญรางวัลและใบประกาศนียบัตร
                  </h3>
                </div>
                <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-[#18181b] border border-transparent dark:border-[#27272a] text-neutral-700 dark:text-neutral-300 font-medium">
                  ปลดล็อกแล้ว {badges.filter(b => b.unlocked).length} จาก {badges.length} รายการ
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    className={`flex items-center justify-between p-4 rounded-xl border transition ${
                      b.unlocked
                        ? 'bg-neutral-50 dark:bg-[#18181b] border-neutral-200/70 dark:border-[#27272a]'
                        : 'bg-neutral-50/50 dark:bg-[#18181b]/40 border-neutral-200/40 dark:border-[#27272a]/60 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-neutral-200 dark:bg-[#27272a] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px] text-neutral-900 dark:text-white">
                          {b.icon}
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-neutral-900 dark:text-white">{b.title}</div>
                        <div className="text-[11px] text-neutral-500">{b.description}</div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      {b.unlocked ? b.tier : b.progressText || 'ล็อกอยู่'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#121316] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-neutral-200 dark:border-[#27272a] flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-[#27272a] pb-3">
              <h3 className="font-bold text-sm text-neutral-900 dark:text-white">เปลี่ยนรหัสผ่านบัญชี</h3>
              <button
                onClick={() => setShowPasswordModal(false)}
                className="w-7 h-7 rounded-full hover:bg-neutral-100 dark:hover:bg-[#18181b] flex items-center justify-center text-neutral-500 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-3">
              {pwToast && (
                <div className="p-2.5 rounded-lg bg-neutral-100 dark:bg-[#18181b] text-xs text-neutral-900 dark:text-white font-mono">
                  {pwToast}
                </div>
              )}
              <div className="flex flex-col gap-1">
                <label className="text-xs text-neutral-600 dark:text-neutral-400 font-medium">รหัสผ่านปัจจุบัน</label>
                <input
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="bg-neutral-50 dark:bg-[#18181b] px-3 py-2 rounded-xl border border-neutral-200 dark:border-[#27272a] text-sm outline-none text-neutral-900 dark:text-white"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-neutral-600 dark:text-neutral-400 font-medium">รหัสผ่านใหม่</label>
                <input
                  type="password"
                  required
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="bg-neutral-50 dark:bg-[#18181b] px-3 py-2 rounded-xl border border-neutral-200 dark:border-[#27272a] text-sm outline-none text-neutral-900 dark:text-white"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-neutral-600 dark:text-neutral-400 font-medium">ยืนยันรหัสผ่านใหม่</label>
                <input
                  type="password"
                  required
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="bg-neutral-50 dark:bg-[#18181b] px-3 py-2 rounded-xl border border-neutral-200 dark:border-[#27272a] text-sm outline-none text-neutral-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 rounded-full border border-neutral-200 dark:border-[#27272a] text-xs font-semibold cursor-pointer text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#18181b]"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-black dark:bg-white text-white dark:text-black text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 cursor-pointer shadow-xs"
                >
                  อัปเดตรหัสผ่าน
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
