import React, { useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { RandomFact } from '../../shared/types.ts';

interface FactCardProps {
  facts: RandomFact[];
  onLearnMore?: (lessonId: string) => void;
  compact?: boolean;
}

export const FactCard: React.FC<FactCardProps> = ({ facts, onLearnMore, compact = false }) => {
  const [index, setIndex] = useState(0);

  if (!facts || facts.length === 0) return null;
  const fact = facts[index % facts.length];

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % facts.length);
  };

  return (
    <div
      className={`glass-panel glass-panel-hover rounded-3xl ${
        compact ? 'p-6' : 'p-7 md:p-8'
      } flex flex-col justify-between gap-5 h-full`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
          <span className="text-indigo-600 dark:text-cyan-300 font-semibold">{fact.category}</span>
          <span aria-hidden="true">·</span>
          <span>{fact.dateLabel}</span>
          {fact.isContemporary && (
            <>
              <span aria-hidden="true">·</span>
              <span>Contemporary note</span>
            </>
          )}
        </div>

        <h3 className={`font-display font-bold text-slate-900 dark:text-white ${compact ? 'text-xl' : 'text-2xl'}`}>
          {fact.title}
        </h3>

        <p className="text-sm md:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
          {fact.text}
        </p>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Source: {fact.source}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200/70 dark:border-white/[0.08]">
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md py-1"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Show another fact
        </button>

        {fact.learnMoreLessonId && onLearnMore && (
          <button
            type="button"
            onClick={() => onLearnMore(fact.learnMoreLessonId!)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-cyan-300 hover:opacity-80 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md py-1"
          >
            Learn more
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};
