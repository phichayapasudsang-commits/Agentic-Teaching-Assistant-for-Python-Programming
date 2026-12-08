import React, { useState } from 'react';
import { UserProfile, AppView } from '../types/index.ts';
import { api } from '../services/api.ts';

interface LoginViewProps {
  onLoginSuccess: (user: UserProfile) => void;
  onNavigate: (view: AppView) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess, onNavigate }) => {
  const isDevelopment = import.meta.env.DEV;
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedbackStatus('Authenticating Session...');
    try {
      const loginEmail = !isSignUp && isDevelopment && !email.trim() ? 'test' : email;
      const loginPassword = !isSignUp && isDevelopment && !password ? 'test' : password;
      const user = isSignUp
          ? await api.auth.register(fullName, email, password, rememberMe)
          : await api.auth.login(loginEmail, loginPassword, rememberMe);
      setFeedbackStatus('Connected to Agent!');
      onLoginSuccess(user);
      onNavigate('home');
    } catch (error) {
      setFeedbackStatus(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOAuthLogin = (provider: 'Google' | 'GitHub') => {
    setFeedbackStatus(`${provider} sign-in is not configured for this deployment.`);
  };

  return (
    <div className="w-full flex-1 max-w-7xl mx-auto px-4 py-2 sm:py-4 flex flex-col items-center justify-center min-h-0 overflow-hidden">
      <div className="w-full max-w-lg mx-auto flex flex-col items-center my-auto">
        {/* Main Authentication Architecture */}
        <div className="w-full flex justify-center">
          <div className="flex flex-col w-full">
            <div className="w-full bg-white dark:bg-[#121316] rounded-2xl p-5 sm:p-6 shadow-sm border border-neutral-200/80 dark:border-[#27272a] flex flex-col justify-between">
              <div>
                {/* Header Grouping */}
                <div className="flex items-center justify-between gap-4 mb-2">
                  <span className="text-[10px] sm:text-[11px] text-neutral-400 dark:text-neutral-500 uppercase font-mono tracking-wider font-semibold">
                    ระบบยืนยันตัวตน (Authentication)
                  </span>
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-[#18181b] border border-transparent dark:border-[#27272a] font-mono text-neutral-800 dark:text-neutral-200 text-[10px] sm:text-[11px]">
                    <span className="material-symbols-outlined text-xs">lock</span>
                    <span>End-to-End TLS</span>
                  </div>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#37352F] dark:text-white tracking-tight mb-1">
                  {isSignUp ? 'สร้างบัญชี PyTutor' : 'ยินดีต้อนรับกลับสู่ระบบ'}
                </h1>
                <p className="text-xs sm:text-sm text-[#787774] dark:text-[#9B9A97] mb-3.5 leading-relaxed">
                  {isSignUp
                    ? 'เริ่มต้นเส้นทางการเรียนรู้ Python อย่างมั่นใจ พร้อมติวเตอร์ AI ส่วนตัวและ Sandbox Katas'
                    : 'ฝึกฝนทักษะการเขียนโค้ด Python ต่อเนื่อง ด้วยการคิดแก้ปัญหาแบบ Socratic'}
                </p>

                {/* Social Authentication Actions */}
                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  <button
                    type="button"
                    onClick={() => handleOAuthLogin('Google')}
                    className="group flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#18181b] hover:bg-neutral-100 dark:hover:bg-[#27272a] border border-neutral-200/80 dark:border-[#27272a] transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                    </svg>
                    <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOAuthLogin('GitHub')}
                    className="group flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#18181b] hover:bg-neutral-100 dark:hover:bg-[#27272a] border border-neutral-200/80 dark:border-[#27272a] transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 fill-current text-neutral-900 dark:text-white shrink-0" viewBox="0 0 24 24">
                      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                    </svg>
                    <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">GitHub</span>
                  </button>
                </div>

                {/* Crisp Monochrome Separator */}
                <div className="relative flex items-center justify-center my-3">
                  <div className="w-full h-px bg-neutral-200 dark:border-[#27272a]" />
                  <span className="absolute bg-white dark:bg-[#121316] px-3 text-[10px] text-neutral-400 font-mono uppercase tracking-wider">
                    {isSignUp ? 'หรือสมัครด้วยอีเมล' : 'หรือเข้าสู่ระบบด้วยอีเมล/ชื่อผู้ใช้'}
                  </span>
                </div>

                {/* Email & Credentials Form */}
                <form onSubmit={handleSubmit} className="space-y-2.5">
                  {isSignUp && (
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                        ชื่อ - นามสกุล
                      </label>
                      <input
                        type="text"
                        required={isSignUp || !isDevelopment}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Alex Morgan"
                        className="w-full bg-neutral-50 dark:bg-[#18181b] text-neutral-900 dark:text-white text-xs rounded-xl py-2 px-3 border border-neutral-200 dark:border-[#27272a] focus:outline-none focus:ring-1 focus:ring-neutral-400"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                      {isSignUp ? 'อีเมล' : 'อีเมลหรือชื่อผู้ใช้'}
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-neutral-400">
                        <span className="material-symbols-outlined text-base">alternate_email</span>
                      </span>
                      <input
                        type={isSignUp ? 'email' : 'text'}
                        autoComplete={isSignUp ? 'email' : 'username'}
                        required={isSignUp || !isDevelopment}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={isSignUp ? 'alex@example.com' : 'alex@example.com หรือ test'}
                        className="w-full bg-neutral-50 dark:bg-[#18181b] text-neutral-900 dark:text-white text-xs rounded-xl py-2 pl-9 pr-3 border border-neutral-200 dark:border-[#27272a] focus:outline-none focus:ring-1 focus:ring-neutral-400"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
                        รหัสผ่าน
                      </label>
                      {!isSignUp && (
                        <button
                          type="button"
                          disabled
                          title="ยังไม่ได้เชื่อมต่อบริการรีเซ็ตรหัสผ่าน"
                          className="text-[10px] text-neutral-400 cursor-not-allowed"
                        >
                          รีเซ็ตรหัสผ่านยังไม่เปิดใช้งาน
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-neutral-400">
                        <span className="material-symbols-outlined text-base">key</span>
                      </span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={isSignUp ? 12 : 1}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-neutral-50 dark:bg-[#18181b] text-neutral-900 dark:text-white font-mono text-xs rounded-xl py-2 pl-9 pr-10 border border-neutral-200 dark:border-[#27272a] focus:outline-none focus:ring-1 focus:ring-neutral-400 tracking-widest"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-base">
                          {showPassword ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Remember & Meta Options */}
                  <div className="flex items-center justify-between pt-0.5">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-3.5 h-3.5 rounded bg-neutral-100 dark:bg-[#18181b] border-neutral-300 dark:border-[#27272a] text-white focus:ring-0 cursor-pointer"
                      />
                      <span className="text-[11px] text-neutral-600 dark:text-neutral-400">
                        จดจำการเข้าสู่ระบบ
                      </span>
                    </label>
                    <span className="font-mono text-[10px] text-neutral-400 font-semibold">TOKEN::V2</span>
                  </div>

                  {/* Submit Action Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full flex items-center justify-center gap-2 bg-black dark:bg-white text-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-200 rounded-xl py-2.5 px-5 text-xs font-semibold shadow-xs transition-all active:scale-[0.99] group cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                          <span>{feedbackStatus}</span>
                        </>
                      ) : (
                        <>
                          <span>{isSignUp ? 'สมัครสมาชิก PyTutor' : isDevelopment ? 'เข้าสู่ระบบทดสอบ (ไม่ต้องกรอก)' : 'เข้าสู่ระบบ PyTutor'}</span>
                          <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-1">
                            arrow_forward
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Bottom Switcher */}
              <div className="pt-3.5 mt-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 bg-neutral-50 dark:bg-[#18181b]/70 -mx-5 -mb-5 sm:-mx-6 sm:-mb-6 p-3 sm:p-3.5 rounded-b-2xl border-t border-neutral-100 dark:border-[#27272a]">
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {isSignUp ? 'มีบัญชีผู้ใช้อยู่แล้ว?' : 'ยังไม่มีบัญชีผู้ใช้?'}
                </span>
                <button
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white dark:bg-[#121316] text-neutral-900 dark:text-white text-xs font-semibold shadow-2xs hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-black transition-all cursor-pointer border border-neutral-200 dark:border-[#27272a]"
                >
                  <span>{isSignUp ? 'เข้าสู่ระบบที่นี่' : 'สมัครสมาชิกฟรี'}</span>
                  <span className="material-symbols-outlined text-xs">north_east</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Assurance Footer Bar */}
        <div className="w-full mt-3 p-2.5 rounded-xl bg-white dark:bg-[#121316] border border-neutral-200 dark:border-[#27272a] shadow-2xs flex flex-row items-center justify-around gap-2 text-center">
          <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400 text-[11px] font-medium">
            <span className="material-symbols-outlined text-emerald-500 text-sm">bolt</span>
            <span>รันโค้ดได้ทันทีในเบราว์เซอร์</span>
          </div>
          <span className="text-neutral-300 dark:text-neutral-600 font-mono text-xs">•</span>
          <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400 text-[11px] font-medium">
            <span className="material-symbols-outlined text-emerald-500 text-sm">help_center</span>
            <span>คำใบ้แบบ Socratic</span>
          </div>
          <span className="text-neutral-300 dark:text-neutral-600 font-mono text-xs">•</span>
          <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400 text-[11px] font-medium">
            <span className="material-symbols-outlined text-emerald-500 text-sm">check_circle</span>
            <span>ไม่ต้องติดตั้งในเครื่อง</span>
          </div>
        </div>
      </div>
    </div>
  );
};
