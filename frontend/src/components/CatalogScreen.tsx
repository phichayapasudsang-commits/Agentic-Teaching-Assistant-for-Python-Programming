import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ScreenType, TopicModule } from '../types';
import { MODULES } from '../data/curriculum';

interface CatalogScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectTopic: (topicId: string) => void;
  onOpenAIGenerator: () => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All Topics' },
  { id: 'core', label: 'Core Syntax' },
  { id: 'data', label: 'Data Structures' },
  { id: 'algorithms', label: 'Algorithms' },
  { id: 'oop', label: 'Object-Oriented' },
  { id: 'io', label: 'File I/O & APIs' },
  { id: 'async', label: 'Async & Concurrency' },
];

export const CatalogScreen: React.FC<CatalogScreenProps> = ({
  onNavigate,
  onSelectTopic,
  onOpenAIGenerator,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: ⌘K or Ctrl+K focuses search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredModules = useMemo(() => {
    return MODULES.filter(m => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.codeSnippet.toLowerCase().includes(q) ||
        m.categoryLabel.toLowerCase().includes(q);

      const matchesLevel = selectedLevel === 'all' || m.level === selectedLevel;
      const matchesCategory = selectedCategory === 'all' || m.category === selectedCategory;

      return matchesSearch && matchesLevel && matchesCategory;
    });
  }, [searchQuery, selectedLevel, selectedCategory]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedLevel('all');
    setSelectedCategory('all');
  };

  return (
    <main className="w-full flex-1 min-h-0 overflow-y-auto max-w-7xl mx-auto px-4 sm:px-8 py-6 pb-20">
      <div className="flex flex-col w-full">
        {/* Interactive Navigation Subheader & Status Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
          <div className="flex flex-col gap-1.5">
            <nav className="flex items-center gap-2 text-xs text-neutral-500 font-medium">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-black transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">home</span>
                <span>Home</span>
              </button>
              <span className="text-neutral-300">/</span>
              <span className="text-neutral-900 font-semibold">Topics &amp; Modules</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight">
              Explore Python Topics
            </h1>
            <p className="text-sm text-neutral-500 max-w-2xl">
              Practice Python modules with AI-assisted guidance.
            </p>
          </div>

          {/* Right Quick Metric Badge Strip */}
          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-neutral-200/80 shadow-xs">
              <span className="material-symbols-outlined text-sm text-neutral-900">
                local_fire_department
              </span>
              <span className="font-mono text-xs font-bold text-neutral-900">5-Day Streak</span>
            </div>
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-neutral-200/80 shadow-xs">
              <span className="material-symbols-outlined text-sm text-neutral-900">terminal</span>
              <span className="text-xs font-medium text-neutral-900">9 Core Modules</span>
            </div>
          </div>
        </div>

        {/* Search & Command Filter Bar */}
        <div className="flex flex-col gap-4 py-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search Input Enclosure */}
            <div className="relative flex-1 group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-neutral-400 group-focus-within:text-black transition-colors">
                <span className="material-symbols-outlined text-lg">search</span>
              </div>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search concepts, modules, or keywords (e.g. List Comprehension, Decorators, OOP)..."
                className="w-full pl-11 pr-24 py-3 bg-white text-neutral-900 text-sm rounded-full border border-neutral-200/80 shadow-xs placeholder:text-neutral-400 focus:outline-none focus:border-black transition-all"
              />
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center gap-1.5 pointer-events-none">
                <kbd className="px-2 py-0.5 rounded bg-neutral-100 text-neutral-500 font-mono font-medium text-[11px] shadow-xs border border-neutral-200/60">
                  ⌘K
                </kbd>
              </div>
            </div>

            {/* Level Filter Dropdown */}
            <div className="relative min-w-[160px]">
              <select
                value={selectedLevel}
                onChange={e => setSelectedLevel(e.target.value as any)}
                className="w-full appearance-none bg-white py-3 pl-4 pr-10 rounded-full text-xs font-semibold text-neutral-900 border border-neutral-200/80 shadow-xs focus:outline-none focus:border-black cursor-pointer"
              >
                <option value="all">All Levels</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-neutral-500">
                <span className="material-symbols-outlined text-base">expand_more</span>
              </div>
            </div>
          </div>

          {/* Category Pill Tag Carousel */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none pt-1">
            {CATEGORIES.map(cat => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                    isActive
                      ? 'bg-neutral-900 text-white shadow-sm font-semibold'
                      : 'bg-white text-neutral-700 border border-neutral-200 shadow-xs hover:bg-neutral-100'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Topic Cards Bento Grid (3 Columns) */}
        {filteredModules.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4 pb-12">
            {filteredModules.map(module => (
              <div
                key={module.id}
                className={`flex flex-col justify-between rounded-2xl bg-white p-6 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] border border-neutral-200/80 hover:shadow-md transition-all group ${
                  module.status === 'locked' ? 'opacity-85 hover:opacity-100' : ''
                }`}
              >
                <div className="flex flex-col gap-4">
                  {/* Category Pill & Status Label */}
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-neutral-100 text-[10px] text-neutral-800 uppercase tracking-wider font-semibold border border-neutral-200/60 font-mono">
                      {module.categoryLabel}
                    </span>

                    {module.status === 'completed' && (
                      <span className="inline-flex items-center gap-1 text-neutral-900 text-xs font-semibold">
                        <span className="material-symbols-outlined text-base text-neutral-900 leading-none">
                          check_circle
                        </span>
                        <span>Completed</span>
                      </span>
                    )}

                    {module.status === 'in_progress' && (
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-neutral-900 text-white text-[10px] font-bold uppercase tracking-wider font-mono">
                          In Progress
                        </span>
                        <span className="font-mono font-bold text-xs text-neutral-900">
                          Lesson {module.completedLessons}/{module.totalLessons}
                        </span>
                      </div>
                    )}

                    {module.status === 'ready' && (
                      <span className="px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 text-xs font-medium border border-neutral-200/60">
                        Ready
                      </span>
                    )}

                    {module.status === 'locked' && (
                      <span className="inline-flex items-center gap-1 text-neutral-500 text-xs font-medium">
                        <span className="material-symbols-outlined text-sm">lock</span>
                        <span>{module.tierLock || 'Locked'}</span>
                      </span>
                    )}
                  </div>

                  {/* Title & Description */}
                  <div className="flex flex-col gap-1.5">
                    <h2 className="text-base font-bold text-neutral-900 group-hover:text-black transition-colors tracking-tight">
                      {module.title}
                    </h2>
                    <p className="text-xs text-neutral-500 line-clamp-2">{module.description}</p>
                  </div>

                  {/* Code Preview Pill Box */}
                  <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200/60 font-mono text-xs text-neutral-900 overflow-x-auto whitespace-pre leading-relaxed shadow-inner">
                    <code>{module.codeSnippet}</code>
                  </div>
                </div>

                {/* Card Footer Progress & Action */}
                <div className="flex flex-col gap-4 pt-6">
                  <div className="flex items-center justify-between text-xs text-neutral-500 font-medium">
                    <span className="flex items-center gap-1 font-mono">
                      <span className="material-symbols-outlined text-sm text-neutral-400">
                        schedule
                      </span>
                      {module.levelLabel} • {module.totalLessons} Lessons
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        module.status === 'in_progress' ? 'text-black' : 'text-neutral-900'
                      }`}
                    >
                      {module.status === 'locked' ? 'Locked' : `${module.progressPercent}%`}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200/50">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        module.status === 'completed'
                          ? 'bg-neutral-900 w-full'
                          : module.status === 'in_progress'
                          ? 'bg-neutral-900 w-2/3'
                          : 'bg-neutral-300 w-0'
                      }`}
                      style={{
                        width: module.status === 'locked' ? '0%' : `${module.progressPercent}%`,
                      }}
                    />
                  </div>

                  {/* CTA Buttons matching design */}
                  {module.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTopic(module.id);
                        onNavigate('workspace');
                      }}
                      className="w-full py-2.5 px-4 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Review Concepts</span>
                      <span className="material-symbols-outlined text-sm">replay</span>
                    </button>
                  )}

                  {module.status === 'in_progress' && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTopic(module.id);
                        onNavigate('workspace');
                      }}
                      className="w-full py-2.5 px-4 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-xs transition-all flex items-center justify-center gap-2 active:scale-98 shadow-sm cursor-pointer"
                    >
                      <span>Continue Lesson</span>
                      <span className="material-symbols-outlined text-sm text-white">
                        arrow_forward
                      </span>
                    </button>
                  )}

                  {module.status === 'ready' && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTopic(module.id);
                        onNavigate('workspace');
                      }}
                      className="w-full py-2.5 px-4 rounded-full bg-neutral-100 hover:bg-neutral-900 hover:text-white text-neutral-800 text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer group/btn"
                    >
                      <span>Start Practice</span>
                      <span className="material-symbols-outlined text-sm transition-transform group-hover/btn:translate-x-1">
                        arrow_forward
                      </span>
                    </button>
                  )}

                  {module.status === 'locked' && (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 px-4 rounded-full bg-neutral-100 text-neutral-400 text-xs font-medium cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-sm">lock</span>
                      <span>Complete Prerequisites</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty Search Result State */
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-500 mb-4 border border-neutral-200">
              <span className="material-symbols-outlined text-2xl">search_off</span>
            </div>
            <h3 className="text-base font-bold text-neutral-900">No matching Python topics found</h3>
            <p className="text-xs text-neutral-500 max-w-sm mt-1">
              Try searching for broader keywords like "loops", "classes", or clear applied filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 rounded-full bg-black text-white text-xs font-semibold shadow-xs hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Bottom AI Topic Generator Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-white border border-neutral-200/80 p-6 sm:p-8 md:p-10 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-xl">
            <div className="w-12 h-12 rounded-full bg-black text-white flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-2xl">neurology</span>
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-base sm:text-lg font-bold text-neutral-950 tracking-tight">
                Need a custom topic or specific framework?
              </h3>
              <p className="text-xs sm:text-sm text-neutral-500">
                Ask PyTutor Agent to generate a custom challenge on any concept.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              type="button"
              onClick={onOpenAIGenerator}
              className="w-full md:w-auto px-6 py-3 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-xs transition-transform active:scale-98 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base text-white">auto_awesome</span>
              <span>Generate AI Exercise</span>
            </button>
          </div>
        </div>

        {/* Visual Accent: Clean Micro Status Footer */}
        <div className="flex items-center justify-between pt-6 pb-2 text-neutral-400 text-xs font-medium">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-neutral-400 inline-block" />
            Curriculum updated for Python 3.12
          </span>
          <span className="font-mono">Total 9 Units • 63 Practice Drills</span>
        </div>
      </div>
    </main>
  );
};
