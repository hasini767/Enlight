import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  FileText,
  FileUp,
  Headphones,
  Loader2,
  MessageSquare,
  RefreshCw,
  Video,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/context.tsx';
import { DocAgentPanel } from '../components/DocAgentPanel.tsx';
import type { DocumentLessonJob, StudioDocumentSummary } from '../../shared/types.ts';

export const DocumentStudioPage: React.FC = () => {
  const { profile, lessons, addLesson, setProfile, navigate, notify } = useApp();
  const [studioTab, setStudioTab] = useState<'convert' | 'agent'>('convert');
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [converting, setConverting] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState<DocumentLessonJob | null>(null);
  const [studioDocs, setStudioDocs] = useState<StudioDocumentSummary[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadStudioDocs = async (selectId?: string) => {
    try {
      const res = await api.getStudioDocuments();
      setStudioDocs(res.documents);
      if (selectId) {
        setActiveDocId(selectId);
      } else if (!activeDocId && res.documents[0]) {
        setActiveDocId(res.documents[0].docId);
      }
    } catch {
      // keep existing docs list
    }
  };

  useEffect(() => {
    void loadStudioDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConvert = async () => {
    setError('');
    setConverting(true);
    try {
      let res;
      if (inputMode === 'upload') {
        if (!selectedFile) {
          setError('Please choose a PDF, DOCX, TXT, MD, or CSV file first.');
          setConverting(false);
          return;
        }
        res = await api.convertDocumentFile(selectedFile);
      } else {
        if (pasteText.trim().length < 30) {
          setError('Please paste at least a short paragraph (30+ characters) of notes.');
          setConverting(false);
          return;
        }
        res = await api.convertDocumentText(pasteTitle.trim() || 'My Study Notes', pasteText.trim());
      }

      addLesson(res.lesson);
      setProfile(res.profile);
      setResult(res);
      await loadStudioDocs(res.lesson.id);
      notify(
        res.generatedBy === 'curated'
          ? `Converted "${res.filename}" in offline summary mode (AI was temporarily unavailable).`
          : `Synthesized "${res.filename}" with ${res.generatedBy === 'groq' ? 'Groq' : 'Gemini'} — lesson & Doc Agent ready!`,
        res.generatedBy === 'curated' ? 'info' : 'success',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to convert that document right now.');
    } finally {
      setConverting(false);
    }
  };

  const handleRegenerate = async (docId: string) => {
    setRegeneratingId(docId);
    setError('');
    try {
      const res = await api.regenerateDocument(docId);
      addLesson(res.lesson);
      setProfile(res.profile);
      setResult(res);
      notify(
        res.generatedBy === 'curated'
          ? 'Regenerated in offline summary mode — AI is temporarily busy.'
          : `Re-synthesized "${res.lesson.title}" with ${res.generatedBy === 'groq' ? 'Groq' : 'Gemini'}!`,
        res.generatedBy === 'curated' ? 'info' : 'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to regenerate right now.', 'warning');
    } finally {
      setRegeneratingId(null);
    }
  };

  const openAgentForDoc = (docId: string) => {
    setActiveDocId(docId);
    setStudioTab('agent');
  };

  return (
    <div className="space-y-8">
      {/* Studio Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-mono uppercase tracking-wider text-blue-700 dark:text-cyan-300">
            Document Studio · AI Agent &amp; Hindsight Memory · {profile?.ageGroup === 'under_14' ? 'Below 14' : '14+'}
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight luminous-text">
            Convert any document—and chat with it using memory
          </h1>
          <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            Upload PDFs, Word docs, or pasted notes to generate multi-format lessons, then ask your AI Doc Agent to explain, quiz, summarize, and recall key takeaways across sessions using Hindsight memory.
          </p>
        </div>
        <div className="lg:col-span-5 rounded-3xl border border-blue-200/80 dark:border-white/[0.1] overflow-hidden bg-white dark:bg-[#111A2E] shadow-lg shadow-blue-900/10">
          <img
            src="/src/assets/images/studio_doc_transform_1797676614602.jpg"
            alt="Document converting into structured text, audio waveforms, and video storyboard frames"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Workspace Mode Tabs */}
      <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl glass-panel border border-blue-200/80 dark:border-white/[0.1]">
        <button
          type="button"
          onClick={() => setStudioTab('convert')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
            studioTab === 'convert'
              ? 'btn-futuristic text-white shadow'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <FileUp className="w-4 h-4" />
          Convert Document
        </button>
        <button
          type="button"
          onClick={() => setStudioTab('agent')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
            studioTab === 'agent'
              ? 'btn-futuristic text-white shadow'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Bot className="w-4 h-4" />
          AI Doc Agent
          {studioDocs.length > 0 && (
            <span className={`font-mono text-xs tabular-nums ${studioTab === 'agent' ? 'text-sky-100' : 'text-blue-700 dark:text-cyan-300'}`}>
              ({studioDocs.length})
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: Document Converter */}
      {studioTab === 'convert' && (
        <div className="space-y-8">
          <div className="glass-panel rounded-3xl p-6 md:p-8 space-y-6">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-blue-50/90 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setInputMode('upload')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  inputMode === 'upload'
                    ? 'bg-white dark:bg-[#111A2E] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Upload file (PDF, DOCX, TXT)
              </button>
              <button
                type="button"
                onClick={() => setInputMode('paste')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  inputMode === 'paste'
                    ? 'bg-white dark:bg-[#111A2E] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Paste notes
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-200"
              >
                {error}
              </div>
            )}

            {inputMode === 'upload' ? (
              <div
                onClick={() => fileRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click();
                }}
                role="button"
                tabIndex={0}
                className="rounded-2xl border-2 border-dashed border-blue-200 dark:border-slate-700 hover:border-blue-500 p-10 text-center space-y-3 cursor-pointer transition-colors"
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md,.csv"
                  className="hidden"
                  onChange={(e) => {
                    setSelectedFile(e.target.files?.[0] ?? null);
                    setError('');
                  }}
                />
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-300 flex items-center justify-center mx-auto">
                  <FileUp className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {selectedFile ? selectedFile.name : 'Click to pick a PDF, DOCX, TXT, MD, or CSV'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {selectedFile
                      ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB ready to convert`
                      : 'Maximum 10 MB · Processed privately · Ready for AI agent chat'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="block space-y-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <span>Lesson title</span>
                  <input
                    type="text"
                    value={pasteTitle}
                    onChange={(e) => setPasteTitle(e.target.value)}
                    placeholder="e.g. Photosynthesis Chapter Notes"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
                <label className="block space-y-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <span>Study notes or document text</span>
                  <textarea
                    rows={7}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder="Paste any handout, textbook section, or class notes here..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </label>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Outputs: structured text · audio &amp; transcript · storyboard video · diagram · quiz · AI Doc Agent
              </p>
              <button
                type="button"
                disabled={converting}
                onClick={() => void handleConvert()}
                className="btn-futuristic inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {converting && <Loader2 className="w-4 h-4 animate-spin" />}
                {converting ? 'Converting & indexing memory...' : 'Convert to lesson'}
              </button>
            </div>
          </div>

          {/* Generated Result Preview */}
          {result && (
            <div
              className={`glass-panel rounded-3xl border p-6 md:p-8 space-y-6 ${
                result.generatedBy === 'curated'
                  ? 'border-amber-300/70 dark:border-amber-700/60'
                  : 'border-emerald-300/60 dark:border-emerald-800/60'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <p
                    className={`text-xs font-medium ${
                      result.generatedBy === 'curated'
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {result.generatedBy === 'groq'
                      ? `Synthesized with Groq AI · ${result.wordCount} words analyzed · Saved to Hindsight memory`
                      : result.generatedBy === 'gemini'
                        ? `Synthesized with Gemini AI · ${result.wordCount} words analyzed · Saved to Hindsight memory`
                        : `Offline summary mode · ${result.wordCount} words analyzed`}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {result.lesson.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{result.lesson.summary}</p>
                  {result.synthesisNote && (
                    <p className="text-xs text-amber-800 dark:text-amber-200 pt-1">{result.synthesisNote}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={regeneratingId === result.lesson.id}
                    onClick={() => void handleRegenerate(result.lesson.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-blue-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer hover:border-blue-500 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${regeneratingId === result.lesson.id ? 'animate-spin' : ''}`} />
                    {regeneratingId === result.lesson.id ? 'Regenerating...' : 'Regenerate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openAgentForDoc(result.lesson.id)}
                    className="btn-futuristic inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Bot className="w-4 h-4" />
                    Chat with AI Agent
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => openAgentForDoc(result.lesson.id)}
                  className="text-left p-5 rounded-2xl border border-blue-300/80 dark:border-cyan-400/30 bg-blue-50/70 dark:bg-blue-950/30 hover:border-blue-500 transition-colors space-y-2 cursor-pointer"
                >
                  <MessageSquare className="w-5 h-5 text-blue-700 dark:text-cyan-300" />
                  <div className="font-display font-semibold text-base">AI Doc Agent</div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Ask questions, quiz yourself &amp; recall notes.</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-cyan-300">
                    Start chat <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('lesson', { lessonId: result.lesson.id, tab: 'explain' })}
                  className="text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-colors space-y-2 cursor-pointer"
                >
                  <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <div className="font-display font-semibold text-base">Text lesson</div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Plain summary, sections, analogy &amp; reflection.</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-cyan-300">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('lesson', { lessonId: result.lesson.id, tab: 'media' })}
                  className="text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-colors space-y-2 cursor-pointer"
                >
                  <Headphones className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div className="font-display font-semibold text-base">Audio narration</div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Spoken script with speed controls &amp; transcript.</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-cyan-300">
                    Listen <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('lesson', { lessonId: result.lesson.id, tab: 'media' })}
                  className="text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-colors space-y-2 cursor-pointer"
                >
                  <Video className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <div className="font-display font-semibold text-base">Video storyboard</div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{result.lesson.media.scenes.length} narrated visual scenes + captions.</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-cyan-300">
                    Play <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Existing converted docs */}
          {lessons.some((l) => l.isCustomDocumentLesson) && (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Your converted documents
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {lessons
                  .filter((l) => l.isCustomDocumentLesson)
                  .map((l) => {
                    const hasSourceDoc = studioDocs.some((d) => d.docId === l.id);
                    return (
                      <div
                        key={l.id}
                        className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => navigate('lesson', { lessonId: l.id, tab: 'explain' })}
                          className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer group"
                        >
                          <FileText className="w-5 h-5 text-blue-600 dark:text-cyan-300 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-cyan-300 truncate">
                              {l.title}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {l.sourceFilename}
                              {' · '}
                              <span
                                className={
                                  l.generatedBy === 'groq' || l.generatedBy === 'gemini'
                                    ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                    : 'text-amber-700 dark:text-amber-300 font-medium'
                                }
                              >
                                {l.generatedBy === 'groq'
                                  ? 'Groq AI'
                                  : l.generatedBy === 'gemini'
                                    ? 'Gemini AI'
                                    : 'Offline summary'}
                              </span>
                            </div>
                          </div>
                        </button>

                        {hasSourceDoc ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={regeneratingId === l.id}
                              onClick={() => void handleRegenerate(l.id)}
                              title="Re-synthesize this lesson with AI"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingId === l.id ? 'animate-spin' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => openAgentForDoc(l.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/12 hover:bg-blue-600 hover:text-white text-blue-700 dark:text-cyan-300 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                            >
                              <Bot className="w-3.5 h-3.5" />
                              Chat
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium shrink-0">
                            Re-upload to refresh
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Interactive AI Doc Agent + Hindsight Memory */}
      {studioTab === 'agent' && (
        <DocAgentPanel
          documents={studioDocs}
          selectedDocId={activeDocId}
          onSelectDoc={(docId) => setActiveDocId(docId)}
          onGoUpload={() => setStudioTab('convert')}
        />
      )}
    </div>
  );
};
