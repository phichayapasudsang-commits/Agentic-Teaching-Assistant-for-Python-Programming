import React, { useState } from 'react';
import { ScreenType } from '../types';

interface AuthScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onLoginSuccess: (email: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onNavigate, onLoginSuccess }) => {
  const [email, setEmail] = useState('alex@example.com');
  const [password, setPassword] = useState('supersecret123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSignUpMode, setIsSignUpMode] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);

      setTimeout(() => {
        onLoginSuccess(email);
        onNavigate('home');
      }, 900);
    }, 800);
  };

  return (
    <main className="w-full flex-1 min-h-0 overflow-y-auto max-w-7xl mx-auto px-4 sm:px-8 py-6 pb-20 flex flex-col justify-center">
      <div className="flex flex-col w-full items-center justify-center py-4 md:py-8">
        <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
          {/* Main Authentication Bento Architecture */}
          <div className="w-full gap-8 items-stretch flex justify-center">
            {/* Left Panel: Interactive Login Module */}
            <div className="flex flex-col max-w-xl w-full">
              <div className="w-full bg-white rounded-2xl p-8 sm:p-10 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] border border-neutral-200/80 flex flex-col justify-between overflow-hidden">
                <div>
                  {/* Header Grouping */}
                  <div className="flex items-center justify-between gap-4 mb-3">
                    <span className="text-xs text-neutral-400 uppercase font-mono tracking-wider font-semibold">
                      Authentication Protocol
                    </span>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-neutral-100 font-mono text-neutral-800 text-[11px] border border-neutral-200/60 font-semibold">
                      <span className="material-symbols-outlined text-sm">lock</span>
                      <span>End-to-End TLS</span>
                    </div>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight mb-2">
                    {isSignUpMode ? 'Create Your Account' : 'Welcome Back'}
                  </h1>
                  <p className="text-sm text-neutral-500 mb-8">
                    Continue your Python mastery with AI-assisted guided problem solving.
                  </p>

                  {/* Social Authentication Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSubmitting(true);
                        setTimeout(() => {
                          setIsSubmitting(false);
                          setIsSuccess(true);
                          setTimeout(() => {
                            onLoginSuccess('alex.morgan@google.com');
                            onNavigate('home');
                          }, 600);
                        }, 600);
                      }}
                      className="group flex items-center justify-center gap-3 px-5 py-3 rounded-full bg-neutral-50 hover:bg-neutral-100 border border-neutral-200/80 transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          fill="#EA4335"
                        />
                      </svg>
                      <span className="text-xs font-semibold text-neutral-900">Google</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsSubmitting(true);
                        setTimeout(() => {
                          setIsSubmitting(false);
                          setIsSuccess(true);
                          setTimeout(() => {
                            onLoginSuccess('alex_pydev@github.com');
                            onNavigate('home');
                          }, 600);
                        }, 600);
                      }}
                      className="group flex items-center justify-center gap-3 px-5 py-3 rounded-full bg-neutral-50 hover:bg-neutral-100 border border-neutral-200/80 transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <svg className="w-4 h-4 fill-current text-neutral-900" viewBox="0 0 24 24">
                        <path
                          clipRule="evenodd"
                          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                          fillRule="evenodd"
                        />
                      </svg>
                      <span className="text-xs font-semibold text-neutral-900">GitHub</span>
                    </button>
                  </div>

                  {/* Crisp Monochrome Separator */}
                  <div className="relative flex items-center justify-center my-6">
                    <div className="w-full h-px bg-neutral-200" />
                    <span className="absolute bg-white px-4 text-[10px] text-neutral-400 font-mono uppercase tracking-wider font-semibold">
                      Or continue with email
                    </span>
                  </div>

                  {/* Email & Credentials Form */}
                  <form className="space-y-4" onSubmit={handleSubmit}>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                        Email Address
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-neutral-400">
                          <span className="material-symbols-outlined text-lg">alternate_email</span>
                        </span>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          placeholder="alex@example.com"
                          className="w-full bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 text-sm rounded-full py-3 pl-11 pr-4 border border-neutral-200/80 focus:bg-white focus:border-black focus:outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-neutral-900">
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => alert('Password reset verification link sent to your email!')}
                          className="text-xs text-neutral-700 hover:text-black transition-colors underline decoration-neutral-300 underline-offset-4 cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-neutral-400">
                          <span className="material-symbols-outlined text-lg">key</span>
                        </span>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 font-mono text-sm rounded-full py-3 pl-11 pr-12 border border-neutral-200/80 focus:bg-white focus:border-black focus:outline-none transition-all tracking-wider"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 flex items-center pr-4 text-neutral-400 hover:text-neutral-800 transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-lg">
                            {showPassword ? 'visibility_off' : 'visibility'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Remember & Meta Options */}
                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={e => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded-md border-neutral-300 text-black focus:ring-0 cursor-pointer"
                        />
                        <span className="text-xs text-neutral-600 font-medium">
                          Remember this session for 30 days
                        </span>
                      </label>
                      <span className="font-mono text-[10px] text-neutral-400 font-bold">
                        TOKEN::V2
                      </span>
                    </div>

                    {/* Submit Action Button */}
                    <div className="pt-3">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full flex items-center justify-center gap-2.5 rounded-full py-3.5 px-6 font-semibold text-xs shadow-sm transition-all active:scale-[0.99] group cursor-pointer ${
                          isSuccess
                            ? 'bg-emerald-600 text-white'
                            : 'bg-black text-white hover:bg-neutral-800'
                        }`}
                      >
                        {isSubmitting ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Authenticating Session...</span>
                          </>
                        ) : isSuccess ? (
                          <>
                            <span className="material-symbols-outlined text-base">done</span>
                            <span>Connected to Agent!</span>
                          </>
                        ) : (
                          <>
                            <span>
                              {isSignUpMode ? 'Create Account' : 'Sign In to PyTutor'}
                            </span>
                            <span className="material-symbols-outlined text-base text-white transition-transform group-hover:translate-x-1">
                              arrow_forward
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Bottom Footer Switcher */}
                <div className="pt-6 mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 bg-neutral-50 -mx-8 -mb-8 sm:-mx-10 sm:-mb-10 p-6 border-t border-neutral-100">
                  <span className="text-xs text-neutral-500 font-medium">
                    {isSignUpMode
                      ? 'Already have an active account?'
                      : "Don't have an account yet?"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSignUpMode(!isSignUpMode)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-neutral-900 border border-neutral-200 text-xs font-semibold shadow-xs hover:bg-neutral-900 hover:text-white transition-all cursor-pointer"
                  >
                    <span>{isSignUpMode ? 'Sign In instead' : 'Sign up for free'}</span>
                    <span className="material-symbols-outlined text-sm">north_east</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Assurance & Reassurance Footer Bar */}
          <div className="w-full mt-8 p-4 rounded-full bg-white border border-neutral-200/80 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] flex flex-col md:flex-row items-center justify-around gap-4 text-center md:text-left">
            <div className="flex items-center gap-2 text-neutral-700 text-xs font-medium">
              <span className="material-symbols-outlined text-emerald-600 text-base">bolt</span>
              <span>Instant Code Execution</span>
            </div>
            <span className="hidden md:inline-block text-neutral-300 font-mono">•</span>
            <div className="flex items-center gap-2 text-neutral-700 text-xs font-medium">
              <span className="material-symbols-outlined text-emerald-600 text-base">
                help_center
              </span>
              <span>Step-by-Step Socratic Hints</span>
            </div>
            <span className="hidden md:inline-block text-neutral-300 font-mono">•</span>
            <div className="flex items-center gap-2 text-neutral-700 text-xs font-medium">
              <span className="material-symbols-outlined text-emerald-600 text-base">
                check_circle
              </span>
              <span>Zero Local Setup Required</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
