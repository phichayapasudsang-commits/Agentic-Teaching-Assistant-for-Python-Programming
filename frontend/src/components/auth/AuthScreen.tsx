import React, { useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';

export const AuthScreen = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  const { login, register, isLoading, error, clearError } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    if (isLogin) {
      await login(username, password);
    } else {
      await register(username, password);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-primary/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-secondary/20 rounded-full blur-[120px]" />

      <div className="glass-panel w-full max-w-md p-8 rounded-2xl relative z-10 flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center mb-6 shadow-glow">
          <span className="material-symbols-outlined text-3xl text-on-primary">code</span>
        </div>
        
        <h1 className="font-h1 text-2xl mb-2 text-white text-center">
          {isLogin ? 'Welcome Back' : 'Create an Account'}
        </h1>
        <p className="text-outline text-sm mb-8 text-center">
          {isLogin ? 'Login to continue your learning journey' : 'Start your Python learning journey today'}
        </p>

        {error && (
          <div className="w-full bg-error/20 border border-error/50 text-error p-3 rounded-lg mb-4 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-outline uppercase tracking-wider font-semibold">Username</label>
            <input 
              type="text" 
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="bg-surface-dim border border-white/10 rounded-lg p-3 text-sm focus:outline-none focus:border-primary transition-colors text-white"
              placeholder="Enter your username"
            />
          </div>
          <div className="flex flex-col gap-1 mb-2">
            <label className="text-xs text-outline uppercase tracking-wider font-semibold">Password</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-surface-dim border border-white/10 rounded-lg p-3 text-sm focus:outline-none focus:border-primary transition-colors text-white"
              placeholder="Enter your password"
            />
          </div>
          
          <button 
            type="submit" 
            disabled={isLoading}
            className="bg-primary hover:bg-primary/90 text-on-primary p-3 rounded-lg font-semibold transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
          </button>
        </form>

        <p className="mt-6 text-sm text-outline">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button 
            type="button" 
            onClick={() => { setIsLogin(!isLogin); clearError(); }}
            className="text-primary hover:underline font-semibold"
          >
            {isLogin ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
};
