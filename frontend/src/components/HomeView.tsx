import React, { useState } from 'react';
import { AppView } from '../types/index.ts';

interface HomeViewProps {
  onNavigate: (view: AppView, targetTopicId?: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate }) => {
  const [promptInput, setPromptInput] = useState('');

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = promptInput.trim();
    if (!prompt) return;
    onNavigate('learning', `prompt:${prompt}`);
    setPromptInput('');
  };

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-[#FBFBFA] dark:bg-[#191919] text-[#37352F] dark:text-[#E6E6E6] relative selection:bg-[#37352F]/15">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex-1 flex flex-col justify-between min-h-0">
        {/* Standardized Header Indicator (Harmonized with TopicsView) */}
        <div className="mb-2 sm:mb-3 shrink-0">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#787774] dark:text-[#9B9A97] font-mono">
            PYTUTOR AGENT
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#37352F] dark:text-white tracking-tight mt-0.5">
            เลือกเส้นทางการเรียนรู้ของคุณ
          </h1>
          <p className="text-xs sm:text-sm text-[#787774] dark:text-[#9B9A97] mt-0.5 max-w-2xl leading-relaxed">
            เริ่มเรียนเป็นลำดับขั้นตั้งแต่พื้นฐาน หรือเลือกเจาะจงเฉพาะหัวข้อที่ต้องการ พร้อมคำแนะนำแบบ Socratic AI
          </p>
        </div>

        {/* 2-Column Curriculum Layout - Flexibly fitted to viewport */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch flex-1 min-h-0">
          {/* Left Column: Vertical Timeline Journey (5 Cols) */}
          <div className="lg:col-span-5 bg-white dark:bg-[#202020] rounded-2xl border border-[#E9E9E7] dark:border-[#2E2E2E] p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between min-h-0 overflow-hidden">
            <div className="flex flex-col min-h-0 flex-1 justify-between">
              {/* Header */}
              <div className="flex items-center justify-between pb-2 border-b border-[#E9E9E7] dark:border-[#2E2E2E] shrink-0">
                <div>
                  <span className="text-[10px] font-semibold text-[#787774] dark:text-[#9B9A97] uppercase tracking-wider">
                    เส้นทางแนะนำ
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-[#37352F] dark:text-white mt-0.5 tracking-tight">
                    หลักสูตรแบบทีละขั้นตอน
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#F7F6F3] dark:bg-[#282828] text-[#37352F] dark:text-[#D4D4D4] text-[10px] font-semibold border border-[#E9E9E7] dark:border-[#2E2E2E]">
                  4 ระดับ
                </span>
              </div>

              {/* Active Socratic Learning Workspace Banner */}
              <div className="my-2 p-2.5 sm:p-3 rounded-xl bg-[#F7F6F3] dark:bg-[#252525] border border-[#E9E9E7] dark:border-[#2E2E2E] shadow-2xs flex flex-col gap-1.5 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#37352F] dark:bg-white text-white dark:text-[#191919] text-[9px] font-bold tracking-wider uppercase shrink-0 shadow-2xs">
                    <span className="material-symbols-outlined text-[11px]">psychology</span>
                    <span className="font-mono">ตัวอย่างบทเรียน</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#787774] dark:text-[#9B9A97] font-semibold">Python Core • Practice</span>
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[#37352F] dark:text-white tracking-tight">
                    Iterating Over Lists & Socratic REPL
                  </h3>
                  <p className="text-[11px] text-[#787774] dark:text-[#9B9A97] mt-0.5 leading-snug line-clamp-1">
                    สนทนาโต้ตอบแบบ Socratic พร้อมโปรแกรม Sandbox และระบบประเมินผลแบบตรวจเช็คโค้ดสด
                  </p>
                </div>
                <button
                  onClick={() => onNavigate('learning', 'topic-3')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#37352F] dark:bg-white text-white dark:text-[#191919] hover:bg-[#282723] dark:hover:bg-neutral-100 text-xs font-bold transition-all shadow-xs group cursor-pointer active:scale-[0.99] mt-0.5"
                >
                  <span>เข้าสู่ห้องเรียน Socratic Workspace</span>
                  <span className="transition-transform group-hover:translate-x-1 font-mono font-bold">→</span>
                </button>
              </div>

              {/* Continuous Timeline (Fitted nicely) */}
              <div className="relative py-1 pl-1 flex-1 flex flex-col justify-around">
                <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-[#E9E9E7] dark:bg-[#2E2E2E]" />
                <div className="space-y-2 relative">
                  {/* Step 1 - เรื่องที่เคยเรียน */}
                  <div
                    onClick={() => onNavigate('learning', 'topic-1')}
                    title="คลิกเพื่อทบทวน Module 1: Syntax & Variables"
                    className="flex items-center gap-3 group cursor-pointer hover:bg-[#F7F6F3] dark:hover:bg-[#282828] p-1 rounded-lg transition"
                  >
                    <div className="w-6 h-6 rounded-full bg-[#37352F] dark:bg-white text-white dark:text-[#191919] flex items-center justify-center text-[11px] font-bold shrink-0 ring-2 ring-white dark:ring-[#202020] z-10 shadow-2xs group-hover:scale-105 transition-transform">
                      1
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-[#37352F] dark:text-white truncate tracking-tight group-hover:underline">
                          Syntax Fundamentals
                        </p>
                        <span className="text-[9px] text-[#9B9A97] font-semibold font-mono">เรียนรู้ต่อ ↗</span>
                      </div>
                      <p className="text-[10px] text-[#787774] dark:text-[#9B9A97] truncate font-mono">
                        Variables, Types & Operators
                      </p>
                    </div>
                  </div>

                  {/* Step 2 - เรื่องที่เคยเรียน */}
                  <div
                    onClick={() => onNavigate('learning', 'topic-2')}
                    title="คลิกเพื่อทบทวน Module 2: Conditionals & Flow"
                    className="flex items-center gap-3 group cursor-pointer hover:bg-[#F7F6F3] dark:hover:bg-[#282828] p-1 rounded-lg transition"
                  >
                    <div className="w-6 h-6 rounded-full bg-[#37352F] dark:bg-white text-white dark:text-[#191919] flex items-center justify-center text-[11px] font-bold shrink-0 ring-2 ring-white dark:ring-[#202020] z-10 shadow-2xs group-hover:scale-105 transition-transform">
                      2
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-[#37352F] dark:text-white truncate tracking-tight group-hover:underline">
                          Conditionals & Logic
                        </p>
                        <span className="text-[9px] text-[#9B9A97] font-semibold font-mono">เรียนรู้ต่อ ↗</span>
                      </div>
                      <p className="text-[10px] text-[#787774] dark:text-[#9B9A97] truncate font-mono">
                        if, elif, else & Booleans
                      </p>
                    </div>
                  </div>

                  {/* Step 3 - บทเรียนปัจจุบัน */}
                  <div
                    onClick={() => onNavigate('learning', 'topic-3')}
                    title="คลิกเพื่อเรียนต่อ Module 3: Loops & Iterations"
                    className="flex items-center gap-3 group cursor-pointer hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 p-1 rounded-lg transition"
                  >
                    <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] font-bold shrink-0 ring-2 ring-white dark:ring-[#202020] z-10 shadow-2xs group-hover:scale-105 transition-transform">
                      3
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 truncate tracking-tight group-hover:underline">
                          Loops & Iterations
                        </p>
                        <span className="text-[9px] bg-neutral-100 dark:bg-[#282828] text-neutral-600 dark:text-neutral-300 px-1 py-0.2 rounded border border-neutral-200 dark:border-[#3E3E3E] font-semibold font-mono">เริ่มเรียน</span>
                      </div>
                      <p className="text-[10px] text-[#787774] dark:text-[#9B9A97] truncate font-mono">
                        for..in, while, list iteration & REPL
                      </p>
                    </div>
                  </div>

                  {/* Step 4 - ระดับถัดไป */}
                  <div
                    onClick={() => onNavigate('learning', 'topic-4')}
                    title="คลิกเพื่อเข้าเรียน Module 4: Functions & Scope"
                    className="flex items-center gap-3 group cursor-pointer hover:bg-[#F7F6F3] dark:hover:bg-[#282828] p-1 rounded-lg transition"
                  >
                    <div className="w-6 h-6 rounded-full bg-[#E8E7E3] dark:bg-[#333] text-[#787774] dark:text-[#9B9A97] flex items-center justify-center text-[11px] font-bold shrink-0 ring-2 ring-white dark:ring-[#202020] z-10 shadow-2xs group-hover:scale-105 transition-transform">
                      4
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-[#37352F] dark:text-white truncate tracking-tight group-hover:underline">
                          Functions & Data Structures
                        </p>
                        <span className="text-[9px] text-[#9B9A97] font-semibold font-mono">พร้อมเรียน</span>
                      </div>
                      <p className="text-[10px] text-[#787774] dark:text-[#9B9A97] truncate font-mono">
                        def, scope, lists, dicts & algorithms
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 mt-1 border-t border-[#E9E9E7] dark:border-[#2E2E2E] shrink-0 text-center">
              <button
                onClick={() => onNavigate('learning', 'topic-1')}
                className="text-[11px] font-semibold text-[#787774] dark:text-[#9B9A97] hover:text-[#37352F] dark:hover:text-white transition cursor-pointer"
              >
                ทบทวนตั้งแต่บทเรียนที่ 1 (Module 1) →
              </button>
            </div>
          </div>

          {/* Right Column: Direct Topic Access & Quick Selection (7 Cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-[#202020] rounded-2xl border border-[#E9E9E7] dark:border-[#2E2E2E] p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between min-h-0 overflow-hidden">
            <div className="flex flex-col min-h-0 flex-1 justify-between">
              {/* Header */}
              <div className="flex items-center justify-between pb-2 border-b border-[#E9E9E7] dark:border-[#2E2E2E] shrink-0">
                <div>
                  <span className="text-[10px] font-semibold text-[#787774] dark:text-[#9B9A97] uppercase tracking-wider">
                    เข้าถึงหัวข้อโดยตรง
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-[#37352F] dark:text-white mt-0.5 tracking-tight">
                    เลือกเรียนตามหัวข้อที่สนใจ
                  </h2>
                </div>
                <span className="text-[11px] text-[#787774] dark:text-[#9B9A97]">ฝึกเขียนโค้ดได้ทันที</span>
              </div>

              {/* Socratic Prompt Input Bar */}
              <form onSubmit={handlePromptSubmit} className="relative my-2 shrink-0">
                <div className="flex items-center bg-[#F7F6F3] dark:bg-[#18181b] border border-[#E9E9E7] dark:border-[#2E2E2E] rounded-xl px-2.5 py-1.5 focus-within:border-[#37352F] dark:focus-within:border-neutral-400 transition shadow-2xs">
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 text-xs font-bold mr-2">&gt;_</span>
                  <input
                    type="text"
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    placeholder="เช่น 'อยากเรียน list comprehensions' หรือถามคำถามโค้ด..."
                    className="w-full text-xs text-[#37352F] dark:text-white bg-transparent focus:outline-none placeholder:text-[#9B9A97]"
                  />
                  <button
                    type="submit"
                    className="shrink-0 px-2.5 py-1 rounded-md bg-[#37352F] dark:bg-white text-white dark:text-[#191919] text-[10px] font-semibold hover:bg-[#282723] dark:hover:bg-neutral-100 transition cursor-pointer"
                  >
                    เริ่มเรียน
                  </button>
                </div>
              </form>

              {/* Topic Options (หัวข้อการเรียนรู้ยอดนิยม) */}
              <div className="flex-1 flex flex-col justify-around min-h-0">
                <div className="flex items-center justify-between text-xs font-semibold text-[#787774] dark:text-[#9B9A97] shrink-0 pb-1">
                  <span>เลือกหัวข้อเพื่อเริ่มเรียนทันที:</span>
                  <span className="text-[10px] font-mono">5 โมดูลยอดนิยม</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Option 1: Variables & Types */}
                  <button
                    onClick={() => onNavigate('learning', 'topic-1')}
                    className="p-2 sm:p-2.5 rounded-xl border border-[#E9E9E7] dark:border-[#2E2E2E] bg-[#FBFBFA] dark:bg-[#18181b] hover:bg-white dark:hover:bg-[#242424] hover:border-[#D3D2CE] dark:hover:border-[#3E3E3E] text-left transition flex items-center gap-2 group cursor-pointer"
                  >
                    <span className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 flex items-center justify-center font-mono font-bold text-[10px] shrink-0">
                      [x]
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#37352F] dark:text-white truncate group-hover:underline">
                        Variables & Types
                      </p>
                      <p className="text-[10px] text-[#787774] dark:text-[#9B9A97] truncate">
                        ตัวแปร, ชนิดข้อมูล และ Primitives
                      </p>
                    </div>
                  </button>

                  {/* Option 2: Conditionals & Logic */}
                  <button
                    onClick={() => onNavigate('learning', 'topic-2')}
                    className="p-2 sm:p-2.5 rounded-xl border border-[#E9E9E7] dark:border-[#2E2E2E] bg-[#FBFBFA] dark:bg-[#18181b] hover:bg-white dark:hover:bg-[#242424] hover:border-[#D3D2CE] dark:hover:border-[#3E3E3E] text-left transition flex items-center gap-2 group cursor-pointer"
                  >
                    <span className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center font-mono font-bold text-[10px] shrink-0">
                      [if]
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#37352F] dark:text-white truncate group-hover:underline">
                        Conditionals & Logic
                      </p>
                      <p className="text-[10px] text-[#787774] dark:text-[#9B9A97] truncate">
                        if, elif, else & Booleans
                      </p>
                    </div>
                  </button>

                  {/* Option 3: Loops & Iterations (Active) */}
                  <button
                    onClick={() => onNavigate('learning', 'topic-3')}
                    className="p-2 sm:p-2.5 rounded-xl border-2 border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/20 text-left transition flex items-center gap-2 group cursor-pointer shadow-2xs"
                  >
                    <span className="w-6 h-6 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-mono font-bold text-[10px] shrink-0">
                      [for]
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-[#37352F] dark:text-white truncate group-hover:underline">
                          Loops & Iterations
                        </p>
                        <span className="text-[8px] px-1 py-0.2 rounded bg-emerald-500 text-white font-bold">
                          ปัจจุบัน
                        </span>
                      </div>
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-400 truncate">
                        for..in, while & list iteration
                      </p>
                    </div>
                  </button>

                  {/* Option 4: Functions & Scope */}
                  <button
                    onClick={() => onNavigate('learning', 'topic-4')}
                    className="p-2 sm:p-2.5 rounded-xl border border-[#E9E9E7] dark:border-[#2E2E2E] bg-[#FBFBFA] dark:bg-[#18181b] hover:bg-white dark:hover:bg-[#242424] hover:border-[#D3D2CE] dark:hover:border-[#3E3E3E] text-left transition flex items-center gap-2 group cursor-pointer"
                  >
                    <span className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400 flex items-center justify-center font-mono font-bold text-[10px] shrink-0">
                      [def]
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#37352F] dark:text-white truncate group-hover:underline">
                        Functions & Scope
                      </p>
                      <p className="text-[10px] text-[#787774] dark:text-[#9B9A97] truncate">
                        การสร้างฟังก์ชันและ Scope
                      </p>
                    </div>
                  </button>

                  {/* Option 5: Lists & Dictionaries */}
                  <button
                    onClick={() => onNavigate('learning', 'topic-5')}
                    className="p-2 sm:p-2.5 rounded-xl border border-[#E9E9E7] dark:border-[#2E2E2E] bg-[#FBFBFA] dark:bg-[#18181b] hover:bg-white dark:hover:bg-[#242424] hover:border-[#D3D2CE] dark:hover:border-[#3E3E3E] text-left transition flex items-center gap-2 group cursor-pointer sm:col-span-2"
                  >
                    <span className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 flex items-center justify-center font-mono font-bold text-[10px] shrink-0">
                      [{'{}'}]
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#37352F] dark:text-white truncate group-hover:underline">
                        Lists & Dictionaries
                      </p>
                      <p className="text-[10px] text-[#787774] dark:text-[#9B9A97] truncate">
                        โครงสร้างข้อมูล Sequences, Dictionaries & Slicing
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Call to action: Explore all topics */}
            <div className="pt-2 mt-1 border-t border-[#E9E9E7] dark:border-[#2E2E2E] flex items-center justify-between shrink-0">
              <span className="text-[11px] text-[#787774] dark:text-[#9B9A97]">
                มีคลังบทเรียนครอบคลุมทั้ง 7 โมดูล
              </span>
              <button
                onClick={() => onNavigate('topics')}
                className="px-3 py-1 rounded-lg bg-[#F7F6F3] dark:bg-[#282828] hover:bg-[#EFEFED] dark:hover:bg-[#333] border border-[#E9E9E7] dark:border-[#2E2E2E] text-[11px] font-bold text-[#37352F] dark:text-white transition cursor-pointer flex items-center gap-1 shadow-2xs"
              >
                <span>ดูคลังหัวข้อทั้งหมด →</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
