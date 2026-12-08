import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#FBFBFA] dark:bg-[#191919] border-t border-[#E9E9E7] dark:border-[#2E2E2E] py-5 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between text-center gap-2">
        <p className="text-xs text-neutral-400 dark:text-neutral-500 font-medium font-mono">
          PyTutor Agent · สภาพแวดล้อมการเรียนรู้ Python 3.12 แบบ Adaptive
        </p>
        <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
          สถาปัตยกรรม Frontend พร้อมเชื่อมต่อ REST และ WebSocket Backend
        </p>
      </div>
    </footer>
  );
};
