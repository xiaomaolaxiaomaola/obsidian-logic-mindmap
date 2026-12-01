/**
 * ProblemSetPanel.ts
 * Implements Problem Set / Exercises View:
 * - Collapsible problem blocks with Question (drag-and-drop image upload, clipboard paste, LaTeX) and Solution (LaTeX auto-compile)
 * - Local Magnifier Lens (局部放大) and Overall Inline/Lightbox Zoom (整体放大) for question images
 * - Leftward panel resizing + Split-Screen (50%) and Fullscreen (100%) modes for LaTeX editing
 * - Post-edit Tagging Workflow & Mindmap <-> Problem Linkage
 */

export interface ProblemItem {
  id: string;
  name: string;
  question: string;
  images: string[];
  imageScales?: Record<number, number>;
  solution: string;
  tags: string[];
  originMap?: string;
}

export function extractProblemAnchorTags(rawText: string): string[] {
  const tags = new Set<string>();
  if (!rawText) return [];
  const re = /\[\[popup:([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rawText)) !== null) {
    tags.add((m[2] || m[1]).trim());
  }
  return Array.from(tags);
}
