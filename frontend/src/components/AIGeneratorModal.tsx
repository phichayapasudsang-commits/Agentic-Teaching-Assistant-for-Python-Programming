import React, { useState } from 'react';

interface AIGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchChallenge: (title: string, prompt: string, initialCode: string) => void;
}

export const AIGeneratorModal: React.FC<AIGeneratorModalProps> = ({
  isOpen,
  onClose,
  onLaunchChallenge,
}) => {
  const [topicPrompt, setTopicPrompt] = useState('Dictionary comprehensions with frequency counts');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicPrompt.trim()) return;

    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      onLaunchChallenge(
        `AI Challenge: ${topicPrompt}`,
        `Write a Python solution that applies ${topicPrompt.toLowerCase()} to process sequence data efficiently.`,
        `# AI Generated Challenge: ${topicPrompt}\n# Goal: Implement your solution below\n\nwords = ["apple", "banana", "apple", "cherry", "banana", "apple"]\n\n# Your code here:\n`
      );
      onClose();
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-neutral-200 flex flex-col gap-5">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
              <span className="material-symbols-outlined text-base">auto_awesome</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                Generate Custom Python Challenge
              </h3>
              <p className="text-xs text-neutral-400">Powered by PyTutor Socratic Engine</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-400 hover:text-black transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleGenerate} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-800 mb-1">
              What topic or concept do you want to practice?
            </label>
            <input
              type="text"
              required
              value={topicPrompt}
              onChange={e => setTopicPrompt(e.target.value)}
              placeholder="e.g., Matrix transpositions, Recursive generators, Custom context managers..."
              className="w-full bg-neutral-50 text-neutral-900 text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-neutral-200 focus:bg-white focus:border-black outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-800 mb-1.5">
              Target Difficulty
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Beginner', 'Intermediate', 'Advanced'] as const).map(lvl => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    difficulty === lvl
                      ? 'bg-black text-white border-black shadow-xs'
                      : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="px-5 py-2 rounded-full bg-black hover:bg-neutral-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition active:scale-95 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Generating Drill...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-sm">auto_awesome</span>
                  <span>Create Challenge</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
