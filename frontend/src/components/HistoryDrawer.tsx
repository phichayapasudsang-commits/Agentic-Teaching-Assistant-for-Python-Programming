import React, { useState } from 'react';
import { LearnedTopicSummary, LearningSession } from '../types/index.ts';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  learnedTopics: LearnedTopicSummary[];
  onSelectTopic: (topicSummary: LearnedTopicSummary) => void;
  sessions?: LearningSession[];
  activeSessionId?: string;
  onSelectSession?: (session: LearningSession) => void;
  onNewSession?: () => void;
  onDeleteSession?: (sessionId: string, e: React.MouseEvent) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  learnedTopics,
  onSelectTopic,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<'all' | 'completed' | 'in_progress'>('all');

  if (!isOpen) return null;

  // Filtered topics by search query and category filter
  const filteredTopics = learnedTopics.filter((t) => {
    // Match filter chip
    if (topicFilter === 'completed' && t.status !== 'completed') return false;
    if (topicFilter === 'in_progress' && t.status !== 'in_progress') return false;

    // Match search query
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.thaiTitle.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.summaryNote.toLowerCase().includes(q) ||
      t.keyConcepts.some((c) => c.toLowerCase().includes(q))
    );
  });

  // Calculate statistics
  const completedTopicsCount = learnedTopics.filter((t) => t.status === 'completed').length;
  const inProgressTopicsCount = learnedTopics.filter((t) => t.status === 'in_progress').length;
  const totalTopicsCount = learnedTopics.length;
  const overallPercentage = totalTopicsCount > 0 ? Math.round((completedTopicsCount / totalTopicsCount) * 100) : 0;

  return (
    <>
      {/* Dimmed Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-xs z-50 transition-opacity animate-in fade-in duration-200"
        aria-hidden="true"
      />

      {/* Slide-out Left Drawer: Pure Learned Topics Roadmap */}
      <aside
        className="fixed inset-y-0 left-0 z-50 w-full sm:w-[420px] md:w-[460px] bg-white dark:bg-[#121316] text-neutral-900 dark:text-neutral-100 shadow-2xl border-r border-neutral-200 dark:border-[#27272a] flex flex-col animate-in slide-in-from-left duration-250 ease-out"
        role="dialog"
        aria-modal="true"
        aria-label="เรื่องที่เคยเรียน"
      >
        {/* Top Header */}
        <div className="p-4 border-b border-neutral-200 dark:border-[#27272a] flex items-center justify-between shrink-0 bg-neutral-50/80 dark:bg-[#15171b]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
              <span className="material-symbols-outlined text-[19px]">school</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-sm tracking-tight text-neutral-900 dark:text-white">
                  เรื่องที่เคยเรียน
                </h2>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  {completedTopicsCount}/{totalTopicsCount} จบแล้ว
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                สรุปเนื้อหาและทบทวนหัวข้อที่ผ่านการเรียนรู้มาแล้ว
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-[#27272a] transition cursor-pointer"
            title="ปิดเมนู (Esc)"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Progress & Search Section */}
        <div className="p-3 border-b border-neutral-200 dark:border-[#27272a] bg-neutral-50/40 dark:bg-[#141518] shrink-0 space-y-3">
          {/* Progress Card */}
          <div className="p-3 rounded-2xl bg-white dark:bg-[#18181b] border border-neutral-200 dark:border-[#27272a] shadow-2xs">
            <div className="flex items-center justify-between pb-2">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-emerald-500">
                  verified
                </span>
                <span className="font-bold text-xs text-neutral-900 dark:text-white">
                  ความคืบหน้าหลักสูตร Python
                </span>
              </div>
              <span className="text-xs font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                {overallPercentage}%
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${overallPercentage}%` }}
              />
            </div>

            {/* Quick stats pills */}
            <div className="mt-2.5 pt-2 border-t border-neutral-100 dark:border-[#27272a] grid grid-cols-3 gap-1.5 text-center">
              <div className="bg-emerald-500/5 dark:bg-emerald-950/20 rounded-lg p-1.5 border border-emerald-500/20">
                <div className="text-[10px] text-neutral-500">เรียนจบแล้ว</div>
                <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {completedTopicsCount} หัวข้อ
                </div>
              </div>
              <div className="bg-amber-500/5 dark:bg-amber-950/20 rounded-lg p-1.5 border border-amber-500/20">
                <div className="text-[10px] text-neutral-500">กำลังเรียน</div>
                <div className="text-xs font-bold text-amber-500">
                  {inProgressTopicsCount} หัวข้อ
                </div>
              </div>
              <div className="bg-neutral-100/60 dark:bg-[#202227]/60 rounded-lg p-1.5 border border-neutral-200/40 dark:border-[#27272a]">
                <div className="text-[10px] text-neutral-500">รอเรียนต่อ</div>
                <div className="text-xs font-bold text-neutral-600 dark:text-neutral-300">
                  {totalTopicsCount - completedTopicsCount - inProgressTopicsCount} หัวข้อ
                </div>
              </div>
            </div>
          </div>

          {/* Search Box */}
          <div className="relative">
            <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-neutral-400 text-[16px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาเรื่องที่เรียน, syntax หรือคีย์เวิร์ด..."
              className="w-full pl-8 pr-8 py-2 bg-white dark:bg-[#18181b] border border-neutral-200 dark:border-[#27272a] rounded-xl text-xs placeholder:text-neutral-400 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            )}
          </div>

          {/* Filter chips */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setTopicFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                topicFilter === 'all'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-black shadow-2xs'
                  : 'bg-white dark:bg-[#18181b] border border-neutral-200 dark:border-[#27272a] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              ทั้งหมด ({totalTopicsCount})
            </button>
            <button
              onClick={() => setTopicFilter('completed')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                topicFilter === 'completed'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'bg-white dark:bg-[#18181b] border border-neutral-200 dark:border-[#27272a] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              เรียนจบแล้ว ({completedTopicsCount})
            </button>
            <button
              onClick={() => setTopicFilter('in_progress')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                topicFilter === 'in_progress'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'bg-white dark:bg-[#18181b] border border-neutral-200 dark:border-[#27272a] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              กำลังเรียน ({inProgressTopicsCount})
            </button>
          </div>
        </div>

        {/* List of Learned Topics */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {filteredTopics.length === 0 ? (
            <div className="p-8 text-center text-neutral-400">
              <span className="material-symbols-outlined text-3xl mb-2 text-neutral-400">search_off</span>
              <p className="text-xs font-semibold">ไม่พบหัวข้อที่ตรงกับการค้นหา</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">ลองเปลี่ยนคำค้นหา หรือเลือกตัวกรองทั้งหมด</p>
            </div>
          ) : (
            filteredTopics.map((topic, index) => {
              const isCurrent = topic.status === 'in_progress';
              const isCompleted = topic.status === 'completed';
              const isLocked = topic.status === 'locked';

              return (
                <div
                  key={topic.topicId}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-700/80 ring-1 ring-emerald-400/40'
                      : isCompleted
                      ? 'bg-white dark:bg-[#18181b] border-neutral-200 dark:border-[#27272a] hover:border-neutral-300 dark:hover:border-neutral-700 shadow-2xs'
                      : 'bg-neutral-50/60 dark:bg-[#15171a] border-neutral-200/60 dark:border-[#202227] opacity-75'
                  }`}
                >
                  {/* Topic Title & Status */}
                  <div className="flex items-start justify-between gap-2 pb-1.5">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                          isCompleted
                            ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                            : isCurrent
                            ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 animate-pulse'
                            : 'bg-neutral-200 dark:bg-[#27272a] text-neutral-500'
                        }`}
                      >
                        {isCompleted ? (
                          <span className="material-symbols-outlined text-[15px]">check</span>
                        ) : isCurrent ? (
                          <span className="material-symbols-outlined text-[15px]">play_arrow</span>
                        ) : isLocked ? (
                          <span className="material-symbols-outlined text-[15px]">lock</span>
                        ) : (
                          <span>{index + 1}</span>
                        )}
                      </div>
                      <div>
                        <h3 className="font-bold text-neutral-900 dark:text-white text-xs leading-snug">
                          {topic.title}
                        </h3>
                        <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                          {topic.thaiTitle}
                        </p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                          : isCurrent
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                          : 'bg-neutral-100 dark:bg-[#202227] text-neutral-500 border border-neutral-200 dark:border-[#27272a]'
                      }`}
                    >
                      {isCompleted
                        ? 'ผ่านแล้ว 100%'
                        : isCurrent
                        ? `กำลังเรียน ${topic.progress}%`
                        : 'รอเริ่มเรียน'}
                    </span>
                  </div>

                  {/* Summary Note */}
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-300 leading-relaxed mt-1.5 pl-9.5">
                    {topic.summaryNote}
                  </p>

                  {/* Key Concepts Tags */}
                  <div className="mt-2.5 pl-9.5 flex flex-wrap gap-1">
                    {topic.keyConcepts.map((concept, cIdx) => (
                      <span
                        key={cIdx}
                        className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-neutral-100 dark:bg-[#202227] text-neutral-600 dark:text-neutral-400 border border-neutral-200/60 dark:border-[#27272a]"
                      >
                        {concept}
                      </span>
                    ))}
                  </div>

                  {/* Action Footer */}
                  <div className="mt-3 pt-2 pl-9.5 border-t border-neutral-100 dark:border-[#27272a] flex items-center justify-between">
                    <span className="text-[10px] text-neutral-400">
                      {topic.lastStudied || topic.category}
                    </span>
                    {!isLocked && (
                      <button
                        onClick={() => {
                          onSelectTopic(topic);
                          onClose();
                        }}
                        className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:underline cursor-pointer transition"
                      >
                        <span>{isCurrent ? 'เรียนต่อตอนนี้' : 'ทบทวนบทเรียนนี้'}</span>
                        <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer with Quick Tip */}
        <div className="p-3 border-t border-neutral-200 dark:border-[#27272a] bg-neutral-50/70 dark:bg-[#15171b] shrink-0 text-[11px] text-neutral-500 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[15px] text-amber-500">lightbulb</span>
            <span>กด Esc หรือคลิกข้างนอกเพื่อปิด</span>
          </div>
          <span className="font-mono text-[10px] text-neutral-400">PyTutor Curriculum</span>
        </div>
      </aside>
    </>
  );
};
