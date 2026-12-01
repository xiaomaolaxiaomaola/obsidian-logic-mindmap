/**
 * MindmapUniverseSync.ts
 * Implements Mindmap Universe (Mother Space) & Full Bidirectional Synchronization (Rules 5.1 - 5.6):
 * - 5.1: Deleting an invoked Title Block in an independent mindmap removes only that mindmap's exclusive drawer sections
 *        and that mindmap's incident logical arrows in Universe, preserving remaining tree nodes and their edges.
 * - 5.2: Title Block title is a global property across Universe and all linked independent mindmaps.
 * - 5.3: Reusable elements are deleted in Universe only when deleted from all mindmaps; deleting in Universe deletes across all mindmaps.
 * - 5.4 & 5.6: Modifying any element in Universe (anchor name, problem number, popup content, global/exclusive sections) propagates to all associated mindmaps.
 * - 5.5: Universe Safe Edit Mode with edit-intent confirmation prompt and staged batch commit upon returning to Normal Mode.
 */

export interface UniverseBlock {
  key: string;
  title: string;
  globalDef: string;
  globalNotes: string;
  isTitleAnchor?: boolean;
  color?: string;
  x?: number;
  y?: number;
  width?: number | null;
  height?: number | null;
  mapSections: Record<string, { def: string; notes: string }>;
  originMaps: string[];
}

export interface UniverseAnchor {
  term: string;
  content: string;
  originMap: string;
  originMaps: string[];
  notePath?: string | null;
}

export interface UniverseStore {
  blocks: Record<string, UniverseBlock>;
  anchors: Record<string, UniverseAnchor>;
  edges: Array<{ id: string; originMap: string; fromKey: string; toKey: string; type: 'uni' | 'bi' }>;
  problems: Record<string, any>;
}
