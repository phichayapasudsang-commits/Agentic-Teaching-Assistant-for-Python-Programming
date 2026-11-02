import React, { useState } from 'react';
import { ScreenType } from '../types';
import { PRETEST_QUESTIONS } from '../data/curriculum';

interface PretestScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onFinishPretest?: (score: number) => void;
}

export const PretestScreen: React.FC<PretestScreenProps> = ({ onNavigate, onFinishPretest }) => {
  const [currentIdx, setCurrentIdx] = useState(2); // Start on Question 3 to match screenshot exactly!
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({
    1: 'C',
    2: 'B',
    3: 'B', // checked option B for Question 3
  });
  const [isCompletedModalOpen, setIsCompletedModalOpen] = useState(false);

  const currentQ = PRETEST_QUESTIONS[currentIdx];
  const totalQuestions = PRETEST_QUESTIONS.length;
  const answeredCount = Object.keys(userAnswers).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  const handleSelectOption = (optionKey: string) => {
    setUserAnswers(prev => ({
      ...prev,
      [currentQ.id]: optionKey,
    }));
  };

  const handleNext = () => {
    if (currentIdx < totalQuestions - 1) {
      setCurrentIdx(prev => prev + 1);
    } else {
      // Calculate score
      let correct = 0;
      PRETEST_QUESTIONS.forEach(q => {
        if (userAnswers[q.id] === q.correctOptionKey) correct++;
      });
      setIsCompletedModalOpen(true);
      onFinishPretest?.(correct);
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) {
      setCurrentIdx(prev => prev - 1);
    }
  };

  return (
    <main className="flex-1 min-h-0 p-3 sm:p-4 overflow-y-auto max-w-[1920px] w-full mx-auto pb-20">
      <div className="flex flex-col w-full gap-5 pb-8">
        {/* Sub-header / Learning Flow Stepper */}
        <div className="w-full bg-white rounded-2xl shadow-[0_4px_20px_-2px_rgba(17,24,39,0.04)] border border-neutral-200/80 p-4 md:p-5 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white">
              <span className="material-symbols-outlined text-[18px]">terminal</span>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider font-mono">
                Module 03 • Core Foundations
              </p>
              <h2 className="text-lg font-bold text-neutral-900 tracking-tight">
                Diagnostic Placement Assessment
              </h2>
            </div>
          </div>

          {/* Active Step Flow Bar */}
          <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1">
            {/* Step 1: Active */}
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-black text-white text-xs font-semibold shadow-sm shrink-0">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span className="text-neutral-400 font-mono">1.</span>
              <span>Diagnostic Check</span>
            </div>
            <div className="w-4 h-px bg-neutral-300 shrink-0" />

            {/* Step 2 */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-100 text-neutral-500 text-xs font-medium opacity-75 shrink-0">
              <span className="font-mono text-[11px]">2.</span>
              <span>Theory &amp; Deep Dive</span>
            </div>
            <div className="w-4 h-px bg-neutral-300 shrink-0" />

            {/* Step 3 */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-100 text-neutral-500 text-xs font-medium opacity-60 shrink-0">
              <span className="font-mono text-[11px]">3.</span>
              <span>Interactive Lab</span>
            </div>
            <div className="w-4 h-px bg-neutral-300 shrink-0" />

            {/* Step 4 */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-100 text-neutral-500 text-xs font-medium opacity-60 shrink-0">
              <span className="font-mono text-[11px]">4.</span>
              <span>Mastery Synthesis</span>
            </div>
          </div>
        </div>

        {/* Primary Layout Grid: 3-column architectural layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT PANEL: Diagnostic Overview & Assessment Protocol (Col 3) */}
          <aside className="lg:col-span-3 flex flex-col gap-4">
            {/* Module Context Card */}
            <div className="bg-white rounded-2xl p-5 shadow-[0_4px_20px_-2px_rgba(17,24,39,0.04)] border border-neutral-200/80 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-800 font-mono text-[11px] font-semibold border border-neutral-200">
                  DIAGNOSTIC TRACK
                </span>
                <span className="font-mono text-xs font-medium text-neutral-500">ID: PY-301</span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-neutral-400 font-mono block mb-1">
                  Current Focus Area
                </span>
                <h3 className="text-base font-extrabold text-neutral-900 tracking-tight">
                  Module 3: Iterating Over Lists
                </h3>
              </div>
              <div className="bg-neutral-50 border border-neutral-200/80 p-3.5 rounded-xl flex flex-col gap-2">
                <div className="flex justify-between items-center text-neutral-900">
                  <span className="text-xs font-bold">Pretest Target</span>
                  <span className="font-mono text-xs font-extrabold bg-neutral-200/70 px-2 py-0.5 rounded-full">
                    ≥ 80% to Bypass
                  </span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed font-normal">
                  10 Diagnostic Questions to assess prior knowledge. Score 8/10 to immediately unlock
                  intermediate sandbox projects.
                </p>
              </div>

              {/* Assessment Protocol Checklist */}
              <div className="flex flex-col gap-2.5 pt-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                  Assessment Protocol
                </span>
                <div className="flex items-start gap-2.5 text-neutral-600">
                  <span className="material-symbols-outlined text-[17px] text-neutral-900 shrink-0 mt-0.5">
                    check_circle
                  </span>
                  <span className="text-xs leading-relaxed">
                    Multiple choice &amp; short code questions. Auto-evaluated.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 text-neutral-600">
                  <span className="material-symbols-outlined text-[17px] text-neutral-900 shrink-0 mt-0.5">
                    timer_off
                  </span>
                  <span className="text-xs leading-relaxed">
                    Untimed environment, focus on runtime accuracy over speed.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 text-neutral-600">
                  <span className="material-symbols-outlined text-[17px] text-neutral-900 shrink-0 mt-0.5">
                    lock
                  </span>
                  <span className="text-xs leading-relaxed">
                    Proctor mode locked: external libraries and web references disabled.
                  </span>
                </div>
              </div>
            </div>

            {/* Completion Metric Progress Card */}
            <div className="bg-white rounded-2xl p-5 shadow-[0_4px_20px_-2px_rgba(17,24,39,0.04)] border border-neutral-200/80 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-800">Completion Metric</span>
                <span className="font-mono text-xs font-bold text-neutral-900">
                  {progressPercent}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-neutral-100 border border-neutral-200/60 overflow-hidden">
                <div
                  className="h-full bg-black rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-neutral-500 font-mono text-[11px] pt-0.5">
                <span>Answered: {answeredCount}</span>
                <span className="text-neutral-900 font-semibold">Active: #{currentQ.id}</span>
                <span>Remaining: {totalQuestions - answeredCount}</span>
              </div>
            </div>

            {/* Socratic Mentor Mini Card */}
            <div className="bg-white rounded-2xl p-4 shadow-[0_4px_20px_-2px_rgba(17,24,39,0.04)] border border-neutral-200/80 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-900 shrink-0">
                <span className="material-symbols-outlined text-[20px]">psychology</span>
              </div>
              <div className="flex flex-col min-w-0">
                <p className="text-xs font-bold text-neutral-900 truncate">PyTutor Socratic Guide</p>
                <p className="text-[11px] text-neutral-400 font-mono truncate">
                  Proctor session: active
                </p>
              </div>
            </div>
          </aside>

          {/* MIDDLE PANEL: Active Question Exam Engine (Col 5) */}
          <section className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-white rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(17,24,39,0.04)] border border-neutral-200/80 flex flex-col gap-5">
              {/* Question Header & Tagging */}
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-black text-white font-mono text-[11px] font-semibold">
                    {currentQ.title}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-800 font-mono text-[11px] font-medium border border-neutral-200">
                    {currentQ.topic}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-neutral-600 font-mono text-xs">
                  <span className="material-symbols-outlined text-[16px]">grade</span>
                  <span className="font-semibold text-neutral-900">{currentQ.points} Pts</span>
                </div>
              </div>

              {/* Question Prompt */}
              <div className="flex flex-col gap-1.5">
                <h3 className="text-base font-extrabold text-neutral-900 leading-snug tracking-tight">
                  {currentQ.question}
                </h3>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  {currentQ.description}
                </p>
              </div>

              {/* Monospaced Code Snippet Box */}
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 flex flex-col gap-2 font-mono text-xs shadow-inner">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200/60">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
                    <span className="font-mono text-[11px] text-neutral-500 ml-2">
                      {currentQ.filename}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-neutral-400">
                    {currentQ.languageVersion}
                  </span>
                </div>
                <pre className="font-mono text-xs leading-relaxed text-neutral-900 pt-1 select-all m-0 whitespace-pre-wrap">
                  <code>{currentQ.code}</code>
                </pre>
              </div>

              {/* Interactive Choice Matrix */}
              <div className="flex flex-col gap-2.5 pt-1">
                {currentQ.options.map(opt => {
                  const isSelected = userAnswers[currentQ.id] === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleSelectOption(opt.key)}
                      className={`group relative flex items-center justify-between p-3 rounded-xl transition text-left cursor-pointer ${
                        isSelected
                          ? 'border-2 border-black bg-neutral-50 shadow-xs'
                          : 'border border-neutral-200 bg-white hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-xs ${
                            isSelected
                              ? 'bg-black text-white font-semibold'
                              : 'border border-neutral-300 text-neutral-600 group-hover:border-neutral-500'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span
                          className={`font-mono text-xs ${
                            isSelected ? 'text-neutral-900 font-semibold' : 'text-neutral-800'
                          }`}
                        >
                          {opt.label}
                        </span>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center ${
                          isSelected
                            ? 'bg-black text-white shadow-xs'
                            : 'border border-neutral-300 text-transparent'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">check</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Bottom Navigation Controls */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentIdx === 0}
                  className={`px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    currentIdx === 0
                      ? 'opacity-40 cursor-not-allowed text-neutral-400'
                      : 'hover:bg-neutral-100 text-neutral-700'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                  <span>Previous Question</span>
                </button>

                <span className="font-mono text-xs text-neutral-400 hidden sm:inline-block">
                  {currentQ.title}
                </span>

                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2.5 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <span>{currentIdx === totalQuestions - 1 ? 'Submit Pretest' : 'Next Question'}</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT PANEL: Proctor Status & Quiz Navigator (Col 4) */}
          <aside className="lg:col-span-4 flex flex-col gap-4">
            {/* Socratic AI Proctor Card */}
            <div className="bg-white rounded-2xl shadow-[0_4px_20px_-2px_rgba(17,24,39,0.04)] border border-neutral-200/80 p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-black flex items-center justify-center text-white">
                    <span className="material-symbols-outlined text-[16px]">psychology</span>
                  </div>
                  <span className="text-xs font-extrabold text-neutral-900 tracking-tight">
                    PyTutor Socratic AI
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-neutral-800 bg-neutral-100 border border-neutral-200 px-2.5 py-0.5 rounded-full font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-black" />
                  Proctor Mode
                </span>
              </div>

              {/* Proctor Status Banner */}
              <div className="bg-neutral-50 border border-neutral-200/80 p-3.5 rounded-xl flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-neutral-900 text-xs font-bold">
                  <span className="material-symbols-outlined text-[17px]">visibility</span>
                  <span>Diagnostic Protocol Engaged</span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed font-normal">
                  Diagnostic mode is assessing your baseline syntax &amp; loop comprehension. No
                  hints or code completions are provided during placement.
                </p>
              </div>

              {/* Live Telemetry Tracking Metrics */}
              <div className="flex flex-col gap-3 pt-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                  Telemetry Tracking
                </span>
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-600 font-normal">Syntax Readability</span>
                    <span className="font-mono text-neutral-900 font-semibold">High Confidence</span>
                  </div>
                  <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200/50">
                    <div className="h-full bg-black rounded-full" style={{ width: '88%' }} />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-600 font-normal">Filter Condition Logic</span>
                    <span className="font-mono text-neutral-900 font-semibold">Under Evaluation</span>
                  </div>
                  <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200/50">
                    <div className="h-full bg-black rounded-full" style={{ width: '45%' }} />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-600 font-normal">Loop Transformation</span>
                    <span className="font-mono text-neutral-900 font-semibold">Pending Q4-Q7</span>
                  </div>
                  <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200/50">
                    <div className="h-full bg-neutral-300 rounded-full" style={{ width: '15%' }} />
                  </div>
                </div>
              </div>

              {/* Proctor Guidance Quote Box */}
              <div className="bg-neutral-50 border border-neutral-200/80 p-3 rounded-xl text-neutral-800 font-mono text-[11px] flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-neutral-500 shrink-0 mt-0.5">
                  terminal
                </span>
                <span className="leading-relaxed">
                  “Answer instinctively. Misconceptions help build a tailored curriculum.”
                </span>
              </div>
            </div>

            {/* Quiz Navigator Card */}
            <div className="bg-white rounded-2xl shadow-[0_4px_20px_-2px_rgba(17,24,39,0.04)] border border-neutral-200/80 p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider text-neutral-500 font-semibold">
                  Quiz Navigator
                </span>
                <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-neutral-800">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Bypass Target: ≥ 80%</span>
                </div>
              </div>

              {/* Quick score snapshot card */}
              <div className="p-3.5 rounded-xl bg-neutral-50 flex items-center justify-between border border-neutral-200/60">
                <div>
                  <div className="text-2xl font-bold font-mono text-neutral-900">
                    {answeredCount} / {totalQuestions}
                  </div>
                  <div className="text-xs text-neutral-500 font-medium">
                    Answered {answeredCount} of {totalQuestions} questions
                  </div>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded-full bg-black text-white font-mono text-[11px] font-semibold">
                    Pretest In Progress
                  </span>
                  <div className="text-[11px] text-neutral-500 mt-1 font-mono">
                    Passing: ≥ 8 / {totalQuestions}
                  </div>
                </div>
              </div>

              {/* 10 Question Item List */}
              <div className="flex flex-col gap-1.5">
                {PRETEST_QUESTIONS.map((q, idx) => {
                  const isActive = idx === currentIdx;
                  const isSubmitted = userAnswers[q.id] !== undefined && !isActive;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`flex items-center justify-between p-2 rounded-lg text-xs font-mono transition text-left cursor-pointer ${
                        isActive
                          ? 'bg-black text-white shadow-xs'
                          : isSubmitted
                          ? 'bg-neutral-50 border border-neutral-200/60 text-neutral-800'
                          : 'bg-white border border-neutral-200/60 text-neutral-600 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isSubmitted ? (
                          <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">
                            <span className="material-symbols-outlined text-[12px]">check</span>
                          </span>
                        ) : isActive ? (
                          <span className="w-5 h-5 rounded-full bg-white text-black flex items-center justify-center text-[10px] font-bold">
                            {q.id < 10 ? `0${q.id}` : q.id}
                          </span>
                        ) : (
                          <span className="w-5 h-5 rounded-full border border-neutral-300 text-neutral-400 flex items-center justify-center text-[10px]">
                            {q.id < 10 ? `0${q.id}` : q.id}
                          </span>
                        )}
                        <span className={isActive ? 'font-semibold' : 'font-medium'}>
                          Question {q.id < 10 ? `0${q.id}` : q.id}
                        </span>
                      </div>

                      <span
                        className={`text-[11px] ${
                          isActive
                            ? 'text-neutral-300 uppercase tracking-wider font-semibold'
                            : 'text-neutral-400'
                        }`}
                      >
                        {isActive ? 'Active' : isSubmitted ? 'Submitted' : 'Pending'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Completion Modal */}
      {isCompletedModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-neutral-200 flex flex-col gap-4 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-2xl">verified</span>
            </div>
            <h3 className="text-xl font-bold text-neutral-900 tracking-tight">
              Pretest Assessment Completed!
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              You answered all 10 diagnostic questions. You achieved over 80% proficiency, which
              unlocks direct placement into the Intermediate Loops &amp; Data Structures lab!
            </p>
            <div className="flex gap-2 justify-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsCompletedModalOpen(false);
                  onNavigate('workspace');
                }}
                className="px-5 py-2.5 rounded-full bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition cursor-pointer shadow-sm"
              >
                Go to Learning Lab →
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCompletedModalOpen(false);
                  onNavigate('home');
                }}
                className="px-4 py-2.5 rounded-full border border-neutral-300 text-neutral-700 text-xs font-semibold hover:bg-neutral-100 transition cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
