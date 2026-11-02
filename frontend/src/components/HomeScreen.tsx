import React, { useState } from 'react';
import { ScreenType } from '../types';
import { CORE_TOPICS_LIST } from '../data/curriculum';

interface HomeScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectTopic: (topicId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate, onSelectTopic }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      onNavigate('catalog');
      return;
    }
    onNavigate('catalog');
  };

  return (
    <main className="w-full flex-1 min-h-0 overflow-y-auto max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex flex-col justify-center">
      {/* Compact Header Indicator */}
      <div className="mb-3 sm:mb-4">
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
          PYTUTOR AGENT
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight mt-0.5">
          Choose Your Learning Path
        </h1>
        <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
          Start step-by-step from fundamentals or dive straight into specific topics.
        </p>
      </div>

      {/* Asymmetrical 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        {/* Left Column: Vertical Timeline Journey (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-neutral-200/80 p-4 sm:p-5 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex-1">
            <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100">
              <div>
                <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                  RECOMMENDED TRACK
                </span>
                <h2 className="text-base font-bold text-neutral-900 mt-0.5 tracking-tight">
                  Step-by-Step Curriculum
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 text-[11px] font-semibold border border-neutral-200/60">
                4 Steps
              </span>
            </div>

            {/* Diagnostic Pretest & Placement Banner */}
            <div className="my-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200/90 shadow-xs flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black text-white text-[9px] font-bold tracking-wider uppercase shrink-0 shadow-xs font-mono">
                  <svg className="w-2.5 h-2.5 text-white fill-current" viewBox="0 0 24 24">
                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                  </svg>
                  <span>TEST-OUT OPTION</span>
                </div>
                <span className="text-[10px] font-mono text-neutral-500 font-semibold">
                  15 Mins • 12 Questions
                </span>
              </div>
              <div>
                <h3 className="text-xs font-bold text-neutral-900 tracking-tight">
                  Diagnostic Pretest & Placement
                </h3>
                <p className="text-[11px] text-neutral-600 mt-0.5 leading-snug line-clamp-2">
                  Test your Python proficiency first. Score ≥ 80% to bypass syntax fundamentals and jump directly to intermediate topics.
                </p>
              </div>
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate('pretest')}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-neutral-300 hover:border-neutral-900 hover:bg-neutral-100 text-neutral-900 text-xs font-bold transition-all shadow-xs group active:scale-[0.99] cursor-pointer"
                >
                  <span>Take Diagnostic Pretest</span>
                  <span className="transition-transform group-hover:translate-x-1 font-mono font-bold">
                    →
                  </span>
                </button>
              </div>
            </div>

            {/* Vertical Timeline Step Indicators */}
            <div className="relative py-2 pl-1">
              {/* Continuous Timeline Track Line */}
              <div className="absolute left-5 top-5 bottom-5 w-0.5 bg-neutral-200" />
              <div className="space-y-2 sm:space-y-2.5 relative">
                {/* Step 1 */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectTopic('variables');
                    onNavigate('workspace');
                  }}
                  className="w-full text-left flex items-start gap-3 group cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center text-xs font-bold shrink-0 ring-3 ring-white z-10 shadow-xs">
                    1
                  </div>
                  <div className="pt-0.5 flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-neutral-900 truncate tracking-tight group-hover:text-black">
                        Syntax Fundamentals
                      </p>
                      <span className="text-[10px] text-neutral-400">Beginner</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-0.5 font-mono">
                      Variables, Types & Operators
                    </p>
                  </div>
                </button>

                {/* Step 2 */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectTopic('loops');
                    onNavigate('workspace');
                  }}
                  className="w-full text-left flex items-start gap-3 group cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-neutral-100 border border-neutral-300 text-neutral-900 flex items-center justify-center text-xs font-bold shrink-0 ring-3 ring-white z-10 group-hover:bg-black group-hover:text-white transition-colors">
                    2
                  </div>
                  <div className="pt-0.5 flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-neutral-900 truncate tracking-tight group-hover:text-black">
                        Functions & Logic
                      </p>
                      <span className="text-[10px] text-neutral-400">Level 2</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-0.5 font-mono">
                      Control Flow, Loops & Functions
                    </p>
                  </div>
                </button>

                {/* Step 3 */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectTopic('comprehensions');
                    onNavigate('workspace');
                  }}
                  className="w-full text-left flex items-start gap-3 group cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-neutral-100 border border-neutral-300 text-neutral-900 flex items-center justify-center text-xs font-bold shrink-0 ring-3 ring-white z-10 group-hover:bg-black group-hover:text-white transition-colors">
                    3
                  </div>
                  <div className="pt-0.5 flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-neutral-900 truncate tracking-tight group-hover:text-black">
                        Data Structures
                      </p>
                      <span className="text-[10px] text-neutral-400">Level 3</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-0.5 font-mono">
                      Lists, Tuples & Dictionaries
                    </p>
                  </div>
                </button>

                {/* Step 4 */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectTopic('oop');
                    onNavigate('workspace');
                  }}
                  className="w-full text-left flex items-start gap-3 group cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-neutral-100 border border-neutral-300 text-neutral-900 flex items-center justify-center text-xs font-bold shrink-0 ring-3 ring-white z-10 group-hover:bg-black group-hover:text-white transition-colors">
                    4
                  </div>
                  <div className="pt-0.5 flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-neutral-900 truncate tracking-tight group-hover:text-black">
                        OOP & Capstone
                      </p>
                      <span className="text-[10px] text-neutral-400">Level 4</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-0.5 font-mono">
                      Classes, Methods & Capstone
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Big CTA Button */}
          <div className="pt-2.5 border-t border-neutral-100 mt-2">
            <button
              type="button"
              onClick={() => {
                onSelectTopic('loops');
                onNavigate('workspace');
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-black text-white font-semibold text-xs flex items-center justify-center gap-2 hover:bg-neutral-800 active:scale-[0.99] transition-all shadow-xs group cursor-pointer"
            >
              <span>Start From Step 1</span>
              <svg
                className="w-3.5 h-3.5 text-white transition-transform group-hover:translate-x-0.5"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Right Column: Quick Topic Deck (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200/80 p-4 sm:p-5 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100">
              <div>
                <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                  DIRECT ACCESS
                </span>
                <h2 className="text-base font-bold text-neutral-900 mt-0.5 tracking-tight">
                  Browse Topics by Subject
                </h2>
              </div>
              <span className="text-[11px] text-neutral-400 font-medium">Instant practice</span>
            </div>

            {/* Topic Search & Prompt Input */}
            <div className="pt-2.5 pb-1">
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 p-1 bg-neutral-50 border border-neutral-200/90 rounded-xl shadow-xs focus-within:border-neutral-900 focus-within:bg-white transition-all"
              >
                <div className="flex items-center gap-2 px-2.5 py-1.5 flex-1 min-w-0">
                  <div className="w-6 h-6 rounded bg-neutral-200/60 flex items-center justify-center text-neutral-800 font-mono text-[11px] font-bold shrink-0">
                    <span>&gt;_</span>
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="e.g., 'list comprehensions' or 'functions'..."
                    className="w-full bg-transparent border-0 p-0 text-xs text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-hidden font-medium"
                  />
                </div>
                <div className="flex items-center gap-1.5 self-end sm:self-auto px-1 sm:px-0">
                  <span className="hidden lg:inline-flex text-[9px] text-neutral-400 font-mono items-center gap-1 bg-white border border-neutral-200 px-1 py-0.5 rounded shadow-xs">
                    ↵
                  </span>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 px-3 py-1.5 bg-black hover:bg-neutral-800 text-white text-xs font-semibold rounded-lg transition-all shadow-xs group shrink-0 active:scale-[0.99] cursor-pointer"
                  >
                    <span>Search</span>
                    <svg
                      className="w-3 h-3 text-white transition-transform group-hover:translate-x-0.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                </div>
              </form>

              <div className="flex items-center justify-between pt-2.5 pb-1">
                <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                  Core Modules:
                </span>
                <span className="text-[10px] text-neutral-400 font-mono">6 Topics</span>
              </div>
            </div>

            {/* 6 Core Topic Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
              {CORE_TOPICS_LIST.map(topic => (
                <button
                  key={topic.title}
                  type="button"
                  onClick={() => {
                    onSelectTopic(topic.moduleId);
                    onNavigate('workspace');
                  }}
                  className="p-2.5 rounded-xl bg-neutral-50 hover:bg-neutral-100/90 border border-neutral-200/70 hover:border-neutral-400 transition-all flex items-center justify-between group active:scale-[0.99] text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-950 font-mono text-xs font-bold shrink-0 shadow-xs group-hover:bg-black group-hover:text-white transition-colors">
                      {topic.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-neutral-900 group-hover:text-black truncate">
                        {topic.title}
                      </p>
                      <p className="text-[10px] text-neutral-400 font-mono truncate">
                        {topic.subtitle}
                      </p>
                    </div>
                  </div>
                  <svg
                    className="w-3.5 h-3.5 text-neutral-400 group-hover:text-neutral-900 transition-transform group-hover:translate-x-0.5 shrink-0 ml-1.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          {/* Bottom Catalog Link */}
          <div className="pt-2.5 border-t border-neutral-100 mt-2.5 flex items-center justify-end">
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="text-xs font-bold text-neutral-900 hover:text-black flex items-center gap-1.5 transition-colors group cursor-pointer"
            >
              <span>View Full Topic Catalog (48 Topics)</span>
              <span className="transition-transform group-hover:translate-x-1 font-mono">→</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
