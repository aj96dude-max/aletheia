import React from 'react';
import { VerdictType } from '@/types/aletheia';

interface VerdictBadgeProps {
  verdict: VerdictType;
  size?: 'sm' | 'md' | 'lg';
}

export const VerdictBadge: React.FC<VerdictBadgeProps> = ({ verdict, size = 'md' }) => {
  const styles: Record<VerdictType, string> = {
    FALSE: 'bg-[#FF003C]/15 text-[#FF003C] border-[#FF003C] shadow-[0_0_15px_rgba(255,0,60,0.5)]',
    TRUE: 'bg-[#00FF66]/15 text-[#00FF66] border-[#00FF66] shadow-[0_0_15px_rgba(0,255,102,0.5)]',
    MISLEADING: 'bg-[#FFB800]/15 text-[#FFB800] border-[#FFB800] shadow-[0_0_15px_rgba(255,184,0,0.5)]',
    UNVERIFIABLE: 'bg-slate-800/60 text-slate-300 border-slate-600 shadow-[0_0_10px_rgba(148,163,184,0.3)]',
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-[11px] font-mono font-bold tracking-widest border',
    md: 'px-3 py-1 text-xs font-mono font-bold tracking-widest border-2',
    lg: 'px-4 py-1.5 text-sm font-mono font-extrabold tracking-widest border-2',
  };

  return (
    <span className={`inline-flex items-center justify-center rounded-md uppercase ${styles[verdict]} ${sizeStyles[size]} transition-all duration-300`}>
      <span className="w-2 h-2 rounded-full mr-2 bg-current animate-ping" />
      {verdict}
    </span>
  );
};
