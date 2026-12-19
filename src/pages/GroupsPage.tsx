import React, { useMemo, useState } from 'react';
import { Crown, Lock, ShieldCheck, Trophy, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../lib/context.tsx';
import { GROUP_STYLES, GroupEmblem } from '../components/GroupEmblem.tsx';

export const GroupsPage: React.FC = () => {
  const { profile, quarterCup, theme, navigate } = useApp();
  const [metric, setMetric] = useState<'quarterXp' | 'allTimeXp'>('quarterXp');

  const sortedGroups = useMemo(() => {
    if (!quarterCup) return [];
    return [...quarterCup.groups].sort((a, b) => b[metric] - a[metric]);
  }, [quarterCup, metric]);

  if (!quarterCup) {
    return (
      <div className="glass-panel rounded-3xl p-8 text-center space-y-2">
        <Trophy className="w-8 h-8 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Loading Quarter Cup standings...
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Fetching aggregate group totals across all five balanced houses.
        </p>
      </div>
    );
  }

  const championGroup = quarterCup.groups.find((g) => g.id === quarterCup.previousChampionGroupId);
  const leadingGroup = quarterCup.groups.find((g) => g.id === quarterCup.leadingGroupId);
  const myGroup = profile ? quarterCup.groups.find((g) => g.id === profile.groupId) : undefined;
  const quarterRanked = [...quarterCup.groups].sort((a, b) => b.quarterXp - a.quarterXp);
  const myQuarterRank = myGroup ? quarterRanked.findIndex((g) => g.id === myGroup.id) + 1 : null;
  const leaderXp = sortedGroups[0]?.[metric] ?? 1;
  const gapToLead =
    myGroup && leadingGroup ? Math.max(0, leadingGroup.quarterXp - myGroup.quarterXp) : 0;
  const userIsReigningChamp = profile?.groupId === quarterCup.previousChampionGroupId;
  const userIsLeading = profile?.groupId === quarterCup.leadingGroupId;

  const chartData = sortedGroups.map((g) => ({
    id: g.id,
    name: GROUP_STYLES[g.accent].shortName,
    fullName: g.name,
    xp: g[metric],
    accent: g.accent,
    isMine: g.id === profile?.groupId,
  }));

  const minChartVal = Math.max(0, Math.floor((Math.min(...chartData.map((d) => d.xp)) * 0.92) / 100) * 100);

  return (
    <div className="space-y-8">
      {/* Arena Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-amber-600 dark:text-amber-300 tracking-wide uppercase">
            {quarterCup.quarterLabel} · Collective competition
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight luminous-text mt-1">
            Quarter Cup Standings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Every XP you earn powers your balanced group automatically. Only your personal XP and aggregate group totals are visible—never other students&apos; data.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto p-1 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white/70 dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={() => setMetric('quarterXp')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              metric === 'quarterXp'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            This quarter
          </button>
          <button
            type="button"
            onClick={() => setMetric('allTimeXp')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              metric === 'allTimeXp'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All-time
          </button>
        </div>
      </div>

      {/* Trophy Banner + Private Contribution Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* My Group Private Card */}
        {profile && myGroup && (
          <div
            className={`lg:col-span-7 glass-panel glass-panel-hover rounded-3xl p-6 flex flex-col justify-between gap-5 border ${GROUP_STYLES[myGroup.accent].borderClass}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <GroupEmblem
                  groupId={myGroup.id}
                  accent={myGroup.accent}
                  size="lg"
                  showTrophy={userIsReigningChamp || userIsLeading}
                />
                <div>
                  <div className={`text-xs font-mono uppercase tracking-wide ${GROUP_STYLES[myGroup.accent].textClass}`}>
                    Your balanced group · #{myQuarterRank} of 5
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                    {myGroup.name}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 italic">
                    &ldquo;{myGroup.motto}&rdquo;
                  </p>
                </div>
              </div>

              {(userIsReigningChamp || userIsLeading) && (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>{userIsReigningChamp ? 'Reigning Cup Holder' : 'Leading Quarter Cup'}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/70 dark:border-white/[0.08]">
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Your private XP</div>
                <div className="font-display text-xl md:text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {profile.xp.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Only you see this</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Your group share</div>
                <div className={`font-display text-xl md:text-2xl font-bold tabular-nums mt-0.5 ${GROUP_STYLES[myGroup.accent].textClass}`}>
                  +{profile.groupContributedXp.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">XP contributed</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Gap to lead</div>
                <div className="font-display text-xl md:text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {gapToLead === 0 ? 'Leading' : `${gapToLead.toLocaleString()} XP`}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {myGroup.memberCount} members
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Reigning Quarter Cup Champion Card */}
        {championGroup && (
          <div className="lg:col-span-5 glass-panel glass-panel-hover rounded-3xl p-6 flex flex-col justify-between gap-4 border border-amber-400/35">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-600 dark:text-amber-300 uppercase tracking-wide">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Reigning Quarter Cup</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {championGroup.name}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Every member wears the Quarter Cup trophy in their header and Achievements until quarter close.
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center shrink-0 shadow">
                <Trophy className="w-6 h-6" />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 dark:border-white/[0.08] text-xs">
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                Current pace leader: <strong className="text-slate-900 dark:text-white">{leadingGroup?.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => navigate('achievements')}
                className="font-semibold text-amber-600 dark:text-amber-300 hover:underline cursor-pointer whitespace-nowrap"
              >
                View trophy
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Group Overlap Bar Chart */}
      <div className="glass-panel rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Group XP overlap ({metric === 'quarterXp' ? quarterCup.quarterLabel : 'All-time cumulative'})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compare how close all five balanced groups stand—your group is highlighted with a crisp frame.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Balanced rosters
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 14, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={theme === 'dark' ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: theme === 'dark' ? '#CBD5E1' : '#334155', fontSize: 12, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[minChartVal, 'auto']}
                tick={{ fill: theme === 'dark' ? '#94A3B8' : '#475569', fontSize: 12 }}
                tickFormatter={(v: number) => `${(v / 1000).toFixed(1)}k`}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                formatter={(value: unknown) => [`${Number(value).toLocaleString()} XP`, metric === 'quarterXp' ? 'Quarter XP' : 'All-time XP']}
                labelFormatter={(_label, payload) => {
                  const row = payload?.[0]?.payload as { fullName?: string; isMine?: boolean } | undefined;
                  if (!row?.fullName) return '';
                  return row.isMine ? `${row.fullName} (Your group)` : row.fullName;
                }}
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#0B1224' : '#FFFFFF',
                  borderColor: theme === 'dark' ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="xp" radius={[10, 10, 0, 0]} maxBarSize={68}>
                {chartData.map((entry) => {
                  const st = GROUP_STYLES[entry.accent];
                  return (
                    <Cell
                      key={entry.id}
                      fill={entry.isMine ? st.barHex : st.barHexMuted}
                      stroke={entry.isMine ? (theme === 'dark' ? '#F8FAFC' : '#0F172A') : 'none'}
                      strokeWidth={entry.isMine ? 2 : 0}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Aggregate Standings Table */}
      <div className="glass-panel rounded-3xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            All 5 group standings
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Zero individual student names or scores shown
          </span>
        </div>

        <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
          {sortedGroups.map((group, idx) => {
            const st = GROUP_STYLES[group.accent];
            const isMine = group.id === profile?.groupId;
            const isChamp = group.id === quarterCup.previousChampionGroupId;
            const isLeader = group.id === quarterCup.leadingGroupId;
            const barPercent = Math.round((group[metric] / Math.max(1, leaderXp)) * 100);

            return (
              <div
                key={group.id}
                className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-4 transition-colors ${
                  isMine ? st.softBgClass : 'hover:bg-slate-50/70 dark:hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <span className="font-mono text-sm font-bold tabular-nums w-6 text-slate-500 dark:text-slate-400 shrink-0">
                    #{idx + 1}
                  </span>
                  <GroupEmblem
                    groupId={group.id}
                    accent={group.accent}
                    size="md"
                    showTrophy={isChamp}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-display font-bold text-base text-slate-900 dark:text-white">
                        {group.name}
                      </span>
                      {isMine && (
                        <span className={`text-xs font-semibold ${st.textClass}`}>· Your group</span>
                      )}
                      {isChamp && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-300">
                          <Trophy className="w-3.5 h-3.5" />
                          Reigning champ
                        </span>
                      )}
                      {!isChamp && isLeader && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-300">
                          <Crown className="w-3.5 h-3.5" />
                          Leading now
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {group.motto} · {group.memberCount} students · {group.trophiesWon}{' '}
                      {group.trophiesWon === 1 ? 'Cup' : 'Cups'}
                    </p>
                    <div className="h-1.5 w-full max-w-sm rounded-full bg-slate-200/80 dark:bg-white/[0.08] overflow-hidden mt-2">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${barPercent}%`, backgroundColor: st.barHex }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6 sm:text-right shrink-0 pl-10 sm:pl-0">
                  <div>
                    <div className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                      {group[metric].toLocaleString()} XP
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {metric === 'quarterXp'
                        ? `All-time: ${group.allTimeXp.toLocaleString()}`
                        : `Quarter: ${group.quarterXp.toLocaleString()}`}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Privacy Guarantee */}
      <div className="glass-panel rounded-2xl p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <span>Balanced &amp; private by design</span>
            <Lock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {quarterCup.privacyNote} Students are placed randomly into whichever group has the fewest members so all five teams stay equally sized with zero personal-data bias.
          </p>
        </div>
      </div>
    </div>
  );
};
