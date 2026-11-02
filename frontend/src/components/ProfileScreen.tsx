import React, { useState } from 'react';
import { ScreenType, UserProfile } from '../types';

interface ProfileScreenProps {
  onNavigate: (screen: ScreenType) => void;
  user: UserProfile;
  onUpdateUser: (updated: Partial<UserProfile>) => void;
  isDarkTheme: boolean;
  onToggleTheme: () => void;
}

const AVATAR_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAPgCA1CNeXyCpl3hwoN_OhK_cPnatsabXLBdrTFwP428gJnu5euszm9gJjAX5EZ6zXL8f6uE2WcMnQbg0Wt0Cw5HD2FT4s28nbCxM1jCClk0fr4UpsmBkOHP3oW29wWWCG_-DxE2Dwzut8DeU67EeKexRUOFSB7-MsfV1vsqRr-8seUwLPlfSthuB11zZ_aTMa-dtmn-h-ygzL6iKUC_GMYQgMcuHWNS_pjmgBhWc0R0xkCCAGlvDGMQ';

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onNavigate,
  user,
  onUpdateUser,
  isDarkTheme,
  onToggleTheme,
}) => {
  const [activeTab, setActiveTab] = useState<'account' | 'learning' | 'settings' | 'credentials'>('account');
  const [formData, setFormData] = useState({
    name: user.name,
    handle: user.handle,
    email: user.email,
    bio: user.bio,
    editorFontSize: user.editorFontSize,
    socraticMode: user.socraticMode,
    emailNotifications: user.emailNotifications,
  });
  const [saveToast, setSaveToast] = useState(false);

  const handleSave = () => {
    onUpdateUser({
      name: formData.name,
      handle: formData.handle,
      email: formData.email,
      bio: formData.bio,
      editorFontSize: formData.editorFontSize,
      socraticMode: formData.socraticMode,
      emailNotifications: formData.emailNotifications,
    });
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  return (
    <main className="w-full flex-1 min-h-0 overflow-y-auto max-w-7xl mx-auto px-4 sm:px-8 py-6 pb-20">
      <div className="flex flex-col w-full">
        {/* Primary Dashboard Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
          {/* Dedicated Left Vertical Navigation Sidebar */}
          <aside className="lg:col-span-3 flex flex-col gap-6">
            {/* Compact Profile Capsule Card */}
            <div className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] border border-neutral-200/80 flex items-center gap-3.5">
              <div className="relative shrink-0">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-neutral-100 p-0.5 shadow-inner">
                  <img
                    className="w-full h-full rounded-full object-cover grayscale contrast-125"
                    alt="User avatar photo"
                    referrerPolicy="no-referrer"
                    src={AVATAR_URL}
                    onError={e => {
                      // Fallback if image fails
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-bold text-neutral-900 truncate">{user.name}</h2>
                  <span className="material-symbols-outlined text-[14px] text-emerald-600">
                    verified
                  </span>
                </div>
                <p className="font-mono text-xs text-neutral-500 truncate">@{user.handle}</p>
                <span className="inline-block mt-0.5 text-[11px] text-neutral-400 font-medium">
                  {user.level}
                </span>
              </div>
            </div>

            {/* Vertical Nav Menu */}
            <nav className="bg-white rounded-2xl p-2.5 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] border border-neutral-200/80 flex flex-col gap-1">
              <div className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">
                Dashboard Menu
              </div>

              {/* Tab 1: Account */}
              <button
                type="button"
                onClick={() => setActiveTab('account')}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-all w-full text-left cursor-pointer ${
                  activeTab === 'account'
                    ? 'bg-neutral-900 text-white shadow-sm'
                    : 'text-neutral-700 hover:text-neutral-950 hover:bg-neutral-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`material-symbols-outlined text-[18px] ${
                      activeTab === 'account' ? 'text-white' : 'text-neutral-500'
                    }`}
                  >
                    person
                  </span>
                  <span>Account &amp; Profile</span>
                </div>
                {activeTab === 'account' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </button>

              {/* Tab 2: Classes */}
              <button
                type="button"
                onClick={() => setActiveTab('learning')}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-colors w-full text-left cursor-pointer ${
                  activeTab === 'learning'
                    ? 'bg-neutral-900 text-white shadow-sm'
                    : 'text-neutral-700 hover:text-neutral-950 hover:bg-neutral-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`material-symbols-outlined text-[18px] ${
                      activeTab === 'learning' ? 'text-white' : 'text-neutral-500'
                    }`}
                  >
                    school
                  </span>
                  <span>Classes &amp; Progress</span>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${
                    activeTab === 'learning'
                      ? 'bg-neutral-800 text-white'
                      : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  67%
                </span>
              </button>

              {/* Tab 3: Settings */}
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-colors w-full text-left cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-neutral-900 text-white shadow-sm'
                    : 'text-neutral-700 hover:text-neutral-950 hover:bg-neutral-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`material-symbols-outlined text-[18px] ${
                      activeTab === 'settings' ? 'text-white' : 'text-neutral-500'
                    }`}
                  >
                    tune
                  </span>
                  <span>Settings &amp; Preferences</span>
                </div>
                {activeTab === 'settings' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </button>

              {/* Tab 4: Badges */}
              <button
                type="button"
                onClick={() => setActiveTab('credentials')}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-colors w-full text-left cursor-pointer ${
                  activeTab === 'credentials'
                    ? 'bg-neutral-900 text-white shadow-sm'
                    : 'text-neutral-700 hover:text-neutral-950 hover:bg-neutral-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`material-symbols-outlined text-[18px] ${
                      activeTab === 'credentials' ? 'text-white' : 'text-neutral-500'
                    }`}
                  >
                    military_tech
                  </span>
                  <span>Badges &amp; Certificates</span>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${
                    activeTab === 'credentials'
                      ? 'bg-neutral-800 text-white'
                      : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  3/12
                </span>
              </button>
            </nav>

            {/* Quick Stats Metric Capsule in Left Rail */}
            <div className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] border border-neutral-200/80 flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider font-semibold">
                  Summary Stats
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                  {user.streakDays}d streak
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200/60">
                  <div className="text-base font-mono font-bold text-neutral-900">
                    {user.solvedKatas}
                  </div>
                  <div className="text-[11px] text-neutral-500 font-medium">Solved Katas</div>
                </div>
                <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200/60">
                  <div className="text-base font-mono font-bold text-neutral-900">
                    {user.replHours}h
                  </div>
                  <div className="text-[11px] text-neutral-500 font-medium">REPL Time</div>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content Area: Active Section Views */}
          <div className="lg:col-span-9 flex flex-col gap-6">
            {/* SECTION 1: Account (Profile, Edit personal info, bio, email, password security) */}
            {activeTab === 'account' && (
              <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] border border-neutral-200/80 flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-neutral-100 gap-2">
                  <div>
                    <span className="text-xs text-emerald-700 font-semibold uppercase tracking-wider font-mono">
                      Account Profile
                    </span>
                    <h3 className="text-xl font-bold text-neutral-950 mt-0.5 tracking-tight">
                      Personal Info &amp; Security
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {saveToast && (
                      <span className="text-xs text-emerald-600 font-medium animate-pulse">
                        ✓ Saved!
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleSave}
                      className="px-4 py-2 rounded-full font-medium text-xs bg-neutral-900 text-white hover:bg-neutral-950 transition-all shadow-sm active:scale-95 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">save</span>
                      <span>Save Changes</span>
                    </button>
                  </div>
                </div>

                {/* Form Content: Personal Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-neutral-800">Full Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      className="bg-neutral-50 text-neutral-900 text-sm px-3.5 py-2.5 rounded-xl border border-neutral-200/80 focus:border-black focus:bg-white appearance-none outline-none transition-all"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-neutral-800">
                      Handle / Username
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-neutral-400 font-mono text-sm">@</span>
                      <input
                        type="text"
                        value={formData.handle}
                        onChange={e => setFormData({ ...formData, handle: e.target.value })}
                        className="w-full bg-neutral-50 text-neutral-900 font-mono text-sm pl-7 pr-3.5 py-2.5 rounded-xl border border-neutral-200/80 focus:border-black focus:bg-white appearance-none outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-neutral-800">Email Address</label>
                    <div className="flex gap-3">
                      <input
                        type="email"
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                        className="flex-1 bg-neutral-50 text-neutral-900 text-sm px-3.5 py-2.5 rounded-xl border border-neutral-200/80 focus:border-black focus:bg-white appearance-none outline-none transition-all"
                      />
                      <span className="inline-flex items-center px-3 py-1 rounded-xl bg-neutral-100 font-mono text-xs text-emerald-700 font-semibold border border-neutral-200/60">
                        <span className="material-symbols-outlined text-[16px] mr-1">verified</span>{' '}
                        Verified
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-neutral-800">Bio &amp; Focus</label>
                    <textarea
                      rows={2}
                      value={formData.bio}
                      onChange={e => setFormData({ ...formData, bio: e.target.value })}
                      className="bg-neutral-50 text-neutral-900 text-sm px-3.5 py-2 rounded-xl border border-neutral-200/80 focus:border-black focus:bg-white appearance-none outline-none resize-none transition-all"
                    />
                  </div>
                </div>

                {/* Password & Security Subsection */}
                <div className="pt-4 border-t border-neutral-100 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-neutral-900">
                        Password &amp; Authentication
                      </h4>
                      <p className="text-xs text-neutral-500">Credential security.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => alert('Password reset verification link sent to your email!')}
                      className="px-3.5 py-1.5 rounded-full border border-neutral-200 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer"
                    >
                      Change Password
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/60">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-[20px] text-neutral-800">
                        lock_reset
                      </span>
                      <div>
                        <div className="text-xs font-bold text-neutral-900">
                          Two-Factor Authentication (2FA)
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          Authenticator App enabled
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Active
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* SECTION 2: Classes / Learning Progress */}
            {activeTab === 'learning' && (
              <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] border border-neutral-200/80 flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-neutral-100 gap-2">
                  <div>
                    <span className="text-xs text-emerald-700 font-semibold uppercase tracking-wider font-mono">
                      Enrolled Modules
                    </span>
                    <h3 className="text-xl font-bold text-neutral-950 mt-0.5 tracking-tight">
                      Learning Progress
                    </h3>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono">
                    <span className="text-neutral-500">
                      Hours: <strong className="text-neutral-900">14.5 hrs</strong>
                    </span>
                    <span className="text-neutral-500">
                      Lessons:{' '}
                      <strong className="text-neutral-900">18 passed / 9 remaining</strong>
                    </span>
                  </div>
                </div>

                {/* Curriculum Progress Card */}
                <div className="p-5 rounded-xl bg-neutral-50 border border-neutral-200/60 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-mono text-emerald-700 font-semibold uppercase tracking-wider">
                        Current Track
                      </div>
                      <h4 className="text-base font-bold text-neutral-900 mt-0.5">
                        {user.enrolledTrack}
                      </h4>
                    </div>
                    <span className="font-mono font-bold text-lg text-neutral-900">
                      {user.trackProgress}%
                    </span>
                  </div>

                  <div className="w-full h-2.5 bg-neutral-200 rounded-full overflow-hidden p-0.5">
                    <div
                      className="h-full bg-black rounded-full transition-all"
                      style={{ width: `${user.trackProgress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-neutral-500 font-mono">
                    <span>Module 3 of 5 In Progress</span>
                    <span>18 / 27 Modules Passed</span>
                  </div>
                </div>

                {/* Current Active Lesson Highlight */}
                <div className="p-4 rounded-xl border border-neutral-200/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white shadow-xs">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-900 shrink-0">
                      <span className="material-symbols-outlined text-[18px]">code</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-800 font-semibold">
                          CURRENT LESSON
                        </span>
                        <span className="text-xs text-neutral-400 font-mono">Est. 15 mins</span>
                      </div>
                      <div className="text-sm font-bold text-neutral-900 mt-0.5">
                        Module 3 • Lesson 2: Writing Loops
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('workspace')}
                    className="shrink-0 bg-neutral-900 text-white font-semibold text-xs px-5 py-2.5 rounded-full hover:bg-neutral-800 inline-flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    <span>Resume</span>
                    <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                  </button>
                </div>
              </section>
            )}

            {/* SECTION 3: Settings (Editor theme, font size, AI coaching mode, notification preferences) */}
            {activeTab === 'settings' && (
              <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] border border-neutral-200/80 flex flex-col gap-6">
                <div className="pb-4 border-b border-neutral-100">
                  <span className="text-xs text-emerald-700 font-semibold uppercase tracking-wider font-mono">
                    Preferences
                  </span>
                  <h3 className="text-xl font-bold text-neutral-950 mt-0.5 tracking-tight">
                    Editor &amp; Tutor Settings
                  </h3>
                </div>

                <div className="flex flex-col divide-y divide-neutral-100">
                  {/* Editor Font Size */}
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-neutral-900">
                        Code Editor Font Size
                      </h4>
                      <p className="text-xs text-neutral-500">Adjust sandbox text size.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData(prev => ({
                            ...prev,
                            editorFontSize: Math.max(11, prev.editorFontSize - 1),
                          }))
                        }
                        className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-900 flex items-center justify-center font-bold font-mono text-xs cursor-pointer"
                      >
                        -
                      </button>
                      <div className="px-3.5 py-1 rounded-lg bg-neutral-100 font-mono text-sm font-bold text-neutral-900 min-w-[60px] text-center border border-neutral-200/60">
                        {formData.editorFontSize}px
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData(prev => ({
                            ...prev,
                            editorFontSize: Math.min(18, prev.editorFontSize + 1),
                          }))
                        }
                        className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-900 flex items-center justify-center font-bold font-mono text-xs cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Socratic Mode */}
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-neutral-900">
                          AI Socratic Coaching Mode
                        </h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200 font-mono">
                          Recommended
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500">Reflective AI hints.</p>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.socraticMode}
                        onChange={e =>
                          setFormData(prev => ({ ...prev, socraticMode: e.target.checked }))
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-black" />
                    </label>
                  </div>

                  {/* Theme Mode Sync */}
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-neutral-900">Theme Preference</h4>
                      <p className="text-xs text-neutral-500">System or custom mode.</p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-full border border-neutral-200/60">
                      <button
                        type="button"
                        onClick={onToggleTheme}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          !isDarkTheme
                            ? 'bg-white text-neutral-900 shadow-xs'
                            : 'text-neutral-600 hover:text-black'
                        }`}
                      >
                        Light
                      </button>
                      <button
                        type="button"
                        onClick={onToggleTheme}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          isDarkTheme
                            ? 'bg-neutral-900 text-white shadow-xs'
                            : 'text-neutral-600 hover:text-black'
                        }`}
                      >
                        Dark
                      </button>
                    </div>
                  </div>

                  {/* Notifications */}
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-neutral-900">
                        Email &amp; Streak Notifications
                      </h4>
                      <p className="text-xs text-neutral-500">Daily reminders &amp; katas.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.emailNotifications}
                        onChange={e =>
                          setFormData(prev => ({ ...prev, emailNotifications: e.target.checked }))
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-black" />
                    </label>
                  </div>
                </div>
              </section>
            )}

            {/* SECTION 4: Badges & Certificates */}
            {activeTab === 'credentials' && (
              <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] border border-neutral-200/80 flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-neutral-100 gap-2">
                  <div>
                    <span className="text-xs text-emerald-700 font-semibold uppercase tracking-wider font-mono">
                      Achievements &amp; Mastery
                    </span>
                    <h3 className="text-xl font-bold text-neutral-950 mt-0.5 tracking-tight">
                      Badges &amp; Certificates
                    </h3>
                  </div>
                  <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-700 font-medium border border-neutral-200/60">
                    3 of 12 Unlocked
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Badge 1 */}
                  <div className="flex items-center justify-between p-4 rounded-xl bg-neutral-50 border border-neutral-200/60">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white border border-neutral-200 flex items-center justify-center shrink-0 shadow-xs">
                        <span className="material-symbols-outlined text-[18px] text-neutral-900">
                          all_inclusive
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-neutral-900">Loop Master</div>
                        <div className="text-[11px] text-neutral-500">Iterative algorithms</div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Tier II
                    </span>
                  </div>

                  {/* Badge 2 */}
                  <div className="flex items-center justify-between p-4 rounded-xl bg-neutral-50 border border-neutral-200/60">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white border border-neutral-200 flex items-center justify-center shrink-0 shadow-xs">
                        <span className="material-symbols-outlined text-[18px] text-neutral-900">
                          pest_control
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-neutral-900">Bug Hunter</div>
                        <div className="text-[11px] text-neutral-500">Zero unhandled traces</div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Tier I
                    </span>
                  </div>

                  {/* Badge 3 */}
                  <div className="flex items-center justify-between p-4 rounded-xl bg-neutral-50 border border-neutral-200/60">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white border border-neutral-200 flex items-center justify-center shrink-0 shadow-xs">
                        <span className="material-symbols-outlined text-[18px] text-neutral-900">
                          spellcheck
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-neutral-900">Clean Syntax</div>
                        <div className="text-[11px] text-neutral-500">PEP 8 compliance</div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Tier I
                    </span>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
