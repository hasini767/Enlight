import React from 'react';
import { Trophy } from 'lucide-react';
import type { GroupId, StudentGroup } from '../../shared/types.ts';

export interface GroupStyle {
  shortName: string;
  barHex: string;
  barHexMuted: string;
  textClass: string;
  borderClass: string;
  softBgClass: string;
  crestBgClass: string;
  ringClass: string;
}

export const GROUP_STYLES: Record<StudentGroup['accent'], GroupStyle> = {
  indigo: {
    shortName: 'Vanguard',
    barHex: '#6366F1',
    barHexMuted: '#6366F199',
    textClass: 'text-indigo-600 dark:text-indigo-300',
    borderClass: 'border-indigo-400/40 dark:border-indigo-400/35',
    softBgClass: 'bg-indigo-500/10 dark:bg-indigo-500/12',
    crestBgClass: 'from-indigo-600/90 to-slate-900',
    ringClass: 'ring-indigo-400/40',
  },
  amber: {
    shortName: 'Dominion',
    barHex: '#F59E0B',
    barHexMuted: '#F59E0B99',
    textClass: 'text-amber-600 dark:text-amber-300',
    borderClass: 'border-amber-400/45 dark:border-amber-400/35',
    softBgClass: 'bg-amber-500/10 dark:bg-amber-500/12',
    crestBgClass: 'from-amber-500/90 to-orange-950',
    ringClass: 'ring-amber-400/40',
  },
  cyan: {
    shortName: 'Syndicate',
    barHex: '#06B6D4',
    barHexMuted: '#06B6D499',
    textClass: 'text-cyan-600 dark:text-cyan-300',
    borderClass: 'border-cyan-400/45 dark:border-cyan-400/35',
    softBgClass: 'bg-cyan-500/10 dark:bg-cyan-500/12',
    crestBgClass: 'from-cyan-500/90 to-slate-950',
    ringClass: 'ring-cyan-400/40',
  },
  violet: {
    shortName: 'Legion',
    barHex: '#A855F7',
    barHexMuted: '#A855F799',
    textClass: 'text-violet-600 dark:text-violet-300',
    borderClass: 'border-violet-400/45 dark:border-violet-400/35',
    softBgClass: 'bg-violet-500/10 dark:bg-violet-500/12',
    crestBgClass: 'from-violet-600/90 to-slate-950',
    ringClass: 'ring-violet-400/40',
  },
  mint: {
    shortName: 'Valkyrie',
    barHex: '#10B981',
    barHexMuted: '#10B98199',
    textClass: 'text-emerald-600 dark:text-emerald-300',
    borderClass: 'border-emerald-400/45 dark:border-emerald-400/35',
    softBgClass: 'bg-emerald-500/10 dark:bg-emerald-500/12',
    crestBgClass: 'from-emerald-500/90 to-slate-950',
    ringClass: 'ring-emerald-400/40',
  },
};

export function getGroupAccentById(groupId: GroupId): StudentGroup['accent'] {
  switch (groupId) {
    case 'obsidian_vanguard':
      return 'indigo';
    case 'solar_dominion':
      return 'amber';
    case 'apex_syndicate':
      return 'cyan';
    case 'cipher_legion':
      return 'violet';
    case 'valkyrie_order':
      return 'mint';
  }
}

interface GroupEmblemProps {
  groupId: GroupId;
  accent?: StudentGroup['accent'];
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showTrophy?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-6 h-6 rounded-lg', svg: 'w-3.5 h-3.5', trophy: 'w-3 h-3 -top-1 -right-1 p-0.5' },
  sm: { box: 'w-8 h-8 rounded-xl', svg: 'w-4 h-4', trophy: 'w-3.5 h-3.5 -top-1 -right-1 p-0.5' },
  md: { box: 'w-11 h-11 rounded-2xl', svg: 'w-6 h-6', trophy: 'w-4 h-4 -top-1.5 -right-1.5 p-0.5' },
  lg: { box: 'w-14 h-14 rounded-2xl', svg: 'w-7 h-7', trophy: 'w-5 h-5 -top-1.5 -right-1.5 p-1' },
};

const GroupMarkSvg: React.FC<{ groupId: GroupId; className?: string }> = ({ groupId, className }) => {
  switch (groupId) {
    case 'obsidian_vanguard':
      // Angular obsidian shield with vertical blade slit
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2.5L20 6v6.2c0 4.5-3.4 8.2-8 9.3-4.6-1.1-8-4.8-8-9.3V6l8-3.5z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 6.5v10.5M8.5 9.5L12 12l3.5-2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'solar_dominion':
      // Radiant solar crown crest
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'apex_syndicate':
      // Twin-chevron peak / ascent spire
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 17l8-11 8 11" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7.5 19L12 12.6 16.5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="4.2" r="1.1" fill="currentColor" />
        </svg>
      );
    case 'cipher_legion':
      // Hexagonal node lattice
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2.8l7.5 4.3v9.8L12 21.2l-7.5-4.3V7.1L12 2.8z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 7.5l3.9 2.25v4.5L12 16.5l-3.9-2.25v-4.5L12 7.5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'valkyrie_order':
      // Swept dual-wing emblem
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3 8.5c3.5 0 6.5 1.8 9 5.3 2.5-3.5 5.5-5.3 9-5.3-1.4 4.1-4.1 6.7-7.2 7.6L12 20l-1.8-3.9C7.1 15.2 4.4 12.6 3 8.5z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 5.5l1.6 3.2L12 11l-1.6-2.3L12 5.5z" fill="currentColor" />
        </svg>
      );
  }
};

export const GroupEmblem: React.FC<GroupEmblemProps> = ({
  groupId,
  accent,
  size = 'md',
  showTrophy = false,
  className = '',
}) => {
  const resolvedAccent = accent ?? getGroupAccentById(groupId);
  const style = GROUP_STYLES[resolvedAccent];
  const dims = SIZE_MAP[size];

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      <span
        className={`${dims.box} bg-gradient-to-br ${style.crestBgClass} border ${style.borderClass} text-white flex items-center justify-center shadow-sm`}
      >
        <GroupMarkSvg groupId={groupId} className={dims.svg} />
      </span>
      {showTrophy && (
        <span
          title="Quarter Cup Trophy holder"
          className={`absolute ${dims.trophy} rounded-full bg-amber-400 text-slate-950 flex items-center justify-center ring-2 ring-white dark:ring-[#060A16] shadow`}
        >
          <Trophy className="w-full h-full" />
        </span>
      )}
    </span>
  );
};
