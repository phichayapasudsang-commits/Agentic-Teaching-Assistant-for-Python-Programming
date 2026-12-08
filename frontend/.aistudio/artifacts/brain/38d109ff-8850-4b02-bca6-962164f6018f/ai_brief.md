# PyTutor Agent — Comprehensive AI & Technical Brief
> **Document Version:** 1.0.0  
> **Target Audience:** AI Development Agents, Software Architects, Full-Stack Engineers  
> **Status:** Production-Ready Specification  

---

## 1. Executive Summary & Vision

**PyTutor Agent** is an interactive, browser-based Python learning platform designed around the **Socratic Method**. Instead of providing passive video lectures or spoon-feeding answers, PyTutor guides learners through guided inquiry, critical thinking questions, interactive code execution, and checkpoint assessments.

### Core Philosophy
1. **Socratic Inquiry Over Answers:** The AI tutor never dumps the final solution. It asks leading questions, analyzes student mental models, and nudges them toward discovering the answer themselves.
2. **Context-Aware Side-by-Side Learning:** The user must be able to read theory, write Python code, or take quizzes simultaneously while chatting with the AI without UI elements overlapping or obscuring context.
3. **High-Density, Clutter-Free UI:** Clean, distraction-free typography with standard 11px code editor sizing and zero-redundancy navigation.

---

## 2. System Architecture & Tech Stack

```
┌─────────────────────────────────────────────────────────────┐
│                       React 18 / 19 SPA                     │
│               Vite + TypeScript + Tailwind CSS               │
├──────────────────────────────┬──────────────────────────────┤
│       UI Views & Layout      │     Services & Utilities     │
│  - Header (Theme/Nav/User)   │  - api.ts (Local & Mock REPL)│
│  - HomeView (Curriculum)     │  - pythonRunner.ts (Exec)    │
│  - LearningView (Split Lab)  │  - quizScorer.ts (Eval)      │
│  - UnifiedCodeEditor (REPL)  │  - codeHighlighter.tsx       │
│  - AccountView (Profile/XP)  │  - formatMarkdown.tsx        │
└──────────────────────────────┴──────────────────────────────┘
```

- **Framework:** React SPA with TypeScript (strict mode enabled).
- **Styling:** Tailwind CSS with dark-mode class strategy (`class="dark"` on `<html>`).
- **Icons:** Google Material Symbols Outlined (`material-symbols-outlined`).
- **Data Persistence:** Modular mock API with `localStorage` fallback (`pytutor_*` keys) for offline resilience and instantaneous state synchronization.
- **Client Routing:** Hash-based SPA routing (`#home`, `#learning`, `#topics`, `#account`, `#login`) syncing smoothly with browser history.

---

## 3. Key UX & UI Design Specifications (Strict Rules)

### Rule 1: Dynamic 50/50 Side-by-Side Split & Ergonomic Width
- **Default State (No Tool Selected):** The Socratic Chat panel takes **100% full width of an ergonomic centered container** (`max-w-4xl` ~896px) to maintain optimal reading line length (60-80 chars) and prevent chat inputs and messages from stretching excessively on ultra-wide screens.
- **Split State (When Sandbox, Theory, or Quiz is active):**
  - The container dynamically expands to `max-w-[1480px]`.
  - Left Panel (Socratic Chat): **Strictly 50% width** (`lg:w-1/2` ~730px).
  - Right Panel (Active Workspace Tool): **Strictly 50% width** (`lg:w-1/2` ~730px).
  - **Zero Overlay/Drawer Occlusion:** The right tool must **never** slide over or cover the chat. Users must be able to converse with the AI while typing in the editor or reading notes.
  - A quick **"Full Chat"** button and `Esc` keyboard shortcut collapse the split view back to `max-w-4xl` centered chat immediately.

### Rule 2: Single Source of Truth for Tool Controls
- Workspace tools are toggled exclusively from the **Top Control Bar**:
  - `[ 💻 Sandbox ]` — In-browser Python REPL editor and stdout console.
  - `[ 📖 Theory ]` — Deep-dive concept notes and memory diagrams.
  - `[ ✍️ Quiz ]` — Interactive checkpoint multiple-choice challenge.
- **No Duplicate Header Tabs:** Drawers must not render a second duplicate set of tool tabs inside their own headers.

### Rule 3: No Redundancy Between Pretest and Quiz
- Standalone pretest mode is eliminated to prevent user confusion.
- The top-left header displays a clean, non-clickable module indicator: **`Module 3: Iteration Lab` [Python]**.
- All knowledge checks and evaluations take place inside the right-hand **Quiz Tool**.

### Rule 4: Consistent Typography & Font Sizing
- Code editor textarea and terminal output are strictly styled at **11px** (`text-[11px] font-mono leading-relaxed`).
- Prevents unnecessary horizontal/vertical scrolling while maintaining readability in 50% split view.

### Rule 5: Pure Dark & Light Mode Support
- Every component dynamically supports light mode and dark mode via Tailwind classes:
  - Backgrounds: `bg-white dark:bg-[#121316]` / `bg-neutral-50 dark:bg-[#18181b]`.
  - Borders: `border-neutral-200 dark:border-[#27272a]`.
  - Text: `text-neutral-900 dark:text-white` and `text-neutral-500 dark:text-neutral-400`.
- No lingering black/dark containers when light mode is activated.

### Rule 6: Collapsible Left History Drawer & Learned Topics Roadmap
- Accessible via the **`[ 🕒 ประวัติแชท ]`** toggle button on the left of the workspace top bar or shortcut **`Ctrl+H` / `Cmd+H`** (close with `Esc` or backdrop click).
- Dual-tab architecture designed specifically to show **what topics have been learned before and past conversation logs**:
  1. **Tab 1: ประวัติแชท (Chat Sessions):**
     - Grouped chronologically: *วันนี้ (Today)*, *เมื่อวานนี้ (Yesterday)*, *สัปดาห์นี้ (This Week)*, and *ก่อนหน้านี้ (Older)*.
     - Live keyword search across session titles, Thai subtitles, tags, and message previews.
     - Interactive switching between sessions, instant state restoration, and ability to start a new chat (`+ เริ่มบทสนทนาใหม่`).
  2. **Tab 2: เรื่องที่เคยเรียน (Learned Topics Roadmap):**
     - Overall curriculum completion scorecard (`2/7 หัวข้อเรียนจบแล้ว`, progress bar, and breakdown).
     - Filter chips: `ทั้งหมด`, `เรียนจบแล้ว`, and `กำลังเรียน`.
     - Detailed concept recap cards (e.g., Variables & Mutability, Conditionals & Pattern Matching, Loops & Iteration) with status badges (`ผ่านแล้ว 100%`, `กำลังเรียน 70%`), key concept tags, and "ทบทวนบทเรียนนี้" direct action buttons.

---


## 4. Component Breakdown & Functional Workflows

### 4.1 Header Component (`src/components/Header.tsx`)
- **Brand Logo & Title:** Direct shortcut to `#home`.
- **Primary Nav Tabs:** `[Home]` and `[Learning]`.
- **Streak Tracker:** Displays active daily streak count (e.g., `4d` fire icon).
- **Theme Toggle:** Toggles `light` vs `dark` theme by mutating `document.documentElement.classList`.
- **Notifications Dropdown:** Displays recent activity and system alerts with outside-click dismissal.
- **User Profile Menu:** Provides links to Profile, Learning Stats, Account Settings, and Logout.

### 4.2 Home Dashboard (`src/components/HomeView.tsx`)
- **Active Workspace Hero:** Highlights the user's current module (*Module 3: Iterating Over Lists & Socratic REPL*) with direct "Continue Lesson" call-to-action.
- **Recommended Curriculum Timeline:** Sequential 4-step roadmap (Syntax Basics → Data Structures → Iteration Lab → Functions & Scope).
- **Curriculum Card Filter:** Filterable topics catalogue with category tags (`core`, `data`, `algorithms`, etc.) and completion states.

### 4.3 Socratic Learning Lab (`src/components/LearningView.tsx`)
The centerpiece of the application:
1. **Top Control Bar:**
   - Left: Module badge indicator (`Module 3: Iteration Lab`).
   - Right: Single unified tool switcher (`Sandbox`, `Theory`, `Quiz`) and `Full Chat` toggle.
2. **Left Panel — Socratic Chat Companion:**
   - Displays dialogue feed formatted with markdown and syntax-highlighted code blocks.
   - Socratic Prompt Suggestions: Quick chips at the bottom of the chat (e.g., *"Why did we use end=' '?"*, *"How does range() work?"*, *"Can I iterate without an index?"*).
   - Action Cards: Contextual action cards emitted by the AI that allow launching the Sandbox or Quiz directly from the conversation.
3. **Right Panel — Multi-Mode Workspace:**
   - **Mode A: Code Sandbox (`UnifiedCodeEditor.tsx`)**
     - Python source editor with line numbers, reset code, copy, and syntax styling.
     - Interactive REPL execution with real execution timer (`durationMs`) and exit status code.
     - "Share Code to Chat" button to seamlessly send code to Socratic tutor for review.
   - **Mode B: Theory Notes**
     - Structured reference notes, iteration mechanics, syntax examples, and common pitfalls.
   - **Mode C: Checkpoint Quiz**
     - Multiple-choice questions with code snippets, instant feedback alerts, and conceptual explanations.

### 4.4 Account & Settings View (`src/components/AccountView.tsx`)
- User profile information and avatar customization.
- Learning statistics (Solved Katas, REPL Hours, Daily Streak, Mastery Level).
- Badge Showcase (Bronze, Silver, Gold, Platinum achievement tiers).
- Settings toggles: 2-Factor Authentication, Socratic Mode sensitivity, and Theme preference.

---

## 5. Data Models & TypeScript Interfaces

```typescript
// View Routing
export type AppView = 'home' | 'topics' | 'learning' | 'account' | 'login';

// Socratic Chat Messages
export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user' | 'system';
  senderName: string;
  text?: string;
  timestamp: string;
  codeSnippet?: string;
  actionCards?: {
    type: 'theory' | 'sandbox' | 'editor' | 'quiz' | 'overview';
    title: string;
    subtitle: string;
    icon: string;
    actionLabel: string;
  }[];
  quickPrompts?: string[];
}

// Checkpoint Assessment
export interface QuizQuestion {
  id: number;
  title: string;
  subtitle: string;
  category: string;
  points: number;
  codeSnippet?: string;
  codeFilename?: string;
  options: {
    key: 'A' | 'B' | 'C' | 'D';
    text: string;
    explanation?: string;
  }[];
  correctOption: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  selectedOption?: 'A' | 'B' | 'C' | 'D';
  isSubmitted?: boolean;
}

// User Profile & Preferences
export interface UserProfile {
  id: string;
  fullName: string;
  username: string;
  email: string;
  streakDays: number;
  levelTitle: string;
  solvedKatas: number;
  replHours: number;
  themePreference: 'auto' | 'light' | 'dark';
  editorFontSize: number; // Defaults to 11
  socraticModeEnabled: boolean;
}
```

---

## 6. AI Tutor Behavior Guidelines (Prompting Constitution)

When integrating an LLM (e.g. Gemini API) into the backend of PyTutor, adhere strictly to these prompt engineering guidelines:

1. **Never Give the Direct Answer First:**
   - When a student asks "How do I loop over a list?", do NOT reply with `for x in list: print(x)`.
   - Instead, ask: *"Think about what a list represents—a sequence of items. How would you tell Python to visit each item one by one?"*
2. **Diagnose Syntax Errors Socratically:**
   - If user code throws `IndentationError`, point out line numbers and ask: *"What does Python use instead of curly braces to know which lines belong inside the loop?"*
3. **Encourage Sandbox Experimentation:**
   - Conclude responses with a small experiment the student can run in the Sandbox panel.
4. **Adaptive Tone:**
   - Encouraging, concise, technically precise, and devoid of repetitive pleasantries.

---

## 7. Verification & Build Commands

- **Typecheck & Linting:** `npm run lint` (runs `tsc --noEmit`)
- **Production Build:** `npm run build`
- **Development Server:** `npm run dev` (Port 3000)
