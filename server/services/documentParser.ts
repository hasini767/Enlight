import path from 'path';
import mammoth from 'mammoth';

export interface ParsedDocument {
  filename: string;
  text: string;
  wordCount: number;
  ext: string;
}

/**
 * Removes common PDF extraction artifacts (page counters like "-- 2 of 226 --",
 * standalone page numbers, repeated TOC headers, bullet noise, broken hyphenations)
 * so downstream AI synthesis and fallback summarization read clean prose.
 */
export function cleanExtractedText(raw: string): string {
  const normalized = raw
    .replace(/\r\n/g, '\n')
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, '\n')
    .replace(/\bpage\s+\d+(\s+of\s+\d+)?\b/gi, ' ')
    .replace(/([a-z])-\n([a-z])/g, '$1$2')
    .replace(/[•●▪■◦]/g, ' · ')
    .replace(/\t+/g, ' ');

  const rawLines = normalized.split('\n').map((l) => l.replace(/\s+/g, ' ').trim());

  // Count short repeated header/footer lines so we drop running headers from textbooks
  const lineFreq = new Map<string, number>();
  for (const line of rawLines) {
    if (line.length >= 4 && line.length <= 70) {
      const key = line.toLowerCase();
      lineFreq.set(key, (lineFreq.get(key) ?? 0) + 1);
    }
  }

  const kept: string[] = [];
  for (const line of rawLines) {
    if (!line) {
      if (kept.length > 0 && kept[kept.length - 1] !== '') kept.push('');
      continue;
    }
    if (/^\d{1,4}$/.test(line)) continue;
    if (/^[-_=*~·.]{3,}$/.test(line)) continue;
    const freq = lineFreq.get(line.toLowerCase()) ?? 0;
    if (line.length <= 70 && freq >= 3) continue;
    kept.push(line);
  }

  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Scores a paragraph by how much genuine educational prose it contains
 * (penalizing Table of Contents dumps, dotted leaders, and all-caps headings).
 */
function scoreParagraphForStudy(para: string): number {
  const trimmed = para.trim();
  if (trimmed.length < 40) return -10;

  let score = 0;
  const words = trimmed.split(/\s+/).length;
  if (words >= 12 && words <= 180) score += 3;
  else if (words > 180) score += 1;

  // Reward complete sentences and explanatory cues
  const periods = (trimmed.match(/[.!?](\s|$)/g) ?? []).length;
  score += Math.min(4, periods);
  if (/\b(is a|are |means |refers to|defined as|used to|allows |helps |because |therefore |for example|such as|consists of|works by|syntax|returns|combines|filters|stores|creates|causes|leads to|difference between)\b/i.test(trimmed)) {
    score += 5;
  }

  // Penalize TOC noise & bullet-only fragments
  if (/table of contents|contents\b|all rights reserved|copyright|©|isbn/i.test(trimmed)) score -= 12;
  if (/\.{4,}/.test(trimmed)) score -= 8;
  const bullets = (trimmed.match(/·/g) ?? []).length;
  if (bullets >= 3) score -= 5;
  const letters = trimmed.replace(/[^a-zA-Z]/g, '');
  const upper = trimmed.replace(/[^A-Z]/g, '');
  if (letters.length > 10 && upper.length / letters.length > 0.55) score -= 6;

  return score;
}

/**
 * Selects the most informative prose passages from a potentially long document
 * (e.g. a 200-page PDF textbook), skipping cover/TOC clutter and sampling across
 * beginning, middle, and later chapters within maxChars.
 */
export function selectRepresentativeStudyText(rawText: string, maxChars = 11000): string {
  const cleaned = cleanExtractedText(rawText);
  if (cleaned.length <= maxChars) return cleaned;

  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 25);

  const scored = paragraphs
    .map((text, idx) => ({ text, idx, score: scoreParagraphForStudy(text) }))
    .filter((p) => p.score > 0);

  if (scored.length === 0) {
    // Fall back to skipping first ~10% (cover/TOC) of long text
    const start = cleaned.length > 4000 ? Math.floor(cleaned.length * 0.08) : 0;
    return cleaned.slice(start, start + maxChars);
  }

  // Divide document into buckets so we capture breadth rather than only page 1
  const selected = new Set<number>();
  const pickedChunks: { idx: number; text: string }[] = [];
  let totalLen = 0;

  const sortedByScore = [...scored].sort((a, b) => b.score - a.score);
  for (const item of sortedByScore) {
    if (totalLen + item.text.length > maxChars) {
      if (totalLen > maxChars * 0.75) break;
      continue;
    }
    if (!selected.has(item.idx)) {
      selected.add(item.idx);
      pickedChunks.push({ idx: item.idx, text: item.text });
      totalLen += item.text.length + 2;
    }
  }

  pickedChunks.sort((a, b) => a.idx - b.idx);
  return pickedChunks.map((c) => c.text).join('\n\n').slice(0, maxChars);
}

export async function parseUploadedDocument(
  originalname: string,
  buffer: Buffer,
): Promise<ParsedDocument> {
  const safeBase = path.basename(originalname).replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 120);
  const ext = path.extname(safeBase).toLowerCase();
  let extracted = '';

  if (ext === '.pdf') {
    // Support both pdf-parse v2 (PDFParse class) and v1 default function cleanly
    const pdfModule = (await import('pdf-parse')) as unknown as {
      PDFParse?: new (opts: { data: Buffer }) => { getText: () => Promise<{ text?: string }>; destroy?: () => Promise<void> };
      default?: (data: Buffer) => Promise<{ text?: string }>;
    };

    if (typeof pdfModule.PDFParse === 'function') {
      const parser = new pdfModule.PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        extracted = result?.text ?? '';
      } finally {
        if (typeof parser.destroy === 'function') {
          await parser.destroy();
        }
      }
    } else if (typeof pdfModule.default === 'function') {
      const result = await pdfModule.default(buffer);
      extracted = result?.text ?? '';
    } else {
      extracted = buffer.toString('utf-8');
    }
  } else if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    extracted = result.value ?? '';
  } else if (ext === '.txt' || ext === '.md' || ext === '.csv') {
    extracted = buffer.toString('utf-8');
  } else {
    throw new Error('Supported formats are PDF, DOCX, TXT, MD, or CSV.');
  }

  const cleaned = cleanExtractedText(extracted);
  const wordCount = cleaned ? cleaned.split(/\s+/).length : 0;

  // Store up to 60k chars of cleaned text (skipping TOC noise later via selectRepresentativeStudyText)
  return {
    filename: safeBase || 'uploaded-notes.txt',
    text: cleaned.slice(0, 60000),
    wordCount,
    ext,
  };
}
