import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Video,
  Volume2,
  Zap,
} from 'lucide-react';
import type { LessonMedia } from '../../shared/types.ts';

interface AudioVideoPlayerProps {
  media: LessonMedia;
  speechRate?: number;
  captionsDefault?: boolean;
  shortFormAllowed?: boolean;
  onToggleShortFormSetting?: (allowed: boolean) => void;
  ageGroup: 'under_14' | '14_plus';
}

const ACCENT_GRADIENTS: Record<string, string> = {
  indigo: 'from-slate-900 via-blue-900 to-indigo-900',
  sky: 'from-slate-900 via-sky-900 to-cyan-900',
  mint: 'from-slate-900 via-emerald-900 to-teal-900',
  amber: 'from-slate-900 via-amber-900 to-orange-900',
  violet: 'from-slate-900 via-indigo-900 to-violet-900',
  coral: 'from-slate-900 via-rose-900 to-pink-900',
};

const ACCENT_CHIPS: Record<string, string> = {
  indigo: 'bg-indigo-400/20 text-indigo-100 border-indigo-300/30',
  sky: 'bg-sky-400/20 text-sky-100 border-sky-300/30',
  mint: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30',
  amber: 'bg-amber-400/20 text-amber-100 border-amber-300/30',
  violet: 'bg-violet-400/20 text-violet-100 border-violet-300/30',
  coral: 'bg-rose-400/20 text-rose-100 border-rose-300/30',
};

function parseKeyPoints(visualPrompt: string): string[] {
  if (!visualPrompt) return [];
  if (visualPrompt.includes('||')) {
    return visualPrompt
      .split('||')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 4);
  }
  return [];
}

export const AudioVideoPlayer: React.FC<AudioVideoPlayerProps> = ({
  media,
  speechRate = 1,
  captionsDefault = true,
  shortFormAllowed = true,
  onToggleShortFormSetting,
  ageGroup,
}) => {
  const [mode, setMode] = useState<'video' | 'audio' | 'short_form'>('video');
  const [sceneIdx, setSceneIdx] = useState(0);
  const [shortIdx, setShortIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(captionsDefault);
  const [volume, setVolume] = useState(0.9);
  const [rate, setRate] = useState(speechRate);
  const timerRef = useRef<number | null>(null);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || mode !== 'video') {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = window.setInterval(() => {
      setSceneIdx((prev) => {
        if (prev + 1 >= media.scenes.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 5500);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isPlaying, mode, media.scenes.length]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.volume = volume;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggleAudio = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      const text =
        mode === 'video'
          ? media.scenes[sceneIdx]?.narration ?? media.audioScript
          : mode === 'short_form'
            ? `${media.brainrotCards[shortIdx]?.hook ?? ''} ${media.brainrotCards[shortIdx]?.punchline ?? ''}`
            : media.audioScript;
      speakText(text);
    }
  };

  const activeScene = media.scenes[sceneIdx] ?? media.scenes[0];
  const activeShort = media.brainrotCards[shortIdx] ?? media.brainrotCards[0];
  const keyPoints = activeScene ? parseKeyPoints(activeScene.visualPrompt) : [];
  const nextSceneTitle = media.scenes[sceneIdx + 1]?.title;

  return (
    <div className="space-y-6">
      {/* Mode selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setMode('video');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'video'
                ? 'bg-white dark:bg-[#111A2E] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Video className="w-3.5 h-3.5" aria-hidden="true" />
            Guided slides
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              stopSpeech();
              setMode('audio');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'audio'
                ? 'bg-white dark:bg-[#111A2E] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
            Audio only
          </button>
          {shortFormAllowed && (
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                stopSpeech();
                setMode('short_form');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'short_form'
                  ? 'bg-white dark:bg-[#111A2E] text-blue-700 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              Quick-cut mode
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCaptionsOn((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            captionsOn
              ? 'border-blue-500 text-blue-700 dark:text-cyan-300 bg-blue-50/70 dark:bg-blue-950/40'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Subtitles className="w-3.5 h-3.5" aria-hidden="true" />
          Captions {captionsOn ? 'on' : 'off'}
        </button>
      </div>

      {/* Visual Teaching Slide / Storyboard View */}
      {mode === 'video' && activeScene && (
        <div className="glass-panel rounded-3xl overflow-hidden border border-blue-200/80 dark:border-white/[0.1]">
          <div
            className={`relative min-h-[340px] md:aspect-[16/8.6] bg-gradient-to-br ${
              ACCENT_GRADIENTS[activeScene.accent] ?? ACCENT_GRADIENTS.indigo
            } p-6 md:p-9 flex flex-col justify-between text-white overflow-hidden`}
          >
            {media.heroImage && (
              <>
                <img
                  src={media.heroImage}
                  alt={media.videoTitle}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                    sceneIdx === 0 ? 'opacity-28' : 'opacity-14'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/55" />
              </>
            )}

            {/* Slide Top Chrome */}
            <div className="relative flex items-center justify-between gap-4 text-xs text-white/80">
              <div className="flex items-center gap-2.5">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono font-semibold ${ACCENT_CHIPS[activeScene.accent] ?? ACCENT_CHIPS.indigo}`}>
                  <Layers className="w-3 h-3" aria-hidden="true" />
                  Slide {sceneIdx + 1} / {media.scenes.length}
                </span>
                <span className="font-mono tabular-nums text-white/70">{activeScene.timestamp}</span>
              </div>
              <span className="hidden sm:inline font-medium text-white/70 truncate max-w-[260px]">
                {media.videoTitle}
              </span>
            </div>

            {/* Slide Main Visual Teaching Area */}
            <div className={`relative my-auto py-5 grid grid-cols-1 ${keyPoints.length > 0 ? 'lg:grid-cols-12 gap-6 items-center' : ''}`}>
              <div className={`${keyPoints.length > 0 ? 'lg:col-span-7' : 'max-w-3xl'} space-y-3`}>
                <h4 className="font-display text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
                  {activeScene.title}
                </h4>
                <p className="text-sm md:text-base lg:text-lg text-white/90 leading-relaxed">
                  {activeScene.narration}
                </p>
              </div>

              {keyPoints.length > 0 && (
                <div className="lg:col-span-5 rounded-2xl bg-white/[0.09] backdrop-blur-md border border-white/20 p-5 space-y-3 shadow-xl">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-sky-200 font-semibold">
                    Visual takeaways
                  </div>
                  <ul className="space-y-2.5">
                    {keyPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-white/95 leading-snug">
                        <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  {nextSceneTitle && (
                    <div className="pt-2 border-t border-white/15 text-[11px] text-white/70 truncate">
                      Up next: <span className="text-white/90 font-medium">{nextSceneTitle}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Caption Strip */}
            {captionsOn && (
              <div className="relative flex items-center justify-between gap-4">
                <div className="bg-slate-950/75 backdrop-blur-sm border border-white/10 rounded-xl px-4 py-2 text-xs md:text-sm text-white/95 max-w-3xl">
                  {activeScene.caption}
                </div>
                <span className="hidden md:inline text-[11px] font-mono text-white/60 shrink-0">
                  {media.durationLabel}
                </span>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="p-4 md:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSceneIdx((i) => Math.max(0, i - 1))}
                  disabled={sceneIdx === 0}
                  aria-label="Previous slide"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) {
                      setIsPlaying(false);
                    } else {
                      if (sceneIdx === media.scenes.length - 1) setSceneIdx(0);
                      setIsPlaying(true);
                    }
                  }}
                  className="btn-futuristic inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? 'Pause' : 'Play lesson slides'}
                </button>
                <button
                  type="button"
                  onClick={() => setSceneIdx((i) => Math.min(media.scenes.length - 1, i + 1))}
                  disabled={sceneIdx === media.scenes.length - 1}
                  aria-label="Next slide"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleAudio}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                {isSpeaking ? 'Stop narration' : 'Read slide aloud'}
              </button>
            </div>

            {/* Seek rail */}
            <div className="flex gap-2">
              {media.scenes.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setSceneIdx(idx)}
                  className="flex-1 text-left group cursor-pointer focus-visible:outline-none min-w-0"
                >
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      idx <= sceneIdx ? 'bg-blue-600 dark:bg-cyan-400' : 'bg-slate-200 dark:bg-slate-700 group-hover:bg-slate-300'
                    }`}
                  />
                  <div
                    className={`text-[11px] mt-1.5 truncate ${
                      idx === sceneIdx
                        ? 'font-semibold text-blue-700 dark:text-cyan-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {scene.title}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Audio-Only Mode */}
      {mode === 'audio' && (
        <div className="glass-panel rounded-3xl p-6 space-y-5 border border-blue-200/80 dark:border-white/[0.1]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-cyan-300 mb-1">
                Audio narration · {media.durationLabel}
              </p>
              <h4 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                {media.videoTitle}
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleAudio}
                className="btn-futuristic inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {isSpeaking ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isSpeaking ? 'Pause audio' : 'Listen now'}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  speakText(media.audioScript);
                }}
                aria-label="Restart narration"
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-center justify-between gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Speed ({rate.toFixed(1)}×)</span>
              <input
                type="range"
                min="0.7"
                max="1.5"
                step="0.1"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-36 accent-blue-600"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Volume ({Math.round(volume * 100)}%)</span>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.1"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-36 accent-blue-600"
              />
            </label>
          </div>

          <div className="h-14 flex items-end justify-between gap-1.5 px-4 py-3 rounded-2xl bg-blue-50/60 dark:bg-white/[0.04] border border-blue-200/70 dark:border-white/[0.08]" aria-hidden="true">
            {[0.35, 0.72, 0.48, 0.96, 0.62, 0.84, 0.44, 1, 0.68, 0.54, 0.9, 0.4, 0.78, 0.58, 0.86, 0.42, 0.74, 0.5].map((h, i) => (
              <div
                key={i}
                className={`flex-1 rounded-full bg-gradient-to-t from-blue-600 to-cyan-400 transition-transform duration-300 ${
                  isSpeaking ? 'eq-bar' : 'opacity-40'
                }`}
                style={{
                  height: `${h * 100}%`,
                  animationDelay: `${i * 75}ms`,
                  transform: isSpeaking ? undefined : `scaleY(${Math.max(0.25, h * 0.5)})`,
                }}
              />
            ))}
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 bg-slate-50/80 dark:bg-white/[0.03] p-4 rounded-2xl border border-slate-200/70 dark:border-white/[0.08]">
            {media.audioScript}
          </p>
        </div>
      )}

      {/* Optional Short-Form Energetic Mode */}
      {mode === 'short_form' && shortFormAllowed && activeShort && (
        <div className="glass-panel rounded-3xl p-6 space-y-5 border border-blue-200/80 dark:border-white/[0.1]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Optional short-form recap · Fast, distraction-free review cards
              </p>
              <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                Quick-cut recap
              </h4>
            </div>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setMode('video');
              }}
              className="text-xs font-semibold text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer"
            >
              Switch back to slides
            </button>
          </div>

          <div
            className={`max-w-md mx-auto rounded-3xl bg-gradient-to-br ${
              ACCENT_GRADIENTS[activeShort.accent] ?? ACCENT_GRADIENTS.indigo
            } p-8 text-white min-h-[360px] flex flex-col justify-between shadow-xl border border-white/10`}
          >
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-white/75">
              <span>Card {shortIdx + 1} / {media.brainrotCards.length}</span>
              <span className="uppercase tracking-wider text-sky-200">Quick recap</span>
            </div>
            <div className="space-y-4 my-auto py-4">
              <p className="text-xs font-mono uppercase tracking-wider text-sky-300">
                {activeShort.hook}
              </p>
              <p className="font-display text-2xl font-bold leading-snug">{activeShort.punchline}</p>
            </div>
            {captionsOn && (
              <div className="bg-white/[0.1] border border-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 text-sm text-white/95 leading-snug">
                {activeShort.caption}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShortIdx((i) => Math.max(0, i - 1))}
              disabled={shortIdx === 0}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={handleToggleAudio}
              className="btn-futuristic inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              {isSpeaking ? 'Stop' : 'Narrate card'}
            </button>
            <button
              type="button"
              onClick={() => setShortIdx((i) => (i + 1) % media.brainrotCards.length)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              Next card
            </button>
          </div>
        </div>
      )}

      {/* Parent/Guardian content note for Under 14 */}
      {ageGroup === 'under_14' && onToggleShortFormSetting && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 pt-2">
          <span>
            Parent & guardian note: Quick-cut mode is strictly educational with zero external social feeds or ads.
          </span>
          <button
            type="button"
            onClick={() => onToggleShortFormSetting(!shortFormAllowed)}
            className="font-semibold text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer"
          >
            {shortFormAllowed ? 'Disable quick-cut mode' : 'Allow quick-cut mode'}
          </button>
        </div>
      )}

      {/* Synchronized Transcript */}
      {captionsOn && (
        <div className="glass-panel rounded-3xl p-5 space-y-3 border border-blue-200/70 dark:border-white/[0.1]">
          <h5 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Synced transcript</h5>
          <ul className="space-y-1.5">
            {media.transcript.map((item, idx) => {
              const active = mode === 'video' && idx === sceneIdx;
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => {
                      if (idx < media.scenes.length) {
                        setMode('video');
                        setSceneIdx(idx);
                      }
                    }}
                    className={`w-full text-left flex items-start gap-3 px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50 dark:bg-cyan-400/[0.1] text-slate-900 dark:text-white border border-blue-200/80 dark:border-cyan-400/30'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="font-mono tabular-nums text-xs font-semibold text-blue-700 dark:text-cyan-300 pt-0.5 shrink-0">
                      {item.time}
                    </span>
                    <span className="leading-relaxed">{item.line}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
