import React, { useState, useEffect, useRef } from 'react';
import {
  ChatMessage,
  AppView,
  QuizQuestion,
  LearningSession,
  LearnedTopicSummary,
} from '../types/index.ts';
import { api } from '../services/api.ts';
import { LearningWorkflow, Pretest, PretestResult } from '../services/api.ts';
import { formatMarkdown } from '../utils/formatMarkdown.tsx';
import { CodeHighlight } from '../utils/codeHighlighter.tsx';
import { UnifiedCodeEditor } from './UnifiedCodeEditor.tsx';
import { HistoryDrawer } from './HistoryDrawer.tsx';
import { WorkspaceResources } from './WorkspaceResources.tsx';
import { extractTopicTitle } from '../utils/extractTopicTitle.ts';

interface LearningViewProps {
  onNavigate: (view: AppView) => void;
  user?: any;
  targetTopicId?: string;
  editorFontSize?: number;
}

export const LearningView: React.FC<LearningViewProps> = ({
  onNavigate,
  editorFontSize: globalFontSize,
  targetTopicId,
}) => {
  const [chatTool, setChatTool] = useState<'lessons' | 'files' | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [sessionError, setSessionError] = useState('');
  const [chatError, setChatError] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [retryMessage, setRetryMessage] = useState('');
  const [retryMessageId, setRetryMessageId] = useState('');
  // When activeDrawer is set, screen splits 50/50 side-by-side with chat; when null, chat expands to full width
  const [activeDrawer, setActiveDrawer] = useState<'theory' | 'editor' | null>(null);

  // History Drawer state & sessions
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sessions, setSessions] = useState<LearningSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('session-m3');
  const [currentSession, setCurrentSession] = useState<LearningSession | null>(null);
  const [learnedTopics, setLearnedTopics] = useState<LearnedTopicSummary[]>([]);

  // Editor states: font size defaults strictly to 11px
  const defaultPythonCode = `# Task: Print every list member on a new line\nmy_list = ["madd", "ann", "mot"]\n\nfor item in my_list:\n    print(item)\n\n# Optional: print summary count\nprint("Done iterating.")`;
  const [editorCode, setEditorCode] = useState(defaultPythonCode);
  const [editorSize, setEditorSize] = useState(11);
  const [terminalOutput, setTerminalOutput] = useState<string[]>([]);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [executionDurationMs, setExecutionDurationMs] = useState<number | null>(null);
  const [lastExitCode, setLastExitCode] = useState<number | null>(null);
  const [executedAt, setExecutedAt] = useState<string | null>(null);

  const [pretest, setPretest] = useState<Pretest | null>(null);
  const [pretestAnswers, setPretestAnswers] = useState<Record<string, string>>({});
  const [pretestResult, setPretestResult] = useState<PretestResult | null>(null);
  const [pretestError, setPretestError] = useState('');
  const [isPretestLoading, setIsPretestLoading] = useState(false);
  const [isPretestOpen, setIsPretestOpen] = useState(false);
  const [pretestQuestionIndex, setPretestQuestionIndex] = useState(0);
  const [lessonTheory, setLessonTheory] = useState('');

  const chatFeedRef = useRef<HTMLDivElement>(null);
  const [workflow, setWorkflow] = useState<LearningWorkflow | null>(null);
  const [flowSessionId, setFlowSessionId] = useState('');
  const [confirmingTopic, setConfirmingTopic] = useState(false);
  const [preparingLesson, setPreparingLesson] = useState(false);
  const activeWorkflow = flowSessionId === currentSession?.id ? workflow : null;
  const canLearn = Boolean(activeWorkflow?.result);
  const showPretestInvite = Boolean(currentSession && activeWorkflow?.confirmed_topic_id && !canLearn && !pretestResult);

  useEffect(() => {
    const initSessions = async () => {
      try {
      setSessionError('');
      const sessList = await api.sessions.list();
      const topicsList = await api.sessions.listLearnedTopics();
      let activeId = await api.sessions.getActiveSessionId();

      const newTopicPrompt = targetTopicId?.startsWith('prompt:')
        ? targetTopicId.slice('prompt:'.length).trim()
        : '';
      if (newTopicPrompt) {
        const topicTitle = extractTopicTitle(newTopicPrompt);
        const newSession = await api.sessions.createSession({
          id: `prompt-${Date.now()}`,
          title: topicTitle,
          categoryLabel: 'AI Challenge',
        });
        setCurrentSession(newSession);
        setActiveSessionId(newSession.id);
        setChatMessages(newSession.messages);
        const chat = await api.learning.sendChatMessage(newTopicPrompt, newSession.id, {
          topic: newTopicPrompt,
          isFirstTopic: true,
        });
        const initializedSession = {
          ...newSession,
          messages: chat.messages,
          preview: newTopicPrompt.slice(0, 80),
          codeSnippet: chat.starting_code || newSession.codeSnippet,
        };
        await api.sessions.setActiveSessionId(initializedSession.id);
        setSessions([initializedSession, ...sessList]);
        setLearnedTopics(topicsList);
        setCurrentSession(initializedSession);
        setActiveSessionId(initializedSession.id);
        setChatMessages(chat.messages);
        if (chat.starting_code) setEditorCode(chat.starting_code);
        return;
      }

      // A pretest prefix records that the learner arrived from topic selection.
      const requestedTopicId = targetTopicId?.startsWith('pretest:')
        ? targetTopicId.slice('pretest:'.length)
        : targetTopicId;
      if (requestedTopicId) {
        if (requestedTopicId.startsWith('topic-') || requestedTopicId.startsWith('ai-topic-')) {
          const match = sessList.find((s) => s.topicId === requestedTopicId);
          if (match) activeId = match.id;
          else if (requestedTopicId === 'topic-1') activeId = 'session-m1';
          else if (requestedTopicId === 'topic-2') activeId = 'session-m2';
          else if (requestedTopicId === 'topic-3') activeId = 'session-m3';
          else if (requestedTopicId === 'topic-4') activeId = 'session-m4';
          else if (requestedTopicId === 'topic-5') activeId = 'session-m5';
        } else if (requestedTopicId.startsWith('session-')) {
          activeId = requestedTopicId;
        } else if (requestedTopicId === 'editor') {
          setActiveDrawer('editor');
        }
      }

      setSessions(sessList);
      setLearnedTopics(topicsList);
      setActiveSessionId(activeId);

      const topicRequested = requestedTopicId?.startsWith('topic-') || requestedTopicId?.startsWith('ai-topic-');
      const target = topicRequested
        ? sessList.find((s) => s.topicId === requestedTopicId && s.id === activeId)
        : sessList.find((s) => s.id === activeId) || sessList[0];
      if (target) {
        setCurrentSession(target);
        setChatMessages(target.messages);
        if (target.codeSnippet) {
          setEditorCode(target.codeSnippet);
        }
      } else {
        const topicId = requestedTopicId?.startsWith('topic-') || requestedTopicId?.startsWith('ai-topic-')
          ? requestedTopicId
          : 'topic-3';
        const topic = await api.topics.getById(topicId);
        const newSession = await api.sessions.createSession(topic);
        await api.sessions.setActiveSessionId(newSession.id);
        setSessions([newSession, ...sessList]);
        setCurrentSession(newSession);
        setActiveSessionId(newSession.id);
        setChatMessages(newSession.messages);
      }
      } catch (error) {
        setSessionError(error instanceof Error ? error.message : 'โหลดเซสชันการเรียนไม่สำเร็จ');
      }
    };
    initSessions();
  }, [targetTopicId]);

  useEffect(() => {
    setPretest(null);
    setPretestResult(null);
    setPretestAnswers({});
    setPretestQuestionIndex(0);
    setPretestError('');
    setIsPretestOpen(false);
  }, [currentSession?.id]);

  const sessionId = currentSession?.id;
  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    api.sessions.workflow(sessionId).then((state) => {
      if (!active) return;
      setWorkflow(state);
      setFlowSessionId(sessionId);
    }).catch((error) => {
      if (active) setSessionError(error instanceof Error ? error.message : 'โหลดสถานะการเรียนไม่สำเร็จ');
    });
    return () => { active = false; };
  }, [sessionId]);

  async function confirmTopic() {
    if (!currentSession || confirmingTopic) return;
    setConfirmingTopic(true);
    setSessionError('');
    try {
      setWorkflow(await api.sessions.confirmTopic(currentSession.id));
      setFlowSessionId(currentSession.id);
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : 'ยืนยันหัวข้อไม่สำเร็จ');
    } finally {
      setConfirmingTopic(false);
    }
  }

  const startPretest = async () => {
    if (!currentSession || !activeWorkflow?.confirmed_topic_id || isPretestLoading) return;
    setActiveDrawer('theory');
    setIsPretestOpen(true);
    setIsPretestLoading(true);
    setPretestError('');
    try {
      const assessment = await api.pretest.generate(currentSession.id, currentSession.title);
      setPretest(assessment);
      let cachedAnswers = {};
      try {
        cachedAnswers = JSON.parse(sessionStorage.getItem(`pretest-draft:${assessment.id}`) ?? '{}');
      } catch { /* Use saved assessment answers when no browser draft is readable. */ }
      setPretestAnswers({ ...assessment.answers, ...cachedAnswers });
      setPretestQuestionIndex(0);
      setPretestResult(assessment.result ?? null);
      setLessonTheory(assessment.theory_summary ?? '');
    } catch (error) {
      setPretestError(error instanceof Error ? error.message : 'สร้างแบบทดสอบก่อนเรียนไม่สำเร็จ');
    } finally {
      setIsPretestLoading(false);
    }
  };

  useEffect(() => {
    if (!pretest || pretest.completed || pretestResult) return;
    try { sessionStorage.setItem(`pretest-draft:${pretest.id}`, JSON.stringify(pretestAnswers)); }
    catch { /* The active form still works when browser storage is unavailable. */ }
  }, [pretest, pretestAnswers, pretestResult]);

  const regeneratePretest = async () => {
    if (!currentSession || !activeWorkflow?.confirmed_topic_id) return;
    setIsPretestLoading(true);
    setPretestError('');
    setPretestAnswers({});
    setPretestQuestionIndex(0);
    setPretestResult(null);
    try {
      setPretest(await api.pretest.generate(currentSession.id, currentSession.title, true));
    } catch (error) {
      setPretestError(error instanceof Error ? error.message : 'สร้างแบบทดสอบใหม่ไม่สำเร็จ');
    } finally {
      setIsPretestLoading(false);
    }
  };

  const submitPretestAnswer = async () => {
    if (!currentSession || !pretest || isPretestLoading || pretestResult) return;
    setIsPretestLoading(true);
    setPretestError('');
    try {
      const result = await api.pretest.submit(currentSession.id, pretestAnswers);
      setPretestResult(result);
      setWorkflow((state) => state && { ...state, status: 'RESULTS_ANALYZED', result });
      setLessonTheory(result.theory_summary ?? '');
    } catch (error) {
      setPretestError(error instanceof Error ? error.message : 'ตรวจคำตอบไม่สำเร็จ');
    } finally {
      setIsPretestLoading(false);
    }
  };

  const advancePretest = () => {
    setIsPretestOpen(false);
    setActiveDrawer(null);
  };

  // Listen to Esc key to close side-by-side drawer and return to full width, or close history drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isHistoryOpen) {
          setIsHistoryOpen(false);
        } else {
          setActiveDrawer(null);
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setIsHistoryOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isHistoryOpen]);

  useEffect(() => {
    const syncFullscreenState = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFullscreenState);
    return () => document.removeEventListener('fullscreenchange', syncFullscreenState);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : 'ไม่สามารถเปลี่ยนโหมดเต็มจอได้');
    }
  };


  // Split proportion state (percentage for left chat panel when drawer is open)
  const [splitPercent, setSplitPercent] = useState<number>(44);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const workspaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: MouseEvent) => {
      if (!workspaceRef.current) return;
      const rect = workspaceRef.current.getBoundingClientRect();
      const newPercent = ((e.clientX - rect.left) / rect.width) * 100;
      if (newPercent >= 22 && newPercent <= 78) {
        setSplitPercent(Math.round(newPercent));
      }
    };

    const handlePointerUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
    };
  }, [isDragging]);

  useEffect(() => {
    if (chatFeedRef.current) {
      chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight;
    }
  }, [chatMessages, showPretestInvite]);

  const handleSendMessage = async (customText?: string) => {
    const text = customText || inputMessage.trim();
    if (!text || isSendingMessage) return;
    if (!currentSession) {
      setChatMessages((messages) => [...messages, {
        id: `msg-${Date.now()}`,
        sender: 'system',
        senderName: 'System',
        text: 'กำลังเตรียมเซสชันการเรียน กรุณาลองส่งข้อความอีกครั้ง',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }]);
      return;
    }
    setInputMessage('');
    setChatError('');
    const failedMessageId = retryMessageId;
    setRetryMessage('');
    setRetryMessageId('');
    setIsSendingMessage(true);
    const optimisticMessage: ChatMessage = {
      id: `pending-${Date.now()}`,
      sender: 'user',
      senderName: 'You',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setChatMessages((messages) => [
      ...messages.filter((message) => message.id !== failedMessageId),
      optimisticMessage,
    ]);
    let chat;
    try {
      chat = await api.learning.sendChatMessage(text, currentSession.id, {
        topic: currentSession.moduleLabel,
        isFirstTopic: currentSession.messages.length === 0,
      });
    } catch (error) {
      setChatError(error instanceof Error ? error.message : 'ส่งข้อความไม่สำเร็จ');
      setRetryMessage(text);
      setRetryMessageId(optimisticMessage.id);
      setIsSendingMessage(false);
      return;
    }
    const updated = chat.messages;
    setChatMessages(updated);
    setIsSendingMessage(false);
    if (chat.starting_code) setEditorCode(chat.starting_code);

    // Sync to active session in localStorage
    if (currentSession) {
      const updatedSess: LearningSession = {
        ...currentSession,
        preview: text.slice(0, 80),
        timestamp: 'วันนี้ เมื่อสักครู่',
        messages: updated,
        codeSnippet: chat.starting_code || currentSession.codeSnippet,
      };
      setCurrentSession(updatedSess);
      setSessions((prev) => prev.map((s) => (s.id === updatedSess.id ? updatedSess : s)));
    }
  };

  const handleSelectSession = (session: LearningSession) => {
    if (isSendingMessage || isPretestLoading || isRunningCode || confirmingTopic || preparingLesson) return;
    setActiveSessionId(session.id);
    setCurrentSession(session);
    setChatMessages(session.messages);
    if (currentSession?.workspaceId !== session.workspaceId) {
      setChatTool(null);
      setEditorCode(session.codeSnippet ?? '');
      setLessonTheory('');
      setTerminalOutput([]);
    }
    setChatError('');
    setRetryMessage('');
    setRetryMessageId('');
    api.sessions.setActiveSessionId(session.id);
  };

  const handleNewSession = async () => {
    if (!currentSession?.workspaceId || isSendingMessage || isPretestLoading || isRunningCode) return;
    try {
      const newSess = await api.sessions.createWorkspaceChat(currentSession.workspaceId);
      setSessions((prev) => [newSess, ...prev]);
      handleSelectSession(newSess);
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : 'Unable to create chat');
    }
  };

  async function startGuidedLesson() {
    if (!canLearn || !currentSession?.workspaceId || preparingLesson || isSendingMessage) return;
    setPreparingLesson(true);
    setSessionError('');
    try {
      await api.sessions.generateLesson(currentSession.workspaceId);
      await handleSendMessage('ขอเริ่มหรือเรียนต่อจากแนวคิดที่เหมาะกับผลแบบทดสอบของฉันค่ะ');
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : 'เตรียมบทเรียนไม่สำเร็จ');
    } finally {
      setPreparingLesson(false);
    }
  }

  const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = await api.sessions.deleteSession(sessionId);
    setSessions(updated);
    if (activeSessionId === sessionId) {
      const next = updated.find((session) => session.workspaceId === currentSession?.workspaceId);
      if (next) handleSelectSession(next);
      else {
        setCurrentSession(null);
        setActiveSessionId('');
        setChatMessages([]);
      }
    }
  };

  const handleSelectTopic = (topicSummary: LearnedTopicSummary) => {
    const existing = sessions.find((s) => s.topicId === topicSummary.topicId);
    if (existing) {
      handleSelectSession(existing);
    } else {
      api.sessions
        .createSession({
          id: topicSummary.topicId,
          title: topicSummary.title,
          categoryLabel: topicSummary.category,
        })
        .then((newSess) => {
          setSessions((prev) => [newSess, ...prev]);
          handleSelectSession(newSess);
        });
    }
  };


  const handleEditorCodeChange = (newCode: string) => {
    setEditorCode(newCode);
    if (currentSession) {
      const updatedSess = { ...currentSession, codeSnippet: newCode };
      setCurrentSession(updatedSess);
      api.sessions.saveSession(updatedSess);
    }
  };

  const handleRunCode = async () => {
    if (!currentSession) {
      setTerminalOutput(['กำลังเตรียมเซสชันการเรียน กรุณาลองใหม่อีกครั้ง']);
      return;
    }
    setIsRunningCode(true);
    const start = performance.now();
    try {
      if (currentSession) {
        const updatedSess = { ...currentSession, codeSnippet: editorCode };
        api.sessions.saveSession(updatedSess);
      }
      const result = await api.code.execute(editorCode, currentSession.id, currentSession.moduleLabel);
      const measuredTotal = Math.round(performance.now() - start);
      const duration = result.durationMs ?? measuredTotal;
      setExecutionDurationMs(duration);
      setLastExitCode(result.exitCode);
      setExecutedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      if (result.stderr) {
        setTerminalOutput([result.stderr, `Process exited with code ${result.exitCode}`]);
      } else {
        setTerminalOutput(result.stdout.split('\n'));
      }
      if (result.aiFeedback) {
        const feedbackMessage: ChatMessage = {
          id: `msg-${Date.now()}`,
          sender: 'ai',
          senderName: 'Tutor AI',
          text: result.aiFeedback,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        const messages = [...currentSession.messages, feedbackMessage];
        const updatedSession = { ...currentSession, messages, codeSnippet: editorCode };
        setChatMessages(messages);
        setCurrentSession(updatedSession);
        await api.sessions.saveSession(updatedSession);
      }
    } catch (error) {
      const measuredTotal = Math.round(performance.now() - start);
      setExecutionDurationMs(measuredTotal);
      setLastExitCode(1);
      setTerminalOutput([`Execution error: ${error instanceof Error ? error.message : 'Unknown error'}`]);
    } finally {
      setIsRunningCode(false);
    }
  };

  const handleShareCodeToChat = () => {
    handleSendMessage(`นี่คือโค้ดล่าสุดจาก Sandbox ของผมครับ:\n\`\`\`python\n${editorCode}\n\`\`\`\nช่วยตรวจดูและให้คำแนะนำหน่อยได้ไหมครับ?`);
  };

  const activePretestQuestion = pretest?.questions[pretestQuestionIndex] ?? null;
  const pretestProgress = pretest
    ? Math.round((Object.keys(pretestAnswers).length / pretest.questions.length) * 100)
    : 0;
  const pretestEncouragement = pretestProgress >= 80
    ? 'ใกล้เสร็จแล้ว อีกนิดเดียวค่ะ!'
    : pretestProgress >= 50
      ? 'มาเกินครึ่งแล้ว ทำต่อได้ดีมากค่ะ!'
      : 'ค่อย ๆ ทำทีละข้อ คุณทำได้ค่ะ!';

  return (
    <div
      className="flex-1 flex flex-col px-3 sm:px-5 py-2 w-full h-full min-h-0 overflow-hidden transition-all duration-200"
    >
      <h1 className="sr-only">ห้องเรียน Socratic AI - {currentSession ? (currentSession.thaiTitle || currentSession.title) : 'Python Workspace'}</h1>
      {/* UNIFIED TOP CONTROL BAR: Clean History Toggle, Topic Info on left, Single Consistent Tool Tabs on right */}
      <div className="flex items-center justify-between pb-1.5 shrink-0 gap-2">
        {/* Left: History Drawer Toggle + Module Badge & Title */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setIsHistoryOpen(!isHistoryOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition cursor-pointer shadow-2xs shrink-0 ${
              isHistoryOpen
                ? 'bg-[#37352F] text-white dark:bg-white dark:text-black border-[#37352F] dark:border-white'
                : 'bg-white dark:bg-[#202020] border-[#E9E9E7] dark:border-[#2E2E2E] text-[#37352F] dark:text-[#E6E6E6] hover:bg-[#F7F6F3] dark:hover:bg-[#282828]'
            }`}
            title={isHistoryOpen ? 'ปิดแถบเรื่องที่เคยเรียน' : 'ดูเรื่องที่เคยเรียน (Ctrl+H)'}
          >
            <span className="material-symbols-outlined text-[15px] text-emerald-600 dark:text-emerald-400">
              {isHistoryOpen ? 'left_panel_close' : 'school'}
            </span>
            <span className="hidden sm:inline">เรื่องที่เคยเรียน</span>
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-mono font-bold">
              {learnedTopics.filter((t) => t.status === 'completed').length}/{learnedTopics.length || 7}
            </span>
          </button>

          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#202020] rounded-lg border border-[#E9E9E7] dark:border-[#2E2E2E] shadow-2xs truncate">
            <span className="material-symbols-outlined text-[15px] text-emerald-600 dark:text-emerald-400 shrink-0">school</span>
            <span className="text-xs font-semibold text-[#37352F] dark:text-white truncate">
              {currentSession ? currentSession.moduleLabel : 'Module 3: Iteration Lab'}
            </span>
            <span className="hidden md:inline text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
              Python
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E9E9E7] dark:border-[#2E2E2E] bg-white dark:bg-[#202020] hover:bg-[#F7F6F3] dark:hover:bg-[#282828] text-xs font-semibold text-neutral-600 dark:text-neutral-300 transition cursor-pointer shadow-2xs shrink-0"
          title={isFullscreen ? 'ออกจากโหมดเต็มจอ' : 'เปิดโหมดเต็มจอ'}
        >
          <span className="material-symbols-outlined text-[15px]">{isFullscreen ? 'fullscreen_exit' : 'fullscreen'}</span>
          <span className="hidden sm:inline">{isFullscreen ? 'ออกจากเต็มจอ' : 'เต็มจอ'}</span>
        </button>
      </div>

      {/* SOCRATIC WORKSPACE (resizable side-by-side split when opened, 100% full width when closed) */}
      {activeWorkflow && currentSession && (!activeWorkflow.confirmed_topic_id || canLearn) && (
        <section aria-label="สถานะหัวข้อ" className="mb-2 shrink-0 rounded-lg border p-3 text-sm">
          {!activeWorkflow.confirmed_topic_id ? <>
            <p>สวัสดีค่ะ สนใจเรียน <strong>{currentSession.moduleLabel}</strong> ไหมคะ? พิมพ์ถามหรือเลือกหัวข้ออื่นได้ก่อนยืนยันค่ะ</p>
            <div className="mt-2 flex gap-3">
              <button type="button" className="font-semibold underline" disabled={confirmingTopic} onClick={() => void confirmTopic()}>ยืนยันหัวข้อ</button>
              <button type="button" className="underline" onClick={() => onNavigate('topics')}>เปลี่ยนหัวข้อ</button>
            </div>
          </> : <div className="flex flex-wrap items-center gap-3">
            <p>ทำแบบทดสอบแล้ว · พร้อมเรียนกับ AI</p>
            <button type="button" disabled={isPretestLoading} className="font-semibold underline" onClick={() => void startPretest()}>
              ดูผลแบบทดสอบ
            </button>
            {canLearn && <button type="button" className="font-semibold underline" disabled={isSendingMessage || preparingLesson}
              onClick={() => void startGuidedLesson()}>{preparingLesson ? 'กำลังเตรียมบทเรียน…' : 'เริ่มหรือเรียนต่อกับ AI'}</button>}
          </div>}
        </section>
      )}
      {currentSession?.workspaceId && (
        <div role="group" aria-label="เครื่องมือสำหรับหัวข้อในแชต" className="mb-2 flex shrink-0 flex-wrap gap-2">
          {([['lessons', 'description', 'สรุปทฤษฎี'], ['files', 'terminal', 'โค้ด']] as const).map(([kind, icon, label]) => (
            <button key={kind} type="button" disabled={kind === 'lessons' && !canLearn} aria-expanded={chatTool === kind} aria-controls="chat-workspace-resources"
              onClick={() => {
                const next = chatTool === kind ? null : kind;
                setChatTool(next);
                if (!isPretestOpen) setActiveDrawer(next === 'files' ? 'editor' : null);
              }}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 aria-expanded:border-emerald-600 aria-expanded:bg-emerald-50 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:aria-expanded:bg-emerald-950"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">{icon}</span>
              {label}
            </button>
          ))}
        </div>
      )}
      {chatTool && currentSession?.workspaceId && (
        <div id="chat-workspace-resources" className="mb-2 max-h-[35vh] shrink-0 overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-700">
          {chatTool === 'lessons' && lessonTheory && <div className="p-3 text-sm">{formatMarkdown(lessonTheory)}</div>}
          <WorkspaceResources key={`${currentSession.workspaceId}:${chatTool}`}
            kind={chatTool} workspaceId={currentSession.workspaceId} code={editorCode}
            onOpenFile={(content) => { setEditorCode(content); setActiveDrawer('editor'); }}
          />
        </div>
      )}
      <div
        ref={workspaceRef}
        style={{
          ['--split-pct' as any]: `${splitPercent}%`,
        }}
        className={`flex-1 flex flex-col md:flex-row gap-2 md:gap-0 overflow-hidden min-h-0 ${
          isDragging ? 'select-none cursor-col-resize' : ''
        }`}
      >
          {/* LEFT PANEL: Socratic Chat Companion (resizable width when drawer opened) */}
          <div
            className={`bg-white dark:bg-[#202020] rounded-2xl shadow-xs border border-[#E9E9E7] dark:border-[#2E2E2E] h-full flex flex-col overflow-hidden relative ${
              isDragging ? 'select-none transition-none' : 'transition-[width] duration-150'
            } ${activeDrawer ? 'w-full md:w-[calc(var(--split-pct)-6px)] md:shrink-0' : 'w-full'}`}
          >
            {/* Header Bar: Aligned symmetrically with tool drawer headers (h-12) */}
            <div className="h-12 px-3.5 border-b border-[#E9E9E7] dark:border-[#2E2E2E] flex items-center justify-between shrink-0 bg-white dark:bg-[#202020]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#37352F] dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-xs shadow-2xs shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" viewBox="0 0 24 24">
                    <rect height="12" rx="2" width="16" x="4" y="8" />
                    <path d="M12 4v4m-3-4h6m-3 8v2m-3 0h6" />
                    <circle cx="9" cy="13" r="1" />
                    <circle cx="15" cy="13" r="1" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-bold text-xs text-[#37352F] dark:text-white tracking-tight uppercase truncate">
                      AI ผู้ช่วยสอน (Socratic Tutor)
                    </h2>
                    <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#F7F6F3] dark:bg-[#2B2B2B] text-neutral-700 dark:text-neutral-300 border border-[#E9E9E7] dark:border-[#2E2E2E] shrink-0">
                      {currentSession ? currentSession.moduleLabel : 'Module 3'}
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-500 dark:text-neutral-400 font-medium truncate max-w-xs sm:max-w-md">
                    {currentSession ? (currentSession.thaiTitle || currentSession.title) : 'การวนลูปเข้าถึงข้อมูลใน List'}
                  </p>
                </div>
              </div>

              {/* Status and Active Mode Pill */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  พร้อมตอบ
                </span>
              </div>
            </div>

            {/* Chat Conversation Stream */}
            <div ref={chatFeedRef} className="flex-1 overflow-y-auto p-4 space-y-4 text-xs md:text-sm">
              {(sessionError || chatError) && (
                <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  <div>{sessionError || chatError}</div>
                  {retryMessage && (
                    <button type="button" onClick={() => handleSendMessage(retryMessage)} className="mt-1 font-semibold underline underline-offset-2">
                      ลองส่งอีกครั้ง
                    </button>
                  )}
                </div>
              )}
              {chatMessages.map((msg) => {
                const isUser = msg.sender === 'user';
                return isUser ? (
                  <div key={msg.id} className="flex items-start justify-end gap-3">
                    <div className="max-w-[85%] md:max-w-[78%] flex flex-col items-end">
                      <div className="bg-[#EFEFED] dark:bg-[#2B2B2B] text-[#37352F] dark:text-[#E6E6E6] border border-[#E3E2DE] dark:border-[#383838] font-medium rounded-2xl rounded-tr-xs px-4 py-3 leading-relaxed shadow-2xs">
                        {formatMarkdown(msg.text)}
                      </div>
                      <span className="text-[10px] text-neutral-500 dark:text-neutral-400 mr-1.5 mt-1 block font-medium">
                        คุณ • {msg.timestamp}
                      </span>
                    </div>
                    <div className="w-7 h-7 rounded-full bg-[#E8E7E3] dark:bg-[#333333] border border-[#DDDCD7] dark:border-[#444444] text-[#37352F] dark:text-[#E6E6E6] flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
                      U
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
                      AI
                    </div>
                    <div className="max-w-[90%] md:max-w-[85%] space-y-2">
                      <div className="bg-white dark:bg-[#202020] text-[#37352F] dark:text-[#E6E6E6] rounded-2xl rounded-tl-xs px-4 py-3 leading-relaxed border border-[#E9E9E7] dark:border-[#2E2E2E] shadow-2xs">
                        <div className="leading-relaxed">
                          {formatMarkdown(msg.text)}
                        </div>

                        {msg.codeSnippet && (
                          <div className="pt-1">
                            <CodeHighlight code={msg.codeSnippet} filename="snippet.py" />
                          </div>
                        )}

                        {/* Interactive Action Trigger Cards within Chat Bubble */}
                        {msg.actionCards?.some((card) => (card.type === 'quiz' && activeWorkflow?.confirmed_topic_id) || card.type === 'sandbox') && (
                          <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-neutral-200 dark:border-[#27272a]">
                            {msg.actionCards.filter((card) => (card.type === 'quiz' && activeWorkflow?.confirmed_topic_id) || card.type === 'sandbox').map((card, cIdx) => (
                              <button
                                key={cIdx}
                                onClick={() => {
                                  if (card.type === 'quiz') {
                                    void startPretest();
                                    return;
                                  }
                                  setActiveDrawer('editor');
                                }}
                                className="group flex items-center gap-2.5 px-3 py-2 bg-white dark:bg-[#121316] hover:bg-neutral-100 dark:hover:bg-[#1f2228] border border-neutral-200 dark:border-[#27272a] hover:border-neutral-900 dark:hover:border-white rounded-xl transition text-left shadow-2xs cursor-pointer"
                              >
                                <span className="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-[#18181b] border border-neutral-200 dark:border-[#27272a] flex items-center justify-center text-neutral-900 dark:text-white group-hover:bg-neutral-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-black transition">
                                  <span className="material-symbols-outlined text-[16px]">{card.icon}</span>
                                </span>
                                <div className="flex flex-col pr-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-xs text-neutral-900 dark:text-white group-hover:underline">
                                      {card.title}
                                    </span>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white transition">
                                      {card.actionLabel} →
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
                                    {card.subtitle}
                                  </span>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-neutral-500 dark:text-neutral-400 ml-1.5 block font-medium">
                        Tutor AI • {msg.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })}
              {showPretestInvite && currentSession && (
                <div aria-live="polite" className="flex items-start gap-3 motion-safe:animate-[pretest-invite-enter_220ms_ease-out]">
                  <div className="w-7 h-7 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[16px]">quiz</span>
                  </div>
                  <div className="rounded-2xl rounded-tl-xs border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-3">
                    <p className="text-sm font-semibold">พร้อมประเมินพื้นฐานเรื่อง {currentSession.title} ไหมคะ?</p>
                    <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">แบบทดสอบช่วยให้ AI เลือกจุดเริ่มต้นที่เหมาะกับคุณค่ะ</p>
                    <button type="button" onClick={startPretest} disabled={isPretestLoading}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50">
                      <span className="material-symbols-outlined text-[15px]">play_arrow</span>
                      {activeWorkflow?.status === 'PRETEST_IN_PROGRESS' ? 'ทำ Pre-Test ต่อ' : 'เริ่ม Pre-Test · 10 ข้อ'}
                    </button>
                  </div>
                </div>
              )}
              {isSendingMessage && (
                <div role="status" className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="material-symbols-outlined animate-spin text-base">progress_activity</span>
                  <span>Generating response…</span>
                </div>
              )}
            </div>

            {/* Bottom Socratic Input & Helpers Container */}
            <div className="px-3 py-2 border-t border-[#E9E9E7] dark:border-[#2E2E2E] bg-[#FBFBFA] dark:bg-[#191919] shrink-0 space-y-1.5">
              {/* Quick Socratic Question Prompts */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => handleSendMessage('ช่วยแนะนำคำใบ้ทีละสเต็ปสำหรับการวนลูปในลิสต์นี้หน่อยครับ')}
                  className="flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-[#37352F] dark:text-[#D4D4D4] bg-[#F7F6F3] dark:bg-[#252525] hover:bg-[#EFEFED] dark:hover:bg-[#2E2E2E] border border-[#E9E9E7] dark:border-[#2E2E2E] px-2.5 py-0.5 rounded-md whitespace-nowrap transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[13px] text-amber-500">lightbulb</span>
                  <span>ขอคำใบ้ทีละสเต็ป</span>
                </button>

                <button
                  onClick={() => handleSendMessage('ช่วยอธิบายความต่างระหว่าง for..in กับ while loop ใน Python ให้หน่อยครับ')}
                  className="flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-[#37352F] dark:text-[#D4D4D4] bg-[#F7F6F3] dark:bg-[#252525] hover:bg-[#EFEFED] dark:hover:bg-[#2E2E2E] border border-[#E9E9E7] dark:border-[#2E2E2E] px-2.5 py-0.5 rounded-md whitespace-nowrap transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[13px] text-blue-500">help</span>
                  <span>For vs While ต่างกันอย่างไร?</span>
                </button>

                <button
                  onClick={() => handleSendMessage('มีวิธีป้องกัน IndexError ตอนเข้าถึงข้อมูลในลูปอย่างไรบ้างครับ?')}
                  className="flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-[#37352F] dark:text-[#D4D4D4] bg-[#F7F6F3] dark:bg-[#252525] hover:bg-[#EFEFED] dark:hover:bg-[#2E2E2E] border border-[#E9E9E7] dark:border-[#2E2E2E] px-2.5 py-0.5 rounded-md whitespace-nowrap transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[13px] text-rose-500">bug_report</span>
                  <span>วิธีป้องกัน IndexError</span>
                </button>

                <button
                  onClick={() => handleSendMessage('ช่วยยกตัวอย่างเปรียบเทียบในชีวิตจริงเพื่อให้เข้าใจการวนลูป (Iteration) ง่ายขึ้นหน่อยครับ')}
                  className="flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-[#37352F] dark:text-[#D4D4D4] bg-[#F7F6F3] dark:bg-[#252525] hover:bg-[#EFEFED] dark:hover:bg-[#2E2E2E] border border-[#E9E9E7] dark:border-[#2E2E2E] px-2.5 py-0.5 rounded-md whitespace-nowrap transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[13px] text-emerald-500">psychology</span>
                  <span>ยกตัวอย่างในชีวิตจริง</span>
                </button>
              </div>

              {/* Message Input Bar */}
              <div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="relative flex items-center"
                >
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    disabled={isSendingMessage}
                    placeholder="ถามคำถาม, วางโค้ด หรือขอคำใบ้จาก AI..."
                    className="w-full text-xs sm:text-sm rounded-lg border border-[#E9E9E7] dark:border-[#2E2E2E] bg-white dark:bg-[#202020] text-[#37352F] dark:text-[#E6E6E6] pl-3.5 pr-10 py-1.5 sm:py-2 focus:border-[#37352F] dark:focus:border-[#888] focus:outline-none transition shadow-2xs placeholder:text-[#9B9A97]"
                  />
                  <button
                    type="submit"
                    disabled={isSendingMessage || !inputMessage.trim()}
                    title="ส่งข้อความ"
                    className="absolute right-1 w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-[#37352F] dark:bg-[#E6E6E6] text-white dark:text-[#191919] flex items-center justify-center hover:bg-[#2F2E2A] dark:hover:bg-white active:scale-95 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M22 2L11 13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* INTERACTIVE RESIZER DIVIDER (Between Left Chat Panel & Active Tool Drawer) */}
          {activeDrawer && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-valuenow={splitPercent}
              aria-valuemin={22}
              aria-valuemax={78}
              onMouseDown={() => setIsDragging(true)}
              onTouchStart={() => setIsDragging(true)}
              onDoubleClick={() => setSplitPercent(50)}
              title="ลากเพื่อปรับขนาดความกว้างซ้าย-ขวา (ดับเบิลคลิกเพื่อรีเซ็ต 50:50)"
              className="hidden md:flex flex-col items-center justify-center shrink-0 w-3 -mx-0.5 select-none cursor-col-resize group relative z-20 touch-none py-2"
            >
              {/* Divider track line */}
              <div
                className={`w-1 rounded-full h-full transition-colors duration-150 ${
                  isDragging
                    ? 'bg-emerald-500 w-1.5 shadow-xs'
                    : 'bg-neutral-200 dark:bg-[#27272a] group-hover:bg-neutral-400 dark:group-hover:bg-neutral-500'
                }`}
              />

              {/* Center handle grip knob */}
              <div
                className={`absolute top-1/2 -translate-y-1/2 flex items-center justify-center w-5 h-9 rounded-full border shadow-2xs transition-all pointer-events-none ${
                  isDragging
                    ? 'bg-emerald-500 border-emerald-400 text-white scale-110 shadow-md ring-2 ring-emerald-500/25'
                    : 'bg-white dark:bg-[#18181b] border-neutral-300 dark:border-[#27272a] text-neutral-400 group-hover:text-neutral-800 dark:group-hover:text-white group-hover:border-neutral-400 dark:group-hover:border-neutral-600'
                }`}
              >
                <span className="material-symbols-outlined text-[13px]">drag_indicator</span>
              </div>
            </div>
          )}

          {/* RIGHT SIDE DRAWER 1: Theory & Notes (Splits side-by-side with chat) */}
          <aside
            className={`${
              activeDrawer === 'theory' ? 'w-full md:flex-1 md:min-w-0 flex flex-col' : 'hidden'
            } h-full relative bg-white dark:bg-[#191919] rounded-2xl border border-[#E9E9E7] dark:border-[#2E2E2E] shadow-xs overflow-hidden shrink-0 ${
              isDragging ? 'select-none transition-none' : 'transition-all duration-150'
            }`}
          >
            {isPretestOpen && (
              <div className="absolute inset-0 z-20 flex flex-col bg-white dark:bg-[#191919]">
                <div className="h-12 px-3.5 border-b border-[#E9E9E7] dark:border-[#2E2E2E] flex items-center justify-between shrink-0">
                  <div>
                    <h3 className="font-bold text-sm">แบบทดสอบก่อนเรียน: {currentSession?.title}</h3>
                    <p className="text-[10px] text-neutral-500">ตอบทีละข้อ ระบบจะแจ้งผลก่อนข้อต่อไป</p>
                  </div>
                  <button type="button" onClick={() => { setIsPretestOpen(false); setActiveDrawer(null); }} className="px-2 py-1 text-xs rounded-md border">✕ ปิด</button>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                  {isPretestLoading && !pretest && <div role="status" className="py-12 text-center text-sm">กำลังสร้างแบบทดสอบจากหัวข้อที่เลือก…</div>}
                  {pretestError && (
                    <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300">
                      <p>{pretestError}</p>
                      {!pretest && <button type="button" onClick={regeneratePretest} disabled={isPretestLoading} className="mt-2 rounded-lg border px-3 py-1.5 font-semibold">ลองสร้างใหม่</button>}
                    </div>
                  )}
                  {pretest && !pretestResult && (
                    <div className="mb-4 space-y-2">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-bold text-amber-700 dark:text-amber-400">ข้อ {pretestQuestionIndex + 1} จาก {pretest.questions.length}</span>
                        <span className="text-neutral-500 dark:text-neutral-400">{pretestEncouragement}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700" role="progressbar" aria-valuenow={pretestProgress} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full bg-amber-500 transition-all duration-300" style={{ width: `${pretestProgress}%` }} />
                      </div>
                    </div>
                  )}
                  {!pretestResult && activePretestQuestion && (
                    <fieldset disabled={isPretestLoading} className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-4">
                      <legend className="px-1 text-sm font-semibold">{activePretestQuestion.prompt}</legend>
                      <div className="mt-3 grid gap-2">
                        {activePretestQuestion.options.map((option) => <label key={option.key} className={`flex gap-2 rounded-lg border border-neutral-200 dark:border-neutral-700 p-2 text-sm cursor-pointer ${option.key === 'E' ? 'bg-neutral-100 dark:bg-neutral-800' : ''}`}><input type="radio" name={`drawer-${activePretestQuestion.id}`} checked={(pretestAnswers[activePretestQuestion.id] === 'unsure' ? 'E' : pretestAnswers[activePretestQuestion.id]) === option.key} onChange={() => setPretestAnswers((answers) => ({ ...answers, [activePretestQuestion.id]: option.key }))} /><span><strong>{option.key}.</strong> {option.text}</span></label>)}
                      </div>
                      {pretestAnswers[activePretestQuestion.id] && <button type="button" className="mt-2 text-xs underline" onClick={() => {
                        setPretestAnswers((answers) => {
                          const updated = { ...answers };
                          delete updated[activePretestQuestion.id];
                          return updated;
                        });
                      }}>ล้างคำตอบข้อนี้</button>}
                    </fieldset>
                  )}
                  {pretestResult?.counts && <p className="my-3 text-sm">ถูก {pretestResult.counts.correct} · ผิด {pretestResult.counts.incorrect} · ไม่แน่ใจ {pretestResult.counts.unsure} · เว้นว่าง {pretestResult.counts.unanswered}</p>}
                  {pretestResult?.uncertain_concepts?.length ? <p className="mb-3 text-sm">หัวข้อที่ยังไม่แน่ใจ: {pretestResult.uncertain_concepts.join(', ')}</p> : null}
                  {pretestResult?.recommended_start?.length ? <p className="mb-3 text-sm">แนวคิดที่แนะนำให้เริ่มทบทวน: {pretestResult.recommended_start.join(', ')}</p> : null}
                  {pretestResult?.by_bloom_level && <ul aria-label="ผลตามระดับ Bloom" className="my-3 text-sm">
                    {Object.entries(pretestResult.by_bloom_level).map(([level, counts]) => (
                      <li key={level}>ระดับ {level} · ถูก {counts.correct} จาก {Object.values(counts).reduce((total, count) => total + count, 0)} ข้อ</li>
                    ))}
                  </ul>}
                  {pretestResult && <div className="space-y-3"><h4 className="text-xl font-bold">คะแนน {pretestResult.score}/{pretestResult.total}</h4><p className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 p-3 text-sm"><strong>จุดแข็ง:</strong> {pretestResult.strengths.join(', ') || 'กำลังเริ่มต้น'}</p><p className="rounded-lg bg-amber-50 dark:bg-amber-950/40 p-3 text-sm"><strong>ควรเสริม:</strong> {pretestResult.knowledge_gaps.join(', ') || 'ไม่พบช่องว่างสำคัญ'}</p></div>}
                  {pretestResult?.details.map((detail, index) => (
                    <div key={detail.question_id} className="mt-3 rounded-lg border p-3 text-sm">
                      <strong>ข้อ {index + 1} · {detail.selected_option === 'unsure' ? 'E. ไม่แน่ใจ' : detail.selected_option ?? 'เว้นว่าง'} · เฉลย {detail.correct_option}</strong>
                      <p>{detail.explanation}</p>
                    </div>
                  ))}
                </div>
                <div className="p-3 border-t border-neutral-200 dark:border-neutral-700 flex flex-wrap justify-end gap-3 text-sm">
                  {pretestResult ? <button type="button" onClick={advancePretest}>ปิดแบบทดสอบ</button> : pretest && <>
                    <button type="button" disabled={isPretestLoading || pretestQuestionIndex === 0} className="disabled:opacity-40" onClick={() => setPretestQuestionIndex((index) => index - 1)}>ข้อก่อนหน้า</button>
                    {pretestQuestionIndex < pretest.questions.length - 1
                      ? <button type="button" disabled={isPretestLoading} onClick={() => setPretestQuestionIndex((index) => index + 1)}>ข้อต่อไป</button>
                      : <button type="button" disabled={isPretestLoading} className="rounded-lg bg-neutral-900 dark:bg-white px-4 py-2 font-bold text-white dark:text-black disabled:opacity-40" onClick={submitPretestAnswer}>{isPretestLoading ? 'กำลังตรวจ…' : 'ส่งแบบทดสอบ'}</button>}
                  </>}
                </div>
              </div>
            )}
            {/* Header: Theory Title and Close Button */}
            <div className="h-12 px-3.5 border-b border-[#E9E9E7] dark:border-[#2E2E2E] flex items-center justify-between bg-white dark:bg-[#191919] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs shadow-2xs">
                  <span className="material-symbols-outlined text-[16px]">menu_book</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-xs sm:text-sm text-[#37352F] dark:text-[#E6E6E6] tracking-tight">
                      เนื้อหาทฤษฎีและแนวคิดหลัก
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#F7F6F3] dark:bg-[#252525] text-[#37352F] dark:text-[#D4D4D4] border border-[#E9E9E7] dark:border-[#2E2E2E]">
                      {currentSession?.title ?? 'Python'}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#787774] dark:text-[#9B9A97]">
                    ปรับเนื้อหาจากผลแบบทดสอบก่อนเรียนของคุณ
                  </p>
                </div>
              </div>

              <button
                onClick={() => setActiveDrawer(null)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E9E9E7] dark:border-[#2E2E2E] bg-[#F7F6F3] dark:bg-[#252525] hover:bg-[#EFEFED] dark:hover:bg-[#2E2E2E] text-xs font-medium text-[#37352F] dark:text-[#E6E6E6] transition cursor-pointer"
                title="ปิดหน้าต่างและขยายแชทเต็มจอ"
              >
                <span>✕ ปิด</span>
              </button>
            </div>

            {lessonTheory && (
              <div className="flex-1 p-5 overflow-y-auto text-neutral-800 dark:text-neutral-200 leading-relaxed text-sm whitespace-pre-wrap">
                {formatMarkdown(lessonTheory)}
              </div>
            )}
            <div className={`${lessonTheory ? 'hidden' : 'flex-1'} p-5 overflow-y-auto space-y-5 text-neutral-800 dark:text-neutral-200 leading-relaxed text-xs md:text-sm`}>
              <div className="space-y-1.5">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-100 dark:bg-[#18181b] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-[#27272a]">
                  หัวข้อ 3.2
                </span>
                <h2 className="text-lg font-extrabold text-neutral-900 dark:text-white tracking-tight">
                  การวนลูปอ่านค่าใน Python Lists
                </h2>
                <p className="text-neutral-600 dark:text-neutral-400 text-xs leading-relaxed">
                  ในภาษา Python ลูป <code className="bg-neutral-100 dark:bg-[#18181b] border border-neutral-200 dark:border-[#27272a] font-mono px-1 rounded text-neutral-900 dark:text-white text-xs">for</code> เป็นวิธีแบบ declarative ที่ช่วยให้อ่านสมาชิกแต่ละตัวใน iterable ได้โดยตรง โดยไม่ต้องสร้างตัวแปรนับ index เหมือนในภาษาตระกูล C
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-neutral-900 dark:text-white">โครงสร้างไวยากรณ์หลัก (Syntax Overview)</h4>
                <CodeHighlight
                  code={`for variable_name in sequence:\n    # indented block executed for each item\n    do_something(variable_name)`}
                  filename="syntax_template.py"
                  showLineNumbers
                />
              </div>

              <div className="space-y-2.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-neutral-900 dark:text-white">ข้อควรจำที่สำคัญ:</h4>
                <ul className="space-y-2 list-disc pl-5 text-neutral-700 dark:text-neutral-300 text-xs">
                  <li><strong>ไม่ต้องใช้ตัวนับ Index:</strong> Python จะกำหนดค่าสมาชิกปัจจุบันให้ตัวแปรในลูปโดยอัตโนมัติในแต่ละรอบ</li>
                  <li><strong>อ่านง่ายและปลอดภัยกว่า:</strong> ลดข้อผิดพลาด off-by-one ที่พบบ่อยเมื่อเขียน <code className="font-mono text-xs bg-neutral-100 dark:bg-[#18181b] border border-neutral-200 dark:border-[#27272a] px-1">for i in range(len(list))</code></li>
                  <li><strong>ขอบเขตตัวแปร (Scope):</strong> ตัวแปรที่ใช้ในลูปจะยังคงมีค่าเท่ากับสมาชิกตัวสุดท้ายหลังจากลูปทำงานเสร็จสิ้น</li>
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-1">
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm">info</span>
                  Pro-Tip: เมื่อจำเป็นต้องใช้เลข Index
                </div>
                <p className="text-xs">
                  หากต้องการทั้งเลข index และค่าของข้อมูล ให้ใช้ <code className="font-mono font-semibold bg-white dark:bg-[#121316] border border-amber-300 dark:border-amber-700/60 px-1 rounded">enumerate(my_list)</code> แทนการบวกเพิ่มค่าตัวแปรนับเอง
                </p>
              </div>
            </div>

          </aside>

          {/* RIGHT SIDE DRAWER 2: Code Sandbox */}
          <aside
            className={`${
              activeDrawer === 'editor' ? 'w-full md:flex-1 md:min-w-0 flex flex-col' : 'hidden'
            } h-full bg-white dark:bg-[#191919] rounded-2xl border border-[#E9E9E7] dark:border-[#2E2E2E] shadow-xs overflow-hidden shrink-0 ${
              isDragging ? 'select-none transition-none' : 'transition-all duration-150'
            }`}
          >
            {/* Header: Title, Python badge, font controls & Close */}
            <div className="h-12 px-3.5 border-b border-[#E9E9E7] dark:border-[#2E2E2E] flex items-center justify-between bg-white dark:bg-[#191919] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shadow-2xs">
                  <span className="material-symbols-outlined text-[16px]">terminal</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-xs sm:text-sm text-[#37352F] dark:text-[#E6E6E6] tracking-tight">
                      Python 3.12 Sandbox
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.2 rounded">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      main.py
                    </span>
                  </div>
                  <p className="text-[10px] text-[#787774] dark:text-[#9B9A97]">
                    REPL และตัวรันโค้ด Python แบบแยกส่วน
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Font Size Pill */}
                <div className="flex items-center bg-[#F7F6F3] dark:bg-[#252525] border border-[#E9E9E7] dark:border-[#2E2E2E] rounded-md px-1.5 py-0.5 text-[#37352F] dark:text-[#D4D4D4] shadow-2xs">
                  <button
                    onClick={() => setEditorSize(s => Math.max(10, s - 1))}
                    title="ลดขนาดตัวอักษร"
                    className="w-4 h-4 rounded hover:bg-[#EFEFED] dark:hover:bg-[#2E2E2E] flex items-center justify-center text-[10px] font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-1 text-[11px] font-mono font-bold text-[#37352F] dark:text-[#E6E6E6]">
                    {editorSize}px
                  </span>
                  <button
                    onClick={() => setEditorSize(s => Math.min(18, s + 1))}
                    title="เพิ่มขนาดตัวอักษร"
                    className="w-4 h-4 rounded hover:bg-[#EFEFED] dark:hover:bg-[#2E2E2E] flex items-center justify-center text-[10px] font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  onClick={() => setActiveDrawer(null)}
                  title="ปิดหน้าต่างและขยายแชทเต็มจอ"
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E9E9E7] dark:border-[#2E2E2E] bg-[#F7F6F3] dark:bg-[#252525] hover:bg-[#EFEFED] dark:hover:bg-[#2E2E2E] text-xs font-medium text-[#37352F] dark:text-[#E6E6E6] transition cursor-pointer"
                >
                  <span>✕ ปิด</span>
                </button>
              </div>
            </div>

            {/* Body: Editor + Terminal */}
            <div className="flex-1 flex flex-col overflow-hidden p-2 gap-2 bg-neutral-100 dark:bg-[#09090b] min-h-0">
              {/* Code Editor Container */}
              <div className="rounded-xl border border-neutral-200 dark:border-[#27272a] bg-white dark:bg-[#0d0e12] flex flex-col flex-1 overflow-hidden shadow-2xs min-h-[160px]">
                <div className="bg-neutral-50 dark:bg-[#121316] px-3 py-1.5 border-b border-neutral-200 dark:border-[#27272a] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-white dark:bg-[#18181b] px-2 py-0.5 rounded-full border border-neutral-200 dark:border-[#27272a] text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="font-mono">main.py</span>
                    </div>
                    <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-medium">11px font</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium font-mono flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Auto-saved
                    </span>
                    <button
                      onClick={() => handleEditorCodeChange(defaultPythonCode)}
                      className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white transition flex items-center gap-1 cursor-pointer"
                      title="รีเซ็ตโค้ดเริ่มต้น"
                    >
                      <span className="material-symbols-outlined text-[14px]">replay</span>
                      <span>รีเซ็ต</span>
                    </button>
                  </div>
                </div>

                {/* Unified Code Editor with 11px font */}
                <div className="flex-1 overflow-hidden bg-white dark:bg-[#0d0e12] flex flex-col min-h-0">
                  <UnifiedCodeEditor
                    value={editorCode}
                    onChange={handleEditorCodeChange}
                    fontSize={editorSize}
                    showLineNumbers
                  />
                </div>
              </div>

              {/* Terminal Output Container */}
              <div className="rounded-xl border border-neutral-800 dark:border-[#27272a] shadow-2xs overflow-hidden h-40 sm:h-44 shrink-0 flex flex-col font-mono text-[11px] bg-[#09090b]">
                {/* Terminal Header */}
                <div className="bg-[#121316] px-3 py-1.5 border-b border-[#27272a] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block ring-2 ring-emerald-500/20" />
                    <span className="font-extrabold text-[11px] text-white uppercase tracking-wider">
                      TERMINAL OUTPUT
                    </span>
                    {executionDurationMs !== null && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-2 py-0.5 rounded-full">
                        <span>{executionDurationMs} ms</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-neutral-400 font-medium bg-[#18181b] px-2 py-0.5 rounded-full border border-[#27272a]">
                      bash (python3 main.py)
                    </span>
                  </div>
                </div>

                {/* Terminal Output Content */}
                <div className="p-2.5 space-y-1 flex-1 overflow-y-auto bg-[#09090b] text-neutral-200 text-[11px] font-mono leading-tight">
                  <div className="flex items-center justify-between text-emerald-400 font-semibold text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-rose-500">-&gt;</span>
                      <span>python3 main.py</span>
                    </div>
                    {executedAt && (
                      <span className="text-[10px] text-neutral-400 font-normal">
                        {executedAt}
                      </span>
                    )}
                  </div>
                  <div className="pl-3 space-y-0.5 text-[11px] leading-tight">
                    {terminalOutput.map((line, lIdx) => (
                      <div key={lIdx} className="text-neutral-200">{line}</div>
                    ))}
                  </div>

                  {executionDurationMs !== null && (
                    <div className="mt-1.5 pt-1.5 border-t border-[#27272a] flex items-center justify-between text-[10px] text-neutral-400 font-mono">
                      <div className="inline-flex items-center gap-1 text-neutral-200">
                        <span className="material-symbols-outlined text-[13px] text-emerald-400">check_circle</span>
                        <span>ประมวลผลใน <strong className="text-white font-bold">{executionDurationMs} ms</strong></span>
                      </div>
                      <span className="text-[10px] text-neutral-400">
                        exit {lastExitCode ?? 0}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Action Bar */}
            <div className="px-3.5 py-2 bg-white dark:bg-[#121316] border-t border-neutral-200 dark:border-[#27272a] flex items-center justify-between shrink-0 shadow-2xs">
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                <span>พร้อมรันโค้ด</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleShareCodeToChat}
                  className="px-3 py-1.5 rounded-full border border-neutral-200 dark:border-[#27272a] bg-neutral-100 dark:bg-[#18181b] hover:bg-neutral-200 dark:hover:bg-[#202227] text-neutral-800 dark:text-neutral-200 text-xs font-semibold transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  title="ส่งโค้ด Python ล่าสุดให้ AI ช่วยตรวจสอบ"
                >
                  <span className="material-symbols-outlined text-[14px]">send</span>
                  <span>ส่งโค้ดให้ AI ตรวจ</span>
                </button>

                <button
                  disabled={isRunningCode}
                  onClick={handleRunCode}
                  className="px-4 py-1.5 rounded-full bg-neutral-900 dark:bg-white hover:bg-black dark:hover:bg-neutral-200 active:scale-95 text-white dark:text-black text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {isRunningCode ? 'progress_activity' : 'play_arrow'}
                  </span>
                  <span>{isRunningCode ? 'กำลังรัน...' : 'รันโค้ด'}</span>
                </button>
              </div>
            </div>
          </aside>

        </div>

      {/* Collapsible Left History Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        sessions={sessions.filter((session) => session.workspaceId === currentSession?.workspaceId)}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewSession={handleNewSession}
        onDeleteSession={handleDeleteSession}
        learnedTopics={learnedTopics}
        onSelectTopic={handleSelectTopic}
      />
    </div>
  );
};

