import React, { useState, useRef, useEffect } from 'react';
import { ScreenType, ChatMessage } from '../types';
import { INITIAL_CHAT } from '../data/curriculum';
import { runPythonCode, ExecutionResult } from '../utils/pythonRunner';

interface WorkspaceScreenProps {
  onNavigate: (screen: ScreenType) => void;
  activeTopicId?: string;
}

const DEFAULT_CODE = `for loop in my_list:
    for ann in range(1):
        print("madd ann a mot." + loop)

return(1)`;

const EXPECTED_OUTPUT = `madd
ann
mot`;

export const WorkspaceScreen: React.FC<WorkspaceScreenProps> = ({ onNavigate }) => {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [fontSize, setFontSize] = useState(13);
  const [terminalOutput, setTerminalOutput] = useState<string>('Ready ...');
  const [terminalIsError, setTerminalIsError] = useState(false);
  const [isSuccessMatched, setIsSuccessMatched] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT);
  const [chatInput, setChatInput] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isAiTyping]);

  const handleRunCode = () => {
    setIsRunning(true);
    setTimeout(() => {
      const result: ExecutionResult = runPythonCode(code, EXPECTED_OUTPUT);
      setIsRunning(false);

      if (!result.isSuccess) {
        setTerminalOutput(result.stderr);
        setTerminalIsError(true);
        setIsSuccessMatched(false);
      } else {
        setTerminalOutput(result.stdout);
        setTerminalIsError(false);
        setIsSuccessMatched(Boolean(result.matchesExpected));
      }
    }, 250);
  };

  const handleResetCode = () => {
    setCode(DEFAULT_CODE);
    setTerminalOutput('Ready ...');
    setTerminalIsError(false);
    setIsSuccessMatched(false);
  };

  const handleFormatCode = () => {
    // Basic automatic whitespace & indentation cleanup
    const clean = code
      .split('\n')
      .map(line => line.replace(/\t/g, '    '))
      .join('\n');
    setCode(clean);
  };

  const handleSendChat = (textToSend?: string) => {
    const text = (textToSend || chatInput).trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages(prev => [...prev, userMsg]);
    if (!textToSend) setChatInput('');
    setIsAiTyping(true);

    setTimeout(() => {
      setIsAiTyping(false);
      let replyText = '';
      let replyCode = '';

      const lower = text.toLowerCase();
      if (lower.includes('hint')) {
        replyText =
          'Notice that line 5 has a `return(1)` outside any function! In Python, `return` can only be used inside a `def` function block. Also, you only need a single loop over `my_list` without the nested loop.';
        replyCode = '# Remove the return statement and simplify:\nfor item in my_list:\n    print(item)';
      } else if (lower.includes('syntax') || lower.includes('for..in')) {
        replyText =
          'The `for <variable> in <sequence>:` statement extracts each element from the sequence one by one and executes the indented block beneath it:';
        replyCode = 'for name in ["apple", "banana"]:\n    print(name)';
      } else if (lower.includes('review') || lower.includes('check')) {
        if (code.includes('return')) {
          replyText =
            'I spotted a syntax error: `return(1)` on line 5. In script files outside functions, calling `return` raises a SyntaxError. Try removing line 5!';
        } else if (code.includes('for item in my_list:') && code.includes('print(item)')) {
          replyText =
            'Excellent clean logic! Your loop iterates directly through `my_list` and prints each element. Hit "Run Code" now to verify the output!';
        } else {
          replyText =
            'Check your print statement. The goal asks to print each element of `my_list` individually. Check the Expected Output tab on the left!';
        }
      } else {
        replyText =
          'Great question! Remember in Python, iterating over a list gives you each item directly. How might you replace the current nested loop with a clean single pass?';
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: replyText,
        code: replyCode || undefined,
        timestamp: 'Just now',
      };
      setChatMessages(prev => [...prev, aiMsg]);
    }, 600);
  };

  return (
    <main className="flex-1 min-h-0 w-full max-w-[1920px] mx-auto p-2 sm:p-3 overflow-hidden flex flex-col">
      {/* 3-Column Desktop Grid Layout */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-2.5 sm:gap-3 overflow-hidden">
        {/* COLUMN 1: Problem & Theory Guide Sidebar (3 Cols) */}
        <aside className="col-span-12 lg:col-span-3 xl:col-span-3 flex flex-col justify-between gap-3 h-full overflow-y-auto pr-0.5">
          <div className="flex flex-col gap-3 h-full">
            {/* Header: Current Lesson Context */}
            <div className="bg-white rounded-2xl p-4 shadow-subtle border border-neutral-200/80 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 text-neutral-800 border border-neutral-200 font-mono">
                  Module 3 • Lesson 2
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-700 hover:text-black transition bg-neutral-100 hover:bg-neutral-200/80 px-2.5 py-0.5 rounded-full border border-neutral-200 cursor-pointer"
                  title="View Curriculum"
                >
                  <svg
                    className="w-3.5 h-3.5 text-neutral-700"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                  <span>Curriculum</span>
                </button>
              </div>
              <h3 className="font-extrabold text-base text-neutral-900 tracking-tight leading-tight mb-1">
                Iterating Over Lists
              </h3>
              <p className="text-[11px] text-neutral-400 font-medium font-mono">Lab Experiment 2</p>
            </div>

            {/* Scrollable Problem & Theory Guide Content */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-0.5">
              {/* Section 1: Goal / Task Objective */}
              <div className="bg-white rounded-2xl p-4 shadow-subtle border border-neutral-200/80 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-800 shrink-0">
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.75"
                      viewBox="0 0 24 24"
                    >
                      <circle cx="12" cy="12" r="9" />
                      <circle cx="12" cy="12" r="5" />
                      <circle cx="12" cy="12" r="1.5" />
                    </svg>
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900 tracking-tight">Exercise Goal</h4>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed font-normal">
                  Write a Python program to iterate through each element in{' '}
                  <code className="bg-neutral-100 text-neutral-900 font-mono text-[11px] px-1.5 py-0.5 rounded border border-neutral-200 font-semibold">
                    my_list
                  </code>{' '}
                  using a{' '}
                  <code className="bg-neutral-100 text-neutral-900 font-mono text-[11px] px-1.5 py-0.5 rounded border border-neutral-200 font-semibold">
                    for...in
                  </code>{' '}
                  loop and print each item.
                </p>
              </div>

              {/* Section 2: Syntax & Concept Snippet */}
              <div className="bg-white rounded-2xl p-4 shadow-subtle border border-neutral-200/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-800 shrink-0">
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.75"
                        viewBox="0 0 24 24"
                      >
                        <polyline points="16 18 22 12 16 6" />
                        <polyline points="8 6 2 12 8 18" />
                      </svg>
                    </div>
                    <h4 className="text-xs font-bold text-neutral-900 tracking-tight">
                      Syntax &amp; Concept
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono text-neutral-400 bg-neutral-50 px-2 py-0.5 rounded-full border border-neutral-200">
                    Syntax
                  </span>
                </div>
                <p className="text-[11px] text-neutral-600 leading-snug">Lab Experiment 2</p>
                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3 font-mono text-[11px] leading-5 text-neutral-800 shadow-inner">
                  <div>
                    <span className="text-neutral-500 font-semibold">fruits</span> = [
                    <span className="text-neutral-900 font-medium">"apple"</span>,{' '}
                    <span className="text-neutral-900 font-medium">"banana"</span>]
                  </div>
                  <div>
                    <span className="text-neutral-900 font-bold">for</span> fruit{' '}
                    <span className="text-neutral-900 font-bold">in</span> fruits:
                  </div>
                  <div className="pl-4 text-neutral-600">
                    <span className="text-neutral-900 font-semibold">print</span>(fruit)
                  </div>
                </div>
              </div>

              {/* Section 3: Expected Output & Test Cases */}
              <div className="bg-white rounded-2xl p-4 shadow-subtle border border-neutral-200/80 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-800 shrink-0">
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.75"
                      viewBox="0 0 24 24"
                    >
                      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                      <rect height="4" rx="1" width="8" x="8" y="2" />
                      <path d="M9 12h6m-6 4h4" />
                    </svg>
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900 tracking-tight">
                    Input &amp; Expected Output
                  </h4>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                      Input Data
                    </span>
                    <code className="font-mono text-[11px] text-neutral-800 font-semibold">
                      ["madd", "ann", "mot"]
                    </code>
                  </div>
                  <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Expected Output
                      </span>
                      <span className="text-[9px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        Exact Match
                      </span>
                    </div>
                    <pre className="font-mono text-[11px] text-neutral-900 leading-tight m-0 font-medium">
                      {EXPECTED_OUTPUT}
                    </pre>
                  </div>
                </div>
              </div>

              {/* Section 4: Hints & Pitfalls */}
              <div className="bg-white rounded-2xl p-4 shadow-subtle border border-neutral-200/80 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                    <svg
                      className="w-3.5 h-3.5 text-rose-600"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.75"
                      viewBox="0 0 24 24"
                    >
                      <circle cx="12" cy="12" r="9" />
                      <line x1="12" x2="12" y1="8" y2="12" />
                      <line x1="12" x2="12.01" y1="16" y2="16" />
                    </svg>
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900 tracking-tight">
                    Common Pitfalls
                  </h4>
                </div>
                <ul className="space-y-2 text-[11px] text-neutral-600 leading-snug">
                  <li className="flex items-start gap-2 p-2 rounded-xl bg-rose-50/70 border border-rose-200/70 text-rose-900">
                    <span className="text-rose-600 font-bold shrink-0">•</span>
                    <span>
                      Ensure 4-space indentation following the{' '}
                      <code className="font-mono text-neutral-900 font-bold">for</code> statement
                    </span>
                  </li>
                  <li className="flex items-start gap-2 p-2 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700">
                    <span className="text-neutral-500 font-bold shrink-0">•</span>
                    <span>
                      Iterate directly over sequence items to prevent{' '}
                      <code className="font-mono text-rose-600 font-semibold">IndexError</code>
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </aside>

        {/* COLUMN 2: Socratic Mentor & Progress Stepper (4 Cols) */}
        <section className="col-span-12 lg:col-span-4 xl:col-span-4 flex flex-col gap-3 h-full overflow-hidden">
          {/* Sleek Horizontal Progress Stepper */}
          <div className="bg-white rounded-2xl p-3.5 shadow-subtle border border-neutral-200/80 shrink-0">
            <div className="flex items-center justify-between mb-2.5 px-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
                  Learning Steps
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 text-neutral-800 border border-neutral-200 font-mono">
                  Step 3/4
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium text-neutral-500">
                  Module Test-Out Available
                </span>
                <span className="text-xs font-bold text-neutral-900 font-mono">50% Completed</span>
              </div>
            </div>

            {/* Stepper Pills */}
            <div className="grid grid-cols-4 gap-2 mb-2.5">
              {/* Step 1: Pretest Completed */}
              <div className="flex items-center gap-1.5 p-2 rounded-xl bg-neutral-100/70 border border-neutral-200">
                <div className="w-5 h-5 rounded-full text-white flex items-center justify-center shrink-0 bg-emerald-500">
                  <svg
                    className="w-3 h-3 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <div className="overflow-hidden truncate">
                  <p className="text-[11px] font-bold text-neutral-800 truncate">1. Pretest</p>
                  <p className="text-[9px] text-emerald-700 font-medium truncate">Skill Check</p>
                </div>
              </div>

              {/* Step 2: Theory Completed */}
              <div className="flex items-center gap-1.5 p-2 rounded-xl bg-neutral-100/70 border border-neutral-200">
                <div className="w-5 h-5 rounded-full text-white flex items-center justify-center shrink-0 bg-emerald-500">
                  <svg
                    className="w-3 h-3 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <div className="overflow-hidden truncate">
                  <p className="text-[11px] font-bold text-neutral-800 truncate">2. Theory</p>
                  <p className="text-[9px] text-neutral-500 truncate">Completed</p>
                </div>
              </div>

              {/* Step 3: Write Code (In Progress) */}
              <div className="flex items-center gap-1.5 p-2 rounded-xl bg-white border-2 border-black shadow-sm">
                <div className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>
                <div className="overflow-hidden truncate">
                  <p className="text-[11px] font-bold text-neutral-900 truncate">3. Write Code</p>
                  <p className="text-[9px] text-neutral-600 font-medium truncate">In Progress</p>
                </div>
              </div>

              {/* Step 4: Practice Locked */}
              <div className="flex items-center gap-1.5 p-2 rounded-xl bg-neutral-50 border border-neutral-200 opacity-60">
                <div className="w-5 h-5 rounded-full bg-neutral-200 text-neutral-600 flex items-center justify-center shrink-0">
                  <svg
                    className="w-3 h-3 text-neutral-500"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <rect height="11" rx="2" width="14" x="5" y="11" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                </div>
                <div className="overflow-hidden truncate">
                  <p className="text-[11px] font-semibold text-neutral-600 truncate">4. Practice</p>
                  <p className="text-[9px] text-neutral-400 truncate">Locked</p>
                </div>
              </div>
            </div>

            {/* Test-Out Banner */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-neutral-50 border border-neutral-200 text-[11px]">
              <div className="flex items-center gap-1.5 text-neutral-700 truncate">
                <span className="text-xs shrink-0">💡</span>
                <span className="font-medium truncate">
                  <span className="font-bold text-neutral-900">Take the Pretest:</span> Score ≥ 80%
                  to test out and skip directly to the next module.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pretest')}
                className="ml-2 shrink-0 px-2.5 py-1 rounded-full bg-black text-white text-[10px] font-semibold hover:bg-neutral-800 transition flex items-center gap-1 cursor-pointer"
              >
                Take Pretest →
              </button>
            </div>
          </div>

          {/* Socratic Assistant Chat Card */}
          <div className="bg-white rounded-2xl p-4 shadow-subtle border border-neutral-200/80 flex-1 flex flex-col overflow-hidden">
            {/* Header with Emerald Online indicator */}
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-bold text-xs shadow-sm">
                  <svg
                    className="w-4 h-4 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <rect height="12" rx="2" width="16" x="4" y="8" />
                    <path d="M12 4v4m-3-4h6m-3 8v2m-3 0h6" />
                    <circle cx="9" cy="13" r="1" />
                    <circle cx="15" cy="13" r="1" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-extrabold text-xs text-neutral-900 tracking-tight uppercase font-mono">
                    SOCRATIC ASSISTANT
                  </h3>
                  <p className="text-[10px] text-neutral-400">Your interactive Python mentor</p>
                </div>
              </div>

              {/* Online Tag */}
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
                Online
              </span>
            </div>

            {/* Chat Messages Feed */}
            <div className="flex-1 overflow-y-auto py-3 space-y-3.5 pr-1 text-xs">
              {chatMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${
                    msg.sender === 'user' ? 'justify-end' : ''
                  }`}
                >
                  {msg.sender === 'ai' && (
                    <div className="w-6 h-6 rounded-full bg-neutral-900 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                      AI
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] ${
                      msg.sender === 'user' ? 'flex flex-col items-end' : ''
                    }`}
                  >
                    <div
                      className={`px-3.5 py-2.5 leading-relaxed text-xs shadow-xs ${
                        msg.sender === 'user'
                          ? 'bg-black text-white rounded-2xl rounded-tr-sm'
                          : 'bg-neutral-100 text-neutral-800 rounded-2xl rounded-tl-sm border border-neutral-200/60'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>
                      {msg.code && (
                        <div className="bg-white border border-neutral-200 px-3 py-2 rounded-xl text-neutral-900 font-mono text-[11px] block mt-1.5 mb-1.5 shadow-inner">
                          <pre className="whitespace-pre m-0">{msg.code}</pre>
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[10px] text-neutral-400 mt-1 block font-mono ${
                        msg.sender === 'user' ? 'mr-1' : 'ml-1'
                      }`}
                    >
                      {msg.sender === 'user' ? `You • ${msg.timestamp}` : `Tutor AI • ${msg.timestamp}`}
                    </span>
                  </div>

                  {msg.sender === 'user' && (
                    <div className="w-6 h-6 rounded-full bg-neutral-200 text-neutral-800 flex items-center justify-center text-[10px] font-bold shrink-0">
                      U
                    </div>
                  )}
                </div>
              ))}

              {isAiTyping && (
                <div className="flex items-center gap-2 text-neutral-400 text-xs pl-8">
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:0.4s]" />
                  <span className="font-mono text-[10px]">Tutor thinking...</span>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Quick Prompt Pills */}
            <div className="flex items-center gap-1.5 py-2.5 overflow-x-auto shrink-0 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => handleSendChat('Can I have a hint for this problem?')}
                className="flex items-center gap-1.5 text-[10px] font-semibold text-neutral-800 bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 px-3 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5 text-neutral-700"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  viewBox="0 0 24 24"
                >
                  <path d="M9 18h6m-4 3h2" />
                  <path d="M12 2a7 7 0 0 0-4.5 12.3c.9.8 1.5 2 1.5 3.2v.5h6v-.5c0-1.2.6-2.4 1.5-3.2A7 7 0 0 0 12 2z" />
                </svg>
                <span>Get a Hint</span>
              </button>

              <button
                type="button"
                onClick={() => handleSendChat('Please explain for..in syntax')}
                className="flex items-center gap-1.5 text-[10px] font-semibold text-neutral-800 bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 px-3 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5 text-neutral-700"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  viewBox="0 0 24 24"
                >
                  <circle cx="11" cy="11" r="7.5" />
                  <path d="M20.5 20.5l-4.1-4.1" />
                  <path d="M9 11h4" />
                </svg>
                <span>Explain for..in syntax</span>
              </button>

              <button
                type="button"
                onClick={() => handleSendChat('Review my current code')}
                className="flex items-center gap-1.5 text-[10px] font-semibold text-neutral-800 bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 px-3 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5 text-neutral-700"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  viewBox="0 0 24 24"
                >
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                  <path d="M10 14l2-2 4 4" />
                </svg>
                <span>Review my code</span>
              </button>
            </div>

            {/* Message Input Box with Solid Black Send Pill */}
            <div className="pt-2 border-t border-neutral-100 shrink-0">
              <form
                className="relative flex items-center"
                onSubmit={e => {
                  e.preventDefault();
                  handleSendChat();
                }}
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="Ask a question or request guidance from AI mentor..."
                  className="w-full text-xs rounded-full border border-neutral-200 bg-neutral-50 pl-4 pr-12 py-2.5 focus:border-black focus:bg-white focus:outline-none focus:ring-1 focus:ring-black transition shadow-inner placeholder:text-neutral-400"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 w-8 h-8 rounded-full bg-black text-white flex items-center justify-center hover:bg-neutral-800 transition shadow-sm cursor-pointer"
                  title="Send message"
                >
                  <svg
                    className="w-3.5 h-3.5 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <path d="M22 2L11 13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* COLUMN 3: Technical Workspace (Code Editor & Terminal) (5 Cols) */}
        <section className="col-span-12 lg:col-span-5 xl:col-span-5 flex flex-col gap-3 h-full overflow-hidden">
          {/* Code Editor Card */}
          <div className="rounded-2xl shadow-subtle border border-neutral-200 bg-white flex flex-col flex-1 overflow-hidden text-neutral-900">
            {/* Editor File Tab Bar Header */}
            <div className="bg-white px-4 py-2 border-b border-neutral-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                {/* Active Tab in Pill Style */}
                <div className="flex items-center gap-2 bg-neutral-100 hover:bg-neutral-200/80 px-3.5 py-1.5 rounded-full border border-neutral-200 shadow-xs text-xs font-semibold text-neutral-800 transition-colors">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-mono">main.py</span>
                  <span className="text-neutral-400 hover:text-neutral-700 text-[10px] ml-1 cursor-pointer transition-colors">
                    ✕
                  </span>
                </div>
              </div>

              {/* Quick Editor Controls */}
              <div className="flex items-center gap-2">
                {/* Font Size Adjuster */}
                <div className="flex items-center bg-neutral-100 border border-neutral-200 rounded-full px-1 py-0.5 text-neutral-700 shadow-xs mr-1">
                  <button
                    type="button"
                    onClick={() => setFontSize(prev => Math.max(11, prev - 1))}
                    className="w-5 h-5 rounded-full hover:bg-neutral-200 flex items-center justify-center text-[10px] font-bold text-neutral-700 hover:text-black transition-colors select-none cursor-pointer"
                    title="Decrease font size (A-)"
                  >
                    A-
                  </button>
                  <span className="px-1.5 text-[10px] font-mono font-medium text-neutral-600 select-none">
                    {fontSize}px
                  </span>
                  <button
                    type="button"
                    onClick={() => setFontSize(prev => Math.min(18, prev + 1))}
                    className="w-5 h-5 rounded-full hover:bg-neutral-200 flex items-center justify-center text-[10px] font-bold text-neutral-700 hover:text-black transition-colors select-none cursor-pointer"
                    title="Increase font size (A+)"
                  >
                    A+
                  </button>
                </div>

                <div className="h-4 w-px bg-neutral-200 mx-0.5" />

                <button
                  type="button"
                  onClick={handleFormatCode}
                  className="p-1 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
                  title="Format Code"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="16 18 22 12 16 6" />
                    <polyline points="8 6 2 12 8 18" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={handleResetCode}
                  className="p-1 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
                  title="Reset Code"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Code Content Area with Line Numbers & Textarea */}
            <div className="flex-1 p-4 font-mono overflow-auto bg-white flex relative">
              {/* Line Numbers */}
              <div className="select-none text-neutral-300 text-right pr-4 shrink-0 font-mono text-xs leading-6">
                {code.split('\n').map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>

              {/* Editable Code Textarea with native tab support */}
              <textarea
                value={code}
                onChange={e => setCode(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const target = e.target as HTMLTextAreaElement;
                    const start = target.selectionStart;
                    const end = target.selectionEnd;
                    const newCode = code.substring(0, start) + '    ' + code.substring(end);
                    setCode(newCode);
                    setTimeout(() => {
                      target.selectionStart = target.selectionEnd = start + 4;
                    }, 0);
                  }
                }}
                spellCheck={false}
                style={{ fontSize: `${fontSize}px` }}
                className="flex-1 bg-transparent border-0 outline-none resize-none font-mono text-neutral-900 leading-6 p-0 focus:ring-0 whitespace-pre overflow-x-auto"
              />
            </div>

            {/* Editor Footer Action Bar */}
            <div className="p-3 bg-white border-t border-neutral-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[11px] text-neutral-600 font-medium font-sans">
                  Python 3.11 Environment
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleSendChat('Please submit my code for automated feedback');
                  }}
                  className="px-4 py-2 rounded-full border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-800 text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <svg
                    className="w-3.5 h-3.5 text-neutral-500"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  </svg>
                  <span>Submit for Feedback</span>
                </button>

                {/* Solid Black Run Code Button */}
                <button
                  type="button"
                  onClick={handleRunCode}
                  disabled={isRunning}
                  className="px-5 py-2 rounded-full bg-neutral-900 hover:bg-neutral-800 active:scale-95 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <svg
                    className="w-3.5 h-3.5 text-white fill-white"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <polygon points="6 4 19 12 6 20 6 4" />
                  </svg>
                  <span>{isRunning ? 'Running...' : 'Run Code'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Terminal Output Window Card */}
          <div className="rounded-2xl border border-neutral-200 shadow-subtle overflow-hidden h-40 shrink-0 flex flex-col font-mono text-xs bg-white">
            {/* Terminal Titlebar */}
            <div className="bg-white px-4 py-2 border-b border-neutral-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block ring-2 ring-emerald-500/20" />
                <svg
                  className="w-3.5 h-3.5 text-neutral-400"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  viewBox="0 0 24 24"
                >
                  <polyline points="4 17 10 11 4 5" />
                  <line x1="12" x2="20" y1="19" y2="19" />
                </svg>
                <span className="font-sans font-extrabold text-[11px] text-neutral-900 uppercase tracking-wider">
                  TERMINAL OUTPUT
                </span>
              </div>
              <div className="flex items-center gap-2">
                {isSuccessMatched && (
                  <span className="inline-flex items-center gap-1 font-sans text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
                    ✓ Exact Match
                  </span>
                )}
                <span className="font-sans text-[10px] text-neutral-600 font-medium bg-neutral-100 px-2.5 py-0.5 rounded-full border border-neutral-200">
                  bash
                </span>
              </div>
            </div>

            {/* Terminal Content Output */}
            <div className="p-3.5 space-y-1 flex-1 overflow-y-auto bg-white">
              <div className="flex items-center gap-2 text-emerald-600 font-semibold font-mono">
                <span className="text-rose-600">-&gt;</span>
                <span>python3 main.py</span>
              </div>
              <pre
                className={`font-mono text-xs pl-4 whitespace-pre-wrap leading-relaxed m-0 ${
                  terminalIsError
                    ? 'text-rose-600 font-semibold'
                    : isSuccessMatched
                    ? 'text-emerald-700 font-medium'
                    : 'text-neutral-700'
                }`}
              >
                {terminalOutput}
              </pre>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};
