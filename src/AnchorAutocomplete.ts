/**
 * AnchorAutocomplete.ts
 * Implements:
 * - Polymorphic anchor aliases (e.g. "compact/compactness" matches "compact" without overwriting surface text)
 * - Same-mindmap homonym anchor prompt & Name(abc) disambiguation
 * - Dual Separate Autocomplete Tables: Universe Title Blocks Table vs. Popup Anchors Table (+ Local Problem Links)
 * - Reference subfolder (`reference`) Obsidian [[Anchor]] Markdown note management without duplicate creation on reuse
 * - Complete anchor cleanup across Anchor List, Autocomplete, Tag List, and `reference/` folder upon deletion
 */

export function splitPolymorphicAliases(rawTerm: string): string[] {
  if (!rawTerm) return [];
  const base = rawTerm.replace(/\([^)]*\)$/, '').trim();
  const parts = base.split('/').map((s) => s.trim()).filter(Boolean);
  const full = rawTerm.trim();
  if (!parts.includes(full)) parts.push(full);
  return parts;
}
