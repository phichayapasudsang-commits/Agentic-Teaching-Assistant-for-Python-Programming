import React, { useState, useEffect, useRef } from 'react';
import { Topic, TopicCategory, TopicLevel, AppView } from '../types/index.ts';
import { api } from '../services/api.ts';
import { CodeHighlight } from '../utils/codeHighlighter.tsx';

interface TopicsViewProps {
  onNavigate: (view: AppView, targetTopicId?: string) => void;
}

export const TopicsView: React.FC<TopicsViewProps> = ({ onNavigate }) => {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isLoadingTopics, setIsLoadingTopics] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TopicCategory>('all');
  const [selectedLevel, setSelectedLevel] = useState<TopicLevel | 'all'>('all');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiPromptInput, setAiPromptInput] = useState('');
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiSuccessToast, setAiSuccessToast] = useState('');
  const [topicError, setTopicError] = useState('');
  const [aiError, setAiError] = useState('');

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Load topics
  const loadTopics = async () => {
    setIsLoadingTopics(true);
    try {
      const data = await api.topics.list({
        query: searchQuery,
        category: selectedCategory,
        level: selectedLevel,
      });
      setTopics(data);
      setTopicError('');
    } catch (error) {
      setTopicError(error instanceof Error ? error.message : 'โหลดหัวข้อเรียนไม่สำเร็จ');
    } finally {
      setIsLoadingTopics(false);
    }
  };

  useEffect(() => {
    loadTopics();
  }, [searchQuery, selectedCategory, selectedLevel]);

  // ⌘K or Ctrl+K shortcut to focus search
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

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedLevel('all');
  };

  const handleCreateAiExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPromptInput.trim()) return;
    setIsGeneratingAi(true);
    setAiError('');
    try {
      const newTopic = await api.topics.generateAiTopic(aiPromptInput);
      setAiPromptInput('');
      setShowAiModal(false);
      setAiSuccessToast(`Generated challenge: "${newTopic.title}"!`);
      setTimeout(() => setAiSuccessToast(''), 4000);
      await loadTopics();
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'สร้างแบบฝึกหัดไม่สำเร็จ');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const categories: { key: TopicCategory; label: string }[] = [
    { key: 'all', label: 'ทุกหัวข้อ' },
    { key: 'core', label: 'ไวยากรณ์พื้นฐาน (Core Syntax)' },
    { key: 'data', label: 'โครงสร้างข้อมูล (Data Structures)' },
    { key: 'algorithms', label: 'อัลกอริทึม (Algorithms)' },
    { key: 'oop', label: 'เชิงวัตถุ (OOP)' },
    { key: 'io', label: 'File I/O & APIs' },
    { key: 'async', label: 'Async & Concurrency' },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#FBFBFA] dark:bg-[#191919] text-[#37352F] dark:text-[#E6E6E6] font-sans selection:bg-[#37352F]/15">
      {/* Toast Notification */}
      {aiSuccessToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#37352F] text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-mono border border-neutral-700 animate-in fade-in duration-200">
          <span className="material-symbols-outlined text-emerald-400 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
            check_circle
          </span>
          <span>{aiSuccessToast}</span>
        </div>
      )}
      {topicError && (
        <div role="alert" className="mx-auto mt-3 max-w-6xl px-4 text-xs text-red-600 dark:text-red-300">
          {topicError}
        </div>
      )}

      {/* 1. Interactive Navigation Subheader & Status Header */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 pt-6 sm:pt-8 pb-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E9E9E7] dark:border-[#2E2E2E]">
          <div className="flex flex-col gap-1.5">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#787774] dark:text-[#9B9A97] font-medium">
              <button
                onClick={() => onNavigate('home')}
                className="hover:text-[#37352F] dark:hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">home</span>
                หน้าแรก
              </button>
              <span className="text-[#D3D1CB] dark:text-[#454545]">/</span>
              <span className="text-[#37352F] dark:text-white font-semibold">คลังหัวข้อเรียนรู้</span>
            </nav>
            <div className="flex items-center gap-2.5 mt-0.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#37352F] dark:text-white tracking-tight">
                สำรวจหัวข้อเรียนรู้ Python
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F7F6F3] dark:bg-[#282828] text-[#787774] dark:text-[#9B9A97] text-xs font-mono font-semibold border border-[#E9E9E7] dark:border-[#2E2E2E]">
                9 โมดูล
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#787774] dark:text-[#9B9A97] max-w-2xl leading-relaxed">
              ฝึกทำแบบฝึกหัด Python แต่ละโมดูลพร้อมคำแนะนำจาก Socratic AI และพื้นที่เขียนโค้ด REPL
            </p>
          </div>

          {/* Right Quick Metric Strip */}
          <div className="flex items-center gap-2.5 self-start md:self-auto shrink-0">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#202020] border border-[#E9E9E7] dark:border-[#2E2E2E] shadow-2xs">
              <span className="material-symbols-outlined text-sm text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>
                local_fire_department
              </span>
              <span className="font-mono text-xs font-bold text-[#37352F] dark:text-neutral-200">สตรีก 5 วัน</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#202020] border border-[#E9E9E7] dark:border-[#2E2E2E] shadow-2xs">
              <span className="material-symbols-outlined text-sm text-emerald-600 dark:text-emerald-400" style={{ fontVariationSettings: "'FILL' 1" }}>
                terminal
              </span>
              <span className="text-xs font-semibold text-[#37352F] dark:text-neutral-200">Interactive</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Search & Command Filter Bar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 pb-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search Input Enclosure */}
            <div className="relative flex-1 group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9B9A97] group-focus-within:text-[#37352F] dark:group-focus-within:text-white transition-colors">
                <span className="material-symbols-outlined text-lg">search</span>
              </div>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาแนวคิด, โมดูล หรือคีย์เวิร์ด (เช่น List Comprehension, Decorators, OOP)..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#202020] text-[#37352F] dark:text-white text-xs sm:text-sm rounded-xl shadow-2xs border border-[#E9E9E7] dark:border-[#2E2E2E] placeholder:text-[#9B9A97] focus:outline-none focus:border-[#37352F] dark:focus:border-neutral-400 transition-all font-sans"
              />
            </div>

            {/* Level Filter Dropdown */}
            <div className="relative min-w-[170px]">
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value as TopicLevel | 'all')}
                className="w-full appearance-none bg-white dark:bg-[#202020] py-2.5 pl-3.5 pr-10 rounded-xl text-xs sm:text-sm font-semibold text-[#37352F] dark:text-[#E6E6E6] shadow-2xs border border-[#E9E9E7] dark:border-[#2E2E2E] focus:outline-none focus:border-[#37352F] dark:focus:border-neutral-400 cursor-pointer font-sans"
              >
                <option value="all">ทุกระดับ (All Levels)</option>
                <option value="beginner">ระดับเริ่มต้น (Beginner)</option>
                <option value="intermediate">ระดับกลาง (Intermediate)</option>
                <option value="advanced">ระดับสูง (Advanced)</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#9B9A97]">
                <span className="material-symbols-outlined text-lg">expand_more</span>
              </div>
            </div>
          </div>

          {/* Category Tag Carousel */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-sans transition cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#37352F] text-white dark:bg-white dark:text-[#191919] shadow-2xs font-semibold'
                      : 'bg-white dark:bg-[#202020] text-[#787774] dark:text-[#9B9A97] border border-[#E9E9E7] dark:border-[#2E2E2E] hover:bg-[#F7F6F3] dark:hover:bg-[#282828] hover:text-[#37352F] dark:hover:text-white font-medium'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Topic Cards Bento Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 pb-6">
        {isLoadingTopics ? (
          <div className="py-16 text-center text-xs text-[#787774] dark:text-[#9B9A97]" role="status">
            กำลังโหลดหัวข้อเรียน...
          </div>
        ) : topics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {topics.map((topic) => {
              const isCompleted = topic.status === 'completed';
              const isInProgress = topic.status === 'in_progress';
              const isLocked = topic.status === 'locked';
              const progressPercent = Math.round((topic.completedLessons / topic.lessonsCount) * 100);

              return (
                <div
                  key={topic.id}
                  className={`flex flex-col justify-between rounded-2xl bg-white dark:bg-[#202020] p-5 sm:p-6 shadow-2xs border border-[#E9E9E7] dark:border-[#2E2E2E] hover:border-[#D3D2CE] dark:hover:border-[#3E3E3E] hover:shadow-xs transition-all group ${
                    isLocked ? 'opacity-85 hover:opacity-100' : ''
                  }`}
                >
                  <div className="flex flex-col gap-3.5">
                    {/* Category & Status Badges */}
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#F7F6F3] dark:bg-[#282828] border border-[#E9E9E7] dark:border-[#2E2E2E] text-[10px] font-mono uppercase tracking-wider font-semibold text-[#787774] dark:text-[#9B9A97]">
                        {topic.categoryLabel}
                      </span>

                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-xs font-sans">
                          <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                            check_circle
                          </span>
                          เรียนจบแล้ว
                        </span>
                      )}

                      {isInProgress && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#37352F] dark:bg-white text-white dark:text-[#191919] text-[10px] font-bold font-sans tracking-wide shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          กำลังเรียน
                        </span>
                      )}

                      {topic.status === 'ready' && (
                        <span className="px-2 py-0.5 rounded-md bg-[#F7F6F3] dark:bg-[#282828] border border-[#E9E9E7] dark:border-[#2E2E2E] text-[#787774] dark:text-[#9B9A97] font-medium font-sans text-xs">
                          พร้อมเรียน
                        </span>
                      )}

                      {isLocked && (
                        <span className="inline-flex items-center gap-1 text-[#9B9A97] dark:text-[#787774] font-medium font-sans text-xs">
                          <span className="material-symbols-outlined text-sm">lock</span>
                          มีวิชาบังคับก่อน
                        </span>
                      )}
                    </div>

                    {/* Title & Description */}
                    <div className="flex flex-col gap-1">
                      <h2 className="text-base sm:text-lg font-bold text-[#37352F] dark:text-white group-hover:underline transition-colors tracking-tight font-sans">
                        {topic.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#787774] dark:text-[#9B9A97] line-clamp-2 leading-relaxed font-sans">
                        {topic.description}
                      </p>
                    </div>

                    {/* Code Preview with Syntax Highlighting */}
                    <div className="pt-1 overflow-hidden rounded-xl border border-[#E9E9E7] dark:border-[#2E2E2E]">
                      <CodeHighlight code={topic.codeSnippet} />
                    </div>
                  </div>

                  {/* Progress bar and CTA button */}
                  <div className="flex flex-col gap-3.5 pt-4 mt-3 border-t border-[#E9E9E7] dark:border-[#2E2E2E]">
                    <div className="flex items-center justify-between text-xs text-[#787774] dark:text-[#9B9A97] font-sans">
                      <span className="flex items-center gap-1 font-medium capitalize">
                        <span className="material-symbols-outlined text-xs">schedule</span>
                        {topic.level} • {topic.lessonsCount} บทเรียน
                      </span>
                      <span className="font-mono font-bold text-[#37352F] dark:text-white">
                        {isLocked ? 'ล็อกอยู่' : `${progressPercent}%`}
                      </span>
                    </div>

                    {/* Progress Line */}
                    <div className="w-full h-1.5 bg-[#F7F6F3] dark:bg-[#282828] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isCompleted ? 'bg-emerald-600 dark:bg-emerald-400 w-full' : isInProgress ? 'bg-[#37352F] dark:bg-white' : 'w-0'
                        }`}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>

                    {/* Action Button */}
                    {isCompleted && (
                      <button
                        onClick={() => onNavigate('learning', topic.id)}
                        className="w-full py-2 px-4 rounded-xl bg-[#F7F6F3] dark:bg-[#282828] hover:bg-[#EFEFED] dark:hover:bg-[#333] border border-[#E9E9E7] dark:border-[#2E2E2E] text-[#37352F] dark:text-[#E6E6E6] text-xs font-semibold font-sans transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                      >
                        <span>ทบทวนบทเรียน</span>
                        <span className="material-symbols-outlined text-xs">replay</span>
                      </button>
                    )}

                    {isInProgress && (
                      <button
                        onClick={() => onNavigate('learning', topic.id)}
                        className="w-full py-2 px-4 rounded-xl bg-[#37352F] dark:bg-white text-white dark:text-[#191919] hover:bg-[#282723] dark:hover:bg-neutral-100 text-xs font-bold font-sans transition-all flex items-center justify-center gap-2 active:scale-99 cursor-pointer shadow-2xs"
                      >
                        <span>เรียนต่อทันที</span>
                        <span className="material-symbols-outlined text-xs">arrow_forward</span>
                      </button>
                    )}

                    {topic.status === 'ready' && (
                      <button
                        onClick={() => onNavigate('learning', `pretest:${topic.id}`)}
                        className="w-full py-2 px-4 rounded-xl bg-[#F7F6F3] dark:bg-[#282828] hover:bg-[#EFEFED] dark:hover:bg-[#333] border border-[#E9E9E7] dark:border-[#2E2E2E] text-[#37352F] dark:text-[#E6E6E6] text-xs font-semibold font-sans transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                      >
                        <span>เริ่มฝึกเขียนโค้ด</span>
                        <span className="material-symbols-outlined text-xs">arrow_forward</span>
                      </button>
                    )}

                    {isLocked && (
                      <button
                        disabled
                        className="w-full py-2 px-4 rounded-xl bg-[#F7F6F3] dark:bg-[#282828] text-[#9B9A97] dark:text-[#787774] text-xs font-medium font-sans cursor-not-allowed flex items-center justify-center gap-2 border border-[#E9E9E7] dark:border-[#2E2E2E]"
                      >
                        <span className="material-symbols-outlined text-xs">lock</span>
                        <span>ต้องผ่านวิชาบังคับก่อน</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty Search Result State */
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#F7F6F3] dark:bg-[#282828] flex items-center justify-center text-[#787774] mb-3 border border-[#E9E9E7] dark:border-[#2E2E2E]">
              <span className="material-symbols-outlined text-2xl">search_off</span>
            </div>
            <h3 className="text-base font-bold text-[#37352F] dark:text-white font-sans">
              ไม่พบหัวข้อ Python ที่ตรงกับการค้นหา
            </h3>
            <p className="text-xs sm:text-sm text-[#787774] dark:text-[#9B9A97] max-w-sm mt-1 font-sans">
              ลองค้นหาด้วยคำที่กว้างขึ้น เช่น "loops", "classes" หรือกดล้างตัวกรองทั้งหมด
            </p>
            <button
              onClick={handleResetFilters}
              className="mt-4 px-4 py-2 rounded-xl bg-[#37352F] dark:bg-white text-white dark:text-[#191919] text-xs font-semibold font-sans cursor-pointer shadow-2xs hover:bg-[#282723] dark:hover:bg-neutral-100 transition"
            >
              ล้างตัวกรอง
            </button>
          </div>
        )}
      </div>

      {/* 4. Bottom AI Topic Generator Banner */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 pb-6">
        <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#202020] border border-[#E9E9E7] dark:border-[#2E2E2E] shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-xl">
            <div className="w-10 h-10 rounded-xl bg-[#37352F] dark:bg-white text-white dark:text-[#191919] flex items-center justify-center shrink-0 shadow-2xs">
              <span className="material-symbols-outlined text-xl">auto_awesome</span>
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-base sm:text-lg font-bold text-[#37352F] dark:text-white font-sans">
                ต้องการหัวข้อพิเศษหรือเฟรมเวิร์กเฉพาะทาง?
              </h3>
              <p className="text-xs sm:text-sm text-[#787774] dark:text-[#9B9A97] leading-relaxed font-sans">
                ให้ PyTutor Agent สร้างโจทย์แบบฝึกหัดเฉพาะตัว เช่น FastAPI, NumPy, Pandas หรือเทคนิคขั้นสูงได้ทันที
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowAiModal(true)}
            className="w-full md:w-auto px-5 py-2.5 rounded-xl bg-[#37352F] dark:bg-white hover:bg-[#282723] dark:hover:bg-neutral-100 text-white dark:text-[#191919] text-xs font-bold font-sans transition shadow-2xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">bolt</span>
            <span>สร้างแบบฝึกหัดด้วย AI</span>
          </button>
        </div>
      </div>

      {/* 5. Clean Micro Status Footer */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 pb-8">
        <div className="flex items-center justify-between text-[#787774] dark:text-[#9B9A97] text-xs font-mono border-t border-[#E9E9E7] dark:border-[#2E2E2E] pt-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            หลักสูตรอัปเดตตาม Python 3.12
          </span>
          <span>ทั้งหมด {topics.length} บทเรียน · แบบฝึกหัดปรับระดับตามผู้เรียน</span>
        </div>
      </div>

      {/* AI Exercise Generator Modal */}
      {showAiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#121316] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-neutral-200 dark:border-[#27272a] flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-[#27272a] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center">
                  <span className="material-symbols-outlined text-lg">auto_awesome</span>
                </div>
                <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
                  สร้างแบบฝึกหัดเฉพาะทางด้วย AI
                </h3>
              </div>
              <button
                onClick={() => setShowAiModal(false)}
                className="w-7 h-7 rounded-full hover:bg-neutral-100 dark:hover:bg-[#18181b] flex items-center justify-center text-neutral-500 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAiExercise} className="flex flex-col gap-3">
              {aiError && <p role="alert" className="text-xs text-red-600 dark:text-red-300">{aiError}</p>}
              <label className="text-xs text-neutral-600 dark:text-neutral-300 font-medium">
                อธิบายแนวคิด, ไลบรารี หรือโจทย์ที่คุณต้องการฝึกฝน:
              </label>
              <textarea
                rows={3}
                required
                value={aiPromptInput}
                onChange={(e) => setAiPromptInput(e.target.value)}
                placeholder="เช่น FastAPI dependency injection, PyTorch tensor หรือ regex pattern..."
                className="w-full p-3 rounded-xl border border-neutral-200 dark:border-[#27272a] bg-neutral-50 dark:bg-[#18181b] text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-white resize-none"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAiModal(false)}
                  className="px-4 py-2 rounded-full border border-neutral-200 dark:border-[#27272a] text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#18181b] cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isGeneratingAi}
                  className="px-5 py-2 rounded-full bg-black dark:bg-white text-white dark:text-black text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  {isGeneratingAi ? (
                    <>
                      <span className="material-symbols-outlined text-xs animate-spin">progress_activity</span>
                      <span>กำลังสร้างโมดูล...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-xs">bolt</span>
                      <span>สร้างและเพิ่มในรายการ</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
