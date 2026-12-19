import React, { useState } from 'react';
import { ArrowDown, ArrowRight, CheckCircle2, ChevronRight, GitBranch, Sparkles } from 'lucide-react';
import type { LessonDiagram } from '../../shared/types.ts';

interface DiagramRendererProps {
  diagram: LessonDiagram;
  onInspectNode?: () => void;
}

export const DiagramRenderer: React.FC<DiagramRendererProps> = ({ diagram, onInspectNode }) => {
  const [selectedId, setSelectedId] = useState<string>(diagram.nodes[0]?.id ?? '');
  const selectedNode = diagram.nodes.find((n) => n.id === selectedId) ?? diagram.nodes[0];
  const selectedIndex = diagram.nodes.findIndex((n) => n.id === selectedNode?.id);
  const incomingEdge = diagram.edges.find((e) => e.to === selectedNode?.id);
  const outgoingEdge = diagram.edges.find((e) => e.from === selectedNode?.id);
  const prevNode = incomingEdge ? diagram.nodes.find((n) => n.id === incomingEdge.from) : undefined;
  const nextNode = outgoingEdge ? diagram.nodes.find((n) => n.id === outgoingEdge.to) : undefined;

  const handleSelect = (id: string) => {
    setSelectedId(id);
    onInspectNode?.();
  };

  if (diagram.type === 'comparison') {
    return (
      <div className="glass-panel rounded-3xl p-6 md:p-7 space-y-5 border border-blue-200/70 dark:border-white/[0.1]">
        <div>
          <p className="text-xs font-mono text-blue-700 dark:text-cyan-300 mb-1">Comparison cards</p>
          <h4 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{diagram.title}</h4>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{diagram.summary}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {diagram.nodes.map((node, idx) => {
            const active = node.id === selectedId;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => handleSelect(node.id)}
                className={`text-left rounded-2xl p-5 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  active
                    ? 'border-blue-500 bg-blue-50/90 dark:bg-cyan-400/[0.1] shadow-md shadow-blue-900/5'
                    : 'border-slate-200 dark:border-white/[0.08] bg-white/75 dark:bg-white/[0.03] hover:border-blue-400/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-cyan-300">
                    0{idx + 1}
                  </span>
                  {node.group && (
                    <span className="px-2 py-0.5 rounded-md bg-blue-100/80 dark:bg-blue-950/60 text-blue-800 dark:text-cyan-200 font-medium text-[11px]">
                      {node.group}
                    </span>
                  )}
                </div>
                <div className="font-display font-bold text-base text-slate-900 dark:text-white mb-2">
                  {node.label}
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{node.detail}</p>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (diagram.type === 'timeline') {
    return (
      <div className="glass-panel rounded-3xl p-6 md:p-7 space-y-6 border border-blue-200/70 dark:border-white/[0.1]">
        <div>
          <p className="text-xs font-mono text-blue-700 dark:text-cyan-300 mb-1">Interactive timeline</p>
          <h4 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{diagram.title}</h4>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{diagram.summary}</p>
        </div>

        <div className="relative flex flex-col md:flex-row gap-3 md:gap-2 md:items-stretch">
          {diagram.nodes.map((node, idx) => {
            const active = node.id === selectedId;
            return (
              <React.Fragment key={node.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(node.id)}
                  className={`flex-1 text-left rounded-2xl p-4 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'border-blue-500 bg-blue-50/90 dark:bg-cyan-400/[0.1] shadow-md shadow-blue-900/5'
                      : 'border-slate-200 dark:border-white/[0.08] bg-white/75 dark:bg-white/[0.03] hover:border-blue-400/50'
                  }`}
                >
                  <div className="text-xs font-mono tabular-nums font-bold text-blue-700 dark:text-cyan-300 mb-1.5">
                    {node.label}
                  </div>
                  <p className="text-xs md:text-sm leading-relaxed text-slate-700 dark:text-slate-300 line-clamp-3">
                    {node.detail}
                  </p>
                </button>
                {idx < diagram.nodes.length - 1 && (
                  <div className="hidden md:flex items-center text-blue-400 dark:text-cyan-400/60" aria-hidden="true">
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {selectedNode && (
          <div className="rounded-2xl bg-blue-50/70 dark:bg-white/[0.04] border border-blue-200/80 dark:border-white/[0.08] p-4 flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-cyan-300 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{selectedNode.label}</div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 mt-0.5">{selectedNode.detail}</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'mind_map') {
    const center = diagram.nodes[0];
    const branches = diagram.nodes.slice(1);
    const leftBranches = branches.filter((_, i) => i % 2 === 0);
    const rightBranches = branches.filter((_, i) => i % 2 === 1);

    const renderBranchCard = (node: LessonDiagram['nodes'][number], idx: number) => {
      const active = selectedId === node.id;
      const edge = diagram.edges.find((e) => e.to === node.id);
      const relation = edge?.label || node.group;
      return (
        <button
          key={node.id}
          type="button"
          onClick={() => handleSelect(node.id)}
          className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            active
              ? 'border-blue-500 bg-blue-50/95 dark:bg-cyan-400/[0.12] shadow-md shadow-blue-900/10'
              : 'border-blue-100 dark:border-white/[0.1] bg-white/85 dark:bg-white/[0.04] hover:border-blue-400/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-mono tabular-nums font-bold text-blue-700 dark:text-cyan-300">
              Branch 0{idx + 1}
            </span>
            {relation && (
              <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-blue-100/80 dark:bg-blue-950/60 text-blue-800 dark:text-cyan-200 truncate max-w-[140px]">
                {relation}
              </span>
            )}
          </div>
          <div className="font-display font-bold text-sm md:text-base text-slate-900 dark:text-white leading-snug">
            {node.label}
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-3">
            {node.detail}
          </p>
        </button>
      );
    };

    return (
      <div className="glass-panel rounded-3xl p-6 md:p-7 space-y-6 border border-blue-200/70 dark:border-white/[0.1]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-700 dark:text-cyan-300 mb-1">
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              Connected mind map
            </p>
            <h4 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{diagram.title}</h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{diagram.summary}</p>
          </div>
        </div>

        {/* Radial Hub-and-Spoke Layout with crisp SVG connector lines */}
        <div className="relative rounded-2xl bg-gradient-to-br from-sky-50/70 via-white/80 to-blue-50/70 dark:from-slate-900/50 dark:via-slate-900/30 dark:to-blue-950/30 border border-blue-100/90 dark:border-white/[0.08] p-4 md:p-6">
          <div className="hidden lg:block absolute inset-0 pointer-events-none" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
              {leftBranches.map((_, idx) => {
                const y = leftBranches.length === 1 ? 50 : 28 + idx * (44 / Math.max(1, leftBranches.length - 1));
                return (
                  <path
                    key={`l-${idx}`}
                    d={`M 50 50 C 40 50, 38 ${y}, 31 ${y}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.6"
                    strokeDasharray="2 1.5"
                    className="text-blue-400/70 dark:text-cyan-400/50"
                  />
                );
              })}
              {rightBranches.map((_, idx) => {
                const y = rightBranches.length === 1 ? 50 : 28 + idx * (44 / Math.max(1, rightBranches.length - 1));
                return (
                  <path
                    key={`r-${idx}`}
                    d={`M 50 50 C 60 50, 62 ${y}, 69 ${y}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.6"
                    strokeDasharray="2 1.5"
                    className="text-blue-400/70 dark:text-cyan-400/50"
                  />
                );
              })}
            </svg>
          </div>

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-4 space-y-3 order-2 lg:order-1">
              {leftBranches.map((node, i) => renderBranchCard(node, i * 2))}
            </div>

            <div className="lg:col-span-4 flex justify-center order-1 lg:order-2">
              {center && (
                <button
                  type="button"
                  onClick={() => handleSelect(center.id)}
                  className={`w-full rounded-2xl p-6 text-center border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shadow-lg ${
                    selectedId === center.id
                      ? 'btn-futuristic text-white border-transparent shadow-blue-900/20'
                      : 'border-blue-300 dark:border-cyan-400/35 bg-white dark:bg-[#111A2E] text-slate-900 dark:text-white shadow-blue-900/10'
                  }`}
                >
                  <div className={`inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider mb-1.5 ${selectedId === center.id ? 'text-sky-100' : 'text-blue-700 dark:text-cyan-300'}`}>
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    Central idea
                  </div>
                  <div className="font-display font-bold text-lg md:text-xl leading-tight">{center.label}</div>
                  <p className={`text-xs leading-relaxed mt-2 line-clamp-3 ${selectedId === center.id ? 'text-white/90' : 'text-slate-600 dark:text-slate-300'}`}>
                    {center.detail}
                  </p>
                </button>
              )}
            </div>

            <div className="lg:col-span-4 space-y-3 order-3">
              {rightBranches.map((node, i) => renderBranchCard(node, i * 2 + 1))}
            </div>
          </div>
        </div>

        {selectedNode && (
          <div className="rounded-2xl bg-blue-50/75 dark:bg-white/[0.04] border border-blue-200/80 dark:border-white/[0.08] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-mono text-blue-700 dark:text-cyan-300">
                {selectedNode.id === center?.id ? 'Core concept overview' : `How "${selectedNode.label}" connects`}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">{selectedNode.label}</div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{selectedNode.detail}</p>
            </div>
            <span className="text-xs font-mono text-blue-700 dark:text-cyan-300 shrink-0 tabular-nums">
              {selectedIndex + 1} / {diagram.nodes.length}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Flowchart / Concept Map — rich cards showing preview details inline + clear relationship connectors
  return (
    <div className="glass-panel rounded-3xl p-6 md:p-7 space-y-6 border border-blue-200/70 dark:border-white/[0.1]">
      <div>
        <p className="text-xs font-mono text-blue-700 dark:text-cyan-300 mb-1">
          {diagram.type === 'concept_map' ? 'Concept map' : 'Interactive process flowchart'}
        </p>
        <h4 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{diagram.title}</h4>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{diagram.summary}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-flow-col lg:auto-cols-fr lg:items-stretch">
        {diagram.nodes.map((node, idx) => {
          const active = node.id === selectedId;
          const edge = diagram.edges.find((e) => e.from === node.id);
          return (
            <React.Fragment key={node.id}>
              <button
                type="button"
                onClick={() => handleSelect(node.id)}
                className={`rounded-2xl p-4 border text-left transition-all cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  active
                    ? 'btn-futuristic text-white border-transparent shadow-lg shadow-blue-900/15'
                    : 'border-blue-100 dark:border-white/[0.1] bg-white/85 dark:bg-white/[0.04] text-slate-900 dark:text-white hover:border-blue-400/60'
                }`}
              >
                <div>
                  <div
                    className={`text-[11px] font-mono tabular-nums font-bold mb-1.5 ${
                      active ? 'text-sky-100' : 'text-blue-700 dark:text-cyan-300'
                    }`}
                  >
                    Step 0{idx + 1}
                  </div>
                  <div className="font-display font-bold text-sm md:text-base leading-snug">{node.label}</div>
                </div>
                <p
                  className={`text-xs leading-relaxed mt-2 line-clamp-3 ${
                    active ? 'text-white/90' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {node.detail}
                </p>
              </button>

              {idx < diagram.nodes.length - 1 && (
                <div className="flex lg:flex-col items-center justify-center gap-1 py-0.5 lg:px-0.5 shrink-0">
                  <ArrowDown className="w-4 h-4 text-blue-500 dark:text-cyan-400 lg:hidden shrink-0" aria-hidden="true" />
                  <ArrowRight className="w-4 h-4 text-blue-500 dark:text-cyan-400 hidden lg:block shrink-0" aria-hidden="true" />
                  {edge?.label && (
                    <span className="text-[10px] font-mono font-semibold text-blue-800 dark:text-cyan-200 bg-blue-100/90 dark:bg-blue-950/70 px-2 py-0.5 rounded-md text-center max-w-[110px] leading-tight">
                      {edge.label}
                    </span>
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {selectedNode && (
        <div className="rounded-2xl bg-blue-50/75 dark:bg-white/[0.04] border border-blue-200/80 dark:border-white/[0.08] p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 max-w-3xl">
              <div className="text-xs font-mono text-blue-700 dark:text-cyan-300">
                Step 0{selectedIndex + 1} explanation
              </div>
              <div className="text-base font-display font-bold text-slate-900 dark:text-white">
                {selectedNode.label}
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {selectedNode.detail}
              </p>
            </div>
            <span className="text-xs font-mono text-blue-700 dark:text-cyan-300 shrink-0 tabular-nums">
              {selectedIndex + 1} / {diagram.nodes.length}
            </span>
          </div>

          {(prevNode || nextNode) && (
            <div className="flex flex-wrap gap-3 pt-2 border-t border-blue-200/60 dark:border-white/[0.08] text-xs text-slate-600 dark:text-slate-300">
              {prevNode && (
                <span>
                  <strong className="text-slate-800 dark:text-slate-100">Follows:</strong> {prevNode.label}
                  {incomingEdge?.label ? ` (${incomingEdge.label})` : ''}
                </span>
              )}
              {nextNode && (
                <span>
                  <strong className="text-slate-800 dark:text-slate-100">Leads into:</strong> {nextNode.label}
                  {outgoingEdge?.label ? ` (${outgoingEdge.label})` : ''}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
