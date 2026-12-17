'use strict';

const obsidian = require('obsidian');
const {
  Plugin,
  PluginSettingTab,
  Setting,
  TextFileView,
  ItemView,
  TFolder,
  TFile,
  Notice,
  requestUrl,
  renderMath,
  finishRenderMath
} = obsidian;

const VIEW_TYPE_LOGIC_MINDMAP = 'logic-latex-mindmap-view';
const VIEW_TYPE_MINDMAP_UNIVERSE = 'logic-latex-mindmap-universe-view';
const EXTENSION_LMM = 'lmm';
const GITHUB_UPDATE_REPO = 'xiaomaolaxiaomaola/obsidian-logic-mindmap';

function compareSemverVersions(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va !== vb) return va > vb ? 1 : -1;
  }
  return 0;
}

const SUBGROUP_PALETTE = [
  '#2563eb', // Blue
  '#059669', // Emerald
  '#7c3aed', // Violet
  '#d97706', // Amber
  '#e11d48', // Rose
  '#0891b2', // Cyan
  '#4f46e5', // Indigo
  '#0d9488'  // Teal
];

/**
 * Minimalist Lucide-style SVG Icons (Hover Tooltip shows Full English Name)
 */
const ICONS = {
  editMode: `<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  readMode: `<svg viewBox="0 0 24 24"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  safeShield: `<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  addChild: `<svg viewBox="0 0 24 24"><path d="M6 3v12"/><path d="M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M15 6a9 9 0 0 0-9 9"/><path d="M18 15v6"/><path d="M15 18h6"/></svg>`,
  addSibling: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><line x1="3" y1="12" x2="9" y2="12"/><line x1="15" y1="12" x2="21" y2="12"/><line x1="12" y1="3" x2="12" y2="9"/></svg>`,
  addFloat: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
  trash: `<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  arrowUni: `<svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></svg>`,
  arrowBi: `<svg viewBox="0 0 24 24"><line x1="4" y1="12" x2="20" y2="12"/><polyline points="9 7 4 12 9 17"/><polyline points="15 7 20 12 15 17"/></svg>`,
  swapDir: `<svg viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
  subgroup: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`,
  subgroupFilter: `<svg viewBox="0 0 24 24"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
  popup: `<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="12" y1="7" x2="12" y2="13"/><line x1="9" y1="10" x2="15" y2="10"/></svg>`,
  autoLayout: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="4" width="6" height="5" rx="1"/><rect x="15" y="15" width="6" height="5" rx="1"/><path d="M9 6h6"/><path d="M12 6v11h3"/></svg>`,
  undo: `<svg viewBox="0 0 24 24"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`,
  redo: `<svg viewBox="0 0 24 24"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg>`,
  fitView: `<svg viewBox="0 0 24 24"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
  targetMode: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
  problemLinkage: `<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  wikiSidebar: `<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  problemsPanel: `<svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  universe: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  anchorOn: `<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>`,
  anchorOff: `<svg viewBox="0 0 24 24"><line x1="2" y1="2" x2="22" y2="22"/><path d="M12 8v4"/><circle cx="12" cy="5" r="3"/><path d="M5 12H2a10 10 0 0 0 16.9 7.2"/></svg>`,
  chevronDown: `<svg viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>`,
  chevronUp: `<svg viewBox="0 0 24 24"><polyline points="18 15 12 9 6 15"/></svg>`,
  plus: `<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  minus: `<svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  check: `<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`,
  image: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
  tag: `<svg viewBox="0 0 24 24"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`,
  highlight: `<svg viewBox="0 0 24 24"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>`,
  close: `<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  noteLink: `<svg viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
  splitScreen: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>`,
  fullscreen: `<svg viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>`,
  restoreScreen: `<svg viewBox="0 0 24 24"><path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="M14 10l7-7"/><path d="M3 21l7-7"/></svg>`,
  loupe: `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>`,
  spanTree: `<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="3"/><circle cx="19" cy="6" r="3"/><circle cx="19" cy="18" r="3"/><path d="M8 12h4l4-6"/><path d="M12 12l4 6"/></svg>`,
  collapseAll: `<svg viewBox="0 0 24 24"><polyline points="7 15 12 10 17 15"/><polyline points="7 9 12 4 17 9"/><line x1="4" y1="20" x2="20" y2="20"/></svg>`,
  expandAll: `<svg viewBox="0 0 24 24"><polyline points="7 13 12 18 17 13"/><polyline points="7 6 12 11 17 6"/><line x1="4" y1="21" x2="20" y2="21"/></svg>`,
  print: `<svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  texImport: `<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><polyline points="9 15 12 18 15 15"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
  flag: `<svg viewBox="0 0 24 24"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
  keyboard: `<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/></svg>`,
  search: `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`
};

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function pickSubgroupColor(index = 0) {
  return SUBGROUP_PALETTE[Math.abs(index) % SUBGROUP_PALETTE.length];
}

function hexToRgba(hex, alpha = 0.05) {
  const clean = (hex || '#2563eb').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (isNaN(num)) return `rgba(37, 99, 235, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function sanitizeNoteFileName(rawTerm) {
  if (!rawTerm) return '';
  return rawTerm.replace(/[\\/:*?"<>|]/g, '_').trim();
}

function isDefaultPlaceholderTitle(title) {
  if (!title) return true;
  const t = title.trim();
  return t === 'Central Topic' || /^Topic(\s+\d+)?$/i.test(t) || t === 'Universe Root';
}

function isEscapedAt(str, idx) {
  let bs = 0;
  for (let i = idx - 1; i >= 0 && str[i] === '\\'; i--) bs++;
  return bs % 2 === 1;
}

function findMathSpanEnd(str, startIdx) {
  if (!str || startIdx < 0 || startIdx >= str.length) return -1;
  if (str[startIdx] === '$') {
    if (isEscapedAt(str, startIdx)) return -1;
    const isDouble = str.startsWith('$$', startIdx);
    let i = startIdx + (isDouble ? 2 : 1);
    while (i < str.length) {
      if (str[i] === '\\') {
        i += 2;
        continue;
      }
      if (isDouble) {
        if (str.startsWith('$$', i)) return i + 2;
      } else if (str[i] === '$') {
        return i + 1;
      }
      i++;
    }
    return -1;
  }
  if (str.startsWith('\\(', startIdx) && !isEscapedAt(str, startIdx)) {
    let i = startIdx + 2;
    while (i < str.length) {
      if (str.startsWith('\\)', i) && !isEscapedAt(str, i)) return i + 2;
      if (str[i] === '\\') {
        i += 2;
        continue;
      }
      i++;
    }
    return -1;
  }
  if (str.startsWith('\\[', startIdx) && !isEscapedAt(str, startIdx)) {
    let i = startIdx + 2;
    while (i < str.length) {
      if (str.startsWith('\\]', i) && !isEscapedAt(str, i)) return i + 2;
      if (str[i] === '\\') {
        i += 2;
        continue;
      }
      i++;
    }
    return -1;
  }
  return -1;
}

function splitOutsideMath(str, sepChar) {
  if (!str) return [];
  const parts = [];
  let start = 0;
  let i = 0;
  while (i < str.length) {
    const mathEnd = findMathSpanEnd(str, i);
    if (mathEnd > i) {
      i = mathEnd;
      continue;
    }
    if (str[i] === '\\') {
      i += 2;
      continue;
    }
    if (str[i] === sepChar) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
    i++;
  }
  parts.push(str.slice(start));
  return parts;
}

function findNextPopupToken(str, fromIdx = 0) {
  if (!str || typeof str !== 'string') return null;
  const start = str.indexOf('[[popup:', fromIdx);
  if (start === -1) return null;
  const bodyStart = start + 8;
  let i = bodyStart;
  let closeIdx = -1;

  while (i < str.length) {
    const mathEnd = findMathSpanEnd(str, i);
    if (mathEnd > i) {
      i = mathEnd;
      continue;
    }
    if (str[i] === '\\' && i + 1 < str.length) {
      i += 2;
      continue;
    }
    if (str[i] === ']' && str[i + 1] === ']') {
      closeIdx = i;
      break;
    }
    i++;
  }

  if (closeIdx === -1) {
    closeIdx = str.indexOf(']]', bodyStart);
    if (closeIdx === -1) return null;
  } else {
    while (str[closeIdx + 2] === ']') {
      const slice = str.slice(bodyStart, closeIdx);
      const opens = (slice.match(/\[/g) || []).length;
      const closes = (slice.match(/\]/g) || []).length;
      if (opens > closes) {
        closeIdx++;
      } else {
        break;
      }
    }
  }

  return {
    start,
    end: closeIdx + 2,
    raw: str.slice(start, closeIdx + 2),
    body: str.slice(bodyStart, closeIdx)
  };
}

function parsePopupTokenBody(body, knownKeys = null) {
  if (!body) return { surfaceText: '', canonicalKey: '' };
  const topLevelPipes = [];
  let i = 0;
  while (i < body.length) {
    const mathEnd = findMathSpanEnd(body, i);
    if (mathEnd > i) {
      i = mathEnd;
      continue;
    }
    if (body[i] === '\\' && i + 1 < body.length) {
      i += 2;
      continue;
    }
    if (body[i] === '|') {
      topLevelPipes.push(i);
    }
    i++;
  }

  if (topLevelPipes.length === 0) {
    return { surfaceText: body, canonicalKey: body };
  }
  if (topLevelPipes.length === 1) {
    const p = topLevelPipes[0];
    return { surfaceText: body.slice(0, p), canonicalKey: body.slice(p + 1) };
  }

  if (body.length % 2 === 1) {
    const mid = (body.length - 1) >> 1;
    if (body[mid] === '|' && body.slice(0, mid) === body.slice(mid + 1)) {
      return { surfaceText: body.slice(0, mid), canonicalKey: body.slice(mid + 1) };
    }
  }

  const hasKnownKey = (key) => {
    if (!knownKeys || !key) return false;
    const trimmed = key.trim();
    if (!trimmed) return false;
    if (typeof knownKeys.has === 'function') {
      return knownKeys.has(key) || knownKeys.has(trimmed);
    }
    if (typeof knownKeys === 'object') {
      return Object.prototype.hasOwnProperty.call(knownKeys, key) || Object.prototype.hasOwnProperty.call(knownKeys, trimmed);
    }
    return false;
  };

  if (knownKeys) {
    for (let k = topLevelPipes.length - 1; k >= 0; k--) {
      const p = topLevelPipes[k];
      const left = body.slice(0, p);
      const right = body.slice(p + 1);
      if (left && hasKnownKey(right)) {
        return { surfaceText: left, canonicalKey: right };
      }
    }
  }

  const countTopLevelPipes = (s) => {
    let cnt = 0;
    let idx = 0;
    while (idx < s.length) {
      const me = findMathSpanEnd(s, idx);
      if (me > idx) {
        idx = me;
        continue;
      }
      if (s[idx] === '\\' && idx + 1 < s.length) {
        idx += 2;
        continue;
      }
      if (s[idx] === '|') cnt++;
      idx++;
    }
    return cnt;
  };

  for (let k = topLevelPipes.length - 1; k >= 0; k--) {
    const p = topLevelPipes[k];
    const left = body.slice(0, p);
    const right = body.slice(p + 1);
    if (left && right && /^(?:\$|\\\(|\\\[|\\)/.test(right.trim()) && countTopLevelPipes(left) % 2 === 0) {
      return { surfaceText: left, canonicalKey: right };
    }
  }

  for (let k = topLevelPipes.length - 1; k >= 0; k--) {
    const p = topLevelPipes[k];
    const left = body.slice(0, p);
    const right = body.slice(p + 1);
    if (left && right && (right.includes(left) || countTopLevelPipes(right) % 2 === 0)) {
      return { surfaceText: left, canonicalKey: right };
    }
  }

  for (let k = topLevelPipes.length - 1; k >= 0; k--) {
    const p = topLevelPipes[k];
    const left = body.slice(0, p);
    const right = body.slice(p + 1);
    if (left && right) {
      return { surfaceText: left, canonicalKey: right };
    }
  }

  const first = topLevelPipes[0];
  return { surfaceText: body.slice(0, first), canonicalKey: body.slice(first + 1) };
}

function replacePopupTokens(str, replacerFn, knownKeys = null) {
  if (!str || typeof str !== 'string') return str || '';
  let out = '';
  let lastIdx = 0;
  let tok;
  while ((tok = findNextPopupToken(str, lastIdx)) !== null) {
    if (tok.start > lastIdx) out += str.slice(lastIdx, tok.start);
    const parsed = parsePopupTokenBody(tok.body, knownKeys);
    out += replacerFn({ ...tok, ...parsed });
    lastIdx = tok.end;
  }
  if (lastIdx < str.length) out += str.slice(lastIdx);
  return out;
}

function splitByPopupTokens(str) {
  if (!str || typeof str !== 'string') return [str];
  const segs = [];
  let lastIdx = 0;
  let tok;
  while ((tok = findNextPopupToken(str, lastIdx)) !== null) {
    segs.push(str.slice(lastIdx, tok.start));
    segs.push(tok.raw);
    lastIdx = tok.end;
  }
  segs.push(str.slice(lastIdx));
  return segs;
}

function formatObsidianBadgeLabel(term) {
  const clean = stripMarkup(term || '').trim();
  if (!clean) return '[[Note]]';
  if (/[$\\]/.test(clean)) return '[[Note]]';
  return clean.length > 24 ? `[[${clean.slice(0, 24)}…]]` : `[[${clean}]]`;
}

function splitAliases(rawTerm) {
  if (!rawTerm) return [];
  const base = rawTerm.replace(/\([^)$\\]*\)$/, '').trim();
  const parts = splitOutsideMath(base, '/').map((s) => s.trim()).filter(Boolean);
  const full = rawTerm.trim();
  if (full && !parts.includes(full)) parts.push(full);
  return parts;
}

function matchAliasScore(query, canonicalTerm) {
  if (!query || !canonicalTerm) return 0;
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  const aliases = splitAliases(canonicalTerm);
  let best = 0;
  for (const al of aliases) {
    const t = al.toLowerCase();
    if (t === q) best = Math.max(best, 1.0);
    else if (t.startsWith(q)) best = Math.max(best, 0.96);
    else if (t.includes(q)) best = Math.max(best, 0.86);
    else {
      const words = t.split(/[\s_\-]+/).filter(Boolean);
      if (words.length >= 2) {
        const initials = words.map((w) => w[0]).join('');
        if (initials.startsWith(q)) best = Math.max(best, 0.9);
      }
      const bigrams = (str) => {
        const res = str.length === 1 ? [str] : [];
        for (let i = 0; i < str.length - 1; i++) res.push(str.slice(i, i + 2));
        return res;
      };
      const b1 = bigrams(q);
      const b2 = bigrams(t);
      let hits = 0;
      const used = new Array(b2.length).fill(false);
      for (let i = 0; i < b1.length; i++) {
        for (let j = 0; j < b2.length; j++) {
          if (!used[j] && b1[i] === b2[j]) {
            hits++;
            used[j] = true;
            break;
          }
        }
      }
      const dice = (2.0 * hits) / (b1.length + b2.length || 1);
      best = Math.max(best, dice);
    }
  }
  return best;
}

function stripMarkup(str) {
  if (!str) return '';
  return replacePopupTokens(str, (t) => t.surfaceText)
    .replace(/\[\[prob:((?:[^\]]|\](?!\](?!\])))+)\]\]/g, '$1')
    .replace(/==([^=]+)==/g, '$1');
}

function extractUsedAnchorKeys(rawText, knownKeys = null) {
  const tags = new Set();
  if (!rawText || typeof rawText !== 'string') return tags;
  let idx = 0;
  let tok;
  while ((tok = findNextPopupToken(rawText, idx)) !== null) {
    const parsed = parsePopupTokenBody(tok.body, knownKeys);
    const key = (parsed.canonicalKey || parsed.surfaceText || '').trim();
    if (key) tags.add(key);
    idx = tok.end;
  }
  return tags;
}

function computeAliveAnchorKeysInDoc(doc) {
  const alive = new Set();
  if (!doc) return alive;

  const knownKeys = new Set(Object.keys(doc.popupDictionary || {}));
  Object.values(doc.nodes || {}).forEach((n) => {
    const cleanTitle = stripMarkup(n.title || '').trim();
    if (n.isTitleAnchor && cleanTitle) {
      knownKeys.add(cleanTitle);
      alive.add(cleanTitle);
    }
  });

  Object.values(doc.nodes || {}).forEach((n) => {
    extractUsedAnchorKeys(n.globalDef, knownKeys).forEach((k) => alive.add(k));
    extractUsedAnchorKeys(n.globalNotes, knownKeys).forEach((k) => alive.add(k));
    extractUsedAnchorKeys(n.localDef, knownKeys).forEach((k) => alive.add(k));
    extractUsedAnchorKeys(n.localNotes, knownKeys).forEach((k) => alive.add(k));
    if (n.extraMapSections && typeof n.extraMapSections === 'object') {
      Object.values(n.extraMapSections).forEach((sec) => {
        if (sec) {
          extractUsedAnchorKeys(sec.def, knownKeys).forEach((k) => alive.add(k));
          extractUsedAnchorKeys(sec.notes, knownKeys).forEach((k) => alive.add(k));
        }
      });
    }
  });

  (doc.problems || []).forEach((p) => {
    extractUsedAnchorKeys(p.question, knownKeys).forEach((k) => alive.add(k));
    extractUsedAnchorKeys(p.solution, knownKeys).forEach((k) => alive.add(k));
  });

  let added = true;
  while (added) {
    added = false;
    for (const k of Array.from(alive)) {
      const entry = doc.popupDictionary && doc.popupDictionary[k];
      if (entry && entry.content) {
        for (const nested of extractUsedAnchorKeys(entry.content, knownKeys)) {
          if (!alive.has(nested)) {
            alive.add(nested);
            added = true;
          }
        }
      }
    }
  }

  return alive;
}

function pruneOrphanedAnchorsInDoc(doc) {
  if (!doc || doc.isUniverse) return [];
  const alive = computeAliveAnchorKeysInDoc(doc);
  const removedEntries = [];

  Object.keys(doc.popupDictionary || {}).forEach((k) => {
    if (!alive.has(k)) {
      removedEntries.push({ key: k, entry: doc.popupDictionary[k] });
      delete doc.popupDictionary[k];
    }
  });

  doc.invokedAnchorKeys = Array.from(alive);

  alive.forEach((k) => {
    if (!doc.popupDictionary[k]) {
      const matchingNode = Object.values(doc.nodes || {}).find(
        (n) => n.isTitleAnchor && stripMarkup(n.title).trim() === k
      );
      const defText = matchingNode
        ? [matchingNode.globalDef, matchingNode.localDef].filter(Boolean).join('\n\n')
        : '';
      doc.popupDictionary[k] = {
        term: k,
        content: defText || `Definition of ${k}`,
        originMap: doc.mapName || 'Mindmap'
      };
    }
  });

  (doc.problems || []).forEach((p) => {
    if (Array.isArray(p.tags)) {
      p.tags = p.tags.filter((t) => alive.has(t));
    }
  });

  return removedEntries;
}

/**
 * Deduplicate and normalize subgroups in a document so same-named subgroups merge their `nodeIds`
 */
function normalizeSubgroupsList(rawSubgroups) {
  if (!Array.isArray(rawSubgroups)) return [];
  const byName = new Map();
  rawSubgroups.forEach((sg, idx) => {
    if (!sg || typeof sg !== 'object') return;
    const name = (sg.name || `Group ${idx + 1}`).trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!byName.has(key)) {
      byName.set(key, {
        id: sg.id || uid('sg'),
        name,
        color: sg.color || pickSubgroupColor(byName.size),
        nodeIds: Array.from(new Set(Array.isArray(sg.nodeIds) ? sg.nodeIds : []))
      });
    } else {
      const existing = byName.get(key);
      const merged = new Set([...existing.nodeIds, ...(Array.isArray(sg.nodeIds) ? sg.nodeIds : [])]);
      existing.nodeIds = Array.from(merged);
    }
  });
  return Array.from(byName.values());
}

/**
 * ============================================================================
 * Full-Fledged Pure LaTeX Parser & Typesetting Engine (Round 4)
 * Supports:
 * - Pure LaTeX document syntax (`\begin{theorem/lemma/proof/definition/itemize/enumerate/align/equation/cases/matrix}...`, `\\`, `\par`, `\section*`, `\textbf`, `\textit`, `\emph`, `\underline`)
 * - Display math (`$$...$$`, `\[...\]`, `\begin{align*}...\end{align*}`, `\begin{equation*}...\end{equation*}`)
 * - Inline math (`$...$`, `\(...\)`) AND bare LaTeX commands/formulas written directly without `$`!
 * - Recursive AST-level typesetting for `\frac`, `\dfrac`, `\tfrac`, `\sqrt`, `\mathrm`, `\mathbb`, `\mathcal`, `\mathbf`, `\text`, `\overline`, nested `_{...}` and `^{...}`, `\{`, `\}`, `\left`/`\right`, operators, and Greek/logic symbols.
 * ============================================================================
 */

const LATEX_SYMBOLS_MAP = {
  '\\alpha': 'α', '\\beta': 'β', '\\gamma': 'γ', '\\delta': 'δ', '\\epsilon': 'ϵ',
  '\\varepsilon': 'ε', '\\zeta': 'ζ', '\\eta': 'η', '\\theta': 'θ', '\\vartheta': 'ϑ',
  '\\iota': 'ι', '\\kappa': 'κ', '\\lambda': 'λ', '\\mu': 'μ', '\\nu': 'ν',
  '\\xi': 'ξ', '\\pi': 'π', '\\varpi': 'ϖ', '\\rho': 'ρ', '\\varrho': 'ϱ',
  '\\sigma': 'σ', '\\varsigma': 'ς', '\\tau': 'tau', '\\upsilon': 'υ', '\\phi': 'ϕ',
  '\\varphi': 'φ', '\\chi': 'χ', '\\psi': 'ψ', '\\omega': 'ω',
  '\\Gamma': 'Γ', '\\Delta': 'Δ', '\\Theta': 'Θ', '\\Lambda': 'Λ', '\\Xi': 'Ξ',
  '\\Pi': 'Π', '\\Sigma': 'Σ', '\\Upsilon': 'Υ', '\\Phi': 'Φ', '\\Psi': 'Ψ', '\\Omega': 'Ω',
  '\\infty': '∞', '\\partial': '∂', '\\nabla': '∇', '\\ell': 'ℓ', '\\hbar': 'ℏ',
  '\\Re': 'ℜ', '\\Im': 'ℑ', '\\wp': '℘', '\\aleph': 'ℵ',
  '\\forall': '∀', '\\exists': '∃', '\\nexists': '∄', '\\emptyset': '∅', '\\varnothing': '∅',
  '\\in': '∈', '\\notin': '∉', '\\ni': '∋',
  '\\subset': '⊂', '\\supset': '⊃', '\\subseteq': '⊆', '\\supseteq': '⊇',
  '\\subsetneq': '⊊', '\\supsetneq': '⊋', '\\nsubseteq': '⊈',
  '\\cup': '∪', '\\cap': '∩', '\\bigcup': '⋃', '\\bigcap': '⋂',
  '\\sqcup': '⊔', '\\sqcap': '⊓', '\\uplus': '⊎', '\\setminus': '∖',
  '\\vee': '∨', '\\wedge': '∧', '\\bigvee': '⋁', '\\bigwedge': '⋀',
  '\\oplus': '⊕', '\\otimes': '⊗', '\\ominus': '⊖', '\\odot': '⊙',
  '\\bigoplus': '⨁', '\\bigotimes': '⨂', '\\coprod': '∐',
  '\\to': '→', '\\rightarrow': '→', '\\leftarrow': '←', '\\leftrightarrow': '↔',
  '\\longrightarrow': '⟶', '\\longleftarrow': '⟵', '\\longleftrightarrow': '⟷',
  '\\Rightarrow': '⇒', '\\Leftarrow': '⇐', '\\Leftrightarrow': '⇔',
  '\\Longrightarrow': '⟹', '\\Longleftarrow': '⟸', '\\Longleftrightarrow': '⟺',
  '\\iff': '⟺', '\\implies': '⟹', '\\impliedby': '⟸', '\\mapsto': '↦', '\\longmapsto': '⟼',
  '\\hookrightarrow': '↪', '\\hookleftarrow': '↩', '\\twoheadrightarrow': '↠',
  '\\uparrow': '↑', '\\downarrow': '↓', '\\updownarrow': '↕',
  '\\nearrow': '↗', '\\searrow': '↘', '\\swarrow': '↙', '\\nwarrow': '↖',
  '\\leq': '≤', '\\le': '≤', '\\geq': '≥', '\\ge': '≥', '\\neq': '≠', '\\ne': '≠',
  '\\approx': '≈', '\\equiv': '≡', '\\cong': '≅', '\\simeq': '≃', '\\sim': '∼',
  '\\propto': '∝', '\\ll': '≪', '\\gg': '≫', '\\prec': '≺', '\\succ': '≻',
  '\\preceq': '⪯', '\\succeq': '⪰', '\\perp': '⊥', '\\parallel': '∥', '\\mid': '∣', '\\nmid': '∤',
  '\\vdash': '⊢', '\\dashv': '⊣', '\\models': '⊨', '\\triangleleft': '◁', '\\triangleright': '▷',
  '\\trianglelefteq': '⊴', '\\trianglerighteq': '⊵',
  '\\times': '×', '\\div': '÷', '\\cdot': '·', '\\ast': '∗', '\\star': '⋆', '\\circ': '∘', '\\bullet': '•',
  '\\pm': '±', '\\mp': '∓', '\\sum': '∑', '\\prod': '∏', '\\int': '∫', '\\iint': '∬', '\\iiint': '∭', '\\oint': '∮',
  '\\ldots': '…', '\\cdots': '⋯', '\\vdots': '⋮', '\\ddots': '⋱', '\\dots': '…',
  '\\langle': '⟨', '\\rangle': '⟩', '\\lfloor': '⌊', '\\rfloor': '⌋', '\\lceil': '⌈', '\\rceil': '⌉',
  '\\lvert': '|', '\\rvert': '|', '\\lVert': '‖', '\\rVert': '‖', '\\|': '‖',
  '\\{': '{', '\\}': '}', '\\%': '%', '\\&': '&', '\\#': '#', '\\_': '_',
  '\\neg': '¬', '\\lnot': '¬', '\\top': '⊤', '\\bot': '⊥',
  '\\qed': '∎', '\\blacksquare': '■', '\\square': '□', '\\Box': '□', '\\triangle': '△',
  '\\prime': '′', '\\backslash': '\\', '\\colon': ':',
  '\\quad': '\u2003', '\\qquad': '\u2003\u2003', '\\,': '\u2009', '\\;': '\u2004', '\\:': '\u2005', '\\!': ''
};
LATEX_SYMBOLS_MAP['\\tau'] = 'τ';

const LATEX_OPERATOR_NAMES = new Set([
  'min', 'max', 'sup', 'inf', 'lim', 'limsup', 'liminf', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
  'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'log', 'ln', 'exp', 'det', 'dim', 'ker',
  'im', 'Im', 'Re', 'hom', 'Hom', 'End', 'Aut', 'Gal', 'deg', 'gcd', 'lcm', 'Pr', 'arg', 'span', 'rank', 'tr', 'diag', 'mod'
]);

const BLACKBOARD_BOLD_MAP = {
  A: '𝔸', B: '𝔹', C: 'ℂ', D: '𝔻', E: '𝔼', F: '𝔽', G: '𝔾', H: 'ℍ', I: '𝕀', J: '𝕁',
  K: '𝕂', L: '𝕃', M: '𝕄', N: 'ℕ', O: '𝕆', P: 'ℙ', Q: 'ℚ', R: 'ℝ', S: '𝕊', T: '𝕋',
  U: '𝕌', V: '𝕍', W: '𝕎', X: '𝕏', Y: '𝕐', Z: 'ℤ', '1': '𝟙'
};

function escapeHtml(s) {
  return (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function readBraceGroup(str, openBraceIdx) {
  if (openBraceIdx >= str.length || str[openBraceIdx] !== '{') {
    return { content: '', nextIdx: openBraceIdx };
  }
  let depth = 0;
  let i = openBraceIdx;
  while (i < str.length) {
    if (str[i] === '\\' && i + 1 < str.length) {
      i += 2;
      continue;
    }
    if (str[i] === '{') depth++;
    else if (str[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(openBraceIdx + 1, i), nextIdx: i + 1 };
      }
    }
    i++;
  }
  return { content: str.slice(openBraceIdx + 1), nextIdx: str.length };
}

function readLatexArg(str, startIdx) {
  let i = startIdx;
  while (i < str.length && (str[i] === ' ' || str[i] === '\t')) i++;
  if (i >= str.length) return { content: '', nextIdx: i };
  if (str[i] === '{') {
    return readBraceGroup(str, i);
  }
  if (str[i] === '\\') {
    let j = i + 1;
    if (j < str.length && /[a-zA-Z]/.test(str[j])) {
      while (j < str.length && /[a-zA-Z*]/.test(str[j])) j++;
    } else if (j < str.length) {
      j++;
    }
    return { content: str.slice(i, j), nextIdx: j };
  }
  return { content: str[i], nextIdx: i + 1 };
}

function compileLatexMathToHTML(tex) {
  if (!tex) return '';
  let s = tex.trim();

  const envRe = /\\begin\{(cases|matrix|pmatrix|bmatrix|vmatrix|aligned|align\*?|gather\*?|equation\*?|split)\}([\s\S]*?)\\end\{\1\}/g;
  if (envRe.test(s)) {
    return s.replace(envRe, (_, envName, body) => {
      const rows = body
        .trim()
        .split(/\\\\/)
        .map((r) => r.trim())
        .filter(Boolean);
      const tableRows = rows
        .map((r) => {
          const cols = r.split('&').map((c) => `<td>${compileLatexMathToHTML(c.trim())}</td>`).join('');
          return `<tr>${cols}</tr>`;
        })
        .join('');
      let leftDelim = '';
      let rightDelim = '';
      if (envName === 'cases') leftDelim = '{';
      else if (envName === 'pmatrix') {
        leftDelim = '(';
        rightDelim = ')';
      } else if (envName === 'bmatrix') {
        leftDelim = '[';
        rightDelim = ']';
      } else if (envName === 'vmatrix') {
        leftDelim = '|';
        rightDelim = '|';
      }
      return `<span style="display:inline-flex;align-items:center;">${
        leftDelim ? `<span style="font-size:1.35em;font-style:normal;margin-right:2px;">${leftDelim}</span>` : ''
      }<table class="lmm-math-matrix"><tbody>${tableRows}</tbody></table>${
        rightDelim ? `<span style="font-size:1.35em;font-style:normal;margin-left:2px;">${rightDelim}</span>` : ''
      }</span>`;
    });
  }

  s = s.replace(/\\left\s*(\\\{|\\\}|\\lvert|\\rvert|\\lVert|\\rVert|\\langle|\\rangle|\\lfloor|\\rfloor|\\lceil|\\rceil|[()[\]|.])/g, (_, d) => (d === '.' ? '' : d));
  s = s.replace(/\\right\s*(\\\{|\\\}|\\lvert|\\rvert|\\lVert|\\rVert|\\langle|\\rangle|\\lfloor|\\rfloor|\\lceil|\\rceil|[()[\]|.])/g, (_, d) => (d === '.' ? '' : d));
  s = s.replace(/\\(?:big|Big|bigg|Bigg)[lrm]?\s*(\\\{|\\\}|[()[\]|])/g, '$1');

  let out = '';
  let i = 0;

  while (i < s.length) {
    const ch = s[i];

    if (ch === '\\' && s[i + 1] === '\\') {
      out += '<br/>';
      i += 2;
      if (s[i] === '[') {
        const closeBr = s.indexOf(']', i);
        if (closeBr !== -1) i = closeBr + 1;
      }
      continue;
    }

    if (ch === '\\' && i + 1 < s.length && !/[a-zA-Z]/.test(s[i + 1])) {
      const two = s.slice(i, i + 2);
      if (LATEX_SYMBOLS_MAP[two] !== undefined) {
        out += escapeHtml(LATEX_SYMBOLS_MAP[two]);
      } else if (s[i + 1] === ' ') {
        out += '&nbsp;';
      } else {
        out += escapeHtml(s[i + 1]);
      }
      i += 2;
      continue;
    }

    if (ch === '\\') {
      let j = i + 1;
      while (j < s.length && /[a-zA-Z*]/.test(s[j])) j++;
      const cmd = s.slice(i + 1, j);
      const fullCmd = '\\' + cmd;
      i = j;

      if (
        cmd === 'displaystyle' ||
        cmd === 'textstyle' ||
        cmd === 'scriptstyle' ||
        cmd === 'scriptscriptstyle' ||
        cmd === 'limits' ||
        cmd === 'nolimits'
      ) {
        continue;
      }

      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac' || cmd === 'cfrac') {
        const arg1 = readLatexArg(s, i);
        const arg2 = readLatexArg(s, arg1.nextIdx);
        i = arg2.nextIdx;
        out += `<span class="lmm-math-frac"><span class="lmm-math-frac-num">${compileLatexMathToHTML(
          arg1.content
        )}</span><span class="lmm-math-frac-den">${compileLatexMathToHTML(arg2.content)}</span></span>`;
        continue;
      }

      if (cmd === 'binom' || cmd === 'dbinom' || cmd === 'tbinom') {
        const arg1 = readLatexArg(s, i);
        const arg2 = readLatexArg(s, arg1.nextIdx);
        i = arg2.nextIdx;
        out += `<span style="display:inline-flex;align-items:center;">(<span class="lmm-math-frac"><span style="padding:0 2px;">${compileLatexMathToHTML(
          arg1.content
        )}</span><span style="padding:0 2px;">${compileLatexMathToHTML(arg2.content)}</span></span>)</span>`;
        continue;
      }

      if (cmd === 'sqrt') {
        let rootIndexHtml = '';
        while (i < s.length && s[i] === ' ') i++;
        if (s[i] === '[') {
          const closeIdx = s.indexOf(']', i + 1);
          if (closeIdx !== -1) {
            rootIndexHtml = `<sup>${compileLatexMathToHTML(s.slice(i + 1, closeIdx))}</sup>`;
            i = closeIdx + 1;
          }
        }
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<span class="lmm-math-sqrt">${rootIndexHtml}<span class="lmm-math-sqrt-radix">√</span><span class="lmm-math-sqrt-body">${compileLatexMathToHTML(
          arg.content
        )}</span></span>`;
        continue;
      }

      if (cmd === 'mathrm' || cmd === 'textrm' || cmd === 'text' || cmd === 'operatorname' || cmd === 'mathsf' || cmd === 'mathtt') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<span class="lmm-math-rm">${compileLatexMathToHTML(arg.content)}</span>`;
        continue;
      }

      if (cmd === 'mathbf' || cmd === 'textbf' || cmd === 'boldsymbol' || cmd === 'bm') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<span class="lmm-math-bf">${compileLatexMathToHTML(arg.content)}</span>`;
        continue;
      }

      if (cmd === 'mathit' || cmd === 'textit' || cmd === 'emph') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<i>${compileLatexMathToHTML(arg.content)}</i>`;
        continue;
      }

      if (cmd === 'mathcal' || cmd === 'mathscr') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<span class="lmm-math-cal">${compileLatexMathToHTML(arg.content)}</span>`;
        continue;
      }

      if (cmd === 'mathbb') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        const rawInner = arg.content.trim();
        const mapped = rawInner
          .split('')
          .map((c) => BLACKBOARD_BOLD_MAP[c] || c)
          .join('');
        out += `<span class="lmm-math-bb">${escapeHtml(mapped)}</span>`;
        continue;
      }

      if (cmd === 'overline' || cmd === 'bar') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<span class="lmm-math-overline">${compileLatexMathToHTML(arg.content)}</span>`;
        continue;
      }

      if (cmd === 'underline') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<span style="text-decoration:underline;">${compileLatexMathToHTML(arg.content)}</span>`;
        continue;
      }

      if (cmd === 'hat' || cmd === 'widehat') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<span>${compileLatexMathToHTML(arg.content)}&#770;</span>`;
        continue;
      }

      if (cmd === 'tilde' || cmd === 'widetilde') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<span>${compileLatexMathToHTML(arg.content)}&#771;</span>`;
        continue;
      }

      if (cmd === 'vec' || cmd === 'overrightarrow') {
        const arg = readLatexArg(s, i);
        i = arg.nextIdx;
        out += `<span>${compileLatexMathToHTML(arg.content)}&#8407;</span>`;
        continue;
      }

      if (cmd === 'overset' || cmd === 'stackrel') {
        const topArg = readLatexArg(s, i);
        const botArg = readLatexArg(s, topArg.nextIdx);
        i = botArg.nextIdx;
        out += `<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:bottom;"><span style="font-size:0.72em;line-height:1;">${compileLatexMathToHTML(
          topArg.content
        )}</span><span>${compileLatexMathToHTML(botArg.content)}</span></span>`;
        continue;
      }

      if (cmd === 'underset') {
        const botArg = readLatexArg(s, i);
        const topArg = readLatexArg(s, botArg.nextIdx);
        i = topArg.nextIdx;
        out += `<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:top;"><span>${compileLatexMathToHTML(
          topArg.content
        )}</span><span style="font-size:0.72em;line-height:1;">${compileLatexMathToHTML(botArg.content)}</span></span>`;
        continue;
      }

      if (LATEX_OPERATOR_NAMES.has(cmd)) {
        out += `<span class="lmm-math-rm">${escapeHtml(cmd.trim())}</span>`;
        continue;
      }

      if (LATEX_SYMBOLS_MAP[fullCmd] !== undefined) {
        out += `<span style="font-style:normal;">${escapeHtml(LATEX_SYMBOLS_MAP[fullCmd])}</span>`;
        continue;
      }

      out += `<span class="lmm-math-rm">${escapeHtml(cmd)}</span>`;
      continue;
    }

    if (ch === '_' || ch === '^') {
      const tag = ch === '_' ? 'sub' : 'sup';
      const arg = readLatexArg(s, i + 1);
      i = arg.nextIdx;
      out += `<${tag}>${compileLatexMathToHTML(arg.content)}</${tag}>`;
      continue;
    }

    if (ch === '{') {
      const grp = readBraceGroup(s, i);
      i = grp.nextIdx;
      out += compileLatexMathToHTML(grp.content);
      continue;
    }

    if (ch === '~') {
      out += '&nbsp;';
      i++;
      continue;
    }

    if (ch === '&') {
      out += '&nbsp;&nbsp;';
      i++;
      continue;
    }

    if (/[0-9()+=\-*/|<>.,:;?![\]]/.test(ch)) {
      out += `<span style="font-style:normal;">${escapeHtml(ch)}</span>`;
    } else {
      out += escapeHtml(ch);
    }
    i++;
  }

  return out;
}

let _lmmMathFlushScheduled = false;

function flushRenderMathNow() {
  _lmmMathFlushScheduled = false;
  if (typeof finishRenderMath === 'function') {
    try {
      finishRenderMath();
    } catch (e) {}
  }
}

function scheduleFinishRenderMath() {
  if (_lmmMathFlushScheduled) return;
  _lmmMathFlushScheduled = true;
  const run = () => {
    if (!_lmmMathFlushScheduled) return;
    _lmmMathFlushScheduled = false;
    if (typeof finishRenderMath === 'function') {
      try {
        finishRenderMath();
      } catch (e) {}
    }
  };
  if (typeof queueMicrotask === 'function') {
    queueMicrotask(run);
  } else {
    Promise.resolve().then(run);
  }
}

const LATEX_DISPLAY_LIMIT_OPS = new Set([
  'sum', 'prod', 'coprod', 'bigcup', 'bigcap', 'bigsqcup', 'bigvee', 'bigwedge',
  'bigoplus', 'bigotimes', 'bigodot', 'biguplus',
  'lim', 'limsup', 'liminf', 'sup', 'inf', 'max', 'min', 'det', 'Pr', 'gcd', 'injlim', 'projlim'
]);

const LATEX_TEXT_ARG_CMDS = new Set([
  'text', 'textrm', 'textbf', 'textit', 'texttt', 'textsf', 'emph',
  'mbox', 'hbox', 'label', 'ref', 'eqref', 'tag', 'tag*',
  'operatorname', 'operatorname*', 'begin', 'end'
]);

function prepareLatexForNoShrink(latexSource, isDisplay, options = {}) {
  if (!latexSource || typeof latexSource !== 'string') return latexSource;
  const trimmedStart = latexSource.trimStart();
  if (/^\\(?:textstyle|scriptstyle|scriptscriptstyle)(?![a-zA-Z])/.test(trimmedStart)) {
    return latexSource;
  }

  const hasExplicitDisplayStyle = /^\\displaystyle(?![a-zA-Z])/.test(trimmedStart);
  const isInlineMode = !isDisplay && !(options && options.isDisplayBlock);

  const braceStack = [];
  let scriptDepth = 0;
  let textDepth = 0;
  let out = '';
  let i = 0;
  const len = latexSource.length;

  while (i < len) {
    const ch = latexSource[i];

    if (textDepth === 0 && (ch === '^' || ch === '_')) {
      out += ch;
      i++;
      while (i < len && (latexSource[i] === ' ' || latexSource[i] === '\t')) {
        out += latexSource[i];
        i++;
      }
      if (i >= len) break;
      if (latexSource[i] === '{') {
        out += '{';
        braceStack.push({ isScript: true, isText: false });
        scriptDepth++;
        i++;
      } else if (latexSource[i] === '\\') {
        const cmdStart = i;
        let j = i + 1;
        if (j < len && /[a-zA-Z]/.test(latexSource[j])) {
          while (j < len && /[a-zA-Z]/.test(latexSource[j])) j++;
          const cmd = latexSource.slice(i + 1, j);
          if (cmd === 'frac' || cmd === 'binom') {
            const arg1 = readLatexArg(latexSource, j);
            const arg2 = readLatexArg(latexSource, arg1.nextIdx);
            out += latexSource.slice(cmdStart, arg2.nextIdx);
            i = arg2.nextIdx;
            continue;
          }
        } else if (j < len) {
          j++;
        }
        out += latexSource.slice(cmdStart, j);
        i = j;
      } else {
        out += latexSource[i];
        i++;
      }
      continue;
    }

    if (ch === '{') {
      out += '{';
      braceStack.push({ isScript: false, isText: false });
      i++;
      continue;
    }

    if (ch === '}') {
      out += '}';
      const popped = braceStack.pop();
      if (popped) {
        if (popped.isScript && scriptDepth > 0) scriptDepth--;
        if (popped.isText && textDepth > 0) textDepth--;
      }
      i++;
      continue;
    }

    if (ch === '\\') {
      if (i + 1 >= len || !/[a-zA-Z]/.test(latexSource[i + 1])) {
        const end = Math.min(len, i + 2);
        out += latexSource.slice(i, end);
        i = end;
        continue;
      }

      let j = i + 1;
      while (j < len && /[a-zA-Z]/.test(latexSource[j])) j++;
      let cmd = latexSource.slice(i + 1, j);
      if ((cmd === 'operatorname' || cmd === 'tag') && j < len && latexSource[j] === '*') {
        cmd += '*';
        j++;
      }
      i = j;

      if (textDepth > 0) {
        out += '\\' + cmd;
        continue;
      }

      if (LATEX_TEXT_ARG_CMDS.has(cmd)) {
        out += '\\' + cmd;
        while (i < len && (latexSource[i] === ' ' || latexSource[i] === '\t')) {
          out += latexSource[i];
          i++;
        }
        if (i < len && latexSource[i] === '{') {
          out += '{';
          braceStack.push({ isScript: false, isText: true });
          textDepth++;
          i++;
        }
        continue;
      }

      if (scriptDepth === 0) {
        if (cmd === 'frac') {
          out += '\\dfrac';
        } else if (cmd === 'binom') {
          out += '\\dbinom';
        } else if (isInlineMode && LATEX_DISPLAY_LIMIT_OPS.has(cmd)) {
          const rest = latexSource.slice(i).trimStart();
          if (/^\\(?:no)?limits(?![a-zA-Z])/.test(rest)) {
            out += '\\' + cmd;
          } else {
            out += '\\' + cmd + '\\nolimits';
          }
        } else {
          out += '\\' + cmd;
        }
      } else {
        out += '\\' + cmd;
      }
      continue;
    }

    out += ch;
    i++;
  }

  if (isInlineMode && !hasExplicitDisplayStyle) {
    return '\\displaystyle ' + out;
  }
  return out;
}

function renderLatexInto(targetEl, latexSource, isDisplay, options = {}) {
  targetEl.className = (targetEl.className + ' ' + (isDisplay ? 'lmm-math-display' : 'lmm-math-inline')).trim();
  try {
    if (typeof renderMath === 'function' && window.MathJax && window.MathJax.tex2chtml) {
      const mathSource = prepareLatexForNoShrink(latexSource, isDisplay, options);
      const m = renderMath(mathSource, isDisplay);
      if (m && !m.querySelector('mjx-merror')) {
        targetEl.appendChild(m);
        scheduleFinishRenderMath();
        return;
      }
    }
  } catch (e) {}
  targetEl.innerHTML = compileLatexMathToHTML(latexSource);
}

function renderInlineRichLabel(containerEl, rawText) {
  containerEl.innerHTML = '';
  if (!rawText) return;
  const clean = stripMarkup(rawText);
  if (/(\$|\\\[|\\\(|\^\{?|\^[a-zA-Z0-9]|[a-zA-Z0-9)\]}]_([a-zA-Z0-9{]|\\[a-zA-Z])|\\[a-zA-Z]+)/.test(clean)) {
    renderInlineAndMathTokens(containerEl, clean, null, { ownerType: 'label', ownerId: 'label', field: 'label', inlineOnly: true });
  } else {
    containerEl.textContent = clean;
  }
}

function splitTopLevelLatexRows(body) {
  const rows = [];
  let braceDepth = 0;
  let envDepth = 0;
  let start = 0;
  let i = 0;
  while (i < body.length) {
    if (body[i] === '\\') {
      if (body[i + 1] === '\\' && braceDepth === 0 && envDepth === 0) {
        rows.push(body.slice(start, i));
        i += 2;
        if (body[i] === '[') {
          const closeBr = body.indexOf(']', i);
          if (closeBr !== -1) i = closeBr + 1;
        }
        start = i;
        continue;
      }
      if (body.startsWith('\\begin{', i)) {
        envDepth++;
        i += 7;
        continue;
      }
      if (body.startsWith('\\end{', i)) {
        envDepth = Math.max(0, envDepth - 1);
        i += 5;
        continue;
      }
      i += 2;
      continue;
    }
    if (body[i] === '{') braceDepth++;
    else if (body[i] === '}') braceDepth = Math.max(0, braceDepth - 1);
    i++;
  }
  const tail = body.slice(start);
  if (tail.trim()) rows.push(tail);
  return rows;
}

function splitTopLevelAlignCols(row) {
  const cols = [];
  let braceDepth = 0;
  let envDepth = 0;
  let start = 0;
  let i = 0;
  while (i < row.length) {
    if (row[i] === '\\') {
      if (row.startsWith('\\begin{', i)) {
        envDepth++;
        i += 7;
        continue;
      }
      if (row.startsWith('\\end{', i)) {
        envDepth = Math.max(0, envDepth - 1);
        i += 5;
        continue;
      }
      i += 2;
      continue;
    }
    if (row[i] === '{') braceDepth++;
    else if (row[i] === '}') braceDepth = Math.max(0, braceDepth - 1);
    else if (row[i] === '&' && braceDepth === 0 && envDepth === 0) {
      cols.push(row.slice(start, i));
      start = i + 1;
    }
    i++;
  }
  cols.push(row.slice(start));
  return cols;
}

function extractEqMetadata(tex, isNumberedByDefault, mathState) {
  let cleaned = tex;
  const labels = [];
  cleaned = cleaned.replace(/\\label\{([^}]+)\}/g, (_, lbl) => {
    labels.push(lbl.trim());
    return '';
  });

  let hasNoNum = false;
  cleaned = cleaned.replace(/\\(?:nonumber|notag)\b/g, () => {
    hasNoNum = true;
    return '';
  });

  let customTag = null;
  cleaned = cleaned.replace(/\\tag\*?\{([^}]+)\}/g, (_, t) => {
    customTag = t.trim();
    return '';
  });

  let eqNoStr = null;
  if (customTag !== null) {
    eqNoStr = `(${customTag})`;
  } else if (isNumberedByDefault && !hasNoNum && mathState) {
    mathState.eqCounter += 1;
    eqNoStr = `(${mathState.eqCounter})`;
  }

  if (eqNoStr && mathState) {
    labels.forEach((lbl) => {
      mathState.labels[lbl] = eqNoStr.replace(/^\(|\)$/g, '');
    });
  }

  return { cleaned: cleaned.trim(), eqNoStr };
}

function renderDisplayMathBlock(containerEl, rawDisplay, mathState) {
  const envMatch = rawDisplay.match(/^\\begin\{(equation\*?|align\*?|aligned|gather\*?|multline\*?|cases|matrix|pmatrix|bmatrix|vmatrix)\}([\s\S]*)\\end\{\1\}$/);

  if (envMatch) {
    const envName = envMatch[1];
    const body = envMatch[2];
    const isStarred = envName.endsWith('*');

    // Multi-row numbered/aligned environments: align, align*, gather, gather*
    if (envName === 'align' || envName === 'align*' || envName === 'gather' || envName === 'gather*') {
      const isAlign = envName.startsWith('align');
      const isNumberedEnv = !isStarred;
      const rows = splitTopLevelLatexRows(body).filter((r) => r.trim().length > 0);

      if (rows.length > 0) {
        const table = document.createElement('table');
        table.className = 'lmm-math-align-table';
        const tbody = document.createElement('tbody');

        const parsedRows = rows.map((r) => {
          const meta = extractEqMetadata(r, isNumberedEnv, mathState);
          const cols = isAlign ? splitTopLevelAlignCols(meta.cleaned) : [meta.cleaned];
          return { cols, eqNoStr: meta.eqNoStr };
        });

        const maxCols = Math.max(...parsedRows.map((pr) => pr.cols.length));
        const hasAnyEqNo = parsedRows.some((pr) => pr.eqNoStr !== null);

        parsedRows.forEach((pr) => {
          const tr = document.createElement('tr');
          for (let cIdx = 0; cIdx < maxCols; cIdx++) {
            const td = document.createElement('td');
            const colTex = (pr.cols[cIdx] || '').trim();
            if (isAlign) {
              td.className = cIdx % 2 === 0 ? 'is-align-right' : 'is-align-left';
            } else {
              td.className = 'is-gather-cell';
            }
            if (colTex) {
              const span = document.createElement('span');
              renderLatexInto(span, `\\displaystyle ${colTex}`, false, { isDisplayBlock: true });
              td.appendChild(span);
            }
            tr.appendChild(td);
          }
          if (hasAnyEqNo) {
            const eqTd = document.createElement('td');
            eqTd.className = 'is-eqno-cell';
            eqTd.textContent = pr.eqNoStr || '';
            tr.appendChild(eqTd);
          }
          tbody.appendChild(tr);
        });

        table.appendChild(tbody);
        containerEl.appendChild(table);
        return;
      }
    }

    // Single-number environments: equation, equation*, multline, multline*
    if (envName === 'equation' || envName === 'equation*' || envName === 'multline' || envName === 'multline*') {
      const meta = extractEqMetadata(body, !isStarred, mathState);
      if (meta.eqNoStr) {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'lmm-math-display-row';
        const contentDiv = document.createElement('div');
        contentDiv.className = 'lmm-math-display-content';
        renderLatexInto(contentDiv, meta.cleaned, true);
        const eqSpan = document.createElement('span');
        eqSpan.className = 'lmm-math-eqno';
        eqSpan.textContent = meta.eqNoStr;
        rowDiv.append(contentDiv, eqSpan);
        containerEl.appendChild(rowDiv);
      } else {
        const mathEl = document.createElement('div');
        renderLatexInto(mathEl, meta.cleaned, true);
        containerEl.appendChild(mathEl);
      }
      return;
    }

    // Other environments (cases, matrix, aligned, etc.)
    const mathEl = document.createElement('div');
    renderLatexInto(mathEl, rawDisplay, true);
    containerEl.appendChild(mathEl);
    return;
  }

  // $$...$$ or \[...\]
  let latexSource = rawDisplay;
  if (rawDisplay.startsWith('$$') && rawDisplay.endsWith('$$')) {
    latexSource = rawDisplay.slice(2, -2);
  } else if (rawDisplay.startsWith('\\[') && rawDisplay.endsWith('\\]')) {
    latexSource = rawDisplay.slice(2, -2);
  }
  const meta = extractEqMetadata(latexSource, false, mathState);
  if (meta.eqNoStr) {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'lmm-math-display-row';
    const contentDiv = document.createElement('div');
    contentDiv.className = 'lmm-math-display-content';
    renderLatexInto(contentDiv, meta.cleaned, true);
    const eqSpan = document.createElement('span');
    eqSpan.className = 'lmm-math-eqno';
    eqSpan.textContent = meta.eqNoStr;
    rowDiv.append(contentDiv, eqSpan);
    containerEl.appendChild(rowDiv);
  } else {
    const mathEl = document.createElement('div');
    renderLatexInto(mathEl, meta.cleaned, true);
    containerEl.appendChild(mathEl);
  }
}

function extractLeadingBraceGroup(str) {
  const s = (str || '').trimStart();
  if (!s.startsWith('{')) return { content: '', rest: str || '' };
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\') {
      i++;
      continue;
    }
    if (s[i] === '{') depth++;
    else if (s[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: s.slice(1, i), rest: s.slice(i + 1) };
      }
    }
  }
  return { content: '', rest: str || '' };
}

function parseTabularColSpec(specRaw) {
  let spec = (specRaw || '').trim();
  // Expand simple *{N}{...} repeats
  spec = spec.replace(/\*\{(\d+)\}\{([^{}]*)\}/g, (_, n, pat) => {
    const count = Math.min(30, Math.max(0, parseInt(n, 10) || 0));
    return pat.repeat(count);
  });

  const cols = [];
  let pendingLeftBars = 0;
  let i = 0;
  while (i < spec.length) {
    const ch = spec[i];
    if (ch === '|') {
      if (cols.length > 0 && pendingLeftBars === 0) {
        cols[cols.length - 1].rightBars++;
      } else {
        pendingLeftBars++;
      }
      i++;
      continue;
    }
    if (ch === 'l' || ch === 'c' || ch === 'r') {
      cols.push({
        align: ch === 'c' ? 'center' : ch === 'r' ? 'right' : 'left',
        leftBars: pendingLeftBars,
        rightBars: 0
      });
      pendingLeftBars = 0;
      i++;
      continue;
    }
    if ((ch === 'p' || ch === 'm' || ch === 'b') && spec[i + 1] === '{') {
      const { rest } = extractLeadingBraceGroup(spec.slice(i + 1));
      cols.push({ align: 'left', leftBars: pendingLeftBars, rightBars: 0 });
      pendingLeftBars = 0;
      i = spec.length - rest.length;
      continue;
    }
    if (ch === '@') {
      if (spec[i + 1] === '{') {
        const { rest } = extractLeadingBraceGroup(spec.slice(i + 1));
        i = spec.length - rest.length;
        continue;
      }
    }
    i++;
  }
  return cols;
}

function renderLatexTabular(containerEl, envBody, viewInstance, nextCtx) {
  const { content: colSpecRaw, rest: tableBodyRaw } = extractLeadingBraceGroup(envBody);
  const colSpecs = parseTabularColSpec(colSpecRaw);
  const rawRows = splitTopLevelLatexRows(tableBodyRaw);

  const hlineRe = /^(?:\s*(?:\\hline|\\toprule|\\midrule|\\bottomrule|\\cline\{[^}]*\})\s*)+/;
  const trailingHlineRe = /(?:\s*(?:\\hline|\\toprule|\\midrule|\\bottomrule|\\cline\{[^}]*\})\s*)+$/;

  const parsedRows = [];
  let pendingTopRule = null;

  const detectRuleWeight = (str) => {
    if (/\\toprule|\\bottomrule/.test(str)) return 'heavy';
    if (/\\hline|\\midrule|\\cline/.test(str)) return 'normal';
    return null;
  };

  for (const rawRow of rawRows) {
    let r = rawRow.trim();
    if (!r) continue;

    const leadMatch = r.match(hlineRe);
    if (leadMatch) {
      const w = detectRuleWeight(leadMatch[0]);
      if (w) pendingTopRule = w;
      r = r.slice(leadMatch[0].length).trim();
    }

    let bottomRule = null;
    const trailMatch = r.match(trailingHlineRe);
    if (trailMatch) {
      bottomRule = detectRuleWeight(trailMatch[0]);
      r = r.slice(0, r.length - trailMatch[0].length).trim();
    }

    if (!r) {
      if (parsedRows.length > 0 && (pendingTopRule || bottomRule)) {
        parsedRows[parsedRows.length - 1].bottomRule = bottomRule || pendingTopRule;
        pendingTopRule = null;
      }
      continue;
    }

    parsedRows.push({
      cells: splitTopLevelAlignCols(r),
      topRule: pendingTopRule,
      bottomRule
    });
    pendingTopRule = null;
  }

  if (parsedRows.length > 0 && pendingTopRule) {
    parsedRows[parsedRows.length - 1].bottomRule = pendingTopRule;
  }

  const wrap = document.createElement('div');
  wrap.className = 'lmm-latex-tabular-wrap';
  const table = document.createElement('table');
  table.className = 'lmm-latex-tabular';
  const tbody = document.createElement('tbody');

  parsedRows.forEach((rowObj) => {
    const tr = document.createElement('tr');
    if (rowObj.topRule === 'heavy') tr.classList.add('has-top-heavy-rule');
    else if (rowObj.topRule === 'normal') tr.classList.add('has-top-rule');
    if (rowObj.bottomRule === 'heavy') tr.classList.add('has-bottom-heavy-rule');
    else if (rowObj.bottomRule === 'normal') tr.classList.add('has-bottom-rule');

    let colCursor = 0;
    rowObj.cells.forEach((rawCell) => {
      let cellText = rawCell.trim();
      let colSpan = 1;
      let alignOverride = null;
      let leftBarsOverride = null;
      let rightBarsOverride = null;

      if (cellText.startsWith('\\multicolumn')) {
        const mSpan = cellText.match(/^\\multicolumn\s*\{(\d+)\}/);
        if (mSpan) {
          colSpan = Math.max(1, parseInt(mSpan[1], 10) || 1);
          const afterSpan = cellText.slice(mSpan[0].length);
          const gAlign = extractLeadingBraceGroup(afterSpan);
          const gContent = extractLeadingBraceGroup(gAlign.rest);
          const mcCols = parseTabularColSpec(gAlign.content);
          if (mcCols.length > 0) {
            alignOverride = mcCols[0].align;
            leftBarsOverride = mcCols[0].leftBars;
            rightBarsOverride = mcCols[0].rightBars;
          }
          cellText = gContent.content.trim();
        }
      }

      const td = document.createElement('td');
      if (colSpan > 1) td.colSpan = colSpan;
      const spec = colSpecs[colCursor] || { align: 'left', leftBars: 0, rightBars: 0 };
      const endSpec = colSpecs[colCursor + colSpan - 1] || spec;
      td.style.textAlign = alignOverride || spec.align;

      const lBars = leftBarsOverride !== null ? leftBarsOverride : spec.leftBars;
      const rBars = rightBarsOverride !== null ? rightBarsOverride : endSpec.rightBars;
      if (lBars >= 2) td.style.borderLeft = '3px double #94a3b8';
      else if (lBars === 1) td.style.borderLeft = '1px solid #cbd5e1';
      if (rBars >= 2) td.style.borderRight = '3px double #94a3b8';
      else if (rBars === 1) td.style.borderRight = '1px solid #cbd5e1';

      if (cellText) {
        renderInlineAndMathTokens(td, cellText, viewInstance, nextCtx);
      }
      tr.appendChild(td);
      colCursor += colSpan;
    });
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  wrap.appendChild(table);
  containerEl.appendChild(wrap);
}

function parseTexHeaderMacros(texText) {
  const macroMap = new Map();
  if (!texText || typeof texText !== 'string') return macroMap;
  const lines = texText.split(/\r?\n/);
  for (let i = 0; i < Math.min(lines.length, 60); i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('\\begin{lmmproblem}')) break;
    const m = trimmed.match(/^%\s*@lmm-macro:\s*(\\[A-Za-z@]+)\s*=>\s*(.+)$/);
    if (m) {
      const cmd = m[1].trim();
      const repl = m[2].trim();
      if (cmd && repl) {
        macroMap.set(cmd, repl);
      }
    }
  }
  return macroMap;
}

function expandTexMacros(body, macroMap) {
  if (!body || !macroMap || macroMap.size === 0) return body;
  const sortedCmds = Array.from(macroMap.keys()).sort((a, b) => b.length - a.length);
  let out = body;
  for (const cmd of sortedCmds) {
    const replacement = macroMap.get(cmd);
    if (replacement === undefined) continue;
    const escaped = cmd.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`${escaped}(?![A-Za-z])`, 'g');
    out = out.replace(re, () => replacement);
  }
  return out;
}

function parseTexProblemAttrs(attrStr) {
  const attrs = {};
  if (!attrStr || typeof attrStr !== 'string') return attrs;
  let i = 0;
  const n = attrStr.length;
  while (i < n) {
    while (i < n && ' \t\r\n,'.includes(attrStr[i])) i++;
    if (i >= n) break;
    const kStart = i;
    while (i < n && !'=,\r\n'.includes(attrStr[i])) i++;
    const key = attrStr.slice(kStart, i).trim();
    if (i >= n || attrStr[i] !== '=') break;
    i++;
    while (i < n && (attrStr[i] === ' ' || attrStr[i] === '\t')) i++;
    if (i < n && attrStr[i] === '{') {
      let depth = 0;
      const vStart = i + 1;
      while (i < n) {
        if (attrStr[i] === '\\' && i + 1 < n) {
          i += 2;
          continue;
        }
        if (attrStr[i] === '{') depth++;
        else if (attrStr[i] === '}') {
          depth--;
          if (depth === 0) {
            attrs[key] = attrStr.slice(vStart, i).trim();
            i++;
            break;
          }
        }
        i++;
      }
    } else {
      const vStart = i;
      while (i < n && attrStr[i] !== ',') i++;
      attrs[key] = attrStr.slice(vStart, i).trim();
    }
  }
  return attrs;
}

function toNumTuple(numStr) {
  if (!numStr || typeof numStr !== 'string') return [];
  return numStr
    .trim()
    .split(/[.\-]/)
    .filter(Boolean)
    .map((seg) => (/^\d+$/.test(seg) ? parseInt(seg, 10) : seg.toLowerCase()));
}

function compareNumTuples(a, b) {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i];
    const vb = b[i];
    if (va === undefined) return -1;
    if (vb === undefined) return 1;
    if (typeof va === 'number' && typeof vb === 'number') {
      if (va !== vb) return va - vb;
    } else {
      const sa = String(va);
      const sb = String(vb);
      if (sa < sb) return -1;
      if (sa > sb) return 1;
    }
  }
  return 0;
}

function rewriteTexFigurePaths(body, texDir = '') {
  if (!body || typeof body !== 'string') return body;
  return body.replace(/\\includegraphics(\[[^\]]*\])?\{([^}]+)\}/g, (full, opts, rawPath) => {
    const cleanRel = normalizeVaultRelPath(rawPath);
    const combined = texDir ? normalizeVaultRelPath(`${texDir}/${cleanRel}`) : cleanRel;
    return `\\includegraphics${opts || ''}{${combined || rawPath.trim()}}`;
  });
}

function parseSingleTexQuickQuery(rawQuery, defaultBank = '') {
  const trimmed = (rawQuery || '').trim();
  if (!trimmed) return { status: 'empty' };
  const fullMatch = trimmed.match(/^([a-z0-9-]+)\s+(ex|eg)\s+([^\s]+)$/i);
  if (fullMatch) {
    return {
      status: 'valid',
      bank: fullMatch[1].toLowerCase(),
      type: fullMatch[2].toLowerCase(),
      num: fullMatch[3].trim(),
      inferredBank: false
    };
  }
  const shortMatch = trimmed.match(/^(ex|eg)\s+([^\s]+)$/i);
  if (shortMatch) {
    if (defaultBank) {
      return {
        status: 'valid',
        bank: String(defaultBank).toLowerCase(),
        type: shortMatch[1].toLowerCase(),
        num: shortMatch[2].trim(),
        inferredBank: true
      };
    }
    return { status: 'incomplete' };
  }
  const missingType = trimmed.match(/^([a-z0-9-]+)\s+(\d[\w.\-]*)$/i);
  if (missingType) {
    const bank = missingType[1].toLowerCase();
    const num = missingType[2].trim();
    return {
      status: 'missing-type',
      bank,
      num,
      hint: `Specify ex or eg (e.g. ${bank} ex ${num})`
    };
  }
  return { status: 'incomplete' };
}

function expandShorthandNumWithRef(candidate, refNum) {
  const candParts = candidate.split('.').filter(Boolean);
  const refParts = refNum ? refNum.split('.').filter(Boolean) : [];
  if (refParts.length > candParts.length && candParts.length > 0) {
    const prefix = refParts.slice(0, refParts.length - candParts.length);
    return prefix.concat(candParts).join('.');
  }
  return candidate;
}

function parseProblemQueryExpression(expr, bankEntry) {
  const trimmed = (expr || '').trim();
  if (!trimmed) {
    return { items: [], error: 'Enter a range expression (e.g. ex ch3, ex 3.2.1-3.2.6, 3.2.9).' };
  }
  if (!bankEntry || !Array.isArray(bankEntry.items)) {
    return { items: [], error: 'No .tex problem bank selected.' };
  }

  const parts = trimmed
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const matchedMap = new Map();
  let stickyType = null;
  let lastRefNum = null;

  for (const part of parts) {
    if (/\bthm\b/i.test(part)) {
      return { items: [], error: 'Only ex and eg are supported (thm is not indexed).' };
    }

    let rest = part;
    let segType = null;
    const typeLead = rest.match(/^(ex|eg)\s+(.+)$/i);
    if (typeLead) {
      segType = typeLead[1].toLowerCase();
      stickyType = segType;
      rest = typeLead[2].trim();
    } else {
      segType = stickyType;
    }

    const chMatch = rest.match(/^ch(\d+)(?:\s*-\s*(?:ch)?(\d+))?$/i);
    if (chMatch) {
      const cStart = parseInt(chMatch[1], 10);
      const cEnd = chMatch[2] ? parseInt(chMatch[2], 10) : cStart;
      const lo = Math.min(cStart, cEnd);
      const hi = Math.max(cStart, cEnd);
      const allowedType = typeLead ? segType : null;
      bankEntry.items.forEach((item) => {
        if (allowedType && item.type !== allowedType) return;
        const chNum = parseInt(item.ch, 10);
        if (!Number.isNaN(chNum) && chNum >= lo && chNum <= hi) {
          matchedMap.set(item.id, item);
        }
      });
      lastRefNum = null;
      continue;
    }

    if (!segType) {
      return { items: [], error: `Specify ex or eg before "${part}" (e.g. ex ${part}).` };
    }

    const rangeMatch = rest.match(/^([0-9]+(?:\.[0-9]+)*)\s*-\s*([0-9]+(?:\.[0-9]+)*)$/);
    if (rangeMatch) {
      const startNum = expandShorthandNumWithRef(rangeMatch[1], lastRefNum);
      const endNum = expandShorthandNumWithRef(rangeMatch[2], startNum);
      const tStart = toNumTuple(startNum);
      const tEnd = toNumTuple(endNum);
      const tLo = compareNumTuples(tStart, tEnd) <= 0 ? tStart : tEnd;
      const tHi = compareNumTuples(tStart, tEnd) <= 0 ? tEnd : tStart;

      bankEntry.items.forEach((item) => {
        if (item.type !== segType) return;
        if (compareNumTuples(item.numTuple, tLo) >= 0 && compareNumTuples(item.numTuple, tHi) <= 0) {
          matchedMap.set(item.id, item);
        }
      });
      lastRefNum = endNum;
      continue;
    }

    const singleMatch = rest.match(/^([0-9]+(?:\.[0-9]+)*)$/);
    if (singleMatch) {
      const targetNum = expandShorthandNumWithRef(singleMatch[1], lastRefNum);
      const exactHits = bankEntry.items.filter((item) => item.type === segType && item.num === targetNum);
      if (exactHits.length > 0) {
        exactHits.forEach((item) => matchedMap.set(item.id, item));
      } else {
        const secHits = bankEntry.items.filter((item) => item.type === segType && item.sec === targetNum);
        secHits.forEach((item) => matchedMap.set(item.id, item));
      }
      lastRefNum = targetNum;
      continue;
    }

    return { items: [], error: `Unrecognized expression segment: "${part}".` };
  }

  const items = Array.from(matchedMap.values()).sort((a, b) => {
    if (a.type !== b.type) return a.type < b.type ? -1 : 1;
    return compareNumTuples(a.numTuple, b.numTuple);
  });

  return { items, error: null };
}

function normalizeVaultRelPath(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return '';
  const unified = rawPath.trim().replace(/\\/g, '/').replace(/^\/+/, '');
  const parts = [];
  for (const seg of unified.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (parts.length > 0 && parts[parts.length - 1] !== '..') {
        parts.pop();
      }
      continue;
    }
    parts.push(seg);
  }
  return parts.join('/');
}

function resolveVaultImageFile(app, rawImgPath, sourcePath = '') {
  if (!app || !app.vault || !rawImgPath) return null;
  const cleanPath = normalizeVaultRelPath(rawImgPath);
  if (!cleanPath) return null;

  const exact = app.vault.getAbstractFileByPath(cleanPath);
  if (exact && (exact instanceof TFile || (typeof exact.extension === 'string' && !exact.children))) {
    return exact;
  }

  const basename = cleanPath.split('/').pop();
  if (basename && app.metadataCache && typeof app.metadataCache.getFirstLinkpathDest === 'function') {
    const fallback = app.metadataCache.getFirstLinkpathDest(basename, sourcePath || '');
    if (fallback && (fallback instanceof TFile || (typeof fallback.extension === 'string' && !fallback.children))) {
      return fallback;
    }
  }
  return null;
}

const _lmmActiveLightboxesByWin = new Map();

function closeActiveLightboxForWindow(ownerWin, onlyForView = null) {
  const win = ownerWin || (typeof window !== 'undefined' ? window : null);
  if (!win) return;
  const entry = _lmmActiveLightboxesByWin.get(win);
  if (!entry) return;
  if (onlyForView && entry.ownerView !== onlyForView) return;
  _lmmActiveLightboxesByWin.delete(win);
  try {
    entry.close();
  } catch (e) {}
}

function openLatexImageLightbox(imgSrc, altText = '', ownerView = null) {
  const ownerDoc = (ownerView && ownerView.rootEl && ownerView.rootEl.ownerDocument) || document;
  const ownerWin = ownerDoc.defaultView || window;
  closeActiveLightboxForWindow(ownerWin);

  const prevActiveEl = ownerDoc.activeElement;
  const backdrop = document.createElement('div');
  backdrop.className = 'lmm-lightbox-backdrop lmm-latex-lightbox-backdrop';
  backdrop.tabIndex = -1;
  backdrop.style.outline = 'none';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', altText || 'Figure Preview');

  const content = document.createElement('div');
  content.className = 'lmm-lightbox-content';
  content.addEventListener('click', (ev) => ev.stopPropagation());

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'lmm-lightbox-close';
  closeBtn.textContent = '×';
  closeBtn.title = 'Close (Esc)';
  closeBtn.setAttribute('aria-label', 'Close image preview');

  const img = document.createElement('img');
  img.className = 'lmm-lightbox-img';
  img.src = imgSrc;
  img.alt = altText || 'Figure';

  content.append(closeBtn, img);
  if (altText) {
    const caption = document.createElement('div');
    caption.className = 'lmm-lightbox-caption';
    caption.textContent = altText;
    content.appendChild(caption);
  }
  backdrop.appendChild(content);

  let closed = false;
  const onKeyDown = (ev) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      closeLightbox();
    }
  };
  const closeLightbox = () => {
    if (closed) return;
    closed = true;
    ownerWin.removeEventListener('keydown', onKeyDown, true);
    const active = _lmmActiveLightboxesByWin.get(ownerWin);
    if (active && active.close === closeLightbox) {
      _lmmActiveLightboxesByWin.delete(ownerWin);
    }
    backdrop.remove();
    if (prevActiveEl && prevActiveEl.isConnected && typeof prevActiveEl.focus === 'function') {
      prevActiveEl.focus({ preventScroll: true });
    }
  };

  closeBtn.addEventListener('click', closeLightbox);
  backdrop.addEventListener('click', closeLightbox);
  ownerWin.addEventListener('keydown', onKeyDown, true);
  _lmmActiveLightboxesByWin.set(ownerWin, { close: closeLightbox, ownerView });
  ownerDoc.body.appendChild(backdrop);
  if (typeof backdrop.focus === 'function') {
    backdrop.focus({ preventScroll: true });
  }
}

function renderLatexIncludeGraphics(containerEl, rawPath, viewInstance, contextInfo) {
  const cleanPath = normalizeVaultRelPath(rawPath);
  const basename = (cleanPath || rawPath || '').split('/').pop() || 'figure';
  const app = viewInstance && viewInstance.app;
  const sourcePath = (viewInstance && viewInstance.file && viewInstance.file.path) || '';
  const tfile = resolveVaultImageFile(app, rawPath, sourcePath);

  if (tfile && app && app.vault && typeof app.vault.getResourcePath === 'function') {
    const wrap = document.createElement('div');
    wrap.className = 'lmm-latex-figure-wrap';
    const img = document.createElement('img');
    img.className = 'lmm-latex-figure';
    img.src = app.vault.getResourcePath(tfile);
    img.alt = basename;
    img.title = 'Click to enlarge';
    img.loading = 'lazy';
    img.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openLatexImageLightbox(img.src, basename, viewInstance);
    });
    wrap.appendChild(img);
    containerEl.appendChild(wrap);
  } else {
    const missing = document.createElement('div');
    missing.className = 'lmm-latex-figure-missing';
    missing.textContent = `Missing figure: ${(rawPath || '').trim()}`;
    containerEl.appendChild(missing);
  }
}

function readOptionalBracketGroup(str, startIdx) {
  let i = startIdx;
  while (i < str.length && (str[i] === ' ' || str[i] === '\t')) i++;
  if (i >= str.length || str[i] !== '[') {
    return { found: false, content: '', nextIdx: startIdx };
  }
  let depth = 0;
  const contentStart = i + 1;
  while (i < str.length) {
    if (str[i] === '\\' && i + 1 < str.length) {
      i += 2;
      continue;
    }
    if (str[i] === '[') {
      depth++;
    } else if (str[i] === ']') {
      depth--;
      if (depth === 0) {
        return {
          found: true,
          content: str.slice(contentStart, i),
          nextIdx: i + 1
        };
      }
    }
    i++;
  }
  return { found: false, content: '', nextIdx: startIdx };
}

function findTopLevelStructEnvs(rawText) {
  const envs = [];
  const beginRe = /\\begin\{(theorem|lemma|proposition|corollary|definition|remark|example|claim|proof|itemize|enumerate|center|tabular)\}/g;
  let searchFrom = 0;
  while (searchFrom < rawText.length) {
    beginRe.lastIndex = searchFrom;
    const m = beginRe.exec(rawText);
    if (!m) break;

    const envType = m[1];
    const opt = readOptionalBracketGroup(rawText, beginRe.lastIndex);
    const bodyStart = opt.nextIdx;

    const pairRe = new RegExp(`\\\\(begin|end)\\{${envType}\\}`, 'g');
    pairRe.lastIndex = bodyStart;
    let depth = 1;
    let pm;
    let endMatch = null;
    while ((pm = pairRe.exec(rawText)) !== null) {
      if (pm[1] === 'begin') depth++;
      else depth--;
      if (depth === 0) {
        endMatch = pm;
        break;
      }
    }

    if (!endMatch) {
      searchFrom = beginRe.lastIndex;
      continue;
    }

    envs.push({
      start: m.index,
      end: endMatch.index + endMatch[0].length,
      envType,
      optTitle: opt.found ? opt.content : '',
      envBody: rawText.slice(bodyStart, endMatch.index)
    });
    searchFrom = endMatch.index + endMatch[0].length;
  }
  return envs;
}

function splitTopLevelLatexItems(envBody) {
  const tokenRe = /\\begin\{(itemize|enumerate)\}|\\end\{(itemize|enumerate)\}|\\item(?![a-zA-Z])/g;
  const itemPositions = [];
  let listDepth = 0;
  let m;
  while ((m = tokenRe.exec(envBody)) !== null) {
    if (m[1]) {
      listDepth++;
    } else if (m[2]) {
      listDepth = Math.max(0, listDepth - 1);
    } else if (listDepth === 0) {
      itemPositions.push({ start: m.index, afterCmd: m.index + m[0].length });
    }
  }

  if (itemPositions.length === 0) {
    const trimmed = envBody.trim();
    return trimmed ? [{ label: null, content: trimmed }] : [];
  }

  const items = [];
  const leadRaw = envBody.slice(0, itemPositions[0].start);
  const leadNonComment = leadRaw
    .split(/\r?\n/)
    .filter((ln) => !ln.trim().startsWith('%'))
    .join('\n')
    .trim();
  if (leadNonComment) {
    items.push({ label: null, content: leadNonComment });
  }

  for (let i = 0; i < itemPositions.length; i++) {
    const segStart = itemPositions[i].afterCmd;
    const segEnd = i + 1 < itemPositions.length ? itemPositions[i + 1].start : envBody.length;
    const rawSeg = envBody.slice(segStart, segEnd);
    const opt = readOptionalBracketGroup(rawSeg, 0);
    if (opt.found) {
      items.push({
        label: opt.content.trim(),
        content: rawSeg.slice(opt.nextIdx).trim()
      });
    } else {
      const content = rawSeg.trim();
      if (content) {
        items.push({ label: null, content });
      }
    }
  }
  return items;
}

function renderRichContent(containerEl, rawText, viewInstance, contextInfo) {
  containerEl.innerHTML = '';
  if (!rawText || !rawText.trim()) {
    if (contextInfo && contextInfo.ownerType === 'node-title-plain') {
      containerEl.textContent = 'Untitled';
    }
    return;
  }

  const isTopLevel = !(contextInfo && contextInfo.mathState);
  const mathState = (contextInfo && contextInfo.mathState) || {
    eqCounter: 0,
    labels: {}
  };
  const nextCtx = { ...(contextInfo || {}), mathState };

  const structEnvs = findTopLevelStructEnvs(rawText);
  if (structEnvs.length > 0) {
    let lastPos = 0;
    for (const env of structEnvs) {
      if (env.start > lastPos) {
        const between = rawText.slice(lastPos, env.start);
        if (between.trim()) {
          renderInlineAndMathTokens(containerEl, between.replace(/^\s*\r?\n|\r?\n\s*$/g, ''), viewInstance, nextCtx);
        }
      }
      const { envType, optTitle, envBody } = env;

      if (envType === 'proof') {
        const pfDiv = document.createElement('div');
        pfDiv.className = 'lmm-latex-proof';
        const lead = document.createElement('span');
        lead.className = 'lmm-latex-proof-lead';
        lead.textContent = optTitle ? `${optTitle}.` : 'Proof.';
        pfDiv.appendChild(lead);
        const bodySpan = document.createElement('span');
        renderRichContent(bodySpan, envBody.replace(/\\qed\b/g, ''), viewInstance, nextCtx);
        pfDiv.appendChild(bodySpan);
        const qed = document.createElement('span');
        qed.className = 'lmm-latex-qed';
        qed.textContent = '∎';
        pfDiv.appendChild(qed);
        containerEl.appendChild(pfDiv);
      } else if (envType === 'itemize' || envType === 'enumerate') {
        const listEl = document.createElement(envType === 'enumerate' ? 'ol' : 'ul');
        listEl.className = 'lmm-latex-list';
        const items = splitTopLevelLatexItems(envBody);
        const hasCustomLabels = items.some((it) => it.label !== null);
        if (hasCustomLabels) {
          listEl.classList.add('has-custom-labels');
        }
        items.forEach((it) => {
          const li = document.createElement('li');
          if (hasCustomLabels) {
            const lblSpan = document.createElement('span');
            lblSpan.className = 'lmm-latex-item-label';
            if (it.label) {
              renderInlineRichLabel(lblSpan, it.label);
            }
            const bodyDiv = document.createElement('div');
            bodyDiv.className = 'lmm-latex-item-body';
            renderRichContent(bodyDiv, it.content, viewInstance, nextCtx);
            li.append(lblSpan, bodyDiv);
          } else {
            renderRichContent(li, it.content, viewInstance, nextCtx);
          }
          listEl.appendChild(li);
        });
        containerEl.appendChild(listEl);
      } else if (envType === 'center') {
        const cDiv = document.createElement('div');
        cDiv.style.textAlign = 'center';
        cDiv.style.margin = '4px 0';
        renderRichContent(cDiv, envBody, viewInstance, nextCtx);
        containerEl.appendChild(cDiv);
      } else if (envType === 'tabular') {
        renderLatexTabular(containerEl, envBody, viewInstance, nextCtx);
      } else {
        const isReferencedRemark = envType === 'remark' && /^\s*Referenced\s*:/i.test(optTitle);
        const envDiv = document.createElement('div');
        envDiv.className = isReferencedRemark ? 'lmm-latex-env lmm-latex-env-ref' : 'lmm-latex-env';
        const labelSpan = document.createElement('span');
        labelSpan.className = 'lmm-latex-env-title';
        if (isReferencedRemark) {
          labelSpan.textContent = optTitle.trim();
        } else {
          const capName = envType.charAt(0).toUpperCase() + envType.slice(1);
          labelSpan.textContent = optTitle ? `${capName} (${optTitle}).` : `${capName}.`;
        }
        envDiv.appendChild(labelSpan);
        const bodySpan = document.createElement('span');
        renderRichContent(bodySpan, envBody, viewInstance, nextCtx);
        envDiv.appendChild(bodySpan);
        containerEl.appendChild(envDiv);
      }

      lastPos = env.end;
    }
    if (lastPos < rawText.length) {
      const tail = rawText.slice(lastPos);
      if (tail.trim()) {
        renderInlineAndMathTokens(containerEl, tail.replace(/^\s*\r?\n/, ''), viewInstance, nextCtx);
      }
    }
  } else {
    renderInlineAndMathTokens(containerEl, rawText, viewInstance, nextCtx);
  }

  // Resolve any forward/backward \eqref{...} and \ref{...} placeholders
  if (isTopLevel) {
    containerEl.querySelectorAll('[data-lmm-eqref]').forEach((el) => {
      const lbl = el.getAttribute('data-lmm-eqref');
      const mode = el.getAttribute('data-lmm-ref-mode');
      const resolved = mathState.labels[lbl];
      if (resolved) {
        el.textContent = mode === 'eq' ? `(${resolved})` : resolved;
      } else {
        el.textContent = mode === 'eq' ? '(?)' : '?';
      }
    });
  }
}

function renderInlineAndMathTokens(containerEl, rawText, viewInstance, contextInfo) {
  const tokenRegex =
    /(\[\[prob:((?:[^\]]|\](?!\](?!\])))+)\]\])|(==((?:[^=]|=(?!=))+)==)|(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\begin\{(?:equation\*?|align\*?|aligned|gather\*?|multline\*?|cases|matrix|pmatrix|bmatrix|vmatrix)\}[\s\S]+?\\end\{(?:equation\*?|align\*?|aligned|gather\*?|multline\*?|cases|matrix|pmatrix|bmatrix|vmatrix)\})|(\\\([\s\S]+?\\\)|\$[^$]+\$)|(\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\})/g;

  const mathState = (contextInfo && contextInfo.mathState) || { eqCounter: 0, labels: {} };
  const inlineOnly = Boolean(contextInfo && contextInfo.inlineOnly);
  let knownKeys = null;
  if (viewInstance) {
    if (typeof viewInstance.getKnownAnchorKeysSet === 'function') {
      knownKeys = viewInstance.getKnownAnchorKeysSet();
    } else if (viewInstance.doc && viewInstance.doc.popupDictionary) {
      knownKeys = viewInstance.doc.popupDictionary;
    }
  }

  let prevWasDisplayMath = false;

  const renderPlainChunk = (chunk, hasFollowingPopup = false) => {
    if (!chunk) return;
    let lastIdx = 0;
    let match;
    tokenRegex.lastIndex = 0;

    while ((match = tokenRegex.exec(chunk)) !== null) {
      const nextIsDisplayMath = !inlineOnly && Boolean(match[5] || match[7]);
      if (match.index > lastIdx) {
        let seg = chunk.slice(lastIdx, match.index);
        if (prevWasDisplayMath && nextIsDisplayMath && /^\s*$/.test(seg)) {
          seg = '';
        } else {
          if (prevWasDisplayMath) {
            seg = seg.replace(/^[ \t]*\r?\n/, '');
          }
          if (nextIsDisplayMath) {
            seg = seg.replace(/\r?\n[ \t]*$/, '');
          }
        }
        if (seg) {
          appendPureLatexAndText(containerEl, seg, viewInstance, contextInfo);
        }
      }

      if (match[1]) {
        const probName = match[2];
        const probChip = document.createElement('a');
        probChip.className = 'lmm-problem-link-chip';
        probChip.innerHTML = `${ICONS.problemsPanel}<span></span>`;
        probChip.style.cursor = 'pointer';
        probChip.title = `Open Problem: ${probName}`;
        probChip.querySelector('svg').style.width = '11px';
        probChip.querySelector('svg').style.height = '11px';
        renderInlineRichLabel(probChip.querySelector('span'), probName);
        if (viewInstance) {
          probChip.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const fromProblemId = contextInfo && contextInfo.ownerType === 'problem' ? contextInfo.ownerId : null;
            viewInstance.openProblemLink(probName, fromProblemId);
          });
        }
        containerEl.appendChild(probChip);
        prevWasDisplayMath = false;
      } else if (match[3]) {
        const markEl = document.createElement('mark');
        markEl.className = 'lmm-text-highlight';
        renderInlineRichLabel(markEl, match[4]);
        markEl.title = 'Click to remove highlight';
        if (viewInstance) {
          markEl.addEventListener('click', (ev) => {
            ev.stopPropagation();
            viewInstance.guardUniverseEdit(() => {
              viewInstance.removeHighlightToken(contextInfo, match[3], match[4]);
            });
          });
        }
        containerEl.appendChild(markEl);
        prevWasDisplayMath = false;
      } else if (match[5]) {
        if (inlineOnly) {
          let inner = match[5];
          if (inner.startsWith('$$') && inner.endsWith('$$')) inner = inner.slice(2, -2).trim();
          else if (inner.startsWith('\\[') && inner.endsWith('\\]')) inner = inner.slice(2, -2).trim();
          const mathEl = document.createElement('span');
          renderLatexInto(mathEl, inner, false);
          containerEl.appendChild(mathEl);
          prevWasDisplayMath = false;
        } else {
          renderDisplayMathBlock(containerEl, match[5], mathState);
          prevWasDisplayMath = true;
        }
      } else if (match[6]) {
        const rawInline = match[6];
        let latexSource = rawInline;
        if (rawInline.startsWith('\\(') && rawInline.endsWith('\\)')) {
          latexSource = rawInline.slice(2, -2);
        } else if (rawInline.startsWith('$') && rawInline.endsWith('$')) {
          latexSource = rawInline.slice(1, -1);
        }
        const mathEl = document.createElement('span');
        renderLatexInto(mathEl, latexSource, false);
        containerEl.appendChild(mathEl);
        prevWasDisplayMath = false;
      } else if (match[7]) {
        renderLatexIncludeGraphics(containerEl, match[8], viewInstance, contextInfo);
        prevWasDisplayMath = true;
      }

      lastIdx = tokenRegex.lastIndex;
    }

    if (lastIdx < chunk.length) {
      let tail = chunk.slice(lastIdx);
      if (prevWasDisplayMath) {
        tail = tail.replace(/^[ \t]*\r?\n/, '');
      }
      if (tail && (!prevWasDisplayMath || hasFollowingPopup || !/^\s*$/.test(tail))) {
        appendPureLatexAndText(containerEl, tail, viewInstance, contextInfo);
        if (/\S/.test(tail)) prevWasDisplayMath = false;
      }
    }
  };

  let scanIdx = 0;
  let tok;
  while ((tok = findNextPopupToken(rawText, scanIdx)) !== null) {
    if (tok.start > scanIdx) {
      renderPlainChunk(rawText.slice(scanIdx, tok.start), true);
    }
    const { surfaceText, canonicalKey } = parsePopupTokenBody(tok.body, knownKeys);
    if (viewInstance) {
      const anchorWrap = createPopupAnchorDOM(surfaceText, canonicalKey, viewInstance, contextInfo);
      containerEl.appendChild(anchorWrap);
    } else {
      const span = document.createElement('span');
      renderInlineRichLabel(span, surfaceText);
      containerEl.appendChild(span);
    }
    prevWasDisplayMath = false;
    scanIdx = tok.end;
  }

  if (scanIdx < rawText.length) {
    renderPlainChunk(rawText.slice(scanIdx), false);
  }
}

function appendPureLatexAndText(parent, text, viewInstance, contextInfo) {
  if (!text) return;

  let normalized = text
    .replace(/\\\\(?:\s*\[[^\]]*\])?/g, '\n')
    .replace(/\\newline\b/g, '\n')
    .replace(/\\par\b/g, '\n\n')
    .replace(/\\(?:noindent|smallskip|medskip|bigskip)\b\s*/g, '');

  const lines = normalized.split('\n');
  lines.forEach((line, idx) => {
    if (line) {
      if (/(\\[a-zA-Z\\{}%&#_]|_[a-zA-Z0-9{]|\^[a-zA-Z0-9{])/.test(line)) {
        const span = document.createElement('span');
        span.innerHTML = compileMixedTextAndLatexLine(line);
        parent.appendChild(span);
      } else {
        parent.appendChild(document.createTextNode(line));
      }
    }
    if (idx < lines.length - 1) {
      parent.appendChild(document.createElement('br'));
    }
  });
}

function compileMixedTextAndLatexLine(line) {
  let out = '';
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    if (ch === '\\') {
      if (i + 1 < line.length && !/[a-zA-Z]/.test(line[i + 1])) {
        const two = line.slice(i, i + 2);
        if (LATEX_SYMBOLS_MAP[two] !== undefined) {
          out += escapeHtml(LATEX_SYMBOLS_MAP[two]);
        } else {
          out += escapeHtml(line[i + 1]);
        }
        i += 2;
        continue;
      }

      let j = i + 1;
      while (j < line.length && /[a-zA-Z*]/.test(line[j])) j++;
      const cmd = line.slice(i + 1, j);
      const fullCmd = '\\' + cmd;
      i = j;

      if (cmd === 'eqref' || cmd === 'ref') {
        const arg = readLatexArg(line, i);
        i = arg.nextIdx;
        const lbl = escapeHtml(arg.content.trim());
        const mode = cmd === 'eqref' ? 'eq' : 'ref';
        out += `<span class="lmm-eqref" data-lmm-eqref="${lbl}" data-lmm-ref-mode="${mode}">${
          mode === 'eq' ? '(?)' : '?'
        }</span>`;
        continue;
      }

      if (cmd === 'section' || cmd === 'section*' || cmd === 'subsection' || cmd === 'subsection*' || cmd === 'paragraph' || cmd === 'paragraph*') {
        const arg = readLatexArg(line, i);
        i = arg.nextIdx;
        out += `<strong style="display:block;margin:4px 0 2px 0;font-size:1.05em;">${compileMixedTextAndLatexLine(arg.content)}</strong>`;
        continue;
      }

      if (cmd === 'textbf' || cmd === 'mathbf' || cmd === 'bf') {
        const arg = readLatexArg(line, i);
        i = arg.nextIdx;
        out += `<strong>${compileMixedTextAndLatexLine(arg.content)}</strong>`;
        continue;
      }

      if (cmd === 'textit' || cmd === 'emph' || cmd === 'mathit') {
        const arg = readLatexArg(line, i);
        i = arg.nextIdx;
        out += `<em>${compileMixedTextAndLatexLine(arg.content)}</em>`;
        continue;
      }

      if (cmd === 'underline') {
        const arg = readLatexArg(line, i);
        i = arg.nextIdx;
        out += `<span style="text-decoration:underline;">${compileMixedTextAndLatexLine(arg.content)}</span>`;
        continue;
      }

      if (cmd === 'texttt' || cmd === 'mathtt' || cmd === 'verb') {
        const arg = readLatexArg(line, i);
        i = arg.nextIdx;
        out += `<code>${escapeHtml(arg.content)}</code>`;
        continue;
      }

      if (cmd === 'textrm' || cmd === 'text' || cmd === 'mathrm') {
        const arg = readLatexArg(line, i);
        i = arg.nextIdx;
        out += `<span class="lmm-math-rm">${compileMixedTextAndLatexLine(arg.content)}</span>`;
        continue;
      }

      if (
        cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac' || cmd === 'binom' ||
        cmd === 'sqrt' || cmd === 'mathbb' || cmd === 'mathcal' || cmd === 'mathscr' ||
        cmd === 'overline' || cmd === 'bar' || cmd === 'hat' || cmd === 'widehat' ||
        cmd === 'tilde' || cmd === 'widetilde' || cmd === 'vec' || cmd === 'overrightarrow'
      ) {
        const arg1 = readLatexArg(line, i);
        let nextPos = arg1.nextIdx;
        let snippet = `${fullCmd}{${arg1.content}}`;
        if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac' || cmd === 'binom') {
          const arg2 = readLatexArg(line, nextPos);
          nextPos = arg2.nextIdx;
          snippet += `{${arg2.content}}`;
        }
        i = nextPos;
        out += `<span class="lmm-math-inline">${compileLatexMathToHTML(snippet)}</span>`;
        continue;
      }

      if (LATEX_SYMBOLS_MAP[fullCmd] !== undefined) {
        out += `<span class="lmm-math-inline" style="font-style:normal;">${escapeHtml(LATEX_SYMBOLS_MAP[fullCmd])}</span>`;
        continue;
      }

      if (LATEX_OPERATOR_NAMES.has(cmd)) {
        out += `<span class="lmm-math-rm">${escapeHtml(cmd)}</span>`;
        continue;
      }

      out += escapeHtml(fullCmd);
      continue;
    }

    if ((ch === '_' || ch === '^') && i > 0 && /[a-zA-Z0-9)}\]α-ωΑ-Ω]/.test(line[i - 1])) {
      const tag = ch === '_' ? 'sub' : 'sup';
      const arg = readLatexArg(line, i + 1);
      i = arg.nextIdx;
      out += `<${tag} class="lmm-math-inline">${compileLatexMathToHTML(arg.content)}</${tag}>`;
      continue;
    }

    out += escapeHtml(ch);
    i++;
  }

  return out;
}

/**
 * Create Popup Anchor Element + Opaque Zero-Dimension Popup Card + Obsidian [[Anchor]] Link
 */
function createPopupAnchorDOM(surfaceText, canonicalKey, viewInstance, contextInfo) {
  const wrap = document.createElement('span');
  wrap.className = 'lmm-popup-anchor-wrap';

  const anchor = document.createElement('span');
  anchor.className = 'lmm-popup-anchor';
  renderInlineRichLabel(anchor, surfaceText);
  anchor.title = `Anchor: ${stripMarkup(canonicalKey)} (Click: Toggle Popup | Double-Click: Add Tag to Active Problem | Right-Click: Options)`;

  const instanceUid = `${contextInfo.ownerType}_${contextInfo.ownerId}_${contextInfo.field}_${canonicalKey}`;
  anchor.setAttribute('data-popup-trigger-uid', instanceUid);
  const isOpen = viewInstance.openPopupKeys.has(instanceUid);

  anchor.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (viewInstance.openPopupKeys.has(instanceUid)) {
      if (typeof viewInstance.closePopupUid === 'function') {
        viewInstance.closePopupUid(instanceUid);
      } else {
        viewInstance.openPopupKeys.delete(instanceUid);
        viewInstance.renderAll();
      }
    } else {
      viewInstance.openPopupKeys.add(instanceUid);
      viewInstance.renderAll();
    }
  });

  anchor.addEventListener('dblclick', (ev) => {
    ev.stopPropagation();
    if (viewInstance.editingProblemId) {
      viewInstance.addTagToProblem(viewInstance.editingProblemId, canonicalKey);
    }
  });

  anchor.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    viewInstance.showAnchorContextMenu(ev.clientX, ev.clientY, surfaceText, canonicalKey, contextInfo);
  });

  wrap.appendChild(anchor);

  if (isOpen) {
    const zeroBox = document.createElement('span');
    zeroBox.className = 'lmm-popup-zero-box';

    const card = document.createElement('div');
    card.className = 'lmm-popup-card';
    card.setAttribute('data-popup-uid', instanceUid);
    card.addEventListener('click', (ev) => ev.stopPropagation());

    const popupEntry = viewInstance.resolveAnchorData(canonicalKey);

    const header = document.createElement('div');
    header.className = 'lmm-popup-card-header';

    const leftTitle = document.createElement('span');
    leftTitle.className = 'lmm-popup-card-title';
    renderInlineRichLabel(leftTitle, canonicalKey);

    const rightControls = document.createElement('span');
    rightControls.style.display = 'inline-flex';
    rightControls.style.alignItems = 'center';
    rightControls.style.gap = '5px';
    rightControls.style.flexShrink = '0';

    const obsLink = document.createElement('a');
    obsLink.className = 'lmm-obsidian-link-badge';
    obsLink.textContent = formatObsidianBadgeLabel(canonicalKey);
    obsLink.title = `Open Obsidian Note [[${canonicalKey}]] in reference folder`;
    obsLink.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      if (typeof viewInstance.flushPendingEditsDurable === 'function') {
        await viewInstance.flushPendingEditsDurable();
      }
      const liveEntry = typeof viewInstance.resolveAnchorData === 'function'
        ? viewInstance.resolveAnchorData(canonicalKey)
        : popupEntry;
      await viewInstance.openOrSyncObsidianAnchorNote(canonicalKey, (liveEntry && liveEntry.content) || '', {
        shouldOpenNote: true,
        isFirstCreation: false
      });
    });

    const closeBtn = document.createElement('button');
    closeBtn.className = 'lmm-mini-icon-btn';
    closeBtn.innerHTML = ICONS.close;
    closeBtn.title = 'Close Popup';
    closeBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (typeof viewInstance.closePopupUid === 'function') {
        viewInstance.closePopupUid(instanceUid, card);
      } else {
        viewInstance.openPopupKeys.delete(instanceUid);
        viewInstance.renderAll();
      }
    });

    rightControls.append(obsLink, closeBtn);
    header.append(leftTitle, rightControls);
    card.appendChild(header);

    const body = document.createElement('div');
    body.className = 'lmm-popup-card-body';
    renderRichContent(body, popupEntry.content || '', viewInstance, {
      ownerType: 'popup',
      ownerId: canonicalKey,
      field: 'body'
    });
    card.appendChild(body);

    if (viewInstance.canEditDirectly() || viewInstance.isUniverseView) {
      const editorWrap = document.createElement('div');
      editorWrap.style.marginTop = '6px';
      editorWrap.style.paddingTop = '5px';
      editorWrap.style.borderTop = '1px dashed #cbd5e1';

      const textarea = document.createElement('textarea');
      textarea.className = 'lmm-drawer-textarea';
      textarea.value = popupEntry.content || '';

      if (viewInstance.isUniverseView && !viewInstance.universeSafeEditMode) {
        textarea.readOnly = true;
        textarea.style.cursor = 'pointer';
        textarea.title = 'Click to enter Universe Safe Edit Mode to modify popup content';
        textarea.addEventListener('mousedown', (ev) => {
          if (typeof viewInstance.getTopmostOpenPopupEntry === 'function') {
            const top = viewInstance.getTopmostOpenPopupEntry();
            if (top && top.card !== card) return;
          }
          ev.preventDefault();
          ev.stopPropagation();
          viewInstance.guardUniverseEdit(() => {
            viewInstance.renderAll();
          });
        });
      } else if (viewInstance.mode === 'edit') {
        textarea.addEventListener('input', (ev) => {
          const val = ev.target.value;
          viewInstance.updateAnchorContent(canonicalKey, val, { deferWrite: true });
          if (typeof viewInstance.schedulePreviewRender === 'function') {
            viewInstance.schedulePreviewRender(`popup:${instanceUid}`, body, val, {
              ownerType: 'popup',
              ownerId: canonicalKey,
              field: 'body'
            });
          } else {
            renderRichContent(body, val, viewInstance, {
              ownerType: 'popup',
              ownerId: canonicalKey,
              field: 'body'
            });
          }
          if (typeof viewInstance.scheduleWikiSidebarRefresh === 'function') {
            viewInstance.scheduleWikiSidebarRefresh(240);
          } else {
            viewInstance.renderWikiSidebar();
          }
        });
        textarea.addEventListener('blur', () => {
          if (typeof viewInstance.flushPendingEditsSoft === 'function') {
            viewInstance.flushPendingEditsSoft();
          }
        });
      }

      if (viewInstance.mode === 'edit' || (viewInstance.isUniverseView && !viewInstance.universeSafeEditMode)) {
        editorWrap.appendChild(textarea);
        card.appendChild(editorWrap);
      }
    }

    if (viewInstance.problemLinkageActive) {
      const linkedBox = viewInstance.buildLinkedProblemsDOM(canonicalKey);
      if (linkedBox) card.appendChild(linkedBox);
    }

    zeroBox.appendChild(card);
    wrap.appendChild(zeroBox);
  }

  return wrap;
}

/**
 * Create a Fresh Independent Mindmap Document
 */
function createBlankMindMapDocument(mapName = 'Mindmap') {
  const rootId = uid('node');
  return {
    version: 2,
    mapName,
    isUniverse: false,
    layout: 'logic-right',
    rootId,
    nodes: {
      [rootId]: {
        id: rootId,
        title: 'Central Topic',
        isTitleAnchor: true,
        universeBlockKey: 'Central Topic',
        globalDef: '',
        globalNotes: '',
        localDef: '',
        localNotes: '',
        importedMapKeys: [],
        drawerOpen: false,
        x: 220,
        y: 240,
        width: null,
        height: null,
        collapsed: false,
        needsEdit: false,
        color: '#eff6ff'
      }
    },
    edges: [],
    subgroups: [],
    popupDictionary: {
      'Central Topic': {
        term: 'Central Topic',
        content: 'Definition of Central Topic',
        originMap: mapName,
        isFromTitleBlock: true,
        notePath: null
      }
    },
    invokedAnchorKeys: ['Central Topic'],
    problems: [],
    edgeCorridors: {}
  };
}

/**
 * Upgrade v1/v2 data into normalized v2.2 schema and prune orphaned anchors
 */
function normalizeMindMapDocument(raw, fallbackMapName = 'Main') {
  if (!raw || typeof raw !== 'object') {
    return createBlankMindMapDocument(fallbackMapName);
  }
  const mapName = raw.mapName || fallbackMapName;
  const doc = {
    version: 2,
    mapName,
    isUniverse: Boolean(raw.isUniverse),
    layout: raw.layout || 'logic-right',
    rootId: raw.rootId || Object.keys(raw.nodes || {})[0] || 'node_root',
    nodes: {},
    edges: Array.isArray(raw.edges) ? raw.edges : [],
    subgroups: normalizeSubgroupsList(raw.subgroups),
    popupDictionary: raw.popupDictionary || {},
    invokedAnchorKeys: Array.isArray(raw.invokedAnchorKeys)
      ? raw.invokedAnchorKeys
      : Object.keys(raw.popupDictionary || {}),
    problems: Array.isArray(raw.problems) ? raw.problems : [],
    edgeCorridors: raw.edgeCorridors && typeof raw.edgeCorridors === 'object' ? raw.edgeCorridors : {}
  };

  Object.values(raw.nodes || {}).forEach((n) => {
    const cleanTitle = stripMarkup(n.title || 'Topic').trim() || 'Topic';
    doc.nodes[n.id] = {
      id: n.id,
      title: cleanTitle,
      isTitleAnchor: n.isTitleAnchor !== undefined ? n.isTitleAnchor : true,
      universeBlockKey: n.universeBlockKey || cleanTitle,
      globalDef: n.globalDef !== undefined ? n.globalDef : (doc.popupDictionary[cleanTitle]?.content || ''),
      globalNotes: n.globalNotes !== undefined ? n.globalNotes : (n.drawerText || ''),
      localDef: n.localDef || '',
      localNotes: n.localNotes || '',
      extraMapSections: n.extraMapSections || {},
      importedMapKeys: Array.isArray(n.importedMapKeys) ? n.importedMapKeys : [],
      drawerOpen: Boolean(n.drawerOpen),
      x: typeof n.x === 'number' ? n.x : 200,
      y: typeof n.y === 'number' ? n.y : 200,
      width: typeof n.width === 'number' && n.width >= 80 ? n.width : null,
      height: typeof n.height === 'number' && n.height >= 28 ? n.height : null,
      collapsed: Boolean(n.collapsed),
      needsEdit: Boolean(n.needsEdit),
      color: n.color || '#ffffff'
    };

    if (doc.nodes[n.id].isTitleAnchor && cleanTitle) {
      if (!doc.popupDictionary[cleanTitle]) {
        doc.popupDictionary[cleanTitle] = {
          term: cleanTitle,
          content: doc.nodes[n.id].globalDef || doc.nodes[n.id].localDef || `Definition of ${cleanTitle}`,
          originMap: mapName,
          isFromTitleBlock: true,
          notePath: null
        };
      }
    }
  });

  // Clean up invalid nodeIds inside subgroups
  doc.subgroups.forEach((sg) => {
    sg.nodeIds = (sg.nodeIds || []).filter((nid) => Boolean(doc.nodes[nid]));
  });
  doc.subgroups = doc.subgroups.filter((sg) => sg.nodeIds.length > 0);

  if (!doc.nodes[doc.rootId]) {
    const firstId = Object.keys(doc.nodes)[0];
    if (firstId) doc.rootId = firstId;
  }

  if (doc.edges.length === 0) {
    const edgeSet = new Set();
    Object.values(raw.nodes || {}).forEach((n) => {
      (n.childrenIds || []).forEach((cid) => {
        if (raw.nodes[cid]) {
          const key = `${n.id}->${cid}`;
          if (!edgeSet.has(key)) {
            edgeSet.add(key);
            doc.edges.push({
              id: uid('edge'),
              fromNodeId: n.id,
              toNodeId: cid,
              type: 'uni'
            });
          }
        }
      });
    });
    (raw.logicalEdges || []).forEach((le) => {
      if (le.evidenceNodeId && le.conclusionNodeId) {
        const key = `${le.evidenceNodeId}->${le.conclusionNodeId}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          doc.edges.push({
            id: le.id || uid('edge'),
            fromNodeId: le.evidenceNodeId,
            toNodeId: le.conclusionNodeId,
            type: 'uni'
          });
        }
      }
    });
  }

  if (!doc.isUniverse) {
    pruneOrphanedAnchorsInDoc(doc);
  }

  return doc;
}

function computeMindmapArrowNavResult(visibleNodes, edges, currentNodeId, direction, options = {}) {
  if (!Array.isArray(visibleNodes) || visibleNodes.length === 0 || !currentNodeId) return null;
  const nodeById = new Map();
  const anchors = [];
  visibleNodes.forEach((n) => {
    if (!n || !n.id) return;
    const w = typeof n.width === 'number' && n.width >= 80 ? n.width : 240;
    const item = {
      id: n.id,
      cx: n.x + w / 2,
      cy: n.y + 24
    };
    nodeById.set(n.id, item);
    anchors.push(item);
  });

  const u = nodeById.get(currentNodeId);
  if (!u) return null;

  const edgeList = Array.isArray(edges) ? edges : [];
  const outIds = new Set();
  const inIds = new Set();
  edgeList.forEach((e) => {
    if (!e) return;
    if (e.fromNodeId === currentNodeId && nodeById.has(e.toNodeId)) outIds.add(e.toNodeId);
    if (e.toNodeId === currentNodeId && nodeById.has(e.fromNodeId)) inIds.add(e.fromNodeId);
    if (e.type === 'bi') {
      if (e.toNodeId === currentNodeId && nodeById.has(e.fromNodeId)) outIds.add(e.fromNodeId);
      if (e.fromNodeId === currentNodeId && nodeById.has(e.toNodeId)) inIds.add(e.toNodeId);
    }
  });

  const disp = (v) => {
    const dx = v.cx - u.cx;
    const dy = v.cy - u.cy;
    if (direction === 'ArrowRight') return { fwd: dx, perp: Math.abs(dy) };
    if (direction === 'ArrowLeft') return { fwd: -dx, perp: Math.abs(dy) };
    if (direction === 'ArrowDown') return { fwd: dy, perp: Math.abs(dx) };
    if (direction === 'ArrowUp') return { fwd: -dy, perp: Math.abs(dx) };
    return { fwd: -1, perp: Infinity };
  };

  const lastEdge = options && options.lastEdge ? options.lastEdge : null;

  // Tier 1: Direct connected edges for Left / Right (spans any number of columns)
  if (direction === 'ArrowRight') {
    const cands = [];
    outIds.forEach((nid) => {
      const v = nodeById.get(nid);
      if (v && disp(v).fwd > 20) cands.push(v);
    });
    if (cands.length > 0) {
      if (
        lastEdge &&
        lastEdge.viaEdge &&
        lastEdge.toId === currentNodeId &&
        lastEdge.dir === 'ArrowLeft' &&
        cands.some((c) => c.id === lastEdge.fromId)
      ) {
        return { targetId: lastEdge.fromId, viaEdge: true };
      }
      cands.sort(
        (a, b) =>
          Math.abs(a.cy - u.cy) - Math.abs(b.cy - u.cy) ||
          a.cy - b.cy ||
          a.cx - b.cx ||
          String(a.id).localeCompare(String(b.id))
      );
      return { targetId: cands[0].id, viaEdge: true };
    }
  } else if (direction === 'ArrowLeft') {
    const cands = [];
    inIds.forEach((nid) => {
      const v = nodeById.get(nid);
      if (v && disp(v).fwd > 20) cands.push(v);
    });
    if (cands.length > 0) {
      if (
        lastEdge &&
        lastEdge.viaEdge &&
        lastEdge.toId === currentNodeId &&
        lastEdge.dir === 'ArrowRight' &&
        cands.some((c) => c.id === lastEdge.fromId)
      ) {
        return { targetId: lastEdge.fromId, viaEdge: true };
      }
      cands.sort(
        (a, b) =>
          Math.abs(a.cy - u.cy) - Math.abs(b.cy - u.cy) ||
          a.cy - b.cy ||
          b.cx - a.cx ||
          String(a.id).localeCompare(String(b.id))
      );
      return { targetId: cands[0].id, viaEdge: true };
    }
  } else if (direction === 'ArrowUp' || direction === 'ArrowDown') {
    // Tier 2: Vertical corridor navigation with preference for co-siblings / vertical edges (no skipping)
    const coSibs = new Set();
    inIds.forEach((pid) => {
      edgeList.forEach((e) => {
        if (!e) return;
        if (e.fromNodeId === pid && e.toNodeId !== currentNodeId && nodeById.has(e.toNodeId)) {
          coSibs.add(e.toNodeId);
        }
        if (e.type === 'bi' && e.toNodeId === pid && e.fromNodeId !== currentNodeId && nodeById.has(e.fromNodeId)) {
          coSibs.add(e.fromNodeId);
        }
      });
    });

    const cands = [];
    anchors.forEach((v) => {
      if (v.id === currentNodeId) return;
      const d = disp(v);
      if (d.fwd > 16 && d.perp <= 260) {
        const isPreferred = coSibs.has(v.id) || outIds.has(v.id) || inIds.has(v.id);
        const score = (d.fwd + 2.8 * d.perp) * (isPreferred ? 0.75 : 1.0);
        cands.push({ v, d, score });
      }
    });
    if (cands.length === 0) return null;
    cands.sort(
      (a, b) =>
        a.score - b.score ||
        a.d.perp - b.d.perp ||
        a.d.fwd - b.d.fwd ||
        String(a.v.id).localeCompare(String(b.v.id))
    );
    const bestId = cands[0].v.id;
    return { targetId: bestId, viaEdge: outIds.has(bestId) || inIds.has(bestId) };
  }

  // Tier 3: Weighted Spatial Cone Fallback for Left / Right (guaranteed cross-branch reachability)
  const fwdAll = [];
  anchors.forEach((v) => {
    if (v.id === currentNodeId) return;
    const d = disp(v);
    if (d.fwd > 24) fwdAll.push({ v, d });
  });
  if (fwdAll.length === 0) return null;

  const strict = fwdAll.filter((item) => item.d.perp <= 1.25 * item.d.fwd + 140);
  const pool = strict.length > 0 ? strict : fwdAll;
  pool.sort(
    (a, b) =>
      a.d.fwd + 2.4 * a.d.perp - (b.d.fwd + 2.4 * b.d.perp) ||
      a.d.perp - b.d.perp ||
      a.d.fwd - b.d.fwd ||
      String(a.v.id).localeCompare(String(b.v.id))
  );
  return { targetId: pool[0].v.id, viaEdge: false };
}

function computeMindmapArrowNavTarget(visibleNodes, edges, currentNodeId, direction, options = {}) {
  const res = computeMindmapArrowNavResult(visibleNodes, edges, currentNodeId, direction, options);
  return res ? res.targetId : null;
}

function solve1DProjectedPorts(targets, minY, maxY, minGap = 14) {
  const k = targets.length;
  if (k === 0) return [];
  if (k === 1) return [Math.round(Math.max(minY, Math.min(maxY, targets[0])))];
  const avail = Math.max(0, maxY - minY);
  const g = Math.min(minGap, avail / Math.max(1, k - 1));
  const pos = targets.map((t) => Math.max(minY, Math.min(maxY, t)));
  for (let i = 1; i < k; i++) {
    if (pos[i] < pos[i - 1] + g) pos[i] = pos[i - 1] + g;
  }
  if (pos[k - 1] > maxY) {
    pos[k - 1] = maxY;
    for (let i = k - 2; i >= 0; i--) {
      if (pos[i] > pos[i + 1] - g) pos[i] = pos[i + 1] - g;
    }
  }
  return pos.map((v) => Math.round(Math.max(minY, Math.min(maxY, v))));
}

function computeMutualPortTargetY(rSelf, rOther) {
  const sMin = rSelf.top + Math.min(18, rSelf.h * 0.28);
  const sMax = Math.max(sMin, rSelf.bottom - Math.min(18, rSelf.h * 0.28));
  const oMin = rOther.top + Math.min(18, rOther.h * 0.28);
  const oMax = Math.max(oMin, rOther.bottom - Math.min(18, rOther.h * 0.28));
  const ovLow = Math.max(sMin, oMin);
  const ovHigh = Math.min(sMax, oMax);
  if (ovLow <= ovHigh) {
    const pref = Math.max(rSelf.headerY, rOther.headerY);
    return Math.max(ovLow, Math.min(ovHigh, pref));
  }
  const otherClosest = oMax < sMin ? oMax : oMin;
  return Math.max(sMin, Math.min(sMax, otherClosest));
}

/**
 * P1: Eades (1993) Greedy Cycle Breaker + Gansner et al. (1993) Exact Network Simplex Layering
 * Minimizes total directed edge layer span Σ w(e) * (rank[v] - rank[u]) subject to rank[v] >= rank[u] + 1.
 * Guarantees 0 backward edges on every DAG; on cyclic graphs reverses a minimal feedback arc set only during layering.
 */
function computeOptimalDagLayers(nodeIds, rawEdges) {
  const nodeSet = new Set(nodeIds);
  const layerOf = {};
  const reversedEdgeKeys = new Set();
  if (nodeIds.length === 0) return { layerOf, reversedEdgeKeys };

  // Deduplicate parallel directed edges into weighted edges
  const pairWeight = new Map();
  for (const e of rawEdges || []) {
    if (!nodeSet.has(e.fromNodeId) || !nodeSet.has(e.toNodeId) || e.fromNodeId === e.toNodeId) continue;
    const key = `${e.fromNodeId}__${e.toNodeId}`;
    pairWeight.set(key, (pairWeight.get(key) || 0) + 1);
  }
  let dirEdges = [];
  pairWeight.forEach((w, key) => {
    const [u, v] = key.split('__');
    dirEdges.push({ u, v, w });
  });

  // Step 1: Detect directed cycles via Kahn's sort; apply Eades greedy feedback arc set only if cyclic
  const checkAcyclic = (edgesList) => {
    const inDeg = {};
    const outM = {};
    nodeIds.forEach((id) => {
      inDeg[id] = 0;
      outM[id] = [];
    });
    edgesList.forEach(({ u, v }) => {
      outM[u].push(v);
      inDeg[v]++;
    });
    const q = [];
    nodeIds.forEach((id) => {
      if (inDeg[id] === 0) q.push(id);
    });
    let head = 0;
    while (head < q.length) {
      const u = q[head++];
      for (const v of outM[u]) {
        inDeg[v]--;
        if (inDeg[v] === 0) q.push(v);
      }
    }
    return head === nodeIds.length;
  };

  if (!checkAcyclic(dirEdges)) {
    const rem = new Set(nodeIds);
    const outW = {};
    const inW = {};
    const outList = {};
    const inList = {};
    nodeIds.forEach((id) => {
      outW[id] = 0;
      inW[id] = 0;
      outList[id] = [];
      inList[id] = [];
    });
    dirEdges.forEach(({ u, v, w }) => {
      outW[u] += w;
      inW[v] += w;
      outList[u].push({ v, w });
      inList[v].push({ u, w });
    });

    const leftOrder = [];
    const rightOrder = [];
    const removeNode = (x) => {
      rem.delete(x);
      for (const { v, w } of outList[x]) {
        if (rem.has(v)) inW[v] -= w;
      }
      for (const { u, w } of inList[x]) {
        if (rem.has(u)) outW[u] -= w;
      }
    };

    while (rem.size > 0) {
      let peeled = true;
      while (peeled && rem.size > 0) {
        peeled = false;
        for (const id of Array.from(rem)) {
          if (outW[id] === 0) {
            rightOrder.push(id);
            removeNode(id);
            peeled = true;
          }
        }
        for (const id of Array.from(rem)) {
          if (inW[id] === 0) {
            leftOrder.push(id);
            removeNode(id);
            peeled = true;
          }
        }
      }
      if (rem.size > 0) {
        let bestId = null;
        let bestDiff = -Infinity;
        rem.forEach((id) => {
          const diff = outW[id] - inW[id];
          if (diff > bestDiff) {
            bestDiff = diff;
            bestId = id;
          }
        });
        if (bestId !== null) {
          leftOrder.push(bestId);
          removeNode(bestId);
        }
      }
    }

    const linearOrder = leftOrder.concat(rightOrder.reverse());
    const posOf = {};
    linearOrder.forEach((id, idx) => {
      posOf[id] = idx;
    });

    const acyclicMap = new Map();
    dirEdges.forEach(({ u, v, w }) => {
      if (posOf[u] > posOf[v]) {
        reversedEdgeKeys.add(`${u}__${v}`);
        const revKey = `${v}__${u}`;
        acyclicMap.set(revKey, (acyclicMap.get(revKey) || 0) + w);
      } else {
        const fwdKey = `${u}__${v}`;
        acyclicMap.set(fwdKey, (acyclicMap.get(fwdKey) || 0) + w);
      }
    });
    dirEdges = [];
    acyclicMap.forEach((w, key) => {
      const [u, v] = key.split('__');
      dirEdges.push({ u, v, w });
    });
  }

  // Step 2: Partition into weakly connected components and run Gansner (1993) Network Simplex per component
  const undirAdj = {};
  nodeIds.forEach((id) => {
    undirAdj[id] = [];
  });
  dirEdges.forEach(({ u, v }) => {
    undirAdj[u].push(v);
    undirAdj[v].push(u);
  });

  const compOf = {};
  const comps = [];
  for (const id of nodeIds) {
    if (compOf[id] !== undefined) continue;
    const cid = comps.length;
    const members = [];
    const stack = [id];
    compOf[id] = cid;
    while (stack.length > 0) {
      const x = stack.pop();
      members.push(x);
      for (const y of undirAdj[x]) {
        if (compOf[y] === undefined) {
          compOf[y] = cid;
          stack.push(y);
        }
      }
    }
    comps.push(members);
  }

  for (let cid = 0; cid < comps.length; cid++) {
    const cNodes = comps[cid];
    const cEdges = dirEdges.filter((e) => compOf[e.u] === cid);
    if (cEdges.length === 0) {
      cNodes.forEach((id) => {
        layerOf[id] = 0;
      });
      continue;
    }

    // Initial feasible DAG rank via ASAP longest path
    const inDeg = {};
    const outM = {};
    const r = {};
    cNodes.forEach((id) => {
      inDeg[id] = 0;
      outM[id] = [];
      r[id] = 0;
    });
    cEdges.forEach(({ u, v }) => {
      outM[u].push(v);
      inDeg[v]++;
    });
    const q = [];
    cNodes.forEach((id) => {
      if (inDeg[id] === 0) q.push(id);
    });
    let head = 0;
    while (head < q.length) {
      const u = q[head++];
      for (const v of outM[u]) {
        if (r[u] + 1 > r[v]) r[v] = r[u] + 1;
        inDeg[v]--;
        if (inDeg[v] === 0) q.push(v);
      }
    }

    // Build initial tight spanning tree
    const treeNodes = new Set([cNodes[0]]);
    const treeEdges = new Set();
    let treeGuard = 0;
    while (treeNodes.size < cNodes.length && treeGuard++ <= cNodes.length + 2) {
      let added = true;
      while (added) {
        added = false;
        for (let i = 0; i < cEdges.length; i++) {
          const { u, v } = cEdges[i];
          if (r[v] - r[u] === 1 && (treeNodes.has(u) !== treeNodes.has(v))) {
            treeEdges.add(i);
            treeNodes.add(u);
            treeNodes.add(v);
            added = true;
          }
        }
      }
      if (treeNodes.size >= cNodes.length) break;
      let bestSlack = Infinity;
      let bestEdge = -1;
      let bestSign = 0;
      for (let i = 0; i < cEdges.length; i++) {
        const { u, v } = cEdges[i];
        const inU = treeNodes.has(u);
        const inV = treeNodes.has(v);
        if (inU && !inV) {
          const slack = r[v] - r[u] - 1;
          if (slack < bestSlack) {
            bestSlack = slack;
            bestEdge = i;
            bestSign = 1;
          }
        } else if (inV && !inU) {
          const slack = r[v] - r[u] - 1;
          if (slack < bestSlack) {
            bestSlack = slack;
            bestEdge = i;
            bestSign = -1;
          }
        }
      }
      if (bestEdge === -1) break;
      const delta = bestSign * bestSlack;
      treeNodes.forEach((x) => {
        r[x] += delta;
      });
      treeEdges.add(bestEdge);
      treeNodes.add(cEdges[bestEdge].u);
      treeNodes.add(cEdges[bestEdge].v);
    }

    // Network Simplex pivot loop
    const maxPivots = Math.max(200, cEdges.length * 8);
    for (let iter = 0; iter < maxPivots; iter++) {
      const tAdj = {};
      cNodes.forEach((id) => {
        tAdj[id] = [];
      });
      treeEdges.forEach((ei) => {
        const { u, v } = cEdges[ei];
        tAdj[u].push({ to: v, ei });
        tAdj[v].push({ to: u, ei });
      });

      let leaveEdge = -1;
      let leaveCut = 0;
      let leaveTail = null;

      treeEdges.forEach((ei) => {
        const { u } = cEdges[ei];
        const tail = new Set([u]);
        const st = [u];
        while (st.length > 0) {
          const x = st.pop();
          for (const nb of tAdj[x]) {
            if (nb.ei !== ei && !tail.has(nb.to)) {
              tail.add(nb.to);
              st.push(nb.to);
            }
          }
        }
        let cut = 0;
        for (let j = 0; j < cEdges.length; j++) {
          const e = cEdges[j];
          const inA = tail.has(e.u);
          const inB = tail.has(e.v);
          if (inA && !inB) cut += e.w;
          else if (!inA && inB) cut -= e.w;
        }
        if (cut < leaveCut) {
          leaveCut = cut;
          leaveEdge = ei;
          leaveTail = tail;
        }
      });

      if (leaveEdge === -1 || !leaveTail) break;

      let enterEdge = -1;
      let bestSlack = Infinity;
      for (let j = 0; j < cEdges.length; j++) {
        if (treeEdges.has(j)) continue;
        const { u, v } = cEdges[j];
        if (!leaveTail.has(u) && leaveTail.has(v)) {
          const slack = r[v] - r[u] - 1;
          if (slack < bestSlack) {
            bestSlack = slack;
            enterEdge = j;
          }
        }
      }
      if (enterEdge === -1 || !isFinite(bestSlack)) break;

      leaveTail.forEach((x) => {
        r[x] -= bestSlack;
      });
      treeEdges.delete(leaveEdge);
      treeEdges.add(enterEdge);
    }

    let minR = Infinity;
    cNodes.forEach((id) => {
      if (r[id] < minR) minR = r[id];
    });
    cNodes.forEach((id) => {
      layerOf[id] = r[id] - minR;
    });
  }

  return { layerOf, reversedEdgeKeys };
}

/**
 * P3a: Brandes & Köpf (2002) + 2020 Erratum (arXiv:2008.01252) Coordinate Assignment
 * Adapted for Left-to-Right layout with variable card heights, compact dummy lanes, and subgroup gaps.
 * Returns a map `{ [nodeId]: balancedCenterY }` that guarantees:
 *  - All inner segments (dummy -> dummy long-edge corridors) align dead-horizontal
 *  - Prerequisite spines align cleanly across columns
 *  - Every adjacent pair in every column satisfies exact minimum separation
 */
function computeBrandesKopfVerticalCoords(
  sortedLayers,
  layersMap,
  regInAdj,
  regOutAdj,
  fpCache,
  nodePrimarySgIdx,
  verticalGap
) {
  const numCols = sortedLayers.length;
  const colNodesArr = sortedLayers.map((l) => layersMap.get(l) || []);
  const posInCol = {};
  const colOf = {};
  const allIds = [];

  for (let c = 0; c < numCols; c++) {
    const col = colNodesArr[c];
    for (let k = 0; k < col.length; k++) {
      const n = col[k];
      posInCol[n.id] = k;
      colOf[n.id] = c;
      allIds.push(n.id);
    }
  }
  if (allIds.length === 0) return {};

  const sepBetween = (nA, nB) => {
    const hA = fpCache[nA.id] ? fpCache[nA.id].cardH : 46;
    const hB = fpCache[nB.id] ? fpCache[nB.id].cardH : 46;
    const gap = verticalGap + (nodePrimarySgIdx[nA.id] !== nodePrimarySgIdx[nB.id] ? 36 : 0);
    return hA / 2 + hB / 2 + gap;
  };

  // Step 1: Exact Type-1 conflict detection (immune to 2002 Algorithm 1 boundary erratum)
  const type1Conflicts = new Set();
  for (let c = 0; c < numCols - 1; c++) {
    const col = colNodesArr[c];
    const nextColSet = new Set(colNodesArr[c + 1].map((n) => n.id));
    const innerSegs = [];
    const nonInnerSegs = [];
    for (const u of col) {
      const seen = new Set();
      for (const vid of regOutAdj[u.id] || []) {
        if (!nextColSet.has(vid) || seen.has(vid)) continue;
        seen.add(vid);
        const vNode = colNodesArr[c + 1][posInCol[vid]];
        if (!vNode) continue;
        if (u.isDummy && vNode.isDummy) {
          innerSegs.push([posInCol[u.id], posInCol[vid]]);
        } else {
          nonInnerSegs.push([u.id, vid, posInCol[u.id], posInCol[vid]]);
        }
      }
    }
    for (const [uid, vid, pu, pv] of nonInnerSegs) {
      for (const [iu, iv] of innerSegs) {
        if ((pu < iu && pv > iv) || (pu > iu && pv < iv)) {
          type1Conflicts.add(`${uid}__${vid}`);
          break;
        }
      }
    }
  }

  // Step 2: 4-direction Alignment + 2020-Erratum-Safe Block & Class Compaction
  const runPass = (dirCol, dirRow) => {
    const root = {};
    const align = {};
    allIds.forEach((id) => {
      root[id] = id;
      align[id] = id;
    });

    const cStart = dirCol > 0 ? 0 : numCols - 1;
    const cEnd = dirCol > 0 ? numCols : -1;
    for (let c = cStart; c !== cEnd; c += dirCol) {
      const col = colNodesArr[c];
      const adjColIdx = c - dirCol;
      if (adjColIdx < 0 || adjColIdx >= numCols) continue;
      const adjCol = colNodesArr[adjColIdx];
      const adjSet = new Set(adjCol.map((n) => n.id));
      let rBound = dirRow > 0 ? -1 : Infinity;

      const kStart = dirRow > 0 ? 0 : col.length - 1;
      const kEnd = dirRow > 0 ? col.length : -1;
      for (let k = kStart; k !== kEnd; k += dirRow) {
        const v = col[k];
        const rawNbrs = dirCol > 0 ? regInAdj[v.id] || [] : regOutAdj[v.id] || [];
        const uniqNbrs = Array.from(new Set(rawNbrs.filter((id) => adjSet.has(id)))).sort(
          (a, b) => posInCol[a] - posInCol[b]
        );
        if (uniqNbrs.length === 0) continue;

        const d = uniqNbrs.length;
        const m1 = Math.floor((d - 1) / 2);
        const m2 = Math.ceil((d - 1) / 2);
        const candIndices = m1 === m2 ? [m1] : dirRow > 0 ? [m1, m2] : [m2, m1];
        const candIds = candIndices.map((idx) => uniqNbrs[idx]);

        // Prioritize inner dummy->dummy segment alignment first so long corridors stay dead-straight
        if (v.isDummy) {
          for (const uid of uniqNbrs) {
            const uNode = adjCol[posInCol[uid]];
            if (uNode && uNode.isDummy && !candIds.includes(uid)) {
              candIds.unshift(uid);
            }
          }
        }

        for (const uid of candIds) {
          if (align[v.id] !== v.id) break;
          const conflictKey = dirCol > 0 ? `${uid}__${v.id}` : `${v.id}__${uid}`;
          if (type1Conflicts.has(conflictKey)) continue;
          const pu = posInCol[uid];
          const monoOk = dirRow > 0 ? pu > rBound : pu < rBound;
          if (!monoOk) continue;

          align[uid] = v.id;
          root[v.id] = root[uid];
          align[v.id] = root[v.id];
          rBound = pu;
          break;
        }
      }
    }

    // Build block-DAG: edge P -> B with minimum center-to-center separation in +dirRow direction
    const blockRoots = new Set();
    allIds.forEach((id) => blockRoots.add(root[id]));
    const blockPreds = new Map();
    const blockSuccs = new Map();
    blockRoots.forEach((b) => {
      blockPreds.set(b, new Map());
      blockSuccs.set(b, new Map());
    });

    for (let c = 0; c < numCols; c++) {
      const col = colNodesArr[c];
      for (let k = 0; k < col.length; k++) {
        const predK = k - dirRow;
        if (predK < 0 || predK >= col.length) continue;
        const pNode = col[predK];
        const wNode = col[k];
        const P = root[pNode.id];
        const B = root[wNode.id];
        if (P === B) continue;
        const reqSep = sepBetween(pNode, wNode);
        const prevW = blockPreds.get(B).get(P) || 0;
        if (reqSep > prevW) {
          blockPreds.get(B).set(P, reqSep);
          blockSuccs.get(P).set(B, reqSep);
        }
      }
    }

    // Topological order over block-DAG (with safety cycle fallback)
    const bInDeg = new Map();
    blockRoots.forEach((b) => bInDeg.set(b, blockPreds.get(b).size));
    const bQueue = [];
    blockRoots.forEach((b) => {
      if (bInDeg.get(b) === 0) bQueue.push(b);
    });
    const topoBlocks = [];
    let bHead = 0;
    while (bHead < bQueue.length) {
      const b = bQueue[bHead++];
      topoBlocks.push(b);
      blockSuccs.get(b).forEach((_, succ) => {
        const nd = bInDeg.get(succ) - 1;
        bInDeg.set(succ, nd);
        if (nd === 0) bQueue.push(succ);
      });
    }
    if (topoBlocks.length < blockRoots.size) {
      blockRoots.forEach((b) => {
        if (!topoBlocks.includes(b)) topoBlocks.push(b);
      });
    }

    // Pass A: Longest-path block placement + tightest-predecessor sink class assignment
    const yBlock = {};
    const sinkOf = {};
    topoBlocks.forEach((b) => {
      let bestY = 0;
      let tightPred = null;
      blockPreds.get(b).forEach((reqSep, P) => {
        const cand = (yBlock[P] !== undefined ? yBlock[P] : 0) + reqSep;
        if (tightPred === null || cand > bestY) {
          bestY = cand;
          tightPred = P;
        }
      });
      yBlock[b] = bestY;
      sinkOf[b] = tightPred !== null ? sinkOf[tightPred] : b;
    });

    // Pass B (2020 Erratum Fix #2): Exact inter-class slack compaction in reverse class-topological order
    const classIds = new Set(Object.values(sinkOf));
    const classEdges = new Map(); // C1 -> Map(C2 -> minSlack)
    const classInDeg = new Map();
    classIds.forEach((c) => {
      classEdges.set(c, new Map());
      classInDeg.set(c, 0);
    });
    topoBlocks.forEach((P) => {
      const cP = sinkOf[P];
      blockSuccs.get(P).forEach((reqSep, B) => {
        const cB = sinkOf[B];
        if (cP === cB) return;
        const slack = Math.max(0, yBlock[B] - yBlock[P] - reqSep);
        const cur = classEdges.get(cP).get(cB);
        if (cur === undefined) {
          classEdges.get(cP).set(cB, slack);
          classInDeg.set(cB, (classInDeg.get(cB) || 0) + 1);
        } else if (slack < cur) {
          classEdges.get(cP).set(cB, slack);
        }
      });
    });

    const cQueue = [];
    classIds.forEach((c) => {
      if (classInDeg.get(c) === 0) cQueue.push(c);
    });
    const topoClasses = [];
    let cHead = 0;
    while (cHead < cQueue.length) {
      const c = cQueue[cHead++];
      topoClasses.push(c);
      classEdges.get(c).forEach((_, c2) => {
        const nd = classInDeg.get(c2) - 1;
        classInDeg.set(c2, nd);
        if (nd === 0) cQueue.push(c2);
      });
    }
    const classShift = {};
    for (let i = topoClasses.length - 1; i >= 0; i--) {
      const c = topoClasses[i];
      const outs = classEdges.get(c);
      if (!outs || outs.size === 0) {
        classShift[c] = 0;
        continue;
      }
      let minAllowed = Infinity;
      outs.forEach((slack, c2) => {
        const cand = slack + (classShift[c2] || 0);
        if (cand < minAllowed) minAllowed = cand;
      });
      classShift[c] = isFinite(minAllowed) && minAllowed > 0 ? minAllowed : 0;
    }

    const coords = {};
    let minY = Infinity;
    let maxY = -Infinity;
    allIds.forEach((id) => {
      const b = root[id];
      const uVal = (yBlock[b] || 0) + (classShift[sinkOf[b]] || 0);
      const y = dirRow > 0 ? uVal : -uVal;
      coords[id] = y;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    });
    return { coords, minY, maxY, span: maxY - minY, dirRow };
  };

  const layouts = [
    runPass(1, 1),
    runPass(-1, 1),
    runPass(1, -1),
    runPass(-1, -1)
  ];

  // Step 3: Align the 4 layouts to the smallest-span layout and take the average of the two middle values
  let bestIdx = 0;
  for (let i = 1; i < layouts.length; i++) {
    if (layouts[i].span < layouts[bestIdx].span) bestIdx = i;
  }
  const refMin = layouts[bestIdx].minY;
  const refMax = layouts[bestIdx].maxY;
  const aligned = layouts.map((lay) => {
    const shift = lay.dirRow > 0 ? refMin - lay.minY : refMax - lay.maxY;
    const out = {};
    allIds.forEach((id) => {
      out[id] = lay.coords[id] + shift;
    });
    return out;
  });

  const balancedY = {};
  allIds.forEach((id) => {
    const vals = [aligned[0][id], aligned[1][id], aligned[2][id], aligned[3][id]].sort((a, b) => a - b);
    balancedY[id] = (vals[1] + vals[2]) / 2;
  });
  return balancedY;
}

/**
 * P3b: Optional C1-Smooth Pre-Reserved Corridor Curve
 * Activates ONLY when a long-span edge's standard single cubic Bezier would pierce an intermediate visible card
 * AND the edge has a valid pre-reserved straight corridor from layout whose lane is clear of obstacles.
 * Zero render-time pathfinding, zero gap expansion, zero port reordering.
 */
function computePreReservedCorridorPath(
  x1,
  y1,
  cx1,
  cy1,
  cx2,
  cy2,
  x2,
  y2,
  fromNode,
  toNode,
  corridor,
  corridorYShift,
  visibleRectsMap
) {
  if (!corridor || !Array.isArray(corridor.waypoints) || corridor.waypoints.length === 0) return null;
  if (!visibleRectsMap || visibleRectsMap.size === 0) return null;

  // Validate that user hasn't manually dragged either endpoint away from layout anchor
  if (
    Math.abs(fromNode.x - corridor.fromBaseX) > 4 ||
    Math.abs(fromNode.y - corridor.fromBaseY) > 4 ||
    Math.abs(toNode.x - corridor.toBaseX) > 4 ||
    Math.abs(toNode.y - corridor.toBaseY) > 4
  ) {
    return null;
  }

  const obstacles = [];
  visibleRectsMap.forEach((ro, oid) => {
    if (oid !== fromNode.id && oid !== toNode.id) obstacles.push(ro);
  });
  if (obstacles.length === 0) return null;

  const countCubicCardHits = (ax1, ay1, acx1, acy1, acx2, acy2, ax2, ay2) => {
    const hitSet = new Set();
    const steps = 20;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const mt = 1 - t;
      const px = mt * mt * mt * ax1 + 3 * mt * mt * t * acx1 + 3 * mt * t * t * acx2 + t * t * t * ax2;
      const py = mt * mt * mt * ay1 + 3 * mt * mt * t * acy1 + 3 * mt * t * t * acy2 + t * t * t * ay2;
      for (let k = 0; k < obstacles.length; k++) {
        if (hitSet.has(k)) continue;
        const ro = obstacles[k];
        if (px > ro.left + 4 && px < ro.right - 4 && py > ro.top + 3 && py < ro.bottom - 3) {
          hitSet.add(k);
        }
      }
    }
    return hitSet.size;
  };

  // If the standard single cubic Bezier is already 100% card-free, keep the organic single Bezier!
  const singleHits = countCubicCardHits(x1, y1, cx1, cy1, cx2, cy2, x2, y2);
  if (singleHits === 0) return null;

  const shiftFn = typeof corridorYShift === 'function' ? corridorYShift : () => 0;
  const shiftedYs = corridor.waypoints.map((wp) => wp.y + shiftFn(wp.y)).sort((a, b) => a - b);
  const laneY = Math.round(shiftedYs[Math.floor(shiftedYs.length / 2)]);

  if (x2 <= x1 + 96) return null;
  const minWpX = Math.min(...corridor.waypoints.map((wp) => wp.xStart));
  const maxWpX = Math.max(...corridor.waypoints.map((wp) => wp.xEnd));
  const entryX = Math.round(Math.max(x1 + 36, Math.min(minWpX - 18, x2 - 72)));
  const exitX = Math.round(Math.min(x2 - 36, Math.max(maxWpX + 18, entryX + 20)));
  if (exitX <= entryX + 8) return null;

  // Verify the straight corridor glide itself does not pierce any card
  for (let k = 0; k < obstacles.length; k++) {
    const ro = obstacles[k];
    if (ro.right > entryX + 2 && ro.left < exitX - 2 && laneY > ro.top + 2 && laneY < ro.bottom - 2) {
      return null;
    }
  }

  const h1 = Math.round(Math.max(24, Math.min(110, Math.abs(entryX - x1) * 0.48)));
  const h2 = Math.round(Math.max(24, Math.min(110, Math.abs(x2 - exitX) * 0.48)));

  const entryHits = countCubicCardHits(x1, y1, x1 + h1, y1, entryX - h1, laneY, entryX, laneY);
  const exitHits = countCubicCardHits(exitX, laneY, exitX + h2, laneY, x2 - h2, y2, x2, y2);
  if (entryHits + exitHits >= singleHits) return null;

  const dPath = `M ${x1} ${y1} C ${x1 + h1} ${y1}, ${entryX - h1} ${laneY}, ${entryX} ${laneY} L ${exitX} ${laneY} C ${exitX + h2} ${laneY}, ${x2 - h2} ${y2}, ${x2} ${y2}`;
  return {
    dPath,
    midX: Math.round((entryX + exitX) / 2),
    midY: laneY
  };
}

/**
 * MindMap View (Supports both standalone `.lmm` files and the Mother Space `Mindmap Universe`)
 */
class LogicMindMapView extends TextFileView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.doc = createBlankMindMapDocument('Mindmap');
    this.isUniverseView = false;

    // Universe Safe Edit Mode State (Requirement 5.5 & Round 2 Req 2)
    this.universeSafeEditMode = false;
    this.universeBaselineDoc = null;
    this.universeStagedOps = [];

    this.undoStack = [];
    this.redoStack = [];

    // UI State
    this.mode = 'edit'; // 'edit' | 'reading'
    this.selectedNodeIds = new Set();
    this.selectedEdgeId = null;
    this.editingNodeTitleId = null;
    this.editingWikiAnchorKey = null;
    this.activeEditingSection = null;
    this.transientNodeOffsets = {};
    this.nodeDomMap = new Map();
    this.nodeDimCache = new Map();
    this._pendingGeometrySyncFrame = null;
    this._pendingStageTransformFrame = null;
    this._wheelEndTimer = null;

    // Arrow Connection Creation Mode ('uni' | 'bi' | null)
    this.connectArrowType = null;
    this.connectSourceNodeId = null;

    // Popup & Wiki Sidebar State
    this.openPopupKeys = new Set();
    this.wikiSidebarOpen = true;
    this.wikiSidebarWidth = 320;
    this.wikiLayoutMode = 'normal'; // 'normal' | 'split' | 'fullscreen'
    this.wikiSearchQuery = '';
    this.expandedWikiTerms = new Set();

    // Unified Problems Panel & Cascade Secondary Problem Pane State
    this.problemsPaneOpen = false;
    this.problemsPaneWidth = 360;
    this.problemsLayoutMode = 'normal'; // 'normal' | 'split' | 'fullscreen'
    this.expandedProblemIds = new Set();
    this.editingProblemId = null;
    this.secondaryCascadeProblemId = null;
    this.secondaryProblemPaneWidth = 320;
    this.problemLinkageActive = false;
    this.focusedProblemId = null;
    this.selectedProblemId = null;
    this.problemsFilterNodeId = null;
    this.problemsFilterTags = [];
    this.problemsTagFilterMode = 'or';
    this.problemsTagFilterOpen = false;
    this._pendingFocusTagFilterInput = false;
    this.problemsReturnContext = null;
    this.problemsListKeyboardActive = false;
    this.pendingProblemFocusRole = null;
    this.problemPreviewVisible = true;
    this.problemShowTexSearchIds = new Set();
    this.lastUsedTexBank = '';
    this.problemTargetLmmPath = '';
    this._problemPreviewTimers = new Map();
    this._problemCardObserver = null;
    this._problemEditorResizeObserver = null;
    this._problemCardHeightCache = new Map();
    this._recentBlankProblemCreation = null;
    this._creatingProblemInFlight = false;
    this._pendingProblemsScrollRestore = null;
    this._drawerBlurGen = 0;
    this.batchImportOpen = false;
    this.batchImportBank = '';
    this.batchImportExpr = '';
    this._batchPreviewTimer = null;

    // Local Magnifier Active State per Problem Image
    this.activeImageMagnifiers = new Set();
    this.magnifierZoomFactor = 2.6;

    // Reading & Filtering Modes (Requirement 3.1 & 3.7)
    this.subgroupReadingModeActive = false; // Dedicated Subgroup Reading Mode (Req 3.1)
    this.subgroupSelectAll = true;
    this.checkedSubgroupIds = new Set();
    this.targetReadingModeActive = false;
    this.targetReadingNodeId = null;
    this.spannedNodeId = null; // Triple-click generated/spanned mindmap root node ID (Req 3.7)

    // Triple-click tracker per node (Req 3.7)
    this.nodeClickTracker = { nodeId: null, count: 0, lastTime: 0, singleClickTimer: null };

    // Arrow-key navigation transient peek/backtrack state
    this.navTempExpandedNodeId = null;
    this.navEditedPinnedNodeIds = new Set();
    this.navLastEdge = null;

    // Viewport Transform
    this.panX = 40;
    this.panY = 40;
    this.zoom = 1.0;
    this.isPanning = false;

    this.lastTextSelection = null;

    // C1 Debounced Editing, Dirty Tracking & Serialized Durable Flush State
    this._dirtyRev = 0;
    this._flushedRev = 0;
    this._dirtyFields = new Set();
    this._pendingPersistTimer = null;
    this._pendingPreviewTimers = new Map();
    this._pendingWikiRefreshTimer = null;
    this._pendingAnchorSyncMap = new Map();
    this._pendingImportedSections = new Map();
    this._writeQueue = Promise.resolve();
  }

  getViewType() {
    return VIEW_TYPE_LOGIC_MINDMAP;
  }

  getDisplayText() {
    if (this.isUniverseView) return 'Mindmap Universe';
    if (this.file) return this.file.basename;
    return this.doc.mapName || 'Logic & LaTeX MindMap';
  }

  getIcon() {
    return this.isUniverseView ? 'globe' : 'git-fork';
  }

  async setState(state, result) {
    if (state && state.isUniverse) {
      this.isUniverseView = true;
      if (!state._skipReconcile) {
        await this.plugin.reconcileUniverseWithVault();
      }
      this.openAsUniverseView();
      return;
    }
    if (!state || !state.file) {
      this.isUniverseView = true;
      await this.plugin.reconcileUniverseWithVault();
      this.openAsUniverseView();
      return;
    }
    this.isUniverseView = false;
    this.universeSafeEditMode = false;
    return super.setState(state, result);
  }

  getState() {
    const base = super.getState ? super.getState() : {};
    if (this.isUniverseView) {
      return { ...base, isUniverse: true };
    }
    return base;
  }

  async onOpen() {
    this.buildWorkspaceDOM();
    this.registerKeyboardShortcuts();
    if ((this.isUniverseView || !this.file) && (!this.doc || !this.isUniverseView)) {
      await this.plugin.reconcileUniverseWithVault();
      this.openAsUniverseView();
    }
  }

  getViewData() {
    return JSON.stringify(this.doc, null, 2);
  }

  setViewData(data, clear) {
    if (clear) {
      if (typeof this.cancelPendingEditTimers === 'function') this.cancelPendingEditTimers(true);
      this.undoStack = [];
      this.redoStack = [];
      this._recentBlankProblemCreation = null;
      this._pendingProblemsScrollRestore = null;
    }
    const mapName = this.file ? this.file.basename : 'Mindmap';
    if (mapName === 'Mindmap Universe' || this.isUniverseView) {
      this.openAsUniverseView();
      return;
    }
    try {
      const parsed = data && data.trim() ? JSON.parse(data) : createBlankMindMapDocument(mapName);
      parsed.mapName = mapName;
      const normalized = normalizeMindMapDocument(parsed, mapName);
      this.loadDocumentObject(normalized, false);
    } catch (e) {
      this.loadDocumentObject(createBlankMindMapDocument(mapName), false);
    }
  }

  clear() {
    if (!this.isUniverseView) {
      this.doc = createBlankMindMapDocument(this.file ? this.file.basename : 'Mindmap');
    }
  }

  loadDocumentObject(docObj, isUniverse = false) {
    this.isUniverseView = isUniverse;
    this.universeSafeEditMode = false;
    this.universeBaselineDoc = null;
    this.universeStagedOps = [];
    this.spannedNodeId = null;
    this.navTempExpandedNodeId = null;
    this.navEditedPinnedNodeIds.clear();
    this.navLastEdge = null;
    this.mode = isUniverse ? 'reading' : 'edit';
    this.doc = docObj;
    this.selectedNodeIds = new Set([this.doc.rootId]);
    this.checkedSubgroupIds = new Set((this.doc.subgroups || []).map((g) => g.id));
    if (!isUniverse) {
      this.plugin.mirrorMindmapToUniverse(this.doc, this.file, { readOnlyOpen: true });
    }
    this.renderAll();
  }

  openAsUniverseView() {
    this._recentBlankProblemCreation = null;
    this._pendingProblemsScrollRestore = null;
    this.isUniverseView = true;
    this.universeSafeEditMode = false;
    this.universeBaselineDoc = null;
    this.universeStagedOps = [];
    this.spannedNodeId = null;
    this.navTempExpandedNodeId = null;
    this.navEditedPinnedNodeIds.clear();
    this.navLastEdge = null;
    this.mode = 'reading';
    this.wikiSidebarOpen = true;
    this.problemsPaneOpen = true;
    this.doc = this.plugin.buildUniverseMindMapDocument();
    this.selectedNodeIds = new Set([this.doc.rootId]);
    this.checkedSubgroupIds = new Set((this.doc.subgroups || []).map((g) => g.id));
    if (this.leaf && this.leaf.updateHeader) {
      try { this.leaf.updateHeader(); } catch (e) {}
    }
    this.renderAll();
  }

  canEditDirectly() {
    if (this.isUniverseView) {
      return this.universeSafeEditMode && this.mode === 'edit';
    }
    return this.mode === 'edit';
  }

  /**
   * Intercept any edit intent in Mindmap Universe (Pure English Minimalist Modal per Round 2 Req 2)
   */
  guardUniverseEdit(onProceed) {
    if (!this.isUniverseView) {
      if (this.mode !== 'edit') {
        this.mode = 'edit';
      }
      if (typeof onProceed === 'function') onProceed();
      return true;
    }
    if (this.universeSafeEditMode) {
      this.mode = 'edit';
      if (typeof onProceed === 'function') onProceed();
      return true;
    }
    this.promptEnterUniverseSafeEditModal(onProceed);
    return false;
  }

  promptEnterUniverseSafeEditModal(onConfirmed) {
    const backdrop = document.createElement('div');
    backdrop.className = 'lmm-modal-backdrop';

    const card = document.createElement('div');
    card.className = 'lmm-modal-card';

    const title = document.createElement('div');
    title.className = 'lmm-modal-title';
    title.textContent = 'Enter Universe Safe Edit Mode?';

    const desc = document.createElement('div');
    desc.className = 'lmm-modal-desc';
    desc.innerHTML =
      'Edits in <b>Mindmap Universe</b> propagate across all linked mindmaps.<br><br>' +
      '• In <b>Safe Edit Mode</b>, all changes (Title Blocks, Anchors List, and Problem Set) are staged locally without syncing.<br>' +
      '• Changes sync to associated mindmaps only after you confirm and exit back to Normal Mode.';

    const actions = document.createElement('div');
    actions.className = 'lmm-modal-actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'lmm-pill-btn';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => backdrop.remove());

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'lmm-pill-btn is-warning';
    confirmBtn.textContent = 'Enter Safe Edit Mode';
    confirmBtn.addEventListener('click', () => {
      backdrop.remove();
      this.enterUniverseSafeEditMode();
      if (typeof onConfirmed === 'function') {
        onConfirmed();
      }
    });

    actions.append(cancelBtn, confirmBtn);
    card.append(title, desc, actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  enterUniverseSafeEditMode() {
    this.universeSafeEditMode = true;
    this.mode = 'edit';
    this.universeBaselineDoc = JSON.parse(JSON.stringify(this.doc));
    this.universeStagedOps = [];
    this.undoStack = [];
    this.redoStack = [];
    new Notice('Universe Safe Edit Mode active (staged sandbox).');
    this.renderAll();
  }

  promptExitUniverseSafeEditModal() {
    const backdrop = document.createElement('div');
    backdrop.className = 'lmm-modal-backdrop';

    const card = document.createElement('div');
    card.className = 'lmm-modal-card';

    const title = document.createElement('div');
    title.className = 'lmm-modal-title';
    title.textContent = 'Commit Universe Safe Edits?';

    const desc = document.createElement('div');
    desc.className = 'lmm-modal-desc';
    desc.innerHTML =
      'Confirm to exit <b>Safe Edit Mode</b> and synchronize all staged changes back to associated mindmaps, or discard your staged edits.';

    const actions = document.createElement('div');
    actions.className = 'lmm-modal-actions';

    const keepBtn = document.createElement('button');
    keepBtn.className = 'lmm-pill-btn';
    keepBtn.textContent = 'Keep Editing';
    keepBtn.addEventListener('click', () => backdrop.remove());

    const discardBtn = document.createElement('button');
    discardBtn.className = 'lmm-pill-btn is-danger';
    discardBtn.textContent = 'Discard & Exit';
    discardBtn.addEventListener('click', () => {
      backdrop.remove();
      this.discardUniverseSafeEditMode();
    });

    const commitBtn = document.createElement('button');
    commitBtn.className = 'lmm-pill-btn is-primary';
    commitBtn.textContent = 'Commit & Sync';
    commitBtn.addEventListener('click', async () => {
      backdrop.remove();
      await this.commitAndExitUniverseSafeEditMode();
    });

    actions.append(keepBtn, discardBtn, commitBtn);
    card.append(title, desc, actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  discardUniverseSafeEditMode() {
    if (typeof this.cancelPendingEditTimers === 'function') this.cancelPendingEditTimers(true);
    this._recentBlankProblemCreation = null;
    this._pendingProblemsScrollRestore = null;
    if (this.universeBaselineDoc) {
      this.doc = JSON.parse(JSON.stringify(this.universeBaselineDoc));
    } else {
      this.doc = this.plugin.buildUniverseMindMapDocument();
    }
    this.universeSafeEditMode = false;
    this.universeBaselineDoc = null;
    this.universeStagedOps = [];
    this.mode = 'reading';
    this.editingNodeTitleId = null;
    this.editingProblemId = null;
    this.editingWikiAnchorKey = null;
    new Notice('Discarded Universe edits and returned to Normal Mode.');
    this.renderAll();
  }

  async commitAndExitUniverseSafeEditMode() {
    this._recentBlankProblemCreation = null;
    this._pendingProblemsScrollRestore = null;
    if (typeof this.flushPendingEditsSoft === 'function') {
      await this.flushPendingEditsSoft();
    }
    const baseline = this.universeBaselineDoc || this.plugin.buildUniverseMindMapDocument();
    const stagedOps = this.universeStagedOps.slice();
    this.universeSafeEditMode = false;
    this.universeBaselineDoc = null;
    this.universeStagedOps = [];
    this.mode = 'reading';
    this.editingNodeTitleId = null;
    this.editingProblemId = null;
    this.editingWikiAnchorKey = null;

    await this.plugin.commitUniverseSafeEditChanges(baseline, this.doc, stagedOps);
    this.doc = this.plugin.buildUniverseMindMapDocument();
    this.checkedSubgroupIds = new Set((this.doc.subgroups || []).map((g) => g.id));
    new Notice('Synced Universe changes to all associated mindmaps.');
    this.renderAll();
  }

  async persistChanges(recordUndo = true) {
    if (recordUndo) {
      this.undoStack.push(JSON.stringify(this.doc));
      if (this.undoStack.length > 40) this.undoStack.shift();
      this.redoStack = [];
    }

    if (this.isUniverseView) {
      if (this.universeSafeEditMode) {
        return;
      }
      this.plugin.saveUniverseLayoutPositions(this.doc);
      return;
    }

    const removedAnchors = pruneOrphanedAnchorsInDoc(this.doc);
    for (const item of removedAnchors) {
      await this.deleteObsidianAnchorNoteForMindmap(item.key, item.entry);
    }

    // Prune deleted nodes from subgroups and remove empty subgroups
    this.doc.subgroups = normalizeSubgroupsList(this.doc.subgroups)
      .map((sg) => ({
        ...sg,
        nodeIds: (sg.nodeIds || []).filter((nid) => Boolean(this.doc.nodes[nid]))
      }))
      .filter((sg) => sg.nodeIds.length > 0);

    await this.plugin.mirrorMindmapToUniverse(this.doc, this.file);
    if (this.file) {
      this.requestSave();
    } else {
      await this.plugin.saveFallbackDocument(this.doc);
    }
  }

  markDirty(fieldKey = 'doc') {
    this._dirtyRev = (this._dirtyRev || 0) + 1;
    if (!this._dirtyFields) this._dirtyFields = new Set();
    if (fieldKey) this._dirtyFields.add(fieldKey);
  }

  cancelPendingEditTimers(clearDirty = false) {
    if (this._pendingPersistTimer) {
      clearTimeout(this._pendingPersistTimer);
      this._pendingPersistTimer = null;
    }
    if (this._pendingWikiRefreshTimer) {
      clearTimeout(this._pendingWikiRefreshTimer);
      this._pendingWikiRefreshTimer = null;
    }
    if (this._pendingPreviewTimers) {
      this._pendingPreviewTimers.forEach((t) => clearTimeout(t));
      this._pendingPreviewTimers.clear();
    }
    if (clearDirty) {
      if (this._pendingAnchorSyncMap) this._pendingAnchorSyncMap.clear();
      if (this._pendingImportedSections) this._pendingImportedSections.clear();
      if (this._dirtyFields) this._dirtyFields.clear();
      this._flushedRev = this._dirtyRev || 0;
    }
  }

  schedulePreviewRender(key, targetEl, rawText, contextInfo, afterRenderCb = null, delayMs = 180) {
    if (!this._pendingPreviewTimers) this._pendingPreviewTimers = new Map();
    const prevTimer = this._pendingPreviewTimers.get(key);
    if (prevTimer) clearTimeout(prevTimer);
    const tid = setTimeout(() => {
      this._pendingPreviewTimers.delete(key);
      if (!targetEl || !targetEl.isConnected) return;
      renderRichContent(targetEl, rawText, this, contextInfo);
      flushRenderMathNow();
      if (typeof afterRenderCb === 'function') {
        try {
          afterRenderCb();
        } catch (e) {}
      }
    }, delayMs);
    this._pendingPreviewTimers.set(key, tid);
  }

  scheduleWikiSidebarRefresh(delayMs = 240) {
    if (this._pendingWikiRefreshTimer) clearTimeout(this._pendingWikiRefreshTimer);
    this._pendingWikiRefreshTimer = setTimeout(() => {
      this._pendingWikiRefreshTimer = null;
      if (this.rootEl && this.rootEl.isConnected) {
        this.renderWikiSidebar();
      }
    }, delayMs);
  }

  enqueueSerializedWrite(taskFn) {
    if (!this._writeQueue) this._writeQueue = Promise.resolve();
    const next = this._writeQueue.then(taskFn, taskFn);
    this._writeQueue = next.catch(() => {});
    return next;
  }

  scheduleDebouncedPersist(delayMs = 800) {
    if (this._pendingPersistTimer) clearTimeout(this._pendingPersistTimer);
    this._pendingPersistTimer = setTimeout(() => {
      this._pendingPersistTimer = null;
      this.flushPendingEditsSoft();
    }, delayMs);
  }

  flushPendingEditsSoft() {
    if (this._pendingPersistTimer) {
      clearTimeout(this._pendingPersistTimer);
      this._pendingPersistTimer = null;
    }
    const pendingAnchors = this._pendingAnchorSyncMap ? Array.from(this._pendingAnchorSyncMap.entries()) : [];
    const pendingImported = this._pendingImportedSections ? Array.from(this._pendingImportedSections.values()) : [];
    if (this._pendingAnchorSyncMap) this._pendingAnchorSyncMap.clear();
    if (this._pendingImportedSections) this._pendingImportedSections.clear();

    const targetRev = this._dirtyRev || 0;
    const needsSave = targetRev > (this._flushedRev || 0) || pendingAnchors.length > 0 || pendingImported.length > 0;
    if (!needsSave) {
      return this._writeQueue || Promise.resolve();
    }

    return this.enqueueSerializedWrite(async () => {
      let failed = false;
      for (const [anchorKey, info] of pendingAnchors) {
        try {
          if (!this.isUniverseView) {
            await this.openOrSyncObsidianAnchorNote(anchorKey, info.content, {
              shouldOpenNote: false,
              isFirstCreation: Boolean(info.isFirstCreation),
              throwOnError: true
            });
          }
        } catch (e) {
          failed = true;
          if (this._pendingAnchorSyncMap && !this._pendingAnchorSyncMap.has(anchorKey)) {
            this._pendingAnchorSyncMap.set(anchorKey, info);
          }
        }
      }
      for (const item of pendingImported) {
        try {
          if (this.plugin && typeof this.plugin.updateSpecificMapSectionFromUniverse === 'function') {
            await this.plugin.updateSpecificMapSectionFromUniverse(
              item.blockKey,
              item.targetMapName,
              item.secData,
              this.doc ? this.doc.mapName : null
            );
          }
        } catch (e) {
          failed = true;
          if (this._pendingImportedSections) {
            this._pendingImportedSections.set(`${item.blockKey}::${item.targetMapName}`, item);
          }
        }
      }
      try {
        await this.persistChanges(false);
      } catch (e) {
        failed = true;
      }
      if (failed) {
        if (typeof Notice === 'function') new Notice('Save failed — edits retained in memory and will retry.');
        return false;
      }
      if ((this._dirtyRev || 0) === targetRev) {
        this._flushedRev = targetRev;
        if (this._dirtyFields) this._dirtyFields.clear();
      }
      return true;
    });
  }

  async flushPendingEditsDurable() {
    const softOk = await this.flushPendingEditsSoft();
    if (softOk === false) return false;
    return this.enqueueSerializedWrite(async () => {
      const targetRev = this._dirtyRev || 0;
      try {
        if (!this.isUniverseView && this.file && typeof this.save === 'function') {
          await this.save();
        }
        if ((this._dirtyRev || 0) === targetRev) {
          this._flushedRev = targetRev;
          if (this._dirtyFields) this._dirtyFields.clear();
        }
        return true;
      } catch (e) {
        if (typeof Notice === 'function') new Notice('Save failed — edits retained in memory and will retry.');
        return false;
      }
    });
  }

  undo() {
    if (this.undoStack.length === 0) return;
    this._recentBlankProblemCreation = null;
    this._pendingProblemsScrollRestore = null;
    this._drawerBlurGen = (this._drawerBlurGen || 0) + 1;
    this.cancelPendingEditTimers(true);
    this.redoStack.push(JSON.stringify(this.doc));
    this.doc = JSON.parse(this.undoStack.pop());
    this.persistChanges(false);
    this.renderAll();
  }

  redo() {
    if (this.redoStack.length === 0) return;
    this._recentBlankProblemCreation = null;
    this._pendingProblemsScrollRestore = null;
    this._drawerBlurGen = (this._drawerBlurGen || 0) + 1;
    this.cancelPendingEditTimers(true);
    this.undoStack.push(JSON.stringify(this.doc));
    this.doc = JSON.parse(this.redoStack.pop());
    this.persistChanges(false);
    this.renderAll();
  }

  /**
   * Build DOM Hierarchy
   */
  buildWorkspaceDOM() {
    const contentContainer = this.contentEl || this.containerEl.children[1];
    contentContainer.empty();
    contentContainer.style.padding = '0';
    contentContainer.style.minHeight = '0';
    contentContainer.style.minWidth = '0';
    contentContainer.style.overflow = 'hidden';
    contentContainer.style.overflow = 'clip';

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'lmm-workspace-container';
    contentContainer.appendChild(this.rootEl);

    // Top Icon-Only Toolbar
    this.toolbarEl = document.createElement('div');
    this.toolbarEl.className = 'lmm-top-toolbar';
    this.rootEl.appendChild(this.toolbarEl);

    // Main Split Area
    this.mainBodyEl = document.createElement('div');
    this.mainBodyEl.className = 'lmm-main-body';
    this.rootEl.appendChild(this.mainBodyEl);

    // Canvas Viewport
    this.viewportEl = document.createElement('div');
    this.viewportEl.className = 'lmm-canvas-viewport';
    this.mainBodyEl.appendChild(this.viewportEl);

    // Subgroup Reading Mode Legend Panel (Requirement 3.1)
    this.subgroupPanelEl = document.createElement('div');
    this.subgroupPanelEl.className = 'lmm-subgroup-filter-panel';
    this.viewportEl.appendChild(this.subgroupPanelEl);

    // Canvas Stage
    this.stageEl = document.createElement('div');
    this.stageEl.className = 'lmm-canvas-stage';
    this.viewportEl.appendChild(this.stageEl);

    this._lastInputWasTab = false;
    this.registerDomEvent(window, 'keydown', (ev) => {
      this._lastInputWasTab = ev.key === 'Tab';
    }, true);
    this.registerDomEvent(window, 'pointerdown', () => {
      this._lastInputWasTab = false;
    }, true);

    this.stageEl.addEventListener('focusin', (ev) => {
      if (!this._lastInputWasTab) return;
      const target = ev.target;
      if (!target || !(target instanceof Element) || !this.viewportEl) return;
      if (target.closest('.lmm-popup-card')) return;
      if (this.app && this.app.workspace && this.app.workspace.activeLeaf?.view !== this) return;
      const nodeEl = target.closest('.lmm-node[data-node-id]');
      if (!nodeEl) return;
      const nodeId = nodeEl.getAttribute('data-node-id');
      const node = nodeId && this.doc && this.doc.nodes ? this.doc.nodes[nodeId] : null;
      if (node) {
        this.ensureNodeVisibleInViewport(node, { focusEl: target, onlyIfClipped: true });
      }
    });

    // Subgroup Cluster Boxes Layer
    this.subgroupsLayerEl = document.createElement('div');
    this.subgroupsLayerEl.style.position = 'absolute';
    this.subgroupsLayerEl.style.inset = '0';
    this.subgroupsLayerEl.style.pointerEvents = 'none';
    this.stageEl.appendChild(this.subgroupsLayerEl);

    this.svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svgEl.setAttribute('class', 'lmm-svg-layer');
    this.stageEl.appendChild(this.svgEl);

    this.arrowControlsLayerEl = document.createElement('div');
    this.arrowControlsLayerEl.style.position = 'absolute';
    this.arrowControlsLayerEl.style.inset = '0';
    this.arrowControlsLayerEl.style.pointerEvents = 'none';
    this.stageEl.appendChild(this.arrowControlsLayerEl);

    this.nodesLayerEl = document.createElement('div');
    this.nodesLayerEl.style.position = 'absolute';
    this.nodesLayerEl.style.inset = '0';
    this.nodesLayerEl.style.pointerEvents = 'none';
    this.stageEl.appendChild(this.nodesLayerEl);

    // Wiki Anchor Sidebar
    this.wikiSidebarEl = document.createElement('div');
    this.wikiSidebarEl.className = 'lmm-wiki-sidebar';
    this.mainBodyEl.appendChild(this.wikiSidebarEl);

    // Primary Problem Set Panel
    this.problemsPaneEl = document.createElement('div');
    this.problemsPaneEl.className = 'lmm-problem-pane';
    this.problemsPaneEl.style.display = 'none';
    this.mainBodyEl.appendChild(this.problemsPaneEl);

    // Secondary Cascade Problem Pane
    this.secondaryProblemPaneEl = document.createElement('div');
    this.secondaryProblemPaneEl.className = 'lmm-problem-pane is-secondary-cascade';
    this.secondaryProblemPaneEl.style.display = 'none';
    this.mainBodyEl.appendChild(this.secondaryProblemPaneEl);

    // Floating Dual Autocomplete Container
    this.autocompleteEl = document.createElement('div');
    this.autocompleteEl.className = 'lmm-autocomplete-container';
    this.autocompleteEl.style.display = 'none';
    document.body.appendChild(this.autocompleteEl);

    // Floating Reading Mode Text Selection Popover
    this.selectionPopoverEl = document.createElement('div');
    this.selectionPopoverEl.className = 'lmm-selection-popover';
    this.selectionPopoverEl.style.display = 'none';
    document.body.appendChild(this.selectionPopoverEl);

    // Floating Local Image Magnifier Lens
    this.magnifierLensEl = document.createElement('div');
    this.magnifierLensEl.className = 'lmm-img-magnifier-lens';
    document.body.appendChild(this.magnifierLensEl);

    this.setupCanvasPanAndZoom();
    this.setupTextSelectionListener();
    this.setupShiftKeySpotlightSuppression();
    this.setupPopupOutsideClickDismiss();
    this.setupAutocompleteDismissAndSync();
  }

  onClose() {
    const hasPendingFlush =
      (this._dirtyRev || 0) > (this._flushedRev || 0) ||
      Boolean(this._pendingPersistTimer) ||
      Boolean(this._pendingAnchorSyncMap && this._pendingAnchorSyncMap.size > 0) ||
      Boolean(this._pendingImportedSections && this._pendingImportedSections.size > 0);
    if (this._pendingPersistTimer) {
      clearTimeout(this._pendingPersistTimer);
      this._pendingPersistTimer = null;
    }
    if (this._pendingWikiRefreshTimer) {
      clearTimeout(this._pendingWikiRefreshTimer);
      this._pendingWikiRefreshTimer = null;
    }
    if (this._pendingPreviewTimers) {
      this._pendingPreviewTimers.forEach((t) => clearTimeout(t));
      this._pendingPreviewTimers.clear();
    }
    const flushPromise = hasPendingFlush ? this.flushPendingEditsDurable() : Promise.resolve(true);

    if (this._pendingGeometrySyncFrame) {
      cancelAnimationFrame(this._pendingGeometrySyncFrame);
      this._pendingGeometrySyncFrame = null;
    }
    this._geometrySyncCallbacks = [];
    if (this._pendingStageTransformFrame) {
      cancelAnimationFrame(this._pendingStageTransformFrame);
      this._pendingStageTransformFrame = null;
    }
    if (this._wheelEndTimer) {
      clearTimeout(this._wheelEndTimer);
      this._wheelEndTimer = null;
    }
    if (this._batchPreviewTimer) {
      clearTimeout(this._batchPreviewTimer);
      this._batchPreviewTimer = null;
    }
    if (this._problemPreviewTimers) {
      this._problemPreviewTimers.forEach((t) => clearTimeout(t));
      this._problemPreviewTimers.clear();
    }
    if (this._problemCardObserver) {
      this._problemCardObserver.disconnect();
      this._problemCardObserver = null;
    }
    if (this._problemEditorResizeObserver) {
      this._problemEditorResizeObserver.disconnect();
      this._problemEditorResizeObserver = null;
    }
    const ownerWin = (this.rootEl && this.rootEl.ownerDocument && this.rootEl.ownerDocument.defaultView) || (typeof window !== 'undefined' ? window : null);
    closeActiveLightboxForWindow(ownerWin, this);
    if (this.autocompleteEl) this.autocompleteEl.remove();
    if (this.selectionPopoverEl) this.selectionPopoverEl.remove();
    if (this.magnifierLensEl) {
      this.magnifierLensEl.style.backgroundImage = 'none';
      this.magnifierLensEl.remove();
    }
    if (typeof this.closeShortcutsModal === 'function') this.closeShortcutsModal();
    return flushPromise;
  }

  /**
   * Requirement 1: Hide all right-side Title Block buttons whenever Shift key is pressed
   */
  setupShiftKeySpotlightSuppression() {
    let shiftDownState = false;
    const updateShiftState = (isDown) => {
      const next = Boolean(isDown);
      if (shiftDownState === next) return;
      shiftDownState = next;
      if (!this.rootEl) return;
      this.rootEl.classList.toggle('is-shift-pressed', next);
    };

    this.registerDomEvent(window, 'keydown', (ev) => {
      if (ev.key === 'Shift' || ev.shiftKey) updateShiftState(true);
    });
    this.registerDomEvent(window, 'keyup', (ev) => {
      if (ev.key === 'Shift' || !ev.shiftKey) updateShiftState(ev.shiftKey);
    });
    this.registerDomEvent(window, 'mousemove', (ev) => {
      if (shiftDownState !== Boolean(ev.shiftKey)) {
        updateShiftState(ev.shiftKey);
      }
    });
    this.registerDomEvent(window, 'blur', () => updateShiftState(false));
  }

  getTopmostOpenPopupEntry() {
    if (!this.openPopupKeys || this.openPopupKeys.size === 0 || !this.rootEl) return null;
    const mountedCards = new Map();
    const cards = this.rootEl.querySelectorAll('.lmm-popup-card[data-popup-uid]');
    for (const el of cards) {
      const uid = el.getAttribute('data-popup-uid');
      if (uid) mountedCards.set(uid, el);
    }
    const orderedKeys = Array.from(this.openPopupKeys);
    for (let i = orderedKeys.length - 1; i >= 0; i--) {
      const uid = orderedKeys[i];
      const card = mountedCards.get(uid);
      if (card) return { uid, card };
    }
    return null;
  }

  closePopupUid(uid, cardEl = null) {
    if (!uid) return;
    if (typeof this.flushPendingEditsSoft === 'function') {
      this.flushPendingEditsSoft();
    }
    let targetCard = cardEl && cardEl.isConnected ? cardEl : null;
    if (!targetCard && this.rootEl) {
      const cards = this.rootEl.querySelectorAll('.lmm-popup-card[data-popup-uid]');
      for (const el of cards) {
        if (el.getAttribute('data-popup-uid') === uid) {
          targetCard = el;
          break;
        }
      }
    }
    if (this.openPopupKeys && targetCard && typeof targetCard.querySelectorAll === 'function') {
      const descendants = targetCard.querySelectorAll('.lmm-popup-card[data-popup-uid]');
      for (const childCard of descendants) {
        const childUid = childCard.getAttribute('data-popup-uid');
        if (childUid) this.openPopupKeys.delete(childUid);
      }
    }
    if (this.openPopupKeys) {
      this.openPopupKeys.delete(uid);
    }
    this.renderAll();
  }

  popTopmostOpenPopup() {
    const top = this.getTopmostOpenPopupEntry();
    if (!top) return false;
    this.closePopupUid(top.uid, top.card);
    return true;
  }

  setupPopupOutsideClickDismiss() {
    this._popupPointerDownState = null;
    if (!this.rootEl) return;

    this.registerDomEvent(
      this.rootEl,
      'pointerdown',
      (ev) => {
        if (ev.button !== 0) {
          this._popupPointerDownState = null;
          return;
        }
        const top = this.getTopmostOpenPopupEntry();
        if (!top) {
          this._popupPointerDownState = null;
          return;
        }
        const doc = this.rootEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
        const hadOverlayAtDown =
          this._autocompleteDismissedEvent === ev ||
          Boolean(this.activeContextMenuEl && this.activeContextMenuEl.isConnected) ||
          Boolean(this.autocompleteEl && this.autocompleteEl.style.display !== 'none') ||
          Boolean(this.selectionPopoverEl && this.selectionPopoverEl.style.display !== 'none') ||
          Boolean(doc && doc.querySelector('.lmm-img-zoom-lightbox, .lmm-latex-lightbox-backdrop, .lmm-modal-backdrop, .modal-container'));
        this._popupPointerDownState = {
          x: ev.clientX,
          y: ev.clientY,
          downInTopCard: Boolean(ev.target && top.card.contains(ev.target)),
          topUid: top.uid,
          hadOverlayAtDown
        };
      },
      true
    );

    this.registerDomEvent(
      this.rootEl,
      'click',
      (ev) => {
        const down = this._popupPointerDownState;
        this._popupPointerDownState = null;
        if (ev.button !== 0) return;

        const top = this.getTopmostOpenPopupEntry();
        if (!top) return;

        const target = ev.target;
        if (target && top.card.contains(target)) return;

        if (down) {
          if (down.hadOverlayAtDown) return;
          if (down.downInTopCard) return;
          if (Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) return;
        }

        if (
          target &&
          target.closest &&
          target.closest(
            '[data-lmm-keep-popup="1"], .lmm-context-menu, .lmm-autocomplete-container, .lmm-selection-popover, .lmm-img-zoom-lightbox, .lmm-latex-lightbox-backdrop, .lmm-modal-backdrop, .modal-container'
          )
        ) {
          return;
        }

        const doc = this.rootEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
        if (doc && doc.querySelector('.lmm-img-zoom-lightbox, .lmm-latex-lightbox-backdrop, .lmm-modal-backdrop, .modal-container')) {
          return;
        }

        ev.preventDefault();
        ev.stopPropagation();
        this.popTopmostOpenPopup();
      },
      true
    );
  }

  hideAutocomplete() {
    if (this.autocompleteEl) {
      this.autocompleteEl.style.display = 'none';
    }
    this._activeAutocompleteTarget = null;
  }

  resolveAutocompletePlacement(inputEl, explicitPlacement) {
    if (explicitPlacement === 'below' || explicitPlacement === 'right') {
      return explicitPlacement;
    }
    if (inputEl && inputEl.closest && inputEl.closest('.lmm-problem-pane, .lmm-modal-card')) {
      return 'below';
    }
    return 'right';
  }

  positionAutocompleteEl(inputEl, placement) {
    if (!this.autocompleteEl || this.autocompleteEl.style.display === 'none') return;
    if (!inputEl || !inputEl.isConnected) {
      this.hideAutocomplete();
      return;
    }

    const doc = (this.rootEl && this.rootEl.ownerDocument) || (typeof document !== 'undefined' ? document : null);
    const win = (doc && doc.defaultView) || (typeof window !== 'undefined' ? window : null);
    if (!win) return;

    const resolvedPlacement = this.resolveAutocompletePlacement(inputEl, placement);
    const rect = inputEl.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      this.hideAutocomplete();
      return;
    }

    const clipContainer =
      resolvedPlacement === 'below'
        ? inputEl.closest && inputEl.closest('.lmm-panel-list')
        : inputEl.closest && inputEl.closest('.lmm-canvas-viewport');
    if (clipContainer) {
      const cRect = clipContainer.getBoundingClientRect();
      if (
        rect.bottom <= cRect.top ||
        rect.top >= cRect.bottom ||
        rect.right <= cRect.left ||
        rect.left >= cRect.right
      ) {
        this.hideAutocomplete();
        return;
      }
    }

    const listEls = this.autocompleteEl.querySelectorAll('.lmm-autocomplete-list');
    listEls.forEach((el) => {
      el.style.maxHeight = '';
    });
    const previewEls = this.autocompleteEl.querySelectorAll('.lmm-autocomplete-preview');
    previewEls.forEach((el) => {
      el.style.maxHeight = '';
    });

    const acRect = this.autocompleteEl.getBoundingClientRect();
    const acWidth = Math.ceil(acRect.width) || 260;
    const acHeight = Math.ceil(acRect.height) || 220;

    const margin = 8;
    const gap = resolvedPlacement === 'right' ? 8 : 4;
    const minUsableHeight = 90;

    let left = margin;
    let top = margin;
    let listMaxH = null;
    let previewMaxH = 260;

    if (resolvedPlacement === 'right') {
      const rightLeft = rect.right + gap;
      const leftFlip = rect.left - gap - acWidth;
      if (rightLeft + acWidth <= win.innerWidth - margin) {
        left = rightLeft;
      } else if (leftFlip >= margin) {
        left = leftFlip;
      } else {
        left = Math.max(margin, Math.min(win.innerWidth - acWidth - margin, rightLeft));
      }

      const availH = Math.max(120, win.innerHeight - margin * 2);
      const effH = Math.min(acHeight, availH);
      top = Math.max(margin, Math.min(win.innerHeight - effH - margin, rect.top));
      if (acHeight > availH) {
        listMaxH = Math.floor(availH);
      }
      previewMaxH = Math.min(260, Math.max(120, Math.floor(win.innerHeight - top - margin)));
    } else {
      left = Math.max(margin, Math.min(win.innerWidth - acWidth - margin, rect.left));
      const belowTop = rect.bottom + gap;
      const availBelow = win.innerHeight - margin - belowTop;
      const availAbove = rect.top - margin - gap;

      if (availBelow >= acHeight) {
        top = belowTop;
        previewMaxH = Math.min(260, Math.max(minUsableHeight, Math.floor(availBelow)));
      } else if (availBelow >= minUsableHeight) {
        top = belowTop;
        listMaxH = Math.floor(availBelow);
        previewMaxH = Math.min(260, Math.floor(availBelow));
      } else if (availAbove >= minUsableHeight) {
        const capH = Math.min(acHeight, Math.floor(availAbove));
        top = Math.max(margin, rect.top - gap - capH);
        if (acHeight > availAbove) {
          listMaxH = capH;
        }
        previewMaxH = Math.min(260, Math.floor(availAbove));
      } else {
        const capH = Math.max(minUsableHeight, Math.floor(win.innerHeight - margin * 2));
        top = Math.max(margin, win.innerHeight - Math.min(acHeight, capH) - margin);
        if (acHeight > capH) {
          listMaxH = capH;
        }
        previewMaxH = Math.min(260, Math.max(minUsableHeight, Math.floor(win.innerHeight - top - margin)));
      }
    }

    if (listMaxH !== null) {
      listEls.forEach((el) => {
        el.style.maxHeight = `${listMaxH}px`;
      });
    }
    previewEls.forEach((el) => {
      el.style.maxHeight = `${previewMaxH}px`;
    });

    this.autocompleteEl.style.left = `${Math.round(left)}px`;
    this.autocompleteEl.style.top = `${Math.round(top)}px`;
    this._activeAutocompleteTarget = { inputEl, placement: resolvedPlacement };
  }

  setupAutocompleteDismissAndSync() {
    if (!this.rootEl) return;
    const doc = this.rootEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
    const win = (doc && doc.defaultView) || (typeof window !== 'undefined' ? window : null);

    if (doc) {
      this.registerDomEvent(
        doc,
        'pointerdown',
        (ev) => {
          const target = ev && ev.target;
          let dismissedAny = false;

          if (this.autocompleteEl && this.autocompleteEl.style.display !== 'none') {
            if (!target || !this.autocompleteEl.contains(target)) {
              this.hideAutocomplete();
              dismissedAny = true;
            }
          }

          if (this.rootEl && this.rootEl.querySelectorAll) {
            const openTagAcs = this.rootEl.querySelectorAll('.lmm-qp-tag-ac');
            openTagAcs.forEach((tagAcEl) => {
              if (tagAcEl.style.display !== 'none') {
                if (!target || !tagAcEl.contains(target)) {
                  tagAcEl.style.display = 'none';
                  dismissedAny = true;
                }
              }
            });
          }

          if (dismissedAny) {
            this._autocompleteDismissedEvent = ev;
          }
        },
        true
      );
    }

    this.registerDomEvent(
      this.rootEl,
      'scroll',
      (ev) => {
        if (!this.autocompleteEl || this.autocompleteEl.style.display === 'none') return;
        const active = this._activeAutocompleteTarget;
        if (!active || !active.inputEl) return;
        if (ev && ev.target) {
          if (this.autocompleteEl.contains(ev.target) || ev.target === active.inputEl) return;
        }
        this.positionAutocompleteEl(active.inputEl, active.placement);
      },
      true
    );

    if (win) {
      this.registerDomEvent(win, 'resize', () => {
        if (!this.autocompleteEl || this.autocompleteEl.style.display === 'none') return;
        const active = this._activeAutocompleteTarget;
        if (!active || !active.inputEl) return;
        this.positionAutocompleteEl(active.inputEl, active.placement);
      });
    }
  }

  scheduleStageTransform() {
    if (this._pendingStageTransformFrame) return;
    this._pendingStageTransformFrame = requestAnimationFrame(() => {
      this._pendingStageTransformFrame = null;
      this.updateStageTransform();
    });
  }

  setupCanvasPanAndZoom() {
    let startX = 0;
    let startY = 0;

    // Clicking or focusing anything inside the mindmap canvas returns Problems keyboard ownership to canvas
    this.registerDomEvent(
      this.viewportEl,
      'mousedown',
      () => {
        this.problemsListKeyboardActive = false;
        this._recentBlankProblemCreation = null;
      },
      true
    );
    this.registerDomEvent(
      this.viewportEl,
      'focusin',
      (ev) => {
        this.problemsListKeyboardActive = false;
        const t = ev && ev.target;
        if (t && t.closest && t.closest('.lmm-node-drawer')) {
          const nodeEl = t.closest('.lmm-node[data-node-id]');
          const nid = nodeEl ? nodeEl.getAttribute('data-node-id') : null;
          if (nid) {
            this.navEditedPinnedNodeIds.add(nid);
            if (this.navTempExpandedNodeId === nid) {
              this.navTempExpandedNodeId = null;
            }
          }
        }
      },
      true
    );

    this.viewportEl.addEventListener('mousedown', (ev) => {
      if (ev.target !== this.viewportEl && ev.target !== this.stageEl && ev.target !== this.svgEl) return;
      if (ev.button !== 0) return;

      this.isPanning = true;
      startX = ev.clientX - this.panX;
      startY = ev.clientY - this.panY;
      this.viewportEl.classList.add('is-panning');
      if (this.rootEl) this.rootEl.classList.add('is-interacting');

      const hadTransientState =
        Boolean(this.selectedEdgeId) ||
        Boolean(this.activeEditingSection);
      const prevEdgeId = this.selectedEdgeId;
      const prevEditNodeId = this.activeEditingSection ? this.activeEditingSection.nodeId : null;
      if (typeof this.flushPendingEditsSoft === 'function') {
        this.flushPendingEditsSoft();
      }
      this.selectedEdgeId = null;
      this.activeEditingSection = null;
      this.problemsListKeyboardActive = false;
      this.hidePopovers();
      if (hadTransientState) {
        if (prevEdgeId) {
          this.syncEndpointRoleBadgesInPlace(prevEdgeId, null);
        }
        if (prevEditNodeId) {
          this.patchSingleNodeDrawerInPlace(prevEditNodeId);
        } else if (prevEdgeId) {
          this.renderSolidArrows(this.computeVisibleNodeSet());
        }
      }
    });

    this.registerDomEvent(window, 'mousemove', (ev) => {
      if (!this.isPanning) return;
      this.panX = ev.clientX - startX;
      this.panY = ev.clientY - startY;
      this.scheduleStageTransform();
    });

    this.registerDomEvent(window, 'mouseup', () => {
      if (this.isPanning) {
        this.isPanning = false;
        if (this._pendingStageTransformFrame) {
          cancelAnimationFrame(this._pendingStageTransformFrame);
          this._pendingStageTransformFrame = null;
          this.updateStageTransform();
        }
        this.viewportEl.classList.remove('is-panning');
        if (this.rootEl) this.rootEl.classList.remove('is-interacting');
      }
    });

    this.viewportEl.addEventListener('wheel', (ev) => {
      const targetEl = ev.target instanceof Element ? ev.target : null;
      if (!ev.ctrlKey && !ev.metaKey && targetEl) {
        // Never pan the mindmap canvas when scrolling inside a Popup Box, Problem Set popover, Legend, or scrollable textarea/preview
        if (targetEl.closest('.lmm-popup-card, .lmm-node-problemset-popover, .lmm-subgroup-filter-panel, .lmm-context-menu, .lmm-autocomplete-container')) {
          return;
        }
        const scrollable = targetEl.closest('textarea.lmm-drawer-textarea, .lmm-drawer-rendered');
        if (scrollable && (scrollable.scrollHeight > scrollable.clientHeight + 2 || scrollable.scrollWidth > scrollable.clientWidth + 2)) {
          return;
        }
      }
      if (this.rootEl) {
        this.rootEl.classList.add('is-interacting');
        if (this._wheelEndTimer) clearTimeout(this._wheelEndTimer);
        this._wheelEndTimer = setTimeout(() => {
          this._wheelEndTimer = null;
          if (this.rootEl && !this.isPanning) {
            this.rootEl.classList.remove('is-interacting');
          }
          const curComp = typeof this._currentTitleComp === 'number' ? this._currentTitleComp : 1;
          const lastComp = typeof this._lastSyncedTitleComp === 'number' ? this._lastSyncedTitleComp : 1;
          if (Math.abs(curComp - lastComp) > 0.005) {
            this.syncTransientGeometryNow();
          }
        }, 120);
      }
      if (ev.ctrlKey || ev.metaKey) {
        ev.preventDefault();
        const rect = this.viewportEl.getBoundingClientRect();
        const mouseX = ev.clientX - rect.left;
        const mouseY = ev.clientY - rect.top;

        // Smooth, delta-proportional zoom sensitivity (doubled to 0.009 for responsive cursor-centered zooming)
        const clampedDelta = Math.max(-40, Math.min(40, ev.deltaY));
        const factor = Math.exp(-clampedDelta * 0.009);
        const oldZoom = this.zoom;
        const newZoom = Math.min(2.5, Math.max(0.25, oldZoom * factor));

        // Keep the world point under the mouse cursor fixed on screen
        const worldX = (mouseX - this.panX) / oldZoom;
        const worldY = (mouseY - this.panY) / oldZoom;
        this.zoom = newZoom;
        this.panX = mouseX - worldX * newZoom;
        this.panY = mouseY - worldY * newZoom;

        this.scheduleStageTransform();
      } else {
        this.panX -= ev.deltaX;
        this.panY -= ev.deltaY;
        this.scheduleStageTransform();
      }
    }, { passive: false });

    this.viewportEl.addEventListener('dblclick', (ev) => {
      if (ev.target !== this.viewportEl && ev.target !== this.stageEl && ev.target !== this.svgEl) return;
      if (this.isUniverseView) return;
      if (this.mode !== 'edit') return;
      const rect = this.viewportEl.getBoundingClientRect();
      const cx = (ev.clientX - rect.left - this.panX) / this.zoom;
      const cy = (ev.clientY - rect.top - this.panY) / this.zoom;
      this.addFloatingNode(cx, cy);
    });
  }

  updateStageTransform() {
    if (this.stageEl) {
      this.stageEl.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
      const titleComp = this.zoom < 0.85 ? Math.min(1.95, Math.pow(0.85 / this.zoom, 0.75)) : 1;
      this._currentTitleComp = titleComp;
      this.stageEl.style.setProperty('--lmm-title-zoom-comp', titleComp.toFixed(3));
      this.stageEl.classList.toggle('is-zoomed-out', this.zoom < 0.72);
      this.stageEl.classList.toggle('is-far-zoomed-out', this.zoom < 0.54);
    }
    if (this.viewportEl) {
      const gridStep = 22 * this.zoom;
      this.viewportEl.style.backgroundSize = `${gridStep}px ${gridStep}px`;
      this.viewportEl.style.backgroundPosition = `${this.panX}px ${this.panY}px`;
    }
    if (
      this.autocompleteEl &&
      this.autocompleteEl.style.display !== 'none' &&
      this._activeAutocompleteTarget &&
      this._activeAutocompleteTarget.placement === 'right'
    ) {
      this.positionAutocompleteEl(
        this._activeAutocompleteTarget.inputEl,
        this._activeAutocompleteTarget.placement
      );
    }
  }

  fitCanvasToView(padding = 46) {
    if (!this.viewportEl) return;
    const visIds = Array.from(this.computeVisibleNodeSet());
    const nodes = visIds.map((id) => this.doc.nodes[id]).filter(Boolean);
    if (nodes.length === 0) {
      this.panX = 40;
      this.panY = 40;
      this.zoom = 1.0;
      this.updateStageTransform();
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    nodes.forEach((n) => {
      const { w, h } = this.getNodeBoxDimensions(n);
      const ny = this.getEffectiveNodeY(n);
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, ny);
      maxX = Math.max(maxX, n.x + w);
      maxY = Math.max(maxY, ny + h);
    });

    if ((this.doc.subgroups || []).length > 0) {
      minX -= 26;
      minY -= 34;
      maxX += 26;
      maxY += 26;
    }

    const vw = Math.max(320, this.viewportEl.clientWidth || 800);
    const vh = Math.max(240, this.viewportEl.clientHeight || 600);
    const contentW = Math.max(160, maxX - minX);
    const contentH = Math.max(100, maxY - minY);

    const scaleX = (vw - padding * 2) / contentW;
    const scaleY = (vh - padding * 2) / contentH;
    const newZoom = Math.min(1.15, Math.max(0.28, Math.min(scaleX, scaleY)));

    this.zoom = Number(newZoom.toFixed(3));
    this.panX = Math.round((vw - contentW * this.zoom) / 2 - minX * this.zoom);
    this.panY = Math.round((vh - contentH * this.zoom) / 2 - minY * this.zoom);
    this.updateStageTransform();
    const curComp = typeof this._currentTitleComp === 'number' ? this._currentTitleComp : 1;
    const lastComp = typeof this._lastSyncedTitleComp === 'number' ? this._lastSyncedTitleComp : 1;
    if (Math.abs(curComp - lastComp) > 0.005) {
      this.syncTransientGeometryNow();
    }
  }

  toggleAllDrawers() {
    const visIds = Array.from(this.computeVisibleNodeSet());
    const nodes = visIds.map((id) => this.doc.nodes[id]).filter(Boolean);
    if (nodes.length === 0) return;
    this.navTempExpandedNodeId = null;
    this.navLastEdge = null;
    this.navEditedPinnedNodeIds.clear();
    const anyOpen = nodes.some((n) => Boolean(n.drawerOpen));
    const targetOpen = !anyOpen;
    nodes.forEach((n) => {
      n.drawerOpen = targetOpen;
    });
    if (!targetOpen) {
      this.activeEditingSection = null;
    }
    this.persistChanges(false);
    this.renderAll();
  }

  getVisibleNodeRectsWithSubgroupPad() {
    const visIds = Array.from(this.computeVisibleNodeSet());
    const nodes = visIds.map((id) => this.doc.nodes[id]).filter(Boolean);
    const subgroups = this.doc.subgroups || [];

    const rects = nodes.map((n) => {
      const { w, h } = this.getNodeBoxDimensions(n);
      const ny = this.getEffectiveNodeY(n);
      const inSubgroup = subgroups.some((sg) => (sg.nodeIds || []).includes(n.id));
      const padX = inSubgroup ? 26 : 14;
      const padTop = inSubgroup ? 36 : 14;
      const padBot = inSubgroup ? 24 : 14;
      return {
        id: n.id,
        node: n,
        left: n.x,
        top: ny,
        right: n.x + w,
        bottom: ny + h,
        w,
        h,
        cx: n.x + w / 2,
        cy: ny + h / 2,
        padLeft: n.x - padX,
        padTop: ny - padTop,
        padRight: n.x + w + padX,
        padBottom: ny + h + padBot,
        padW: w + padX * 2,
        padH: h + padTop + padBot
      };
    });

    if (rects.length === 0) {
      return {
        rects: [],
        bounds: { minX: 0, minY: 0, maxX: 600, maxY: 400, contentW: 600, contentH: 400, nodeCount: 0 }
      };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    rects.forEach((r) => {
      minX = Math.min(minX, r.padLeft);
      minY = Math.min(minY, r.padTop);
      maxX = Math.max(maxX, r.padRight);
      maxY = Math.max(maxY, r.padBottom);
    });

    return {
      rects,
      bounds: {
        minX,
        minY,
        maxX,
        maxY,
        contentW: Math.max(120, maxX - minX),
        contentH: Math.max(100, maxY - minY),
        nodeCount: rects.length
      }
    };
  }

  partitionUnitsContiguous(units, k, spanCostFn) {
    const n = units.length;
    if (k <= 1 || n <= 1) return [units];
    const actualK = Math.min(k, n);

    // Dynamic programming to minimize the maximum span of any bucket
    const dp = Array.from({ length: actualK + 1 }, () => new Array(n + 1).fill(Infinity));
    const choice = Array.from({ length: actualK + 1 }, () => new Array(n + 1).fill(0));
    dp[0][0] = 0;

    for (let b = 1; b <= actualK; b++) {
      for (let i = b; i <= n; i++) {
        for (let prev = b - 1; prev < i; prev++) {
          const slice = units.slice(prev, i);
          const cost = Math.max(dp[b - 1][prev], spanCostFn(slice));
          if (cost < dp[b][i]) {
            dp[b][i] = cost;
            choice[b][i] = prev;
          }
        }
      }
    }

    const buckets = [];
    let curr = n;
    for (let b = actualK; b >= 1; b--) {
      const prev = choice[b][curr];
      buckets.unshift(units.slice(prev, curr));
      curr = prev;
    }
    return buckets;
  }

  buildCardSafeTileGrid(rects, targetCols, targetRows, bounds, pageDims) {
    if (rects.length === 0) {
      return {
        cols: 1,
        rows: 1,
        totalPages: 1,
        scale: 1,
        sparseTileCount: 0,
        tiles: [
          {
            row: 0,
            col: 0,
            nodeIds: new Set(),
            minX: bounds.minX,
            minY: bounds.minY,
            maxX: bounds.maxX,
            maxY: bounds.maxY,
            w: bounds.contentW,
            h: bounds.contentH
          }
        ]
      };
    }

    // 1. Cluster nodes with overlapping X-ranges into natural vertical columns
    const sortedByX = rects.slice().sort((a, b) => a.left - b.left || a.cx - b.cx);
    const xClusters = [];
    sortedByX.forEach((r) => {
      const last = xClusters[xClusters.length - 1];
      if (!last) {
        xClusters.push({
          items: [r],
          minLeft: r.left,
          maxRight: r.right,
          padLeft: r.padLeft,
          padRight: r.padRight
        });
      } else {
        const overlap = Math.min(last.maxRight, r.right) - Math.max(last.minLeft, r.left);
        const minW = Math.min(last.maxRight - last.minLeft, r.w);
        if (overlap > minW * 0.35) {
          last.items.push(r);
          last.minLeft = Math.min(last.minLeft, r.left);
          last.maxRight = Math.max(last.maxRight, r.right);
          last.padLeft = Math.min(last.padLeft, r.padLeft);
          last.padRight = Math.max(last.padRight, r.padRight);
        } else {
          xClusters.push({
            items: [r],
            minLeft: r.left,
            maxRight: r.right,
            padLeft: r.padLeft,
            padRight: r.padRight
          });
        }
      }
    });

    // Partition X-clusters (or individual nodes if fewer clusters than targetCols) into `cols` column buckets
    let colNodeGroups;
    if (xClusters.length >= targetCols) {
      const clusterBuckets = this.partitionUnitsContiguous(xClusters, targetCols, (slice) => {
        let l = Infinity;
        let r = -Infinity;
        slice.forEach((c) => {
          l = Math.min(l, c.padLeft);
          r = Math.max(r, c.padRight);
        });
        return r - l;
      });
      colNodeGroups = clusterBuckets.map((cb) => cb.flatMap((c) => c.items));
    } else {
      const sortedCenters = rects.slice().sort((a, b) => a.cx - b.cx);
      colNodeGroups = this.partitionUnitsContiguous(sortedCenters, targetCols, (slice) => {
        let l = Infinity;
        let r = -Infinity;
        slice.forEach((item) => {
          l = Math.min(l, item.padLeft);
          r = Math.max(r, item.padRight);
        });
        return r - l;
      });
    }

    colNodeGroups = colNodeGroups.filter((g) => g.length > 0);

    // Merge any ultra-sparse column (<= 1 card) into an adjacent column if combined width still fits legibly
    const maxAllowedColW = pageDims.w / 0.64;
    const getGroupSpanX = (items) => {
      let l = Infinity;
      let r = -Infinity;
      items.forEach((it) => {
        l = Math.min(l, it.padLeft);
        r = Math.max(r, it.padRight);
      });
      return r - l;
    };
    for (let i = colNodeGroups.length - 1; i >= 0 && colNodeGroups.length > 1; i--) {
      if (colNodeGroups[i].length <= 1) {
        const prevIdx = i > 0 ? i - 1 : i + 1;
        const merged = i > 0 ? [...colNodeGroups[prevIdx], ...colNodeGroups[i]] : [...colNodeGroups[i], ...colNodeGroups[prevIdx]];
        if (getGroupSpanX(merged) <= maxAllowedColW) {
          colNodeGroups[prevIdx] = merged;
          colNodeGroups.splice(i, 1);
        }
      }
    }

    const cols = Math.max(1, colNodeGroups.length);

    // Map each node to its global column index (0 .. cols - 1)
    const nodeColIdx = new Map();
    colNodeGroups.forEach((colItems, cIdx) => {
      colItems.forEach((it) => nodeColIdx.set(it.id, cIdx));
    });

    // 2. Partition ALL nodes globally along Y into `rows` horizontal bands so Row numbers align across all columns!
    const sortedByY = rects.slice().sort((a, b) => a.cy - b.cy || a.top - b.top);
    const yClusters = [];
    sortedByY.forEach((r) => {
      const last = yClusters[yClusters.length - 1];
      if (!last) {
        yClusters.push({
          items: [r],
          minTop: r.top,
          maxBottom: r.bottom,
          padTop: r.padTop,
          padBottom: r.padBottom
        });
      } else {
        // Merge nodes whose vertical centers are nearly on the same horizontal tier
        const lastCy = (last.minTop + last.maxBottom) / 2;
        if (Math.abs(r.cy - lastCy) <= 32) {
          last.items.push(r);
          last.minTop = Math.min(last.minTop, r.top);
          last.maxBottom = Math.max(last.maxBottom, r.bottom);
          last.padTop = Math.min(last.padTop, r.padTop);
          last.padBottom = Math.max(last.padBottom, r.padBottom);
        } else {
          yClusters.push({
            items: [r],
            minTop: r.top,
            maxBottom: r.bottom,
            padTop: r.padTop,
            padBottom: r.padBottom
          });
        }
      }
    });

    let rowNodeGroups;
    if (targetRows <= 1 || sortedByY.length <= 1) {
      rowNodeGroups = [sortedByY];
    } else if (yClusters.length >= targetRows) {
      const rowClusterBuckets = this.partitionUnitsContiguous(yClusters, targetRows, (slice) => {
        let t = Infinity;
        let b = -Infinity;
        slice.forEach((yc) => {
          t = Math.min(t, yc.padTop);
          b = Math.max(b, yc.padBottom);
        });
        return b - t;
      });
      rowNodeGroups = rowClusterBuckets.map((rb) => rb.flatMap((yc) => yc.items));
    } else {
      rowNodeGroups = this.partitionUnitsContiguous(sortedByY, targetRows, (slice) => {
        let t = Infinity;
        let b = -Infinity;
        slice.forEach((item) => {
          t = Math.min(t, item.padTop);
          b = Math.max(b, item.padBottom);
        });
        return b - t;
      });
    }

    rowNodeGroups = rowNodeGroups.filter((g) => g.length > 0);

    // Merge sparse row bands (e.g., a row containing <= 2 cards or producing single-card pages) into an adjacent row if combined height still fits legibly
    const maxAllowedRowH = pageDims.h / 0.63;
    const getGroupSpanY = (items) => {
      let t = Infinity;
      let b = -Infinity;
      items.forEach((it) => {
        t = Math.min(t, it.padTop);
        b = Math.max(b, it.padBottom);
      });
      return b - t;
    };
    for (let i = rowNodeGroups.length - 1; i >= 0 && rowNodeGroups.length > 1; i--) {
      if (rowNodeGroups[i].length <= Math.max(1, Math.floor(cols * 0.75))) {
        const neighborIdx = i > 0 ? i - 1 : i + 1;
        const merged =
          i > 0
            ? [...rowNodeGroups[neighborIdx], ...rowNodeGroups[i]]
            : [...rowNodeGroups[i], ...rowNodeGroups[neighborIdx]];
        if (getGroupSpanY(merged) <= maxAllowedRowH) {
          rowNodeGroups[neighborIdx] = merged;
          rowNodeGroups.splice(i, 1);
        }
      }
    }

    const rows = Math.max(1, rowNodeGroups.length);

    const nodeRowIdx = new Map();
    rowNodeGroups.forEach((rowItems, rIdx) => {
      rowItems.forEach((it) => nodeRowIdx.set(it.id, rIdx));
    });

    // 3. Precompute global Column X-bounds and global Row Y-bounds so every tile in Row `r` shares the exact same Y origin
    //    and every tile in Col `c` shares the exact same X origin!
    const colBounds = colNodeGroups.map((colItems) => {
      let minX = Infinity;
      let maxX = -Infinity;
      colItems.forEach((it) => {
        minX = Math.min(minX, it.padLeft);
        maxX = Math.max(maxX, it.padRight);
      });
      return { minX, maxX, w: Math.max(120, maxX - minX) };
    });

    const rowBounds = rowNodeGroups.map((rowItems) => {
      let minY = Infinity;
      let maxY = -Infinity;
      rowItems.forEach((it) => {
        minY = Math.min(minY, it.padTop);
        maxY = Math.max(maxY, it.padBottom);
      });
      return { minY, maxY, h: Math.max(100, maxY - minY) };
    });

    const maxTileW = Math.max(120, ...colBounds.map((cb) => cb.w));
    const maxTileH = Math.max(100, ...rowBounds.map((rb) => rb.h));

    const gridCells = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => [])
    );
    rects.forEach((it) => {
      const r = nodeRowIdx.get(it.id) || 0;
      const c = nodeColIdx.get(it.id) || 0;
      gridCells[r][c].push(it);
    });

    const tiles = [];
    let sparseTileCount = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cellItems = gridCells[r][c];
        if (cellItems.length === 0) continue;
        if (cellItems.length === 1 && cellItems[0].h < 260) {
          sparseTileCount++;
        }

        tiles.push({
          row: r,
          col: c,
          nodeIds: new Set(cellItems.map((it) => it.id)),
          items: cellItems,
          minX: colBounds[c].minX,
          maxX: colBounds[c].maxX,
          w: colBounds[c].w,
          minY: rowBounds[r].minY,
          maxY: rowBounds[r].maxY,
          h: rowBounds[r].h
        });
      }
    }

    const uniformScale = Math.min(1.0, pageDims.w / maxTileW, pageDims.h / maxTileH);

    return {
      cols,
      rows,
      totalPages: tiles.length,
      scale: uniformScale,
      sparseTileCount,
      maxTileW,
      maxTileH,
      tiles
    };
  }

  computePrintLayoutPlan(options = {}) {
    const orientationPref = options.orientation || 'auto'; // 'auto' | 'landscape' | 'portrait'
    const tilingMode = options.tilingMode || 'auto'; // 'auto' | 'split' | 'single'
    const minSinglePageScale = 0.65;
    const targetSplitScale = 0.70;

    const { rects, bounds } = this.getVisibleNodeRectsWithSubgroupPad();
    const { contentW, contentH } = bounds;

    // Logical viewport inside A4 (16:9 / √2 proportion scaled to 100% of physical A4 sheet via SVG viewBox)
    const pageDims = {
      landscape: { w: 1080, h: 720, mmW: 297, mmH: 210 },
      portrait: { w: 740, h: 1046, mmW: 210, mmH: 297 }
    };

    const evalOrientation = (orient) => {
      const pd = pageDims[orient];
      const singleGrid = this.buildCardSafeTileGrid(rects, 1, 1, bounds, pd);
      const fitScale = singleGrid.scale;
      const fitsOneReadable = fitScale >= minSinglePageScale;

      if (tilingMode === 'single' || (tilingMode === 'auto' && fitsOneReadable)) {
        return {
          orientation: orient,
          pageW: pd.w,
          pageH: pd.h,
          mmW: pd.mmW,
          mmH: pd.mmH,
          scale: fitScale,
          fitScale,
          isSplit: false,
          exceedsSingleA4: !fitsOneReadable,
          cols: 1,
          rows: 1,
          totalPages: 1,
          tiles: singleGrid.tiles,
          bounds
        };
      }

      // Evaluate candidate Card-Safe grids (cols in 1..4, rows in 1..4), deduplicating identical (cols, rows) after sparse-band merging
      let maxSingleCardScale = 1.0;
      rects.forEach((r) => {
        maxSingleCardScale = Math.min(maxSingleCardScale, pd.w / r.padW, pd.h / r.padH);
      });
      const achievableTargetScale = Math.min(targetSplitScale, maxSingleCardScale * 0.92);

      const seenGridKeys = new Set();
      const candidates = [];
      for (let c = 1; c <= 4; c++) {
        for (let r = 1; r <= 4; r++) {
          if (c === 1 && r === 1) continue;
          const grid = this.buildCardSafeTileGrid(rects, c, r, bounds, pd);
          if (grid.totalPages <= 1) continue;
          const key = `${grid.cols}x${grid.rows}:${grid.totalPages}`;
          if (!seenGridKeys.has(key)) {
            seenGridKeys.add(key);
            candidates.push(grid);
          }
        }
      }

      // Prefer grids that meet `achievableTargetScale` with the fewest sparse pages and fewest totalPages
      const legibleCandidates = candidates.filter((g) => g.scale >= achievableTargetScale);
      let bestGrid;
      if (legibleCandidates.length > 0) {
        legibleCandidates.sort((a, b) => {
          const costA = a.totalPages + (a.sparseTileCount || 0) * 1.25;
          const costB = b.totalPages + (b.sparseTileCount || 0) * 1.25;
          if (Math.abs(costA - costB) > 0.2) return costA - costB;
          if (a.totalPages !== b.totalPages) return a.totalPages - b.totalPages;
          return b.scale - a.scale;
        });
        bestGrid = legibleCandidates[0];
      } else {
        candidates.sort((a, b) => {
          if (Math.abs(b.scale - a.scale) > 0.05) return b.scale - a.scale;
          const costA = a.totalPages + (a.sparseTileCount || 0) * 1.25;
          const costB = b.totalPages + (b.sparseTileCount || 0) * 1.25;
          return costA - costB;
        });
        bestGrid = candidates[0] || singleGrid;
      }

      return {
        orientation: orient,
        pageW: pd.w,
        pageH: pd.h,
        mmW: pd.mmW,
        mmH: pd.mmH,
        scale: bestGrid.scale,
        fitScale,
        isSplit: bestGrid.totalPages > 1,
        exceedsSingleA4: !fitsOneReadable,
        cols: bestGrid.cols,
        rows: bestGrid.rows,
        totalPages: bestGrid.totalPages,
        tiles: bestGrid.tiles,
        bounds
      };
    };

    if (orientationPref === 'landscape' || orientationPref === 'portrait') {
      return evalOrientation(orientationPref);
    }

    const land = evalOrientation('landscape');
    const port = evalOrientation('portrait');

    // In Auto mode: if one fits on fewer pages with good scale, pick it; if equal pages, pick higher scale (preferring landscape for wide maps)
    if (land.totalPages !== port.totalPages) {
      if (land.totalPages < port.totalPages && land.scale >= port.scale * 0.88) return land;
      if (port.totalPages < land.totalPages && port.scale >= land.scale * 0.88) return port;
    }
    if (Math.abs(land.scale - port.scale) > 0.04) {
      return land.scale >= port.scale ? land : port;
    }
    return contentW >= contentH ? land : port;
  }

  withTemporaryExpandedDrawers(expandAll, callback) {
    if (!expandAll) {
      return callback();
    }
    const visIds = Array.from(this.computeVisibleNodeSet());
    const prevStates = new Map();
    let changed = false;
    visIds.forEach((id) => {
      const n = this.doc.nodes[id];
      if (n) {
        prevStates.set(id, Boolean(n.drawerOpen));
        if (!n.drawerOpen) {
          n.drawerOpen = true;
          changed = true;
        }
      }
    });

    if (changed) {
      const visSet = new Set(visIds);
      this.renderNodes(visSet);
      flushRenderMathNow();
      this.computeTransientPushOffsets(visSet);
      this.renderSubgroups(visSet);
      this.renderSolidArrows(visSet);
    }

    let result;
    try {
      result = callback();
    } finally {
      if (changed) {
        prevStates.forEach((wasOpen, id) => {
          if (this.doc.nodes[id]) this.doc.nodes[id].drawerOpen = wasOpen;
        });
        const visSet = new Set(visIds);
        this.renderNodes(visSet);
        flushRenderMathNow();
        this.computeTransientPushOffsets(visSet);
        this.renderSubgroups(visSet);
        this.renderSolidArrows(visSet);
      }
    }
    return result;
  }

  openPrintModal() {
    const backdrop = document.createElement('div');
    backdrop.className = 'lmm-modal-backdrop';

    const card = document.createElement('div');
    card.className = 'lmm-modal-card lmm-print-modal-card';

    const title = document.createElement('div');
    title.className = 'lmm-modal-title';
    title.textContent = 'Print / Export Mindmap to A4 Pages';

    const statusBanner = document.createElement('div');
    statusBanner.className = 'lmm-print-status-banner';

    const controlsGrid = document.createElement('div');
    controlsGrid.className = 'lmm-print-controls-grid';

    const orientSelect = document.createElement('select');
    orientSelect.className = 'lmm-search-input';
    orientSelect.innerHTML = `
      <option value="auto">Orientation: Auto</option>
      <option value="landscape">Orientation: A4 Landscape</option>
      <option value="portrait">Orientation: A4 Portrait</option>
    `;

    const tilingSelect = document.createElement('select');
    tilingSelect.className = 'lmm-search-input';
    tilingSelect.innerHTML = `
      <option value="auto">Paging: Auto (Card-Safe Smart Split)</option>
      <option value="split">Paging: Force Multi-Page A4 Grid</option>
      <option value="single">Paging: Force Fit 1 A4 Page</option>
    `;

    const expandLabel = document.createElement('label');
    expandLabel.className = 'lmm-print-checkbox-label';
    const expandCb = document.createElement('input');
    expandCb.type = 'checkbox';
    expandCb.checked = true;
    const expandSpan = document.createElement('span');
    expandSpan.textContent = 'Expand all card details & proofs for printing';
    expandLabel.append(expandCb, expandSpan);

    controlsGrid.append(orientSelect, tilingSelect);

    const previewBox = document.createElement('div');
    previewBox.className = 'lmm-print-grid-preview';

    const updatePreview = () => {
      const plan = this.withTemporaryExpandedDrawers(expandCb.checked, () =>
        this.computePrintLayoutPlan({
          orientation: orientSelect.value,
          tilingMode: tilingSelect.value
        })
      );

      const scalePct = Math.round(plan.scale * 100);
      const fitPct = Math.round(plan.fitScale * 100);
      const orientUpper = plan.orientation.toUpperCase();
      if (plan.isSplit) {
        statusBanner.className = 'lmm-print-status-banner is-split';
        statusBanner.innerHTML =
          `<b>Card-Safe Split: ${plan.totalPages} A4 ${orientUpper} Pages (${plan.cols}×${plan.rows} Grid at ${scalePct}% Scale)</b><br>` +
          `100% of blocks are kept intact (zero cut cards or split formulas, vs ${fitPct}% if crammed onto 1 page). ` +
          `<i>Tip: In macOS Print Dialog, set Orientation to <b>${orientUpper}</b>.</i>`;
      } else if (plan.exceedsSingleA4 && tilingSelect.value === 'single') {
        statusBanner.className = 'lmm-print-status-banner is-warn';
        statusBanner.innerHTML =
          `<b>Forced 1 A4 ${orientUpper} Page (${scalePct}% Scale)</b><br>` +
          `Warning: Text may be small on paper. Switch to "Auto" for Card-Safe multi-page A4 splitting.`;
      } else {
        statusBanner.className = 'lmm-print-status-banner is-single';
        statusBanner.innerHTML =
          `<b>Fits Cleanly on 1 A4 ${orientUpper} Page (${scalePct}% Scale)</b><br>` +
          `All ${plan.bounds.nodeCount} blocks and formulas fit within one A4 sheet with full readability.`;
      }

      // Render mini visual A4 Card-Safe tile preview
      previewBox.innerHTML = '';
      const boxW = 380;
      const boxH = 185;
      const miniScale = Math.min((boxW - 24) / plan.bounds.contentW, (boxH - 24) / plan.bounds.contentH);

      const stageWrap = document.createElement('div');
      stageWrap.style.position = 'relative';
      stageWrap.style.width = `${Math.round(plan.bounds.contentW * miniScale)}px`;
      stageWrap.style.height = `${Math.round(plan.bounds.contentH * miniScale)}px`;
      stageWrap.style.background = '#f8fafc';
      stageWrap.style.border = '1px solid #cbd5e1';
      stageWrap.style.borderRadius = '4px';

      const tileColors = ['#2563eb', '#059669', '#7c3aed', '#d97706', '#e11d48', '#0891b2'];

      plan.tiles.forEach((tile, tIdx) => {
        const color = tileColors[tIdx % tileColors.length];
        const tileEl = document.createElement('div');
        tileEl.className = 'lmm-print-mini-tile';
        tileEl.style.left = `${Math.max(0, (tile.minX - plan.bounds.minX) * miniScale)}px`;
        tileEl.style.top = `${Math.max(0, (tile.minY - plan.bounds.minY) * miniScale)}px`;
        tileEl.style.width = `${Math.min(plan.bounds.contentW * miniScale, tile.w * miniScale)}px`;
        tileEl.style.height = `${Math.min(plan.bounds.contentH * miniScale, tile.h * miniScale)}px`;
        tileEl.style.borderColor = color;
        tileEl.style.color = color;
        tileEl.style.backgroundColor = hexToRgba(color, 0.05);
        tileEl.textContent =
          plan.totalPages > 1 ? `P${tIdx + 1} (R${tile.row + 1}·C${tile.col + 1})` : 'A4 (1 Page)';
        stageWrap.appendChild(tileEl);

        (tile.items || []).forEach((it) => {
          const rectEl = document.createElement('div');
          rectEl.style.position = 'absolute';
          rectEl.style.left = `${(it.left - plan.bounds.minX) * miniScale}px`;
          rectEl.style.top = `${(it.top - plan.bounds.minY) * miniScale}px`;
          rectEl.style.width = `${Math.max(4, it.w * miniScale)}px`;
          rectEl.style.height = `${Math.max(3, it.h * miniScale)}px`;
          rectEl.style.background = hexToRgba(color, 0.28);
          rectEl.style.border = `1px solid ${color}`;
          rectEl.style.borderRadius = '2px';
          stageWrap.appendChild(rectEl);
        });
      });

      previewBox.appendChild(stageWrap);
    };

    orientSelect.addEventListener('change', updatePreview);
    tilingSelect.addEventListener('change', updatePreview);
    expandCb.addEventListener('change', updatePreview);

    const actions = document.createElement('div');
    actions.className = 'lmm-modal-actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'lmm-pill-btn';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => backdrop.remove());

    const printBtn = document.createElement('button');
    printBtn.className = 'lmm-pill-btn is-primary';
    printBtn.textContent = 'Print / Save as PDF';
    printBtn.addEventListener('click', () => {
      const opts = {
        orientation: orientSelect.value,
        tilingMode: tilingSelect.value,
        expandAll: expandCb.checked
      };
      backdrop.remove();
      this.executePrint(opts);
    });

    actions.append(cancelBtn, printBtn);
    card.append(title, statusBanner, controlsGrid, expandLabel, previewBox, actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    updatePreview();
  }

  executePrint(options = {}) {
    const expandAll = options.expandAll !== false;
    const prevRoot = document.getElementById('lmm-print-root');
    if (prevRoot) prevRoot.remove();
    const prevStyle = document.getElementById('lmm-print-page-style');
    if (prevStyle) prevStyle.remove();

    this.withTemporaryExpandedDrawers(expandAll, () => {
      const plan = this.computePrintLayoutPlan(options);

      const pageStyle = document.createElement('style');
      pageStyle.id = 'lmm-print-page-style';
      pageStyle.textContent = `
        @media print {
          @page {
            size: A4 ${plan.orientation};
            margin: 6mm;
          }
        }
      `;
      document.head.appendChild(pageStyle);

      const printRoot = document.createElement('div');
      printRoot.id = 'lmm-print-root';

      const mapTitle = this.getDisplayText() || 'Mindmap';

      plan.tiles.forEach((tile, idx) => {
        const pageNum = idx + 1;
        const pageEl = document.createElement('div');
        pageEl.className = `lmm-print-page is-${plan.orientation}`;

        const headerEl = document.createElement('div');
        headerEl.className = 'lmm-print-page-header';
        const leftInfo = document.createElement('span');
        leftInfo.textContent =
          plan.totalPages > 1
            ? `${mapTitle}  •  Row ${tile.row + 1}/${plan.rows}, Col ${tile.col + 1}/${plan.cols}`
            : mapTitle;
        const rightInfo = document.createElement('span');
        rightInfo.textContent = `Page ${pageNum} / ${plan.totalPages}  (${Math.round(plan.scale * 100)}%)`;
        headerEl.append(leftInfo, rightInfo);

        // Use responsive SVG viewBox + foreignObject so the tile fills 100% of the A4 sheet
        // and Chromium NEVER inserts internal page breaks inside cards or shrinks the page!
        const svgViewport = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svgViewport.setAttribute('class', 'lmm-print-page-svg');
        svgViewport.setAttribute('viewBox', `0 0 ${plan.pageW} ${plan.pageH}`);
        svgViewport.setAttribute('preserveAspectRatio', 'xMidYMid meet');

        const foreignObj = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
        foreignObj.setAttribute('x', '0');
        foreignObj.setAttribute('y', '0');
        foreignObj.setAttribute('width', String(plan.pageW));
        foreignObj.setAttribute('height', String(plan.pageH));

        const vpEl = document.createElement('div');
        vpEl.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
        vpEl.className = 'lmm-print-page-viewport';
        vpEl.style.width = `${plan.pageW}px`;
        vpEl.style.height = `${plan.pageH}px`;

        const extraX = Math.max(0, (plan.pageW - tile.w * plan.scale) / 2);
        const extraY = Math.max(0, (plan.pageH - tile.h * plan.scale) / 2);
        const offsetX = extraX - tile.minX * plan.scale;
        const offsetY = extraY - tile.minY * plan.scale;

        const stageClone = document.createElement('div');
        stageClone.className = 'lmm-print-stage-clone';
        stageClone.style.setProperty('--lmm-title-zoom-comp', '1');
        stageClone.style.transform = `translate(${Math.round(offsetX)}px, ${Math.round(offsetY)}px) scale(${plan.scale})`;
        stageClone.style.transformOrigin = '0 0';

        // 1. Clone Subgroups and clean up edit inputs & '×' delete buttons
        const sgClone = this.subgroupsLayerEl.cloneNode(true);
        sgClone.querySelectorAll('.lmm-subgroup-header').forEach((hdr) => {
          const inp = hdr.querySelector('input.lmm-subgroup-title-input');
          if (inp) {
            const span = document.createElement('span');
            span.textContent = inp.value || '';
            inp.replaceWith(span);
          }
          Array.from(hdr.children).forEach((ch) => {
            if (ch.textContent && ch.textContent.trim() === '×') {
              ch.remove();
            }
          });
        });

        // 2. Clone SVG Arrows (with unique marker IDs per page so markers never conflict across pages)
        const svgClone = this.svgEl.cloneNode(true);
        const markerSuffix = `_p${pageNum}`;
        svgClone.querySelectorAll('marker[id]').forEach((mk) => {
          const oldId = mk.getAttribute('id');
          mk.setAttribute('id', `${oldId}${markerSuffix}`);
        });
        svgClone.querySelectorAll('path.lmm-arrow-path').forEach((p) => {
          const me = p.getAttribute('marker-end');
          if (me && me.startsWith('url(#')) {
            p.setAttribute('marker-end', me.replace(')', `${markerSuffix})`));
          }
          const ms = p.getAttribute('marker-start');
          if (ms && ms.startsWith('url(#')) {
            p.setAttribute('marker-start', ms.replace(')', `${markerSuffix})`));
          }
        });

        // 3. Clone Nodes and keep ONLY nodes assigned to this tile (100% intact, zero sliced cards!)
        const nodesClone = this.nodesLayerEl.cloneNode(true);
        nodesClone.querySelectorAll('.lmm-node').forEach((nodeEl) => {
          const nid = nodeEl.getAttribute('data-node-id');
          if (tile.nodeIds && tile.nodeIds.size > 0 && !tile.nodeIds.has(nid)) {
            nodeEl.remove();
            return;
          }
          nodeEl.classList.remove('is-selected');
        });

        stageClone.append(sgClone, svgClone, nodesClone);
        vpEl.appendChild(stageClone);
        foreignObj.appendChild(vpEl);
        svgViewport.appendChild(foreignObj);

        pageEl.append(headerEl, svgViewport);
        printRoot.appendChild(pageEl);
      });

      document.body.appendChild(printRoot);
      document.body.classList.add('lmm-is-printing');

      const cleanup = () => {
        document.body.classList.remove('lmm-is-printing');
        const pr = document.getElementById('lmm-print-root');
        if (pr) pr.remove();
        const ps = document.getElementById('lmm-print-page-style');
        if (ps) ps.remove();
      };

      window.addEventListener('afterprint', cleanup, { once: true });
      setTimeout(() => {
        window.print();
      }, 80);
    });
  }

  registerKeyboardShortcuts() {
    // Capture-phase listener: global & Problems Panel shortcuts override Obsidian defaults reliably
    this.registerDomEvent(
      window,
      'keydown',
      async (ev) => {
        if (!this.app || !this.app.workspace || this.app.workspace.activeLeaf?.view !== this) return;
        const ownerDoc = (this.rootEl && this.rootEl.ownerDocument) || document;
        if (ownerDoc.querySelector('.lmm-lightbox-backdrop')) return;
        const hasAnyModal = Boolean(
          ownerDoc.querySelector('.modal-container, .prompt, .lmm-modal-backdrop, .lmm-lightbox-backdrop')
        );
        const mod = ev.metaKey || ev.ctrlKey;
        const keyLower = (ev.key || '').toLowerCase();
        const activeEl = document.activeElement;
        const tag = activeEl ? activeEl.tagName.toLowerCase() : '';
        const isEditingText =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          Boolean(activeEl && activeEl.isContentEditable);

        const focusInProblems = Boolean(
          this.problemsPaneEl && activeEl && this.problemsPaneEl.contains(activeEl)
        );
        const inProblemsContext = Boolean(
          this.problemsPaneOpen &&
          (this.editingProblemId || this.problemsListKeyboardActive || focusInProblems)
        );

        if (mod && !ev.altKey && !ev.shiftKey && ev.key === 'ArrowDown') {
          if (
            !ev.isComposing &&
            ev.keyCode !== 229 &&
            !ev.repeat &&
            !hasAnyModal &&
            this.isProblemsPaneVisible()
          ) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
            if (this.autocompleteEl) this.autocompleteEl.style.display = 'none';
            await this.createNewProblem({ insertAfterId: null });
            return;
          }
        }

        if (mod && !ev.altKey && !ev.shiftKey && keyLower === 'z') {
          if (
            !ev.isComposing &&
            ev.keyCode !== 229 &&
            !hasAnyModal &&
            this.canUndoRecentBlankProblemCreation(activeEl)
          ) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
            if (this.autocompleteEl) this.autocompleteEl.style.display = 'none';
            this.undoRecentBlankProblemCreation();
            return;
          }
        }

        if (mod && !ev.altKey && !ev.shiftKey && keyLower === 'n') {
          if (inProblemsContext) {
            return;
          }
          if (this.isUniverseView) return;
          ev.preventDefault();
          ev.stopPropagation();
          if (this.mode !== 'edit') {
            this.mode = 'edit';
          }
          this.addFloatingNodeAtViewportCenter();
          return;
        }

        if (mod && ev.shiftKey && !ev.altKey && keyLower === 'p') {
          ev.preventDefault();
          ev.stopPropagation();
          const activeNodeEl = activeEl && activeEl.closest ? activeEl.closest('.lmm-node[data-node-id]') : null;
          const primaryId =
            (activeNodeEl ? activeNodeEl.getAttribute('data-node-id') : null) ||
            Array.from(this.selectedNodeIds)[0] ||
            null;
          await this.openProblemsPaneForNode(primaryId, { fromShortcut: true });
          return;
        }

        if (mod && ev.shiftKey && !ev.altKey && keyLower === 'e') {
          ev.preventDefault();
          ev.stopPropagation();
          this.handleToggleRedFlagShortcut();
          return;
        }

        if (this.problemsPaneOpen && this.editingProblemId) {
          if (mod && !ev.altKey && ev.key === 'Enter') {
            ev.preventDefault();
            ev.stopPropagation();
            if (ev.shiftKey) {
              await this.jumpToNextProblemEdit();
            } else {
              await this.finishEditingProblem({ staySelected: true, rerender: true });
            }
            return;
          }

          if (!mod && !ev.altKey && ev.shiftKey && ev.key === 'Enter') {
            const inProblemPane = Boolean(activeEl && activeEl.closest && activeEl.closest('.lmm-problem-pane'));
            if (inProblemPane || activeEl === document.body) {
              ev.preventDefault();
              ev.stopPropagation();
              this.cycleProblemEditorField(activeEl);
              return;
            }
          }

          if (!mod && !ev.altKey && !ev.shiftKey && ev.key === 'Escape') {
            const dualOpen = this.autocompleteEl && this.autocompleteEl.style.display !== 'none';
            const tagAcOpen = Boolean(this.problemsPaneEl && this.problemsPaneEl.querySelector('.lmm-qp-tag-ac[style*="flex"]'));
            if (!dualOpen && !tagAcOpen) {
              ev.preventDefault();
              ev.stopPropagation();
              await this.finishEditingProblem({ staySelected: true, rerender: true });
              return;
            }
          }
        } else if (this.problemsPaneOpen && !this.editingProblemId && this.problemsListKeyboardActive && !isEditingText) {
          if (!mod && !ev.altKey && !ev.shiftKey && ev.key === 'ArrowDown') {
            ev.preventDefault();
            ev.stopPropagation();
            this.moveSelectedProblemInList(1);
            return;
          }
          if (!mod && !ev.altKey && !ev.shiftKey && ev.key === 'ArrowUp') {
            ev.preventDefault();
            ev.stopPropagation();
            this.moveSelectedProblemInList(-1);
            return;
          }
          if (!mod && !ev.altKey && !ev.shiftKey && ev.key === 'Enter') {
            ev.preventDefault();
            ev.stopPropagation();
            if (this.selectedProblemId) {
              this.enterProblemEditMode(this.selectedProblemId, 'question');
            }
            return;
          }
          if (!mod && !ev.altKey && ev.shiftKey && ev.key === 'Enter') {
            ev.preventDefault();
            ev.stopPropagation();
            await this.createNewProblem({ insertAfterId: this.selectedProblemId });
            return;
          }
          if (!mod && !ev.altKey && !ev.shiftKey && ev.key === ' ') {
            ev.preventDefault();
            ev.stopPropagation();
            if (this.selectedProblemId) {
              if (this.expandedProblemIds.has(this.selectedProblemId)) {
                this.expandedProblemIds.delete(this.selectedProblemId);
              } else {
                this.expandedProblemIds.add(this.selectedProblemId);
              }
              if (!this.rerenderProblemCardInPlace(this.selectedProblemId, { preserveAnchor: true, ensureVisible: true })) {
                this.renderProblemsPane();
              }
            }
            return;
          }
          if (!mod && !ev.altKey && !ev.shiftKey && ev.key === 'Escape') {
            ev.preventDefault();
            ev.stopPropagation();
            await this.closeProblemsPaneAndReturnToNode();
            return;
          }
        }

        if (!mod && !ev.altKey && !ev.shiftKey && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.key)) {
          const inProblemFlow = Boolean(this.problemsPaneOpen && (this.editingProblemId || this.problemsListKeyboardActive));
          const hasModal = Boolean(document.querySelector('.lmm-modal-backdrop, .lmm-lightbox-backdrop'));
          if (!isEditingText && !inProblemFlow && !hasModal) {
            if (this.navigateCollapsedMindmapByArrow(ev.key)) {
              ev.preventDefault();
              ev.stopPropagation();
              return;
            }
          }
        }

        if (!mod && !ev.altKey && ev.key === '?') {
          if (!isEditingText) {
            ev.preventDefault();
            ev.stopPropagation();
            this.toggleShortcutsModal();
          }
        }
      },
      true
    );

    this.registerDomEvent(window, 'keydown', async (ev) => {
      if (this.app && this.app.workspace && this.app.workspace.activeLeaf?.view !== this) return;
      const ownerDoc = (this.rootEl && this.rootEl.ownerDocument) || document;
      if (ownerDoc.querySelector('.lmm-lightbox-backdrop')) return;
      if (this.mode !== 'edit') return;
      if (this.isUniverseView && !this.universeSafeEditMode) return;

      const activeEl = document.activeElement;
      const tag = activeEl ? activeEl.tagName.toLowerCase() : '';
      const isTextInput = tag === 'input' || tag === 'textarea' || tag === 'select';
      const activeNodeEl = isTextInput && activeEl.closest ? activeEl.closest('.lmm-node[data-node-id]') : null;
      const isNodeTitleInput = !!(activeNodeEl && activeEl.classList && activeEl.classList.contains('lmm-node-title-input'));
      const isNodeDrawerInput = !!(activeNodeEl && activeEl.classList && activeEl.classList.contains('lmm-drawer-textarea'));

      const isCreateChildShortcut =
        ev.key === 'ArrowRight' && ev.shiftKey && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !this.isUniverseView;
      const isCreateParentShortcut =
        ev.key === 'ArrowLeft' && ev.shiftKey && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !this.isUniverseView;
      const isCreateSiblingShortcut =
        ev.key === 'ArrowUp' && ev.shiftKey && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !this.isUniverseView;

      if (isTextInput) {
        if (
          (!isNodeTitleInput && !isNodeDrawerInput) ||
          (!isCreateChildShortcut && !isCreateParentShortcut && !isCreateSiblingShortcut)
        ) {
          return;
        }
      }

      const primaryId =
        (activeNodeEl ? activeNodeEl.getAttribute('data-node-id') : null) ||
        Array.from(this.selectedNodeIds)[0];
      if (!primaryId) return;

      if (ev.key === 'Enter' && ev.shiftKey) {
        ev.preventDefault();
        ev.stopPropagation();
        const node = this.doc.nodes[primaryId];
        if (node) {
          node.drawerOpen = true;
          this.navEditedPinnedNodeIds.add(node.id);
          if (this.navTempExpandedNodeId === node.id) {
            this.navTempExpandedNodeId = null;
          }
          this.activeEditingSection = { nodeId: node.id, fieldKey: 'globalDef' };
          this.pendingFocusDrawerField = { nodeId: node.id, fieldKey: 'globalDef' };
          this.renderAll();
        }
      } else if (isCreateChildShortcut) {
        ev.preventDefault();
        ev.stopPropagation();
        await this.commitActiveNodeInputIfFocused();
        this.addChildNode(primaryId);
      } else if (isCreateParentShortcut) {
        ev.preventDefault();
        ev.stopPropagation();
        await this.commitActiveNodeInputIfFocused();
        this.addParentNode(primaryId);
      } else if (isCreateSiblingShortcut) {
        ev.preventDefault();
        ev.stopPropagation();
        await this.commitActiveNodeInputIfFocused();
        this.addSiblingNode(primaryId);
      } else if (
        !isTextInput &&
        ev.shiftKey &&
        !ev.metaKey &&
        !ev.ctrlKey &&
        !ev.altKey &&
        ev.key.toLowerCase() === 't'
      ) {
        ev.preventDefault();
        ev.stopPropagation();
        this.guardUniverseEdit(() => {
          this.selectedNodeIds = new Set([primaryId]);
          this.editingNodeTitleId = primaryId;
          this.renderAll();
        });
      } else if (ev.key === 'Backspace' || ev.key === 'Delete') {
        ev.preventDefault();
        if (this.selectedEdgeId && !this.isUniverseView) {
          this.deleteEdge(this.selectedEdgeId);
        } else {
          this.deleteSelectedNodes();
        }
      } else if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault();
        if (ev.shiftKey) this.redo();
        else this.undo();
      }
    });
  }

  ensureNodeVisibleInViewport(node, opts = {}) {
    if (!node || !this.viewportEl) return;
    if (this.viewportEl.scrollLeft !== 0) this.viewportEl.scrollLeft = 0;
    if (this.viewportEl.scrollTop !== 0) this.viewportEl.scrollTop = 0;
    const vw = this.viewportEl.clientWidth || 800;
    const vh = this.viewportEl.clientHeight || 600;
    const margin = Math.min(48, Math.max(16, Math.floor(Math.min(vw, vh) * 0.1)));
    const focusEl = opts && opts.focusEl ? opts.focusEl : null;
    const onlyIfClipped = Boolean(opts && opts.onlyIfClipped);

    if (focusEl && focusEl.isConnected && typeof focusEl.getBoundingClientRect === 'function') {
      const vpRect = this.viewportEl.getBoundingClientRect();
      const fr = focusEl.getBoundingClientRect();
      if (vpRect && fr && vpRect.width > 0 && vpRect.height > 0 && fr.width > 0 && fr.height > 0) {
        const fLeft = fr.left - vpRect.left;
        const fRight = fr.right - vpRect.left;
        const fTop = fr.top - vpRect.top;
        const fBottom = fr.bottom - vpRect.top;
        if (onlyIfClipped && fLeft >= 12 && fRight <= vw - 12 && fTop >= 12 && fBottom <= vh - 12) {
          return;
        }
        let dx = 0;
        let dy = 0;
        if (fLeft < margin) dx = margin - fLeft;
        else if (fRight > vw - margin) dx = vw - margin - fRight;
        if (fr.height <= vh - 2 * margin) {
          if (fTop < margin) dy = margin - fTop;
          else if (fBottom > vh - margin) dy = vh - margin - fBottom;
        } else {
          const isLowerCaret =
            focusEl.tagName === 'TEXTAREA' &&
            typeof focusEl.selectionStart === 'number' &&
            typeof focusEl.value === 'string' &&
            focusEl.value.length > 0 &&
            focusEl.selectionStart >= focusEl.value.length * 0.5;
          if (isLowerCaret) {
            if (fBottom > vh - margin || fBottom < margin) dy = vh - margin - fBottom;
          } else {
            if (fTop < margin || fTop > vh - margin) dy = margin - fTop;
          }
        }
        if (dx !== 0 || dy !== 0) {
          this.panX = Math.round(this.panX + dx);
          this.panY = Math.round(this.panY + dy);
          this.updateStageTransform();
        }
        return;
      }
    }

    const { w, h } = this.getNodeBoxDimensions(node);
    const ny = this.getEffectiveNodeY(node);
    const left = node.x * this.zoom + this.panX;
    const top = ny * this.zoom + this.panY;
    const right = (node.x + w) * this.zoom + this.panX;
    const bottom = (ny + h) * this.zoom + this.panY;

    let dx = 0;
    let dy = 0;
    if (left < margin) dx = margin - left;
    else if (right > vw - margin) dx = vw - margin - right;
    if (h * this.zoom > vh - 2 * margin) {
      if (top < margin || top > vh - margin) dy = margin - top;
    } else {
      if (top < margin) dy = margin - top;
      else if (bottom > vh - margin) dy = vh - margin - bottom;
    }

    if (dx !== 0 || dy !== 0) {
      this.panX = Math.round(this.panX + dx);
      this.panY = Math.round(this.panY + dy);
      this.updateStageTransform();
    }
  }

  navigateCollapsedMindmapByArrow(direction) {
    if (!this.selectedNodeIds || this.selectedNodeIds.size !== 1) return false;
    const currentId = Array.from(this.selectedNodeIds)[0];
    const visIds = this.computeVisibleNodeSet();
    if (!visIds.has(currentId)) return false;

    const visNodes = Array.from(visIds)
      .map((id) => this.doc.nodes[id])
      .filter(Boolean);
    if (visNodes.length <= 1) return false;

    const navNodes = visNodes.map((n) => ({
      id: n.id,
      x: n.x,
      y: n.y,
      width: n.width
    }));
    const navRes = computeMindmapArrowNavResult(navNodes, this.doc.edges || [], currentId, direction, {
      lastEdge: this.navLastEdge
    });
    if (!navRes || !navRes.targetId || !this.doc.nodes[navRes.targetId]) return true;

    const curNode = this.doc.nodes[currentId];
    const nextNode = this.doc.nodes[navRes.targetId];
    const anyOtherExpanded = visNodes.some((n) => n.id !== currentId && Boolean(n.drawerOpen));
    const hadAnyDrawerOpen = visNodes.some((n) => Boolean(n.drawerOpen));

    const shouldCollapseCur = Boolean(
      curNode &&
        curNode.drawerOpen &&
        (this.navTempExpandedNodeId === curNode.id || (!anyOtherExpanded && !this.navEditedPinnedNodeIds.has(curNode.id)))
    );
    const shouldExpandNext = !nextNode.drawerOpen;

    if (shouldCollapseCur) {
      curNode.drawerOpen = false;
    }
    if (shouldExpandNext) {
      nextNode.drawerOpen = true;
      this.navTempExpandedNodeId = nextNode.id;
    } else {
      this.navTempExpandedNodeId = null;
    }

    this.navLastEdge = {
      fromId: currentId,
      toId: nextNode.id,
      dir: direction,
      viaEdge: Boolean(navRes.viaEdge)
    };

    this.selectedNodeIds = new Set([nextNode.id]);
    this.activeEditingSection = null;
    this.focusedProblemId = null;

    const curEl = this.nodeDomMap && this.nodeDomMap.get(currentId);
    const nextEl = this.nodeDomMap && this.nodeDomMap.get(nextNode.id);
    if (curEl && nextEl && curEl.isConnected && nextEl.isConnected) {
      curEl.classList.remove('is-selected');
      nextEl.classList.add('is-selected');

      if (shouldCollapseCur) {
        const oldDrawer = curEl.querySelector('.lmm-node-drawer');
        if (oldDrawer) oldDrawer.remove();
        const curChevron = curEl.querySelector('.lmm-drawer-chevron-btn');
        if (curChevron) {
          curChevron.innerHTML = ICONS.chevronDown;
          curChevron.title = 'Expand Details';
          curChevron.setAttribute('data-tooltip', 'Expand Details');
        }
      }

      if (shouldExpandNext) {
        const staleDrawer = nextEl.querySelector('.lmm-node-drawer');
        if (staleDrawer) staleDrawer.remove();
        const drawerEl = this.buildNodeFourPartDrawerDOM(nextNode);
        if (drawerEl) nextEl.appendChild(drawerEl);
        const nextChevron = nextEl.querySelector('.lmm-drawer-chevron-btn');
        if (nextChevron) {
          nextChevron.innerHTML = ICONS.chevronUp;
          nextChevron.title = 'Collapse Details';
          nextChevron.setAttribute('data-tooltip', 'Collapse Details');
        }
      }

      if (!this.nodeDimCache) this.nodeDimCache = new Map();
      flushRenderMathNow();
      if (curEl.offsetWidth > 0 && curEl.offsetHeight > 0) {
        this.nodeDimCache.set(currentId, { w: curEl.offsetWidth, h: curEl.offsetHeight });
      }
      if (nextEl.offsetWidth > 0 && nextEl.offsetHeight > 0) {
        this.nodeDimCache.set(nextNode.id, { w: nextEl.offsetWidth, h: nextEl.offsetHeight });
      }

      this.computeTransientPushOffsets(visIds);
      this.renderSubgroups(visIds);
      this.renderSolidArrows(visIds);

      const nowAnyDrawerOpen = visNodes.some((n) => Boolean(n.drawerOpen));
      if (hadAnyDrawerOpen !== nowAnyDrawerOpen) {
        this.renderToolbar();
      }

      const targetNodeId = nextNode.id;
      this.syncTransientGeometryNow(() => {
        if (!this.rootEl || !this.rootEl.isConnected) return;
        if (this.app && this.app.workspace && this.app.workspace.activeLeaf?.view !== this) return;
        const liveNode = this.doc && this.doc.nodes ? this.doc.nodes[targetNodeId] : null;
        if (!liveNode || !this.selectedNodeIds.has(targetNodeId)) return;
        this.ensureNodeVisibleInViewport(liveNode);
      }, { tag: 'nav' });
    } else {
      const targetNodeId = nextNode.id;
      this.renderAll();
      this.syncTransientGeometryNow(() => {
        if (!this.rootEl || !this.rootEl.isConnected) return;
        if (this.app && this.app.workspace && this.app.workspace.activeLeaf?.view !== this) return;
        const liveNode = this.doc && this.doc.nodes ? this.doc.nodes[targetNodeId] : null;
        if (!liveNode || !this.selectedNodeIds.has(targetNodeId)) return;
        this.ensureNodeVisibleInViewport(liveNode);
      }, { tag: 'nav' });
    }
    return true;
  }

  async commitActiveNodeInputIfFocused() {
    const activeEl = document.activeElement;
    if (!activeEl) return;
    if (activeEl.classList && activeEl.classList.contains('lmm-drawer-textarea')) {
      const popupCard = activeEl.closest ? activeEl.closest('.lmm-popup-card') : null;
      const inRoot = Boolean(this.rootEl && this.rootEl.contains(activeEl));
      const inWiki = Boolean(this.wikiSidebarEl && this.wikiSidebarEl.contains(activeEl));
      if (popupCard || inWiki) {
        if (this.autocompleteEl) this.autocompleteEl.style.display = 'none';
        await this.flushPendingEditsSoft();
        return;
      }
      if (inRoot) {
        const activeNodeEl = activeEl.closest ? activeEl.closest('.lmm-node[data-node-id]') : null;
        if (activeNodeEl) {
          if (this.autocompleteEl) this.autocompleteEl.style.display = 'none';
          this.activeEditingSection = null;
          this.pendingFocusDrawerField = null;
          await this.flushPendingEditsSoft();
          return;
        }
      }
    }
    if (!this.rootEl || !this.rootEl.contains(activeEl)) return;
    const activeNodeEl = activeEl.closest ? activeEl.closest('.lmm-node[data-node-id]') : null;
    if (!activeNodeEl) return;
    const nodeId = activeNodeEl.getAttribute('data-node-id');
    const isNodeTitleInput = Boolean(activeEl.classList && activeEl.classList.contains('lmm-node-title-input'));
    if (!isNodeTitleInput) return;

    if (this.autocompleteEl) {
      this.autocompleteEl.style.display = 'none';
    }
    const editingNode = this.doc.nodes[nodeId];
    if (editingNode) {
      await this.commitNodeTitleEdit(editingNode, activeEl.value);
    }
  }

  renameProblemTagInMindmap(oldTag, newTag) {
    if (!oldTag || !newTag || oldTag === newTag) return;
    const oldLow = stripMarkup(oldTag).trim().toLowerCase();
    if (!oldLow) return;
    (this.doc.problems || []).forEach((p) => {
      if (!Array.isArray(p.tags)) return;
      let touched = false;
      const nextTags = p.tags.map((t) => {
        if (String(t).trim().toLowerCase() === oldLow) {
          touched = true;
          return newTag;
        }
        return t;
      });
      if (touched) {
        p.tags = Array.from(new Set(nextTags));
      }
    });
    if (Array.isArray(this.problemsFilterTags) && this.problemsFilterTags.length > 0) {
      let filterTouched = false;
      const nextFilter = this.problemsFilterTags.map((t) => {
        if (stripMarkup(String(t)).trim().toLowerCase() === oldLow) {
          filterTouched = true;
          return newTag;
        }
        return t;
      });
      if (filterTouched) {
        const seen = new Set();
        this.problemsFilterTags = nextFilter.filter((t) => {
          const low = stripMarkup(String(t)).trim().toLowerCase();
          if (!low || seen.has(low)) return false;
          seen.add(low);
          return true;
        });
      }
    }
  }

  updateSingleNodeProblemBadge(nodeEl, node, taggedProblems) {
    if (!nodeEl || !node) return;
    const existing = nodeEl.querySelector('.lmm-node-unreviewed-badge');
    if (!Array.isArray(taggedProblems) || taggedProblems.length === 0) {
      if (existing) existing.remove();
      return;
    }
    const unreviewedCount = taggedProblems.filter((p) => Boolean(p.needsReview)).length;
    const badge = existing || document.createElement('button');
    if (!existing) {
      badge.type = 'button';
      badge.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.openProblemsPaneForNode(node.id, { fromShortcut: false });
      });
      nodeEl.appendChild(badge);
    }
    if (unreviewedCount > 0) {
      badge.className = 'lmm-node-unreviewed-badge is-unreviewed';
      badge.textContent = String(unreviewedCount);
      badge.title = `${unreviewedCount} problem(s) need review (${taggedProblems.length} total) — Click to toggle list`;
    } else {
      badge.className = 'lmm-node-unreviewed-badge is-all-done';
      badge.textContent = String(taggedProblems.length);
      badge.title = `${taggedProblems.length} tagged problem(s) (all reviewed) — Click to toggle list`;
    }
  }

  refreshNodeUnreviewedBadgesInPlace() {
    if (!this.nodeDomMap) return;
    const tagIndex = this.buildProblemTagIndex();
    this.nodeDomMap.forEach((nodeEl, nodeId) => {
      const node = this.doc.nodes[nodeId];
      if (!node || nodeEl.classList.contains('lmm-completely-hidden')) return;
      this.updateSingleNodeProblemBadge(nodeEl, node, this.getProblemsTaggedForNode(node, tagIndex));
    });
  }

  pulseNodeProblemBadge(nodeId) {
    if (!nodeId || !this.nodeDomMap) return;
    const nodeEl = this.nodeDomMap.get(nodeId);
    if (!nodeEl) return;
    const badge = nodeEl.querySelector('.lmm-node-unreviewed-badge');
    if (!badge) return;
    badge.classList.remove('is-badge-pulse');
    void badge.offsetWidth;
    badge.classList.add('is-badge-pulse');
  }

  toggleProblemNeedsReviewInPlace(prob) {
    if (!prob) return;
    if (this.isUniverseView && !this.universeSafeEditMode) {
      new Notice('Enable Universe Safe Edit Mode to toggle red flags.');
      return;
    }
    this.markRecentBlankProblemTouched(prob.id);
    prob.needsReview = !Boolean(prob.needsReview);
    document.querySelectorAll(`.lmm-accordion-card[data-problem-id="${CSS.escape(prob.id)}"]`).forEach((cardEl) => {
      cardEl.classList.toggle('is-needs-review', prob.needsReview);
      const flagBtn = cardEl.querySelector('.lmm-prob-flag-btn');
      if (flagBtn) {
        flagBtn.classList.toggle('is-flag-active', prob.needsReview);
        flagBtn.title = prob.needsReview
          ? 'Needs Review — Click to mark done (Cmd+Shift+E)'
          : 'Reviewed — Click to flag for review (Cmd+Shift+E)';
      }
    });
    this.refreshNodeUnreviewedBadgesInPlace();
    this.persistChanges(false);
  }

  toggleNodesNeedsEditInPlace(nodeIds) {
    if (!Array.isArray(nodeIds) || nodeIds.length === 0) return;
    if (this.isUniverseView && !this.universeSafeEditMode) {
      new Notice('Enable Universe Safe Edit Mode to toggle red flags.');
      return;
    }
    const targets = nodeIds.map((id) => this.doc.nodes[id]).filter(Boolean);
    if (targets.length === 0) return;
    const allFlagged = targets.every((n) => Boolean(n.needsEdit));
    const nextVal = !allFlagged;
    targets.forEach((node) => {
      node.needsEdit = nextVal;
      const nodeEl = this.nodeDomMap ? this.nodeDomMap.get(node.id) : null;
      if (nodeEl) {
        nodeEl.classList.toggle('is-needs-edit', nextVal);
      }
    });
    this.persistChanges(false);
  }

  handleToggleRedFlagShortcut() {
    if (this.isUniverseView && !this.universeSafeEditMode) {
      new Notice('Enable Universe Safe Edit Mode to toggle red flags.');
      return;
    }
    const activeEl = document.activeElement;
    const activeCard = activeEl && activeEl.closest ? activeEl.closest('.lmm-accordion-card[data-problem-id]') : null;
    const inProblemPane = Boolean(activeEl && activeEl.closest && activeEl.closest('.lmm-problem-pane'));

    let targetProbId = activeCard ? activeCard.getAttribute('data-problem-id') : null;
    if (!targetProbId && this.editingProblemId) {
      targetProbId = this.editingProblemId;
    }
    if (!targetProbId && this.problemsPaneOpen && this.focusedProblemId && (inProblemPane || activeEl === document.body)) {
      targetProbId = this.focusedProblemId;
    }

    if (targetProbId) {
      const prob = (this.doc.problems || []).find((p) => p.id === targetProbId);
      if (prob) {
        this.toggleProblemNeedsReviewInPlace(prob);
        return;
      }
    }

    const activeNodeEl = activeEl && activeEl.closest ? activeEl.closest('.lmm-node[data-node-id]') : null;
    const nodeIds = activeNodeEl
      ? [activeNodeEl.getAttribute('data-node-id')]
      : Array.from(this.selectedNodeIds || []);
    if (nodeIds.length > 0) {
      this.toggleNodesNeedsEditInPlace(nodeIds);
    }
  }

  getDirectNeighborTitles(nodeId) {
    if (!nodeId || !this.doc || !this.doc.nodes) return [];
    const seen = new Set();
    const out = [];
    const anchorTitle = this.doc.nodes[nodeId] ? stripMarkup(this.doc.nodes[nodeId].title).trim().toLowerCase() : '';
    (this.doc.edges || []).forEach((e) => {
      let neighborId = null;
      if (e.fromNodeId === nodeId) neighborId = e.toNodeId;
      else if (e.toNodeId === nodeId) neighborId = e.fromNodeId;
      if (!neighborId || neighborId === nodeId) return;
      const nb = this.doc.nodes[neighborId];
      if (!nb) return;
      const clean = stripMarkup(nb.title).trim();
      const low = clean.toLowerCase();
      if (!clean || low === anchorTitle || seen.has(low)) return;
      seen.add(low);
      out.push(clean);
    });
    return out;
  }

  async loadTargetLmmMetaForQuickDrawer(filePath) {
    if (!filePath || !this.app || !this.app.vault) return { sourceIds: new Set(), tags: [] };
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_LOGIC_MINDMAP);
    for (const leaf of leaves) {
      if (leaf.view instanceof LogicMindMapView && !leaf.view.isUniverseView && leaf.view.file && leaf.view.file.path === filePath) {
        const doc = leaf.view.doc;
        return {
          sourceIds: new Set((doc.problems || []).map((p) => p.sourceId).filter(Boolean)),
          tags: Array.from(computeAliveAnchorKeysInDoc(doc))
        };
      }
    }
    const f = this.app.vault.getAbstractFileByPath(filePath);
    if (f && f instanceof TFile) {
      try {
        const raw = await this.app.vault.read(f);
        const doc = normalizeMindMapDocument(JSON.parse(raw), f.basename);
        return {
          sourceIds: new Set((doc.problems || []).map((p) => p.sourceId).filter(Boolean)),
          tags: Array.from(computeAliveAnchorKeysInDoc(doc))
        };
      } catch (e) {}
    }
    return { sourceIds: new Set(), tags: [] };
  }

  isProblemsPaneVisible() {
    const wikiFull = Boolean(this.wikiSidebarOpen && this.wikiLayoutMode === 'fullscreen');
    return Boolean(this.problemsPaneOpen && !wikiFull);
  }

  captureProblemsListScrollState(excludeProbId = null) {
    const listEl = this.problemsPaneEl ? this.problemsPaneEl.querySelector('.lmm-panel-list') : null;
    if (!listEl) return null;
    const scrollTop = listEl.scrollTop || 0;
    const listRect = listEl.getBoundingClientRect();
    const cards = listEl.querySelectorAll('.lmm-accordion-card[data-problem-id]');
    const preferredId = this.editingProblemId || this.selectedProblemId;
    let anchorProblemId = null;
    let anchorRelTop = 0;
    let firstVisibleId = null;
    let firstVisibleRelTop = 0;
    cards.forEach((cardEl) => {
      const pid = cardEl.getAttribute('data-problem-id');
      if (!pid || pid === excludeProbId) return;
      const r = cardEl.getBoundingClientRect();
      const isVis = r.bottom > listRect.top + 8 && r.top < listRect.bottom - 8;
      if (isVis) {
        if (firstVisibleId === null) {
          firstVisibleId = pid;
          firstVisibleRelTop = r.top - listRect.top;
        }
        if (pid === preferredId) {
          anchorProblemId = pid;
          anchorRelTop = r.top - listRect.top;
        }
      }
    });
    if (!anchorProblemId && firstVisibleId) {
      anchorProblemId = firstVisibleId;
      anchorRelTop = firstVisibleRelTop;
    }
    return { scrollTop, anchorProblemId, anchorRelTop };
  }

  markRecentBlankProblemTouched(probId = null) {
    const rec = this._recentBlankProblemCreation;
    if (!rec) return;
    if (probId && rec.problemId !== probId) return;
    rec.touched = true;
    this._recentBlankProblemCreation = null;
    const prob = (this.doc && Array.isArray(this.doc.problems) ? this.doc.problems : []).find(
      (p) => p.id === rec.problemId
    );
    if (prob && prob._isBlankDraft) {
      delete prob._isBlankDraft;
    }
    if (!this.isUniverseView && prob) {
      if (typeof this.markDirty === 'function') this.markDirty('problems');
      if (typeof this.scheduleDebouncedPersist === 'function') this.scheduleDebouncedPersist(800);
    }
  }

  canUndoRecentBlankProblemCreation(activeEl = null) {
    const rec = this._recentBlankProblemCreation;
    if (!rec || rec.touched) return false;
    if (!this.isProblemsPaneVisible() || this.editingProblemId !== rec.problemId) return false;
    const prob = (this.doc && Array.isArray(this.doc.problems) ? this.doc.problems : []).find(
      (p) => p.id === rec.problemId
    );
    if (!prob) return false;
    if (
      prob.question ||
      prob.solution ||
      (Array.isArray(prob.images) && prob.images.length > 0) ||
      prob.sourceId ||
      prob.name !== rec.defaultName
    ) {
      return false;
    }
    const tag = activeEl && activeEl.tagName ? activeEl.tagName.toLowerCase() : '';
    const isTextEl =
      tag === 'input' ||
      tag === 'textarea' ||
      tag === 'select' ||
      Boolean(activeEl && activeEl.isContentEditable);
    if (isTextEl) {
      if (activeEl.closest && activeEl.closest('.lmm-batch-import-box')) return false;
      if (this.secondaryProblemPaneEl && this.secondaryProblemPaneEl.contains(activeEl)) return false;
      if (!this.problemsPaneEl || !this.problemsPaneEl.contains(activeEl)) return false;
      const cardEl = activeEl.closest ? activeEl.closest('.lmm-accordion-card[data-problem-id]') : null;
      if (!cardEl || cardEl.getAttribute('data-problem-id') !== rec.problemId) return false;
      const role = activeEl.getAttribute ? activeEl.getAttribute('data-pe-role') : '';
      if (role === 'title') {
        if (activeEl.value !== rec.defaultName) return false;
      } else if (tag !== 'select') {
        if (String(activeEl.value || '') !== '') return false;
      }
    }
    return true;
  }

  undoRecentBlankProblemCreation() {
    const rec = this._recentBlankProblemCreation;
    if (!rec) return false;
    this._recentBlankProblemCreation = null;

    if (this.doc && Array.isArray(this.doc.problems)) {
      this.doc.problems = this.doc.problems.filter((p) => p.id !== rec.problemId);
    }
    if (this.expandedProblemIds) this.expandedProblemIds.delete(rec.problemId);
    if (this.problemShowTexSearchIds) this.problemShowTexSearchIds.delete(rec.problemId);
    if (this._problemCardHeightCache) this._problemCardHeightCache.delete(rec.problemId);
    if (this._problemPreviewTimers) {
      for (const k of Array.from(this._problemPreviewTimers.keys())) {
        if (String(k).startsWith(`${rec.problemId}:`)) {
          clearTimeout(this._problemPreviewTimers.get(k));
          this._problemPreviewTimers.delete(k);
        }
      }
    }
    if (this._problemEditorResizeObserver) {
      this._problemEditorResizeObserver.disconnect();
      this._problemEditorResizeObserver = null;
    }
    this.editingProblemId = null;
    this.pendingProblemFocusRole = null;
    if (this.autocompleteEl) this.autocompleteEl.style.display = 'none';

    const prev = rec.prevCtx || {};
    const allProblems = this.doc && Array.isArray(this.doc.problems) ? this.doc.problems : [];
    const prevEditProb = prev.prevEditingProblemId
      ? allProblems.find(
          (p) =>
            p.id === prev.prevEditingProblemId ||
            (prev.prevUniverseTargetMapName &&
              p.id === `${prev.prevUniverseTargetMapName}_${prev.prevEditingProblemId}`)
        )
      : null;

    if (prevEditProb && (this.canEditDirectly() || prevEditProb._isNewDraft)) {
      this._pendingProblemsScrollRestore = prev.scrollRestore || null;
      this.problemsListKeyboardActive = true;
      this.editingProblemId = prevEditProb.id;
      this.selectedProblemId = prevEditProb.id;
      this.focusedProblemId = prevEditProb.id;
      this.expandedProblemIds.add(prevEditProb.id);
      this.pendingProblemFocusRole = prev.prevEditingFieldRole || 'question';
      if (!prevEditProb.question || !prevEditProb.question.trim()) {
        this.problemShowTexSearchIds.add(prevEditProb.id);
      }
      if (this.problemLinkageActive) {
        this.renderAll();
      } else {
        this.renderProblemsPane();
        this.refreshNodeUnreviewedBadgesInPlace();
      }
    } else if (prev.fromCanvas) {
      this.problemsListKeyboardActive = false;
      this.selectedProblemId = prev.prevSelectedProblemId || null;
      this.focusedProblemId = prev.prevFocusedProblemId || null;
      if (Array.isArray(prev.prevSelectedNodeIds) && this.doc && this.doc.nodes) {
        const validIds = prev.prevSelectedNodeIds.filter((nid) => Boolean(this.doc.nodes[nid]));
        if (validIds.length > 0) this.selectedNodeIds = new Set(validIds);
      }
      this._pendingProblemsScrollRestore = prev.scrollRestore || null;
      const sec = prev.prevActiveEditingSection;
      if (sec && this.canEditDirectly() && this.doc && this.doc.nodes && this.doc.nodes[sec.nodeId]) {
        this._drawerBlurGen = (this._drawerBlurGen || 0) + 1;
        this.doc.nodes[sec.nodeId].drawerOpen = true;
        this.activeEditingSection = { ...sec };
        this.pendingFocusDrawerField = { ...sec };
        this.renderProblemsPane();
        this.refreshNodeUnreviewedBadgesInPlace();
        this.patchSingleNodeDrawerInPlace(sec.nodeId);
      } else {
        if (document.activeElement && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
        this.renderProblemsPane();
        this.refreshNodeUnreviewedBadgesInPlace();
      }
    } else {
      this.selectedProblemId = prev.prevSelectedProblemId || null;
      this.focusedProblemId = prev.prevFocusedProblemId || null;
      this.problemsListKeyboardActive = true;
      this._pendingProblemsScrollRestore = prev.scrollRestore || null;
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      this.renderProblemsPane();
      this.refreshNodeUnreviewedBadgesInPlace();
    }

    if (typeof Notice === 'function') {
      new Notice('Cancelled blank new problem', 1800);
    }
    return true;
  }

  getActiveProblemFilterTags() {
    const entries = [];
    const seen = new Set();
    if (this.problemsFilterNodeId && this.doc && this.doc.nodes && this.doc.nodes[this.problemsFilterNodeId]) {
      const nodeTitle = stripMarkup(this.doc.nodes[this.problemsFilterNodeId].title).trim();
      const low = nodeTitle.toLowerCase();
      if (low && !seen.has(low)) {
        seen.add(low);
        entries.push({ tag: nodeTitle, fromNode: true });
      }
    }
    if (Array.isArray(this.problemsFilterTags)) {
      for (const raw of this.problemsFilterTags) {
        const clean = stripMarkup(String(raw || '')).trim();
        const low = clean.toLowerCase();
        if (!low || seen.has(low)) continue;
        seen.add(low);
        entries.push({ tag: clean, fromNode: false });
      }
    }
    return entries;
  }

  getVisibleProblemsList() {
    const activeEntries = this.getActiveProblemFilterTags();
    if (activeEntries.length > 0) {
      const tagIndex = this.buildProblemTagIndex();
      let filtered = [];
      if (activeEntries.length === 1) {
        filtered = this.queryProblemTagIndex(activeEntries[0].tag, tagIndex);
      } else if (this.problemsTagFilterMode === 'and') {
        const idSets = activeEntries.map(
          (e) => new Set(this.queryProblemTagIndex(e.tag, tagIndex).map((p) => p.id))
        );
        filtered = (this.doc.problems || []).filter((p) => idSets.every((s) => s.has(p.id)));
      } else {
        const unionIds = new Set();
        activeEntries.forEach((e) => {
          this.queryProblemTagIndex(e.tag, tagIndex).forEach((p) => unionIds.add(p.id));
        });
        filtered = (this.doc.problems || []).filter((p) => unionIds.has(p.id));
      }
      if (this.editingProblemId) {
        const blankActive = (this.doc.problems || []).find(
          (p) => p.id === this.editingProblemId && p._isBlankDraft
        );
        if (blankActive && !filtered.some((p) => p.id === blankActive.id)) {
          return [...filtered, blankActive];
        }
      }
      return filtered;
    }
    return this.doc.problems || [];
  }

  getFilterNodeAutoTag() {
    if (this.problemsFilterNodeId && this.doc.nodes && this.doc.nodes[this.problemsFilterNodeId]) {
      const clean = stripMarkup(this.doc.nodes[this.problemsFilterNodeId].title).trim();
      if (clean && !isDefaultPlaceholderTitle(clean)) return clean;
    }
    if (Array.isArray(this.problemsFilterTags) && this.problemsFilterTags.length === 1) {
      const clean = stripMarkup(String(this.problemsFilterTags[0] || '')).trim();
      if (clean && !isDefaultPlaceholderTitle(clean)) return clean;
    }
    return '';
  }

  getDefaultUniverseTargetLmmPath(preferredNodeId = null) {
    if (!this.app || !this.app.vault) return '';
    const lmmFiles = this.app.vault
      .getFiles()
      .filter((f) => f.extension === EXTENSION_LMM)
      .sort((a, b) => a.basename.localeCompare(b.basename));
    if (lmmFiles.length === 0) return '';
    if (preferredNodeId && this.doc.nodes && this.doc.nodes[preferredNodeId]) {
      const node = this.doc.nodes[preferredNodeId];
      const uBlock = this.plugin.getUniverseBlock(node.universeBlockKey || stripMarkup(node.title).trim());
      const preferredMap = uBlock && Array.isArray(uBlock.originMaps) ? uBlock.originMaps[0] : '';
      const matched = preferredMap ? lmmFiles.find((f) => f.basename === preferredMap) : null;
      if (matched) return matched.path;
    }
    if (this.problemTargetLmmPath && lmmFiles.some((f) => f.path === this.problemTargetLmmPath)) {
      return this.problemTargetLmmPath;
    }
    return lmmFiles[0].path;
  }

  async openProblemsPaneForNode(nodeId = null, { fromShortcut = false } = {}) {
    if (fromShortcut && this.problemsPaneOpen) {
      await this.closeProblemsPaneAndReturnToNode();
      return;
    }
    if (!fromShortcut && this.problemsPaneOpen && nodeId && this.problemsFilterNodeId === nodeId) {
      await this.closeProblemsPaneAndReturnToNode();
      return;
    }

    const fallbackNodeId = nodeId || Array.from(this.selectedNodeIds)[0] || null;
    this.problemsReturnContext = {
      nodeId: fallbackNodeId,
      activeEditingSection: this.activeEditingSection ? { ...this.activeEditingSection } : null
    };
    await this.commitActiveNodeInputIfFocused();

    if (this.editingProblemId) {
      await this.finishEditingProblem({ staySelected: false, rerender: false });
    }

    this.problemsFilterNodeId = nodeId && this.doc.nodes && this.doc.nodes[nodeId] ? nodeId : null;
    this.problemsFilterTags = [];
    this.problemsTagFilterOpen = false;
    this.problemsPaneOpen = true;
    this.editingProblemId = null;
    this.pendingProblemFocusRole = null;
    this.problemsListKeyboardActive = true;
    if (this.isUniverseView) {
      this.problemTargetLmmPath = this.getDefaultUniverseTargetLmmPath(this.problemsFilterNodeId || fallbackNodeId);
    }

    const vis = this.getVisibleProblemsList();
    this.selectedProblemId = vis.length > 0 ? vis[0].id : null;
    this.focusedProblemId = this.selectedProblemId;

    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }

    this.renderAll();

    if (this.selectedProblemId && this.problemsPaneEl) {
      const cardEl = this.problemsPaneEl.querySelector(`[data-problem-id="${CSS.escape(this.selectedProblemId)}"]`);
      if (cardEl && typeof cardEl.scrollIntoView === 'function') {
        cardEl.scrollIntoView({ block: 'nearest' });
      }
    }
    if (this.plugin && this.plugin.texBankIndex) {
      this.plugin.texBankIndex.refresh(false).catch(() => {});
    }
  }

  async closeProblemsPaneAndReturnToNode() {
    if (this.editingProblemId) {
      await this.finishEditingProblem({ staySelected: false, rerender: false });
    }
    const ret = this.problemsReturnContext;
    this.problemsPaneOpen = false;
    this.secondaryCascadeProblemId = null;
    this.problemsFilterNodeId = null;
    this.problemsFilterTags = [];
    this.problemsTagFilterOpen = false;
    this.problemsListKeyboardActive = false;
    this.editingProblemId = null;
    this.selectedProblemId = null;
    this.focusedProblemId = null;
    this.pendingProblemFocusRole = null;
    this.problemsReturnContext = null;
    this._recentBlankProblemCreation = null;
    this._pendingProblemsScrollRestore = null;
    if (this.problemsLayoutMode === 'fullscreen') {
      this.problemsLayoutMode = 'normal';
    }

    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }

    if (ret && ret.nodeId && this.doc.nodes && this.doc.nodes[ret.nodeId]) {
      this.selectedNodeIds = new Set([ret.nodeId]);
    }
    if (ret && ret.activeEditingSection && this.doc.nodes && this.doc.nodes[ret.activeEditingSection.nodeId]) {
      const n = this.doc.nodes[ret.activeEditingSection.nodeId];
      n.drawerOpen = true;
      this.activeEditingSection = ret.activeEditingSection;
      this.pendingFocusDrawerField = ret.activeEditingSection;
    }

    this.renderAll();
  }

  enterProblemEditMode(probId, focusRole = 'question') {
    const prob = (this.doc.problems || []).find((p) => p.id === probId);
    if (!prob) return;
    if (!this.isUniverseView && !this.canEditDirectly() && !prob._isNewDraft) {
      new Notice('Switch to Edit Mode to edit problems.');
      return;
    }
    if (this.isUniverseView && !prob._isNewDraft && !this.universeSafeEditMode) {
      this.promptEnterUniverseSafeEditModal(() => {
        this.enterProblemEditMode(probId, focusRole);
      });
      return;
    }
    const prevEditingId = this.editingProblemId && this.editingProblemId !== prob.id ? this.editingProblemId : null;
    this.editingProblemId = prob.id;
    this.selectedProblemId = prob.id;
    this.focusedProblemId = prob.id;
    this.expandedProblemIds.add(prob.id);
    this.problemsListKeyboardActive = true;
    this.pendingProblemFocusRole = focusRole;
    if (!prob.question || !prob.question.trim()) {
      this.problemShowTexSearchIds.add(prob.id);
    }
    if (this.plugin && this.plugin.texBankIndex) {
      this.plugin.texBankIndex.refresh(false).catch(() => {});
    }

    if (this.problemsPaneOpen && this.problemsPaneEl) {
      if (prevEditingId) {
        this.expandedProblemIds.delete(prevEditingId);
        this.rerenderProblemCardInPlace(prevEditingId, { preserveAnchor: false, ensureVisible: false });
      }
      const patched = this.rerenderProblemCardInPlace(prob.id, {
        preserveAnchor: true,
        focusRole,
        ensureVisible: true
      });
      if (patched) {
        this.pendingProblemFocusRole = null;
        return;
      }
    }
    this.renderAll();
  }

  async finishEditingProblem({ staySelected = true, rerender = true } = {}) {
    if (!this.editingProblemId) return;
    const probId = this.editingProblemId;
    const prob = (this.doc.problems || []).find((p) => p.id === probId);
    if (prob && prob._isBlankDraft) delete prob._isBlankDraft;
    if (this._recentBlankProblemCreation && this._recentBlankProblemCreation.problemId === probId) {
      this._recentBlankProblemCreation = null;
    }
    const wasUniverseDraft = Boolean(prob && this.isUniverseView && prob._isNewDraft);
    this.editingProblemId = null;
    this.pendingProblemFocusRole = null;
    this.problemShowTexSearchIds.delete(probId);
    this.expandedProblemIds.delete(probId);
    if (this._problemEditorResizeObserver) {
      this._problemEditorResizeObserver.disconnect();
      this._problemEditorResizeObserver = null;
    }

    if (prob) {
      if (!Array.isArray(prob.tags)) prob.tags = [];

      if (wasUniverseDraft) {
        const targetPath = prob._universeTargetPath || this.getDefaultUniverseTargetLmmPath(this.problemsFilterNodeId);
        delete prob._isNewDraft;
        delete prob._universeTargetPath;
        this.doc.problems = (this.doc.problems || []).filter((p) => p.id !== prob.id);
        if ((prob.question && prob.question.trim()) || (prob.solution && prob.solution.trim())) {
          const res = await this.plugin.appendProblemToTargetMindmap(targetPath, prob);
          if (res && res.duplicate) {
            new Notice(`Skipped: ${prob.sourceId} already exists in target mindmap.`);
          } else if (res && res.added) {
            new Notice(`Added "${prob.name}"`);
          }
        }
      } else {
        await this.persistChanges(true);
      }
    }

    if (staySelected && prob && (this.doc.problems || []).some((p) => p.id === prob.id)) {
      this.selectedProblemId = prob.id;
      this.focusedProblemId = prob.id;
    } else {
      const vis = this.getVisibleProblemsList();
      this.selectedProblemId = vis.length > 0 ? vis[0].id : null;
      this.focusedProblemId = this.selectedProblemId;
    }
    this.problemsListKeyboardActive = true;

    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    if (rerender) {
      if (wasUniverseDraft) {
        this.renderAll();
      } else {
        this.refreshNodeUnreviewedBadgesInPlace();
        if (this.problemLinkageActive) {
          const visIds = this.computeVisibleNodeSet();
          this.renderNodes(visIds);
          this.computeTransientPushOffsets(visIds);
          this.renderSubgroups(visIds);
          this.renderSolidArrows(visIds);
        }
        const stillVisible = this.getVisibleProblemsList().some((p) => p.id === probId);
        if (!stillVisible || !this.rerenderProblemCardInPlace(probId, { preserveAnchor: true, ensureVisible: true })) {
          this.renderProblemsPane();
        }
      }
      if (this.problemsFilterNodeId) {
        this.pulseNodeProblemBadge(this.problemsFilterNodeId);
      }
    }
  }

  async jumpToNextProblemEdit() {
    if (!this.editingProblemId) return;
    const prevId = this.editingProblemId;
    const visBefore = this.getVisibleProblemsList();
    const curIdx = visBefore.findIndex((p) => p.id === prevId);
    await this.finishEditingProblem({ staySelected: true, rerender: false });
    const visAfter = this.getVisibleProblemsList();
    const nextProb = curIdx >= 0 && curIdx + 1 < visAfter.length ? visAfter[curIdx + 1] : null;
    if (nextProb) {
      this.rerenderProblemCardInPlace(prevId, { preserveAnchor: false, ensureVisible: false });
      this.enterProblemEditMode(nextProb.id, 'question');
    } else {
      if (!this.rerenderProblemCardInPlace(prevId, { preserveAnchor: true, ensureVisible: true })) {
        this.renderProblemsPane();
      }
      new Notice('Already at the last problem.');
    }
  }

  moveSelectedProblemInList(delta) {
    const vis = this.getVisibleProblemsList();
    if (vis.length === 0) return;
    let idx = vis.findIndex((p) => p.id === this.selectedProblemId);
    if (idx === -1) idx = delta > 0 ? -1 : vis.length;
    const nextIdx = Math.max(0, Math.min(vis.length - 1, idx + delta));
    const target = vis[nextIdx];
    this.selectedProblemId = target.id;
    this.focusedProblemId = target.id;
    if (this.problemsPaneEl) {
      this.problemsPaneEl.querySelectorAll('.lmm-accordion-card[data-problem-id]').forEach((cardEl) => {
        const isSel = cardEl.getAttribute('data-problem-id') === target.id;
        cardEl.classList.toggle('is-selected-problem', isSel);
        if (isSel && typeof cardEl.scrollIntoView === 'function') {
          cardEl.scrollIntoView({ block: 'nearest' });
        }
      });
    }
  }

  cycleProblemEditorField(activeEl) {
    if (!this.editingProblemId || !this.problemsPaneEl) return;
    const cardEl = this.problemsPaneEl.querySelector(
      `.lmm-accordion-card[data-problem-id="${CSS.escape(this.editingProblemId)}"]`
    );
    if (!cardEl) return;
    const order = ['search', 'question', 'solution', 'title', 'tag'];
    const els = order
      .map((role) => cardEl.querySelector(`[data-pe-role="${role}"]`))
      .filter(Boolean);
    if (els.length === 0) return;
    const curRole = activeEl && activeEl.getAttribute ? activeEl.getAttribute('data-pe-role') : null;
    const curIdx = els.findIndex((el) => el.getAttribute('data-pe-role') === curRole);
    const nextEl = els[(curIdx + 1) % els.length];
    if (nextEl) {
      nextEl.focus({ preventScroll: true });
      if (typeof nextEl.scrollIntoView === 'function') {
        nextEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  getCandidateTagsForProblem(prob) {
    const seen = new Set();
    const out = [];
    const collectNeighbors = (nodeId) => {
      this.getDirectNeighborTitles(nodeId).forEach((t) => {
        const low = t.toLowerCase();
        if (!seen.has(low)) {
          seen.add(low);
          out.push(t);
        }
      });
    };
    if (this.problemsFilterNodeId && this.doc.nodes && this.doc.nodes[this.problemsFilterNodeId]) {
      collectNeighbors(this.problemsFilterNodeId);
    } else if (this.selectedNodeIds && this.selectedNodeIds.size > 0) {
      const firstId = Array.from(this.selectedNodeIds)[0];
      if (firstId && this.doc.nodes && this.doc.nodes[firstId]) {
        const t = stripMarkup(this.doc.nodes[firstId].title).trim();
        if (t && !isDefaultPlaceholderTitle(t)) {
          seen.add(t.toLowerCase());
          out.push(t);
        }
        collectNeighbors(firstId);
      }
    }
    if (prob && Array.isArray(prob.tags)) {
      prob.tags.forEach((tagName) => {
        const low = String(tagName).trim().toLowerCase();
        const matchNode = Object.values(this.doc.nodes || {}).find(
          (n) => stripMarkup(n.title).trim().toLowerCase() === low
        );
        if (matchNode) collectNeighbors(matchNode.id);
      });
    }
    return out;
  }

  captureActiveTextareaSelection() {
    const activeEl = document.activeElement;
    if (
      !activeEl ||
      !this.rootEl ||
      !this.rootEl.contains(activeEl) ||
      activeEl.tagName.toLowerCase() !== 'textarea'
    ) {
      return false;
    }
    const start = activeEl.selectionStart;
    const end = activeEl.selectionEnd;
    if (typeof start !== 'number' || typeof end !== 'number' || end <= start) return false;
    const rawSelected = activeEl.value.slice(start, end);
    const trimmed = rawSelected.trim();
    if (!trimmed) return false;

    const ownerEl = activeEl.closest ? activeEl.closest('[data-lmm-owner-type]') : null;
    if (!ownerEl) return false;

    const leadingSpaces = rawSelected.length - rawSelected.trimStart().length;
    const selStart = start + leadingSpaces;
    const selEnd = selStart + trimmed.length;
    this.lastTextSelection = {
      text: trimmed,
      ownerType: ownerEl.getAttribute('data-lmm-owner-type'),
      ownerId: ownerEl.getAttribute('data-lmm-owner-id'),
      field: ownerEl.getAttribute('data-lmm-field') || 'text',
      selectionStart: selStart,
      selectionEnd: selEnd,
      isTextareaSelection: true,
      rect: activeEl.getBoundingClientRect()
    };
    return true;
  }

  setupTextSelectionListener() {
    this.registerDomEvent(document, 'mouseup', (ev) => {
      setTimeout(() => {
        if (this.captureActiveTextareaSelection()) return;
        if (ev.shiftKey) return;
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) {
          if (this.selectionPopoverEl && !this.selectionPopoverEl.contains(ev.target)) {
            this.selectionPopoverEl.style.display = 'none';
          }
          return;
        }
        const text = sel.toString().trim();
        if (!text) return;
        const anchorNode = sel.anchorNode;
        if (!anchorNode || !this.rootEl || !this.rootEl.contains(anchorNode)) return;

        const ownerEl = (anchorNode.nodeType === 1 ? anchorNode : anchorNode.parentElement).closest('[data-lmm-owner-type]');
        if (!ownerEl) return;

        const ownerType = ownerEl.getAttribute('data-lmm-owner-type');
        const ownerId = ownerEl.getAttribute('data-lmm-owner-id');
        const field = ownerEl.getAttribute('data-lmm-field') || 'text';
        const rect = sel.getRangeAt(0).getBoundingClientRect();

        this.lastTextSelection = { text, ownerType, ownerId, field, rect };

        if (this.mode === 'reading' && !this.isUniverseView) {
          this.showReadingSelectionBar(rect, this.lastTextSelection);
        }
      }, 20);
    });

    this.registerDomEvent(document, 'keyup', () => {
      this.captureActiveTextareaSelection();
    });
  }

  showReadingSelectionBar(rect, selInfo) {
    this.selectionPopoverEl.innerHTML = '';
    this.selectionPopoverEl.style.display = 'inline-flex';
    this.selectionPopoverEl.style.left = `${Math.max(12, rect.left)}px`;
    this.selectionPopoverEl.style.top = `${Math.max(12, rect.top - 40)}px`;

    const hlBtn = this.createIconBtn(ICONS.highlight, 'Highlight Text', () => {
      this.applyHighlightToSelection(selInfo);
      this.selectionPopoverEl.style.display = 'none';
      window.getSelection().removeAllRanges();
    });
    hlBtn.style.color = '#fde047';

    const popBtn = this.createIconBtn(ICONS.popup, 'Add Popup Box Anchor', () => {
      this.selectionPopoverEl.style.display = 'none';
      window.getSelection().removeAllRanges();
      this.promptReadingModePopupScope(selInfo);
    });
    popBtn.style.color = '#ffffff';

    this.selectionPopoverEl.append(hlBtn, popBtn);
  }

  /**
   * Master Render
   */
  getEffectiveNodeY(node) {
    if (!node) return 0;
    return node.y + ((this.transientNodeOffsets && this.transientNodeOffsets[node.id]) || 0);
  }

  getTransientCorridorShiftForEdge(anchorNodeId, baseY) {
    if (!this._transientNodeRegionRoot || !this._transientRegionShifts) return 0;
    const regRoot = this._transientNodeRegionRoot.get(anchorNodeId);
    if (!regRoot) return 0;
    let total = (this._transientRegionUniformOffset && this._transientRegionUniformOffset.get(regRoot)) || 0;
    const shifts = this._transientRegionShifts.get(regRoot);
    if (shifts) {
      for (let i = 0; i < shifts.length; i++) {
        if (baseY >= shifts[i].cutY) total += shifts[i].delta;
      }
    }
    return total;
  }

  computeTransientPushOffsets(visibleNodeIds) {
    const offsets = {};
    this._transientNodeRegionRoot = new Map();
    this._transientRegionShifts = new Map();
    this._transientRegionUniformOffset = new Map();
    if (!this.nodesLayerEl) {
      this.transientNodeOffsets = offsets;
      return;
    }

    const visList = [];
    const visSet = new Set();
    visibleNodeIds.forEach((id) => {
      const node = this.doc.nodes[id];
      if (!node) return;
      const { w, h } = this.getNodeBoxDimensions(node);
      visSet.add(id);
      visList.push({ node, id, w, h, x: node.x, baseY: node.y });
      offsets[id] = 0;
    });

    if (visList.length === 0) {
      this.transientNodeOffsets = offsets;
      return;
    }

    // Partition visible nodes into Macro-Regions (edges + subgroups) so P4 row-band shifts preserve cross-column alignment
    const parentUF = {};
    visList.forEach((it) => {
      parentUF[it.id] = it.id;
    });
    const findUF = (id) => {
      let cur = id;
      while (parentUF[cur] !== cur) {
        parentUF[cur] = parentUF[parentUF[cur]];
        cur = parentUF[cur];
      }
      return cur;
    };
    const unionUF = (a, b) => {
      if (!parentUF[a] || !parentUF[b]) return;
      const ra = findUF(a);
      const rb = findUF(b);
      if (ra !== rb) parentUF[rb] = ra;
    };
    (this.doc.edges || []).forEach((e) => {
      if (visSet.has(e.fromNodeId) && visSet.has(e.toNodeId)) unionUF(e.fromNodeId, e.toNodeId);
    });
    (this.doc.subgroups || []).forEach((sg) => {
      const valid = (sg.nodeIds || []).filter((id) => visSet.has(id));
      for (let i = 1; i < valid.length; i++) unionUF(valid[0], valid[i]);
    });

    const regionItemsMap = new Map();
    visList.forEach((it) => {
      const r = findUF(it.id);
      this._transientNodeRegionRoot.set(it.id, r);
      if (!regionItemsMap.has(r)) regionItemsMap.set(r, []);
      regionItemsMap.get(r).push(it);
    });

    const minGap = 22;

    // Pass 1 (P4): Macro-Region Row-Band Insertion
    // When an expanded card collides with a lower card C in its column, shift ALL cards in that macro-region
    // at or below C.baseY downward together as an intact horizontal band so cross-column edges stay undistorted!
    regionItemsMap.forEach((regItems, regRoot) => {
      regItems.sort((a, b) => a.baseY - b.baseY || a.x - b.x);
      const shifts = [];
      this._transientRegionShifts.set(regRoot, shifts);
      this._transientRegionUniformOffset.set(regRoot, 0);

      for (let i = 0; i < regItems.length; i++) {
        const A = regItems[i];
        const aTop = A.baseY + offsets[A.id];
        const aBottom = aTop + A.h;
        const aLeft = A.x;
        const aRight = A.x + A.w;

        for (let j = i + 1; j < regItems.length; j++) {
          const B = regItems[j];
          const horizOverlap = Math.min(aRight, B.x + B.w) - Math.max(aLeft, B.x);
          if (horizOverlap <= -18) continue;
          const bTop = B.baseY + offsets[B.id];
          if (aBottom + minGap > bTop) {
            const delta = Math.round(aBottom + minGap - bTop);
            const cutY = B.baseY - 6;
            for (let m = 0; m < regItems.length; m++) {
              const M = regItems[m];
              if (M.id === A.id) continue;
              if (M.baseY >= cutY && (M.baseY > A.baseY || m >= j)) {
                offsets[M.id] += delta;
              }
            }
            shifts.push({ cutY, delta });
          }
        }
      }
    });

    // Pass 2: Cross-Region Shelf Clearance (uniformly shift lower macro-regions if an upper region expands into them)
    const regionsList = Array.from(regionItemsMap.entries()).map(([root, items]) => ({
      root,
      items,
      minBaseY: items.length > 0 ? items[0].baseY : 0
    }));
    regionsList.sort((a, b) => a.minBaseY - b.minBaseY);

    for (let r1 = 0; r1 < regionsList.length; r1++) {
      const regA = regionsList[r1];
      for (let r2 = r1 + 1; r2 < regionsList.length; r2++) {
        const regB = regionsList[r2];
        let uniformDelta = 0;
        let canUniformShift = true;
        for (const A of regA.items) {
          const aBottom = A.baseY + offsets[A.id] + A.h;
          for (const B of regB.items) {
            const horizOverlap = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x);
            if (horizOverlap <= -18) continue;
            const bTop = B.baseY + offsets[B.id];
            if (aBottom + minGap > bTop && B.baseY >= A.baseY) {
              const need = Math.round(aBottom + minGap - bTop);
              if (regB.minBaseY < A.baseY - 6) {
                canUniformShift = false;
              } else if (need > uniformDelta) {
                uniformDelta = need;
              }
            }
          }
        }
        if (canUniformShift && uniformDelta > 0) {
          regB.items.forEach((B) => {
            offsets[B.id] += uniformDelta;
          });
          this._transientRegionUniformOffset.set(
            regB.root,
            (this._transientRegionUniformOffset.get(regB.root) || 0) + uniformDelta
          );
        }
      }
    }

    // Pass 3: Final cross-region safety pass (handles manually interleaved floating cards; guarantees 0 overlaps)
    visList.sort((a, b) => (a.baseY + offsets[a.id]) - (b.baseY + offsets[b.id]) || a.x - b.x);
    for (let i = 0; i < visList.length; i++) {
      const A = visList[i];
      const aBottom = A.baseY + offsets[A.id] + A.h;
      const aLeft = A.x;
      const aRight = A.x + A.w;
      for (let j = i + 1; j < visList.length; j++) {
        const B = visList[j];
        const horizOverlap = Math.min(aRight, B.x + B.w) - Math.max(aLeft, B.x);
        if (horizOverlap <= -18) continue;
        const bTop = B.baseY + offsets[B.id];
        if (aBottom + minGap > bTop) {
          offsets[B.id] += Math.round(aBottom + minGap - bTop);
        }
      }
    }

    this.transientNodeOffsets = offsets;
    visibleNodeIds.forEach((id) => {
      const node = this.doc.nodes[id];
      const domEl = (this.nodeDomMap && this.nodeDomMap.get(id)) || this.nodesLayerEl.querySelector(`[data-node-id="${id}"]`);
      if (node && domEl) {
        domEl.style.top = `${node.y + (offsets[id] || 0)}px`;
      }
    });
  }

  refreshNodeDimensionsCache(visibleNodeIds) {
    if (!this.nodeDimCache) this.nodeDimCache = new Map();
    this.nodeDimCache.clear();
    this._lastSyncedTitleComp = typeof this._currentTitleComp === 'number' ? this._currentTitleComp : 1;
    if (!this.nodesLayerEl) return;
    const ids = visibleNodeIds || Object.keys(this.doc.nodes || {});
    ids.forEach((id) => {
      const domEl = (this.nodeDomMap && this.nodeDomMap.get(id)) || this.nodesLayerEl.querySelector(`[data-node-id="${id}"]`);
      if (domEl && domEl.offsetWidth > 0 && domEl.offsetHeight > 0) {
        this.nodeDimCache.set(id, { w: domEl.offsetWidth, h: domEl.offsetHeight });
      }
    });
  }

  syncTransientGeometryNow(onComplete = null, opts = {}) {
    if (!this._geometrySyncCallbacks) this._geometrySyncCallbacks = [];
    if (typeof onComplete === 'function') {
      const tag = (opts && opts.tag) || null;
      if (tag) {
        this._geometrySyncCallbacks = this._geometrySyncCallbacks.filter((entry) => entry.tag !== tag);
      }
      this._geometrySyncCallbacks.push({ fn: onComplete, tag });
    }
    if (this._pendingGeometrySyncFrame) return;
    this._pendingGeometrySyncFrame = requestAnimationFrame(() => {
      this._pendingGeometrySyncFrame = null;
      if (!this.rootEl || !this.rootEl.isConnected) {
        this._geometrySyncCallbacks = [];
        return;
      }
      const vis = this.computeVisibleNodeSet();
      this.refreshNodeDimensionsCache(vis);
      this.computeTransientPushOffsets(vis);
      this.renderSubgroups(vis);
      this.renderSolidArrows(vis);
      const cbs = (this._geometrySyncCallbacks || []).splice(0);
      cbs.forEach((entry) => {
        try {
          entry.fn();
        } catch (e) {}
      });
    });
  }

  renderAll() {
    this.updateStageTransform();
    const visibleNodeIds = this.computeVisibleNodeSet();

    this.renderToolbar();
    this.updateFullscreenAndSplitLayoutVisibility();
    this.renderSubgroupFilterPanel();
    // Render nodes FIRST so their exact DOM dimensions (including open drawers) are available for Subgroups & Arrows
    this.renderNodes(visibleNodeIds);
    this.computeTransientPushOffsets(visibleNodeIds);
    this.renderSubgroups(visibleNodeIds);
    this.renderSolidArrows(visibleNodeIds);
    this.renderWikiSidebar();
    this.renderProblemsPane();
    this.renderSecondaryCascadeProblemPane();

    // Re-sync dynamic push, subgroup contours & arrows on next frame after textarea auto-height adjustment completes
    this.syncTransientGeometryNow();
  }

  updateFullscreenAndSplitLayoutVisibility() {
    const wikiFull = this.wikiSidebarOpen && this.wikiLayoutMode === 'fullscreen';
    const probFull = this.problemsPaneOpen && this.problemsLayoutMode === 'fullscreen';

    if (wikiFull) {
      this.viewportEl.style.display = 'none';
      this.problemsPaneEl.style.display = 'none';
      this.secondaryProblemPaneEl.style.display = 'none';
    } else if (probFull) {
      this.viewportEl.style.display = 'none';
      this.wikiSidebarEl.style.display = 'none';
    } else {
      this.viewportEl.style.display = 'block';
    }
  }

  createIconBtn(svgMarkup, tooltipText, onClick, extraClass = '') {
    const btn = document.createElement('button');
    btn.className = ('lmm-icon-btn ' + extraClass).trim();
    btn.innerHTML = svgMarkup;
    btn.setAttribute('data-tooltip', tooltipText);
    btn.title = tooltipText;
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onClick(ev);
    });
    return btn;
  }

  getPrimarySelectedNodeId() {
    const first = this.selectedNodeIds ? Array.from(this.selectedNodeIds)[0] : null;
    if (first && this.doc && this.doc.nodes && this.doc.nodes[first]) return first;
    return this.doc ? this.doc.rootId : null;
  }

  /**
   * 1. Render Minimalist Icon-Only Pure English Top Toolbar (Requirement 2)
   */
  renderToolbar() {
    this.toolbarEl.innerHTML = '';

    const leftBar = document.createElement('div');
    leftBar.className = 'lmm-toolbar-left';

    // Map Badge
    const badge = document.createElement('span');
    badge.className =
      'lmm-map-badge' +
      (this.isUniverseView ? ' is-universe' : '') +
      (this.isUniverseView && this.universeSafeEditMode ? ' is-safe-edit' : '');
    badge.textContent = this.isUniverseView
      ? this.universeSafeEditMode
        ? 'UNIVERSE • SAFE EDIT'
        : 'UNIVERSE'
      : this.doc.mapName || 'Mindmap';
    leftBar.appendChild(badge);

    // If Spanned Mindmap Mode (Triple-click) is active, show compact English exit pill
    if (this.spannedNodeId && this.doc.nodes[this.spannedNodeId]) {
      const spanPill = document.createElement('span');
      spanPill.className = 'lmm-span-badge';
      spanPill.textContent = `Span: ${stripMarkup(this.doc.nodes[this.spannedNodeId].title)} ×`;
      spanPill.title = 'Exit Spanned Mindmap View (or Triple-Click Block Again)';
      spanPill.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.spannedNodeId = null;
        this.renderAll();
      });
      leftBar.appendChild(spanPill);
    }

    // Group 1: Edit / Reading Mode (or Minimalist Icon-Only Safe Edit Controls in Universe)
    const gMode = document.createElement('div');
    gMode.className = 'lmm-toolbar-group';

    if (this.isUniverseView) {
      if (this.universeSafeEditMode) {
        gMode.append(
          this.createIconBtn(
            ICONS.check,
            'Commit & Sync Safe Edits to All Mindmaps',
            () => this.promptExitUniverseSafeEditModal(),
            'is-safe-commit'
          ),
          this.createIconBtn(
            ICONS.close,
            'Discard Safe Edits & Return to Normal Mode',
            () => this.discardUniverseSafeEditMode(),
            'is-safe-discard'
          )
        );
      } else {
        gMode.appendChild(
          this.createIconBtn(
            ICONS.safeShield,
            'Enter Universe Safe Edit Mode (Staged Sandbox)',
            () => this.promptEnterUniverseSafeEditModal(),
            'is-reading'
          )
        );
      }
    } else {
      gMode.appendChild(
        this.createIconBtn(
          this.mode === 'edit' ? ICONS.editMode : ICONS.readMode,
          this.mode === 'edit' ? 'Switch to Reading Mode' : 'Switch to Edit Mode',
          () => {
            this.mode = this.mode === 'edit' ? 'reading' : 'edit';
            this.connectArrowType = null;
            this.connectSourceNodeId = null;
            this.editingNodeTitleId = null;
            this.activeEditingSection = null;
            this.hidePopovers();
            this.renderAll();
          },
          this.mode === 'reading' ? 'is-reading' : 'is-active'
        )
      );
    }
    leftBar.appendChild(gMode);

    // Group 2: Node Creation & Editing Icons
    if (this.canEditDirectly()) {
      const gNodes = document.createElement('div');
      gNodes.className = 'lmm-toolbar-group';

      if (!this.isUniverseView) {
        gNodes.append(
          this.createIconBtn(ICONS.addChild, 'Add Child Block (Shift+→)', () => this.addChildNode(this.getPrimarySelectedNodeId())),
          this.createIconBtn(ICONS.addSibling, 'Add Sibling Block (Shift+↑)', () => this.addSiblingNode(this.getPrimarySelectedNodeId())),
          this.createIconBtn(ICONS.addFloat, 'Add Floating Block (Cmd/Ctrl+N)', () => this.addFloatingNodeAtViewportCenter())
        );
      }

      gNodes.appendChild(
        this.createIconBtn(ICONS.trash, 'Delete Selected Block / Arrow (Del)', () => {
          if (this.selectedEdgeId && !this.isUniverseView) this.deleteEdge(this.selectedEdgeId);
          else this.deleteSelectedNodes();
        })
      );

      // Requirement 3.4: Subgroups and Arrows can only be created/modified in Independent Mindmaps, NEVER in Universe
      if (!this.isUniverseView) {
        const uniBtn = this.createIconBtn(
          ICONS.arrowUni,
          this.connectArrowType === 'uni'
            ? 'Cancel One-Way Arrow Mode'
            : 'Connect One-Way Solid Arrow (→): Click Cause then Effect',
          () => this.toggleConnectArrowMode('uni'),
          this.connectArrowType === 'uni' ? 'is-active' : ''
        );
        const biBtn = this.createIconBtn(
          ICONS.arrowBi,
          this.connectArrowType === 'bi'
            ? 'Cancel Two-Way Arrow Mode'
            : 'Connect Two-Way Solid Arrow (↔): Click Block A then Block B',
          () => this.toggleConnectArrowMode('bi'),
          this.connectArrowType === 'bi' ? 'is-active' : ''
        );
        const sgBtn = this.createIconBtn(
          ICONS.subgroup,
          'Assign Selected Blocks to Subgroup (Shift+Click to Multi-Select)',
          () => this.openSubgroupModal(Array.from(this.selectedNodeIds))
        );
        gNodes.append(uniBtn, biBtn, sgBtn);
      }

      const popBtn = this.createIconBtn(
        ICONS.popup,
        'Add Popup Box Anchor to Selected Text',
        () => this.handleToolbarCreatePopup()
      );
      popBtn.setAttribute('data-lmm-keep-popup', '1');
      popBtn.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        this.captureActiveTextareaSelection();
      });
      gNodes.appendChild(popBtn);
      leftBar.appendChild(gNodes);

      // Group 3: Layout, Collapse/Expand All & Undo/Redo
      const anyDrawerOpen = Object.values(this.doc.nodes || {}).some((n) => Boolean(n.drawerOpen));
      const gHist = document.createElement('div');
      gHist.className = 'lmm-toolbar-group';
      gHist.append(
        this.createIconBtn(
          anyDrawerOpen ? ICONS.collapseAll : ICONS.expandAll,
          anyDrawerOpen
            ? 'Collapse All Details (Compact Overview)'
            : 'Expand All Details',
          () => this.toggleAllDrawers()
        ),
        this.createIconBtn(ICONS.autoLayout, 'Smart Logical & Subgroup Auto-Layout', () => this.applyAutoLayout()),
        this.createIconBtn(ICONS.undo, 'Undo (Cmd/Ctrl+Z)', () => this.undo()),
        this.createIconBtn(ICONS.redo, 'Redo (Cmd/Ctrl+Shift+Z)', () => this.redo())
      );
      leftBar.appendChild(gHist);
    } else {
      // Allow Collapse/Expand All & Auto-Layout even in Reading Mode / Universe Normal Mode
      const anyDrawerOpen = Object.values(this.doc.nodes || {}).some((n) => Boolean(n.drawerOpen));
      const gLayout = document.createElement('div');
      gLayout.className = 'lmm-toolbar-group';
      gLayout.append(
        this.createIconBtn(
          anyDrawerOpen ? ICONS.collapseAll : ICONS.expandAll,
          anyDrawerOpen
            ? 'Collapse All Details (Compact Overview)'
            : 'Expand All Details',
          () => this.toggleAllDrawers()
        ),
        this.createIconBtn(ICONS.autoLayout, 'Smart Logical & Subgroup Auto-Layout', () => this.applyAutoLayout())
      );
      leftBar.appendChild(gLayout);
    }

    // Right Toolbar: Subgroup Reading Mode (Req 3.1), Target Reading Mode, Problem Linkage, Fit View, Wiki Sidebar, Problems Panel, Universe
    const rightBar = document.createElement('div');
    rightBar.className = 'lmm-toolbar-right';

    const sgModeBtn = this.createIconBtn(
      ICONS.subgroupFilter,
      this.subgroupReadingModeActive
        ? 'Exit Subgroup Reading Mode'
        : 'Subgroup Reading Mode (Filter Blocks & Arrows by Subgroup Legend)',
      () => {
        this.subgroupReadingModeActive = !this.subgroupReadingModeActive;
        if (this.subgroupReadingModeActive) {
          this.checkedSubgroupIds = new Set((this.doc.subgroups || []).map((g) => g.id));
          this.subgroupSelectAll = true;
        }
        this.renderAll();
      },
      this.subgroupReadingModeActive ? 'is-target' : ''
    );

    const targetBtn = this.createIconBtn(
      ICONS.targetMode,
      this.targetReadingModeActive
        ? 'Exit Target Reading Mode'
        : 'Target Reading Mode (Recursive Causes & Sufficiently-Proven Conclusions)',
      () => {
        if (this.targetReadingModeActive) {
          this.targetReadingModeActive = false;
          this.targetReadingNodeId = null;
        } else {
          this.targetReadingModeActive = true;
          this.targetReadingNodeId = this.getPrimarySelectedNodeId();
        }
        // Invariant: entering/exiting Target Reading Mode preserves all node coordinates (x, y) and viewport pan/zoom
        this.renderAll();
      },
      this.targetReadingModeActive ? 'is-target' : ''
    );

    const linkageBtn = this.createIconBtn(
      ICONS.problemLinkage,
      this.problemLinkageActive ? 'Disable Problem Linkage on Blocks & Anchors' : 'Enable Problem Linkage on Blocks & Anchors',
      () => {
        this.problemLinkageActive = !this.problemLinkageActive;
        this.renderAll();
      },
      this.problemLinkageActive ? 'is-active' : ''
    );

    const fitBtn = this.createIconBtn(ICONS.fitView, 'Fit Entire Mindmap to View', () => {
      this.fitCanvasToView();
    });

    const printBtn = this.createIconBtn(ICONS.print, 'Print / Export A4 Pages (Auto-Tile Large Maps)', () => {
      this.openPrintModal();
    });

    const shortcutsBtn = this.createIconBtn(ICONS.keyboard, 'Keyboard Shortcuts (?)', () => {
      this.toggleShortcutsModal();
    });

    const wikiBtn = this.createIconBtn(
      ICONS.wikiSidebar,
      'Toggle Anchor List Sidebar',
      () => {
        this.wikiSidebarOpen = !this.wikiSidebarOpen;
        if (!this.wikiSidebarOpen && this.wikiLayoutMode === 'fullscreen') {
          this.wikiLayoutMode = 'normal';
        }
        this.renderAll();
      },
      this.wikiSidebarOpen ? 'is-active' : ''
    );

    const probBtn = this.createIconBtn(
      ICONS.problemsPanel,
      'Toggle Problem Set Panel',
      () => {
        if (this.problemsPaneOpen) {
          this.closeProblemsPaneAndReturnToNode();
        } else {
          this.problemsFilterNodeId = null;
          this.problemsReturnContext = null;
          this.problemsPaneOpen = true;
          this.editingProblemId = null;
          this.problemsListKeyboardActive = true;
          if (this.isUniverseView) {
            this.problemTargetLmmPath = this.getDefaultUniverseTargetLmmPath(null);
          }
          const vis = this.getVisibleProblemsList();
          this.selectedProblemId = vis.length > 0 ? vis[0].id : null;
          this.focusedProblemId = this.selectedProblemId;
          this.renderAll();
        }
      },
      this.problemsPaneOpen ? 'is-active' : ''
    );

    const universeBtn = this.createIconBtn(
      ICONS.universe,
      this.isUniverseView ? 'Return to Independent Mindmap' : 'Open Mindmap Universe (Mother Space)',
      async () => {
        if (this.isUniverseView) {
          if (this.universeSafeEditMode) {
            this.promptExitUniverseSafeEditModal();
            return;
          }
          if (this.file) {
            this.isUniverseView = false;
            this.setViewData(await this.app.vault.read(this.file), false);
          } else {
            const files = this.app.vault.getFiles().filter((f) => f.extension === EXTENSION_LMM);
            if (files.length > 0) {
              await this.leaf.openFile(files[0]);
            } else {
              const fb = await this.plugin.getFallbackDocument();
              this.loadDocumentObject(fb, false);
            }
          }
        } else {
          await this.flushPendingEditsDurable();
          await this.plugin.reconcileUniverseWithVault();
          this.openAsUniverseView();
        }
      },
      this.isUniverseView ? 'is-target' : ''
    );

    rightBar.append(sgModeBtn, targetBtn, linkageBtn, fitBtn, printBtn, shortcutsBtn, wikiBtn, probBtn, universeBtn);
    this.toolbarEl.append(leftBar, rightBar);
  }

  closeShortcutsModal() {
    if (this._shortcutsKeyHandler) {
      window.removeEventListener('keydown', this._shortcutsKeyHandler, true);
      this._shortcutsKeyHandler = null;
    }
    document.querySelectorAll('.lmm-shortcuts-backdrop').forEach((el) => el.remove());
  }

  toggleShortcutsModal() {
    if (document.querySelector('.lmm-shortcuts-backdrop')) {
      this.closeShortcutsModal();
      return;
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'lmm-modal-backdrop lmm-shortcuts-backdrop';

    const card = document.createElement('div');
    card.className = 'lmm-modal-card lmm-shortcuts-modal-card';
    card.addEventListener('click', (ev) => ev.stopPropagation());

    const header = document.createElement('div');
    header.className = 'lmm-shortcuts-header';
    const title = document.createElement('div');
    title.className = 'lmm-modal-title';
    title.style.marginBottom = '0';
    title.textContent = 'Keyboard Shortcuts';

    const closeBtn = this.createIconBtn(ICONS.close, 'Close (Esc)', () => {
      this.closeShortcutsModal();
    });
    closeBtn.style.width = '24px';
    closeBtn.style.height = '24px';
    header.append(title, closeBtn);
    card.appendChild(header);

    const groups = [
      {
        title: 'Canvas & Blocks',
        items: [
          [['⌘', 'N'], 'New floating block on canvas'],
          [['Shift', '→'], 'Add child block (works while editing title/drawer)'],
          [['Shift', '←'], 'Add parent block (works while editing title/drawer)'],
          [['Shift', '↑'], 'Add sibling block (works while editing title/drawer)'],
          [['↑', '↓', '←', '→'], 'Navigate blocks (edge-first; auto-peeks collapsed blocks)'],
          [['Del / ⌫'], 'Delete selected block(s) or arrow'],
          [['⌘', 'Z'], 'Undo'],
          [['⌘', 'Shift', 'Z'], 'Redo'],
          [['Shift', 'Click'], 'Multi-select blocks (holding Shift hides hover icons)']
        ]
      },
      {
        title: 'Block Text & Drawer Flow',
        items: [
          [['Shift', 'T'], 'Edit selected block title (or double-click header)'],
          [['Shift', 'Enter'], 'Focus Global Definition / cycle next drawer section'],
          [['Enter'], 'Commit title edit (when autocomplete is closed)'],
          [['Esc'], 'Cancel edit, exit drawer field, or close overlays']
        ]
      },
      {
        title: 'Problems Panel (List & Edit)',
        items: [
          [['⌘', 'Shift', 'P'], 'Open node-filtered Problems panel / Close & return to node'],
          [['↑', '↓'], 'Select problem in list (browse mode)'],
          [['Space'], 'Show / hide solution for selected problem (browse mode)'],
          [['Enter'], 'Edit selected problem (browse) / Fill lookup match or add tag'],
          [['Shift', 'Enter'], 'Insert problem below (browse) / Next editor field (edit)'],
          [['⌘', '↓'], 'New problem at bottom of Problems panel (whenever panel is open)'],
          [['⌘', 'Z'], 'Cancel untouched blank new problem & return to previous state'],
          [['⌘', 'Enter'], 'Save & return to list (edit) / Run batch import'],
          [['⌘', 'Shift', 'Enter'], 'Save & edit next problem (does not create new)'],
          [['⌘', 'Shift', 'E'], 'Toggle red flag on focused problem or block (in-place)'],
          [['Tab'], '2-space indent (textareas) / Accept bank or tag match']
        ]
      },
      {
        title: 'Autocomplete & Help',
        items: [
          [['↑ / ↓'], 'Navigate autocomplete suggestions'],
          [['← / →'], 'Switch Title Blocks / Popup Anchors columns'],
          [['Tab'], 'Accept highlighted autocomplete suggestion'],
          [['?'], 'Toggle this shortcuts cheat-sheet']
        ]
      }
    ];

    const grid = document.createElement('div');
    grid.className = 'lmm-shortcuts-grid';

    groups.forEach((grp) => {
      const grpEl = document.createElement('div');
      grpEl.className = 'lmm-shortcuts-group';

      const grpTitle = document.createElement('div');
      grpTitle.className = 'lmm-shortcuts-group-title';
      grpTitle.textContent = grp.title;
      grpEl.appendChild(grpTitle);

      grp.items.forEach(([keys, desc]) => {
        const row = document.createElement('div');
        row.className = 'lmm-shortcuts-row';

        const keysEl = document.createElement('div');
        keysEl.className = 'lmm-shortcuts-keys';
        keys.forEach((k, idx) => {
          if (idx > 0) {
            const plus = document.createElement('span');
            plus.className = 'lmm-shortcuts-plus';
            plus.textContent = '+';
            keysEl.appendChild(plus);
          }
          const kbd = document.createElement('kbd');
          kbd.className = 'lmm-kbd';
          kbd.textContent = k;
          keysEl.appendChild(kbd);
        });

        const descEl = document.createElement('div');
        descEl.className = 'lmm-shortcuts-desc';
        descEl.textContent = desc;

        row.append(keysEl, descEl);
        grpEl.appendChild(row);
      });

      grid.appendChild(grpEl);
    });

    const footer = document.createElement('div');
    footer.className = 'lmm-shortcuts-footer';
    footer.textContent =
      'Tip: ⌘ maps to Ctrl on Windows/Linux. In Mindmap Universe, toggling red flags (⌘+Shift+E) requires Safe Edit Mode.';

    card.append(grid, footer);
    backdrop.appendChild(card);

    this._shortcutsKeyHandler = (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        this.closeShortcutsModal();
      }
    };
    window.addEventListener('keydown', this._shortcutsKeyHandler, true);
    backdrop.addEventListener('click', () => this.closeShortcutsModal());
    document.body.appendChild(backdrop);
  }

  toggleConnectArrowMode(arrowType) {
    if (this.connectArrowType === arrowType) {
      this.connectArrowType = null;
      this.connectSourceNodeId = null;
    } else {
      this.connectArrowType = arrowType;
      this.connectSourceNodeId = null;
    }
    this.viewportEl.classList.toggle('is-connecting-mode', Boolean(this.connectArrowType));
    this.renderAll();
  }

  /**
   * 2. Compute Visible Nodes:
   * - Subgroup Reading Mode (`this.subgroupReadingModeActive`, Requirement 3.1):
   *   Shows ONLY Title Blocks belonging to at least one checked subgroup in the Legend (and arrows between them).
   * - Spanned Mindmap Mode (`this.spannedNodeId`, Requirement 3.7):
   *   Shows the triple-clicked Title Block and the entire sub-mindmap generated/spanned downstream from it.
   * - Target Reading Mode (`this.targetReadingModeActive`):
   *   Shows recursive causes and sufficiently-proven conclusions.
   */
  computeVisibleNodeSet() {
    const allIds = Object.keys(this.doc.nodes);

    // 1. Subgroup Reading Mode Filter (Requirement 3.1)
    let visibleBySubgroup = new Set(allIds);
    if (this.subgroupReadingModeActive) {
      visibleBySubgroup = new Set();
      (this.doc.subgroups || []).forEach((sg) => {
        if (this.checkedSubgroupIds.has(sg.id)) {
          (sg.nodeIds || []).forEach((nid) => {
            if (this.doc.nodes[nid]) visibleBySubgroup.add(nid);
          });
        }
      });
    }

    // 2. Triple-Click Spanned Mindmap Filter (Requirement 3.7)
    let visibleBySpan = new Set(allIds);
    if (this.spannedNodeId && this.doc.nodes[this.spannedNodeId]) {
      const rootId = this.spannedNodeId;
      const edges = this.doc.edges || [];
      const spanned = new Set([rootId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const e of edges) {
          if (e.type === 'uni' && spanned.has(e.fromNodeId) && !spanned.has(e.toNodeId)) {
            spanned.add(e.toNodeId);
            changed = true;
          } else if (e.type === 'bi') {
            if (spanned.has(e.fromNodeId) && !spanned.has(e.toNodeId)) {
              spanned.add(e.toNodeId);
              changed = true;
            } else if (spanned.has(e.toNodeId) && !spanned.has(e.fromNodeId)) {
              spanned.add(e.fromNodeId);
              changed = true;
            }
          }
        }
      }
      visibleBySpan = spanned;
    }

    // 3. Target Reading Mode Filter
    let visibleByTarget = new Set(allIds);
    if (this.targetReadingModeActive && this.targetReadingNodeId && this.doc.nodes[this.targetReadingNodeId]) {
      const targetId = this.targetReadingNodeId;
      const edges = this.doc.edges || [];

      const causesOf = (nid) => {
        const res = [];
        for (const e of edges) {
          if (e.type === 'uni' && e.toNodeId === nid) res.push(e.fromNodeId);
          else if (e.type === 'bi' && (e.toNodeId === nid || e.fromNodeId === nid)) {
            res.push(e.toNodeId === nid ? e.fromNodeId : e.toNodeId);
          }
        }
        return res;
      };
      const effectsOf = (nid) => {
        const res = [];
        for (const e of edges) {
          if (e.type === 'uni' && e.fromNodeId === nid) res.push(e.toNodeId);
          else if (e.type === 'bi' && (e.fromNodeId === nid || e.toNodeId === nid)) {
            res.push(e.fromNodeId === nid ? e.toNodeId : e.fromNodeId);
          }
        }
        return res;
      };

      const included = new Set([targetId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const nid of Array.from(included)) {
          for (const cId of causesOf(nid)) {
            if (!included.has(cId)) {
              included.add(cId);
              changed = true;
            }
          }
        }
      }

      const level1 = effectsOf(targetId);
      level1.forEach((id) => included.add(id));

      let frontier = new Set(level1);
      while (frontier.size > 0) {
        const next = new Set();
        for (const u of frontier) {
          for (const cand of effectsOf(u)) {
            if (included.has(cand)) continue;
            const reqCauses = causesOf(cand);
            if (reqCauses.length > 0 && reqCauses.every((cid) => included.has(cid))) {
              next.add(cand);
            }
          }
        }
        next.forEach((id) => included.add(id));
        frontier = next;
      }

      visibleByTarget = included;
    }

    const finalSet = new Set();
    allIds.forEach((id) => {
      if (visibleBySubgroup.has(id) && visibleBySpan.has(id) && visibleByTarget.has(id)) {
        finalSet.add(id);
      }
    });
    return finalSet;
  }

  /**
   * 3. Render Subgroup Reading Mode Legend Panel (Requirement 3.1)
   */
  renderSubgroupFilterPanel() {
    if (!this.subgroupReadingModeActive) {
      this.subgroupPanelEl.classList.add('lmm-completely-hidden');
      return;
    }
    this.subgroupPanelEl.classList.remove('lmm-completely-hidden');
    this.subgroupPanelEl.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'lmm-subgroup-filter-header';
    const titleSpan = document.createElement('span');
    titleSpan.textContent = `Subgroup Legend (${(this.doc.subgroups || []).length})`;
    const closeBtn = this.createIconBtn(ICONS.close, 'Exit Subgroup Reading Mode', () => {
      this.subgroupReadingModeActive = false;
      this.renderAll();
    });
    closeBtn.style.width = '20px';
    closeBtn.style.height = '20px';
    header.append(titleSpan, closeBtn);
    this.subgroupPanelEl.appendChild(header);

    const subgroups = this.doc.subgroups || [];
    if (subgroups.length === 0) {
      const empty = document.createElement('div');
      empty.style.fontSize = '11.5px';
      empty.style.color = '#64748b';
      empty.textContent = 'No subgroups defined in this mindmap.';
      this.subgroupPanelEl.appendChild(empty);
      return;
    }

    const selectAllRow = document.createElement('label');
    selectAllRow.className = 'lmm-subgroup-checkbox-row is-select-all';
    const allCb = document.createElement('input');
    allCb.type = 'checkbox';
    allCb.checked = this.subgroupSelectAll && this.checkedSubgroupIds.size === subgroups.length;
    allCb.addEventListener('change', (ev) => {
      this.subgroupSelectAll = ev.target.checked;
      if (this.subgroupSelectAll) {
        this.checkedSubgroupIds = new Set(subgroups.map((g) => g.id));
      } else {
        this.checkedSubgroupIds.clear();
      }
      this.renderAll();
    });
    const allLabel = document.createElement('span');
    allLabel.textContent = 'Select All Subgroups';
    selectAllRow.append(allCb, allLabel);
    this.subgroupPanelEl.appendChild(selectAllRow);

    subgroups.forEach((sg, idx) => {
      const color = sg.color || pickSubgroupColor(idx);
      const row = document.createElement('label');
      row.className = 'lmm-subgroup-checkbox-row';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = this.checkedSubgroupIds.has(sg.id);
      cb.addEventListener('change', (ev) => {
        if (ev.target.checked) {
          this.checkedSubgroupIds.add(sg.id);
          if (this.checkedSubgroupIds.size === subgroups.length) this.subgroupSelectAll = true;
        } else {
          this.subgroupSelectAll = false;
          this.checkedSubgroupIds.delete(sg.id);
        }
        this.renderAll();
      });

      const swatch = document.createElement('span');
      swatch.className = 'lmm-subgroup-swatch';
      swatch.style.backgroundColor = color;

      const span = document.createElement('span');
      span.style.flex = '1';
      span.textContent = `${sg.name} (${(sg.nodeIds || []).length})`;

      row.append(cb, swatch, span);
      this.subgroupPanelEl.appendChild(row);
    });
  }

  getNodeBoxDimensions(node) {
    if (node && node.id) {
      if (this.nodeDimCache && this.nodeDimCache.has(node.id)) {
        return this.nodeDimCache.get(node.id);
      }
      if (this.nodesLayerEl) {
        const domEl =
          (this.nodeDomMap && this.nodeDomMap.get(node.id)) ||
          this.nodesLayerEl.querySelector(`[data-node-id="${node.id}"]`);
        if (domEl && domEl.offsetWidth > 0 && domEl.offsetHeight > 0) {
          const dims = {
            w: domEl.offsetWidth,
            h: domEl.offsetHeight
          };
          if (this.nodeDimCache) this.nodeDimCache.set(node.id, dims);
          return dims;
        }
      }
    }
    const w = typeof node.width === 'number' && node.width >= 80 ? node.width : 240;
    const fallbackOpenH = this.mode === 'edit' ? 580 : 350;
    const h =
      typeof node.height === 'number' && node.height >= 28
        ? node.height
        : node.drawerOpen
        ? fallbackOpenH
        : 44;
    return { w, h };
  }

  /**
   * 4. Render Subgroups on Canvas:
   * - Full subgroup name is always displayed without truncation.
   * - Uses real DOM node dimensions so open drawers are completely enclosed by subgroup contours.
   * - Uses concentric padding offsets (`overlapDepth * 9px`) when multiple subgroups share nodes.
   * - Resolves nametag bounding-box collisions (`placedHeaderRects`) so two or more subgroups starting
   *   at the same Title Block place their nametags side-by-side (`[• Subgroup A ×]  [• Subgroup B ×]`) without ever overlapping!
   */
  buildAdaptiveSubgroupContour(memberRects, obstacleRects, boxLeft, boxTop, boxWidth, boxHeight) {
    if (!obstacleRects || obstacleRects.length === 0) {
      return { isAdaptive: false };
    }

    const margin = 32;
    const domLeft = boxLeft - margin;
    const domTop = boxTop - margin;
    const domW = boxWidth + margin * 2;
    const domH = boxHeight + margin * 2;

    const step = Math.max(14, Math.ceil(Math.max(domW, domH) / 68));
    const cols = Math.max(8, Math.ceil(domW / step));
    const rows = Math.max(8, Math.ceil(domH / step));

    const isMember = Array.from({ length: rows }, () => new Uint8Array(cols));
    const isObs = Array.from({ length: rows }, () => new Uint8Array(cols));
    const filled = Array.from({ length: rows }, () => new Uint8Array(cols));

    const toColMin = (x) => Math.max(1, Math.min(cols - 2, Math.floor((x - domLeft) / step)));
    const toColMax = (x) => Math.max(1, Math.min(cols - 2, Math.ceil((x - domLeft) / step) - 1));
    const toRowMin = (y) => Math.max(1, Math.min(rows - 2, Math.floor((y - domTop) / step)));
    const toRowMax = (y) => Math.max(1, Math.min(rows - 2, Math.ceil((y - domTop) / step) - 1));

    memberRects.forEach((mr) => {
      const c1 = toColMin(mr.left);
      const c2 = Math.max(c1, toColMax(mr.right));
      const r1 = toRowMin(mr.top);
      const r2 = Math.max(r1, toRowMax(mr.bottom));
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          isMember[r][c] = 1;
          filled[r][c] = 1;
        }
      }
    });

    obstacleRects.forEach((or) => {
      // Keep outer 2-cell ring (r=1..2, r=rows-3..rows-2, c=1..2, c=cols-3..cols-2) passable as a last-resort arch bridge
      const c1 = Math.max(2, Math.min(cols - 3, Math.floor((or.left - domLeft) / step)));
      const c2 = Math.max(c1, Math.min(cols - 3, Math.ceil((or.right - domLeft) / step) - 1));
      const r1 = Math.max(2, Math.min(rows - 3, Math.floor((or.top - domTop) / step)));
      const r2 = Math.max(r1, Math.min(rows - 3, Math.ceil((or.bottom - domTop) / step) - 1));
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          if (!isMember[r][c]) {
            isObs[r][c] = 1;
          }
        }
      }
    });

    // 1. Vertical scanline bridging within each column where obstacle-free
    for (let c = 1; c <= cols - 2; c++) {
      let prevR = -1;
      for (let r = 1; r <= rows - 2; r++) {
        if (filled[r][c]) {
          if (prevR !== -1 && r > prevR + 1) {
            let blocked = false;
            for (let k = prevR + 1; k < r; k++) {
              if (isObs[k][c] || isObs[k][Math.max(1, c - 1)] || isObs[k][Math.min(cols - 2, c + 1)]) {
                blocked = true;
                break;
              }
            }
            if (!blocked) {
              for (let k = prevR + 1; k < r; k++) filled[k][c] = 1;
            }
          }
          prevR = r;
        }
      }
    }

    // 2. Horizontal scanline bridging across columns where obstacle-free
    for (let r = 1; r <= rows - 2; r++) {
      let prevC = -1;
      for (let c = 1; c <= cols - 2; c++) {
        if (filled[r][c]) {
          if (prevC !== -1 && c > prevC + 1) {
            let blocked = false;
            for (let k = prevC + 1; k < c; k++) {
              if (isObs[r][k] || isObs[Math.max(1, r - 1)][k] || isObs[Math.min(rows - 2, r + 1)][k]) {
                blocked = true;
                break;
              }
            }
            if (!blocked) {
              for (let k = prevC + 1; k < c; k++) filled[r][k] = 1;
            }
          }
          prevC = c;
        }
      }
    }

    // 3. Second vertical pass to solidify obstacle-free interior spans between bridged horizontal bands
    for (let c = 1; c <= cols - 2; c++) {
      let prevR = -1;
      for (let r = 1; r <= rows - 2; r++) {
        if (filled[r][c]) {
          if (prevR !== -1 && r > prevR + 1) {
            let blocked = false;
            for (let k = prevR + 1; k < r; k++) {
              if (isObs[k][c]) {
                blocked = true;
                break;
              }
            }
            if (!blocked) {
              for (let k = prevR + 1; k < r; k++) filled[k][c] = 1;
            }
          }
          prevR = r;
        }
      }
    }

    // 4. Ensure all member components are connected into a single unified contour via shortest obstacle-avoiding bridge
    const totalCells = rows * cols;
    const qBuf = new Int32Array(totalCells);
    const findComponents = () => {
      const compId = Array.from({ length: rows }, () => new Int16Array(cols).fill(-1));
      const comps = [];
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ];
      for (let r = 1; r <= rows - 2; r++) {
        for (let c = 1; c <= cols - 2; c++) {
          if (filled[r][c] && compId[r][c] === -1) {
            const cid = comps.length;
            const cells = [];
            let head = 0;
            let tail = 0;
            qBuf[tail++] = r * cols + c;
            compId[r][c] = cid;
            while (head < tail) {
              const idx = qBuf[head++];
              const cr = (idx / cols) | 0;
              const cc = idx - cr * cols;
              cells.push([cr, cc]);
              for (const [dr, dc] of dirs) {
                const nr = cr + dr;
                const nc = cc + dc;
                if (nr >= 1 && nr <= rows - 2 && nc >= 1 && nc <= cols - 2 && filled[nr][nc] && compId[nr][nc] === -1) {
                  compId[nr][nc] = cid;
                  qBuf[tail++] = nr * cols + nc;
                }
              }
            }
            comps.push(cells);
          }
        }
      }
      return { compId, comps };
    };

    const dist = new Int16Array(totalCells);
    const parent = new Int32Array(totalCells);
    let guard = 0;
    while (guard < 12) {
      guard++;
      const { compId, comps } = findComponents();
      if (comps.length <= 1) break;

      // Multi-source BFS from Component 0 through non-obstacle cells to reach the nearest other component
      dist.fill(-1);
      parent.fill(-1);
      let head = 0;
      let tail = 0;
      comps[0].forEach(([r, c]) => {
        const idx = r * cols + c;
        dist[idx] = 0;
        qBuf[tail++] = idx;
      });

      const dirs = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0]
      ];
      let targetIdx = -1;
      while (head < tail) {
        const idx = qBuf[head++];
        const cr = (idx / cols) | 0;
        const cc = idx - cr * cols;
        if (compId[cr][cc] > 0) {
          targetIdx = idx;
          break;
        }
        const nextDist = dist[idx] + 1;
        for (const [dr, dc] of dirs) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr >= 1 && nr <= rows - 2 && nc >= 1 && nc <= cols - 2 && !isObs[nr][nc]) {
            const nIdx = nr * cols + nc;
            if (dist[nIdx] === -1) {
              dist[nIdx] = nextDist;
              parent[nIdx] = idx;
              qBuf[tail++] = nIdx;
            }
          }
        }
      }

      if (targetIdx === -1) break;

      // Stamp a smooth 2-cell-wide bridge corridor along the shortest path
      let curr = targetIdx;
      while (curr !== -1) {
        const pr = (curr / cols) | 0;
        const pc = curr - pr * cols;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = pr + dr;
            const nc = pc + dc;
            if (nr >= 1 && nr <= rows - 2 && nc >= 1 && nc <= cols - 2 && !isObs[nr][nc]) {
              filled[nr][nc] = 1;
            }
          }
        }
        curr = parent[curr];
      }
    }

    // 5. Flood-fill exterior 0s and fill any interior 0-holes that do NOT contain an obstacle
    const zeroVisited = Array.from({ length: rows }, () => new Uint8Array(cols));
    let zHead = 0;
    let zTail = 0;
    qBuf[zTail++] = 0;
    zeroVisited[0][0] = 1;
    const dirs4 = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    while (zHead < zTail) {
      const idx = qBuf[zHead++];
      const cr = (idx / cols) | 0;
      const cc = idx - cr * cols;
      for (const [dr, dc] of dirs4) {
        const nr = cr + dr;
        const nc = cc + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !filled[nr][nc] && !zeroVisited[nr][nc]) {
          zeroVisited[nr][nc] = 1;
          qBuf[zTail++] = nr * cols + nc;
        }
      }
    }

    for (let r = 1; r <= rows - 2; r++) {
      for (let c = 1; c <= cols - 2; c++) {
        if (!filled[r][c] && !zeroVisited[r][c]) {
          let hasObs = false;
          let hHead = 0;
          let hTail = 0;
          qBuf[hTail++] = r * cols + c;
          zeroVisited[r][c] = 1;
          while (hHead < hTail) {
            const idx = qBuf[hHead++];
            const hr = (idx / cols) | 0;
            const hc = idx - hr * cols;
            if (isObs[hr][hc]) hasObs = true;
            for (const [dr, dc] of dirs4) {
              const nr = hr + dr;
              const nc = hc + dc;
              if (nr >= 1 && nr <= rows - 2 && nc >= 1 && nc <= cols - 2 && !filled[nr][nc] && !zeroVisited[nr][nc]) {
                zeroVisited[nr][nc] = 1;
                qBuf[hTail++] = nr * cols + nc;
              }
            }
          }
          if (!hasObs) {
            for (let k = 0; k < hTail; k++) {
              const idx = qBuf[k];
              const hr = (idx / cols) | 0;
              const hc = idx - hr * cols;
              filled[hr][hc] = 1;
            }
          }
        }
      }
    }

    // 6. Trace directed boundary edges into closed orthogonal loops
    const outEdgesMap = new Map();
    const allEdges = [];
    const addEdge = (x1, y1, x2, y2, dir) => {
      const e = { x1, y1, x2, y2, dir, used: false };
      const key = `${x1},${y1}`;
      if (!outEdgesMap.has(key)) outEdgesMap.set(key, []);
      outEdgesMap.get(key).push(e);
      allEdges.push(e);
    };

    for (let r = 1; r <= rows - 2; r++) {
      for (let c = 1; c <= cols - 2; c++) {
        if (!filled[r][c]) continue;
        if (!filled[r - 1][c]) addEdge(c, r, c + 1, r, 0); // Top edge -> Right
        if (!filled[r][c + 1]) addEdge(c + 1, r, c + 1, r + 1, 1); // Right edge -> Down
        if (!filled[r + 1][c]) addEdge(c + 1, r + 1, c, r + 1, 2); // Bottom edge -> Left
        if (!filled[r][c - 1]) addEdge(c, r + 1, c, r, 3); // Left edge -> Up
      }
    }

    const loops = [];
    for (const startEdge of allEdges) {
      if (startEdge.used) continue;
      const loop = [];
      let curr = startEdge;
      while (curr && !curr.used) {
        curr.used = true;
        loop.push({ x: curr.x1 * step, y: curr.y1 * step });
        const nextKey = `${curr.x2},${curr.y2}`;
        const candidates = (outEdgesMap.get(nextKey) || []).filter((e) => !e.used);
        if (candidates.length === 0) break;
        // Prefer rightmost turn ((dir + 1) % 4) to keep filled interior on the right at saddle vertices
        candidates.sort((a, b) => {
          const turnA = (a.dir - curr.dir + 4) % 4;
          const turnB = (b.dir - curr.dir + 4) % 4;
          const rank = (t) => (t === 1 ? 0 : t === 0 ? 1 : t === 3 ? 2 : 3);
          return rank(turnA) - rank(turnB);
        });
        curr = candidates[0];
      }
      if (loop.length >= 4) {
        loops.push(loop);
      }
    }

    // 7. Simplify collinear vertices and build smooth quadratic Bezier rounded-corner SVG path
    const pathParts = [];
    loops.forEach((rawLoop) => {
      const simplified = [];
      const m = rawLoop.length;
      for (let i = 0; i < m; i++) {
        const prev = rawLoop[(i - 1 + m) % m];
        const curr = rawLoop[i];
        const next = rawLoop[(i + 1) % m];
        const sameX = prev.x === curr.x && curr.x === next.x;
        const sameY = prev.y === curr.y && curr.y === next.y;
        if (!sameX && !sameY) {
          simplified.push(curr);
        }
      }
      const k = simplified.length;
      if (k < 3) return;

      for (let i = 0; i < k; i++) {
        const prev = simplified[(i - 1 + k) % k];
        const curr = simplified[i];
        const next = simplified[(i + 1) % k];

        const dx1 = curr.x - prev.x;
        const dy1 = curr.y - prev.y;
        const len1 = Math.hypot(dx1, dy1) || 1;

        const dx2 = next.x - curr.x;
        const dy2 = next.y - curr.y;
        const len2 = Math.hypot(dx2, dy2) || 1;

        const r = Math.min(14, len1 * 0.45, len2 * 0.45);
        const pInX = Number((curr.x - (dx1 / len1) * r).toFixed(1));
        const pInY = Number((curr.y - (dy1 / len1) * r).toFixed(1));
        const pOutX = Number((curr.x + (dx2 / len2) * r).toFixed(1));
        const pOutY = Number((curr.y + (dy2 / len2) * r).toFixed(1));

        if (i === 0) {
          pathParts.push(`M ${pInX} ${pInY}`);
        } else {
          pathParts.push(`L ${pInX} ${pInY}`);
        }
        pathParts.push(`Q ${curr.x} ${curr.y} ${pOutX} ${pOutY}`);
      }
      pathParts.push('Z');
    });

    return {
      isAdaptive: pathParts.length > 0,
      margin,
      svgW: domW,
      svgH: domH,
      dPath: pathParts.join(' ')
    };
  }

  /**
   * 4. Render Subgroups on Canvas:
   * - Full subgroup name is always displayed without truncation.
   * - Uses real DOM node dimensions so open drawers are completely enclosed by subgroup contours.
   * - Uses concentric padding offsets (`overlapDepth * 9px`) when multiple subgroups share nodes.
   * - Automatically switches to an Obstacle-Avoiding Non-Rectangular Adaptive SVG Contour (Scheme 2)
   *   whenever a non-member block is logically surrounded by or sits inside the subgroup's bounding box!
   * - Resolves nametag bounding-box collisions (`placedHeaderRects`) and anchors nametags to actual top-left member blocks.
   */
  renderSubgroups(visibleNodeIds) {
    this.subgroupsLayerEl.innerHTML = '';

    const subgroups = (this.doc.subgroups || []).slice();
    // Sort smaller subgroups (fewer nodes) first so inner subgroups have tighter padding and outer subgroups wrap outside them cleanly
    const orderedSubgroups = subgroups
      .map((sg, originalIdx) => ({ sg, originalIdx }))
      .sort((a, b) => (a.sg.nodeIds || []).length - (b.sg.nodeIds || []).length);

    const placedHeaderRects = [];
    const nodeOverlapCount = {};

    orderedSubgroups.forEach(({ sg, originalIdx }) => {
      if (this.subgroupReadingModeActive && !this.checkedSubgroupIds.has(sg.id)) {
        return;
      }

      const activeNodes = (sg.nodeIds || [])
        .filter((id) => visibleNodeIds.has(id) && this.doc.nodes[id])
        .map((id) => this.doc.nodes[id]);
      if (activeNodes.length === 0) return;

      const memberIdSet = new Set(activeNodes.map((n) => n.id));
      const color = sg.color || pickSubgroupColor(originalIdx);
      sg.color = color;

      // Keep all nodes of a subgroup in a unified solid-bordered enclosure (with ZERO dashed lines!)
      const clusters = [activeNodes];

      clusters.forEach((clusterNodes, cIdx) => {
        let maxOverlapOnCluster = 0;
        clusterNodes.forEach((n) => {
          maxOverlapOnCluster = Math.max(maxOverlapOnCluster, nodeOverlapCount[n.id] || 0);
          nodeOverlapCount[n.id] = (nodeOverlapCount[n.id] || 0) + 1;
        });

        // Distinct concentric padding so multiple subgroups sharing a node never draw borders on top of each other
        const padBase = 16 + maxOverlapOnCluster * 9;

        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        const memberRects = [];

        clusterNodes.forEach((n) => {
          const { w, h } = this.getNodeBoxDimensions(n);
          const ny = this.getEffectiveNodeY(n);
          minX = Math.min(minX, n.x);
          minY = Math.min(minY, ny);
          maxX = Math.max(maxX, n.x + w);
          maxY = Math.max(maxY, ny + h);
          memberRects.push({
            id: n.id,
            nodeLeft: n.x,
            nodeTop: ny,
            left: n.x - padBase,
            top: ny - padBase - 6,
            right: n.x + w + padBase,
            bottom: ny + h + padBase
          });
        });

        const boxLeft = minX - padBase;
        const boxTop = minY - padBase - 6;
        const boxWidth = maxX - minX + padBase * 2;
        const boxHeight = maxY - minY + padBase * 2 + 6;
        const boxRight = boxLeft + boxWidth;
        const boxBottom = boxTop + boxHeight;

        // Detect any visible non-member blocks intruding inside this subgroup's bounding box
        const intrudingObstacles = [];
        visibleNodeIds.forEach((vid) => {
          if (memberIdSet.has(vid)) return;
          const obsNode = this.doc.nodes[vid];
          if (!obsNode) return;
          const { w, h } = this.getNodeBoxDimensions(obsNode);
          const oy = this.getEffectiveNodeY(obsNode);
          const oLeft = obsNode.x - 10;
          const oTop = oy - 14;
          const oRight = obsNode.x + w + 10;
          const oBottom = oy + h + 10;
          if (!(oRight <= boxLeft || oLeft >= boxRight || oBottom <= boxTop || oTop >= boxBottom)) {
            intrudingObstacles.push({ left: oLeft, top: oTop, right: oRight, bottom: oBottom });
          }
        });

        const contour = this.buildAdaptiveSubgroupContour(
          memberRects,
          intrudingObstacles,
          boxLeft,
          boxTop,
          boxWidth,
          boxHeight
        );

        const box = document.createElement('div');
        box.className = 'lmm-subgroup-cluster-box' + (contour.isAdaptive ? ' is-adaptive-contour' : '');
        box.style.left = `${boxLeft}px`;
        box.style.top = `${boxTop}px`;
        box.style.width = `${boxWidth}px`;
        box.style.height = `${boxHeight}px`;

        if (contour.isAdaptive) {
          box.style.borderColor = 'transparent';
          box.style.backgroundColor = 'transparent';
          const contourSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          contourSvg.setAttribute('class', 'lmm-subgroup-contour-svg');
          contourSvg.setAttribute('viewBox', `0 0 ${contour.svgW} ${contour.svgH}`);
          contourSvg.style.position = 'absolute';
          contourSvg.style.left = `${-contour.margin}px`;
          contourSvg.style.top = `${-contour.margin}px`;
          contourSvg.style.width = `${contour.svgW}px`;
          contourSvg.style.height = `${contour.svgH}px`;
          contourSvg.style.overflow = 'visible';
          contourSvg.style.pointerEvents = 'none';

          const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          pathEl.setAttribute('d', contour.dPath);
          pathEl.setAttribute('fill', hexToRgba(color, 0.04));
          pathEl.setAttribute('fill-rule', 'evenodd');
          pathEl.setAttribute('stroke', color);
          pathEl.setAttribute('stroke-width', '1.9');
          pathEl.setAttribute('stroke-linejoin', 'round');
          contourSvg.appendChild(pathEl);
          box.appendChild(contourSvg);
        } else {
          box.style.borderColor = color;
          box.style.backgroundColor = hexToRgba(color, 0.035);
        }

        const header = document.createElement('div');
        header.className = 'lmm-subgroup-header';
        header.style.borderColor = color;
        header.style.color = color;

        const dot = document.createElement('span');
        dot.className = 'lmm-subgroup-swatch';
        dot.style.backgroundColor = color;
        header.appendChild(dot);

        if (this.mode === 'edit' && !this.isUniverseView && cIdx === 0) {
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'lmm-subgroup-title-input';
          inp.value = sg.name;
          inp.size = Math.max(6, sg.name.length + 1);
          inp.title = 'Edit Subgroup Name (Universe Autocomplete Enabled)';
          inp.addEventListener('input', () => {
            inp.size = Math.max(6, inp.value.length + 1);
          });

          this.attachSubgroupNameAutocomplete(inp, (selectedUniverseSgName) => {
            this.renameOrMergeSubgroup(sg, selectedUniverseSgName);
          });

          inp.addEventListener('change', (ev) => {
            const newName = ev.target.value.trim() || 'Group';
            this.renameOrMergeSubgroup(sg, newName);
          });

          const delBtn = document.createElement('span');
          delBtn.textContent = '×';
          delBtn.style.cursor = 'pointer';
          delBtn.style.marginLeft = '4px';
          delBtn.style.fontWeight = '800';
          delBtn.title = 'Delete Subgroup';
          delBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            this.deleteSubgroupInMindmap(sg.id);
          });
          header.append(inp, delBtn);
        } else {
          const s = document.createElement('span');
          s.textContent = clusters.length > 1 ? `${sg.name} (${cIdx + 1}/${clusters.length})` : sg.name;
          header.appendChild(s);
        }

        box.appendChild(header);
        this.subgroupsLayerEl.appendChild(box);

        // Anchor the Subgroup Nametag Pill onto the topmost-leftmost actual member block of this subgroup
        // so it never floats over a carved-out obstacle corner!
        let anchorMember = memberRects[0];
        if (contour.isAdaptive && memberRects.length > 1) {
          anchorMember = memberRects
            .slice()
            .sort((a, b) => (a.top - boxTop) * 1.8 + (a.left - boxLeft) - ((b.top - boxTop) * 1.8 + (b.left - boxLeft)))[0];
        }

        const headerW = Math.round(sg.name.length * 7.8 + 52);
        const headerH = 24;

        let relLeft = (anchorMember ? anchorMember.left - boxLeft : 0) + 14;
        let relTop = (anchorMember ? anchorMember.top - boxTop : 0) - 13;
        let absLeft = boxLeft + relLeft;
        let absTop = boxTop + relTop;

        const intersectsAny = (l, t, r, b) => {
          for (const rect of placedHeaderRects) {
            if (!(r < rect.left - 8 || l > rect.right + 8 || b < rect.top - 4 || t > rect.bottom + 4)) {
              return rect;
            }
          }
          return null;
        };

        let guard = 0;
        let hitRect = null;
        while ((hitRect = intersectsAny(absLeft, absTop, absLeft + headerW, absTop + headerH)) !== null && guard < 25) {
          guard++;
          absLeft = hitRect.right + 12;
          relLeft = absLeft - boxLeft;
          if (relLeft + headerW > Math.max(boxWidth + 150, 400)) {
            relLeft = (anchorMember ? anchorMember.left - boxLeft : 0) + 14;
            relTop -= headerH + 6;
            absLeft = boxLeft + relLeft;
            absTop = boxTop + relTop;
          }
        }

        header.style.left = `${Math.round(relLeft)}px`;
        header.style.top = `${Math.round(relTop)}px`;

        placedHeaderRects.push({
          left: absLeft,
          top: absTop,
          right: absLeft + headerW,
          bottom: absTop + headerH
        });
      });
    });
  }

  computeSubgroupSpatialClusters(nodes, threshold = 480) {
    if (nodes.length <= 1) return [nodes];
    const visited = new Array(nodes.length).fill(false);
    const clusters = [];

    const distBetween = (a, b) => {
      const da = this.getNodeBoxDimensions(a);
      const db = this.getNodeBoxDimensions(b);
      const ax1 = a.x, ay1 = a.y, ax2 = a.x + da.w, ay2 = a.y + da.h;
      const bx1 = b.x, by1 = b.y, bx2 = b.x + db.w, by2 = b.y + db.h;
      const dx = Math.max(0, Math.max(ax1 - bx2, bx1 - ax2));
      const dy = Math.max(0, Math.max(ay1 - by2, by1 - ay2));
      return Math.hypot(dx, dy);
    };

    for (let i = 0; i < nodes.length; i++) {
      if (visited[i]) continue;
      visited[i] = true;
      const cluster = [nodes[i]];
      const queue = [i];
      while (queue.length > 0) {
        const curr = queue.shift();
        for (let j = 0; j < nodes.length; j++) {
          if (!visited[j] && distBetween(nodes[curr], nodes[j]) <= threshold) {
            visited[j] = true;
            cluster.push(nodes[j]);
            queue.push(j);
          }
        }
      }
      clusters.push(cluster);
    }
    return clusters;
  }

  /**
   * Requirement 3.2: Rename or Merge a Subgroup with an existing Universe Subgroup
   */
  renameOrMergeSubgroup(sg, rawNewName) {
    const cleanName = (rawNewName || '').trim() || 'Group';
    const uSubgroups = this.plugin.universe.subgroups || {};
    const matchedUKey = Object.keys(uSubgroups).find((k) => k.toLowerCase() === cleanName.toLowerCase());
    const finalName = matchedUKey ? uSubgroups[matchedUKey].name : cleanName;
    const finalColor = matchedUKey ? uSubgroups[matchedUKey].color : sg.color;

    sg.name = finalName;
    if (finalColor) sg.color = finalColor;

    // Deduplicate if another subgroup in this mindmap already has `finalName`
    this.doc.subgroups = normalizeSubgroupsList(this.doc.subgroups);
    this.checkedSubgroupIds = new Set(this.doc.subgroups.map((g) => g.id));
    this.persistChanges(true);
    this.renderAll();
  }

  /**
   * Requirement 3.3: Delete a subgroup in an independent mindmap and sync with Universe
   */
  deleteSubgroupInMindmap(sgId) {
    if (this.isUniverseView) return;
    this.doc.subgroups = (this.doc.subgroups || []).filter((g) => g.id !== sgId);
    this.checkedSubgroupIds.delete(sgId);
    this.persistChanges(true);
    this.renderAll();
  }

  /**
   * Requirement 3.2: Autocomplete recommendation for existing Universe Subgroup names
   */
  attachSubgroupNameAutocomplete(inputEl, onSelectSubgroupName) {
    const showSuggestions = () => {
      const q = inputEl.value.trim().toLowerCase();
      const uSubgroups = Object.values(this.plugin.universe.subgroups || {});
      const matches = uSubgroups.filter((uSg) => !q || uSg.name.toLowerCase().includes(q));
      if (matches.length === 0) {
        this.hideAutocomplete();
        return;
      }

      this.autocompleteEl.innerHTML = '';

      const list = document.createElement('div');
      list.className = 'lmm-autocomplete-list';
      list.style.width = '240px';
      const head = document.createElement('div');
      head.className = 'lmm-autocomplete-header';
      head.textContent = 'Universe Subgroups (Click to Merge)';
      list.appendChild(head);

      matches.forEach((uSg) => {
        const item = document.createElement('div');
        item.className = 'lmm-autocomplete-item';
        const left = document.createElement('span');
        left.style.display = 'inline-flex';
        left.style.alignItems = 'center';
        left.style.gap = '6px';
        const dot = document.createElement('span');
        dot.className = 'lmm-subgroup-swatch';
        dot.style.backgroundColor = uSg.color || '#2563eb';
        const nameSpan = document.createElement('span');
        nameSpan.textContent = uSg.name;
        left.append(dot, nameSpan);
        item.appendChild(left);

        item.addEventListener('mousedown', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          inputEl.value = uSg.name;
          this.hideAutocomplete();
          if (typeof onSelectSubgroupName === 'function') {
            onSelectSubgroupName(uSg.name);
          }
        });
        list.appendChild(item);
      });

      this.autocompleteEl.appendChild(list);
      this.autocompleteEl.style.display = 'flex';
      this.positionAutocompleteEl(inputEl, this.resolveAutocompletePlacement(inputEl));
    };

    inputEl.addEventListener('input', showSuggestions);
    inputEl.addEventListener('focus', showSuggestions);
    inputEl.addEventListener('blur', () => {
      setTimeout(() => {
        const activeEl = document.activeElement;
        if (activeEl && this.autocompleteEl && this.autocompleteEl.contains(activeEl)) return;
        if (this._activeAutocompleteTarget && this._activeAutocompleteTarget.inputEl === inputEl) {
          this.hideAutocomplete();
        }
      }, 160);
    });
  }

  ensureArrowSvgStructure() {
    if (!this.svgEl) return null;
    let defs = this.svgEl.querySelector ? this.svgEl.querySelector('defs[data-lmm-arrow-defs="1"]') : null;
    let backBucket = this.svgEl.querySelector ? this.svgEl.querySelector('g.lmm-arrows-back') : null;
    let frontBucket = this.svgEl.querySelector ? this.svgEl.querySelector('g.lmm-arrows-front') : null;
    if (!defs || !backBucket || !frontBucket) {
      this.svgEl.innerHTML = '';
      defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      defs.setAttribute('data-lmm-arrow-defs', '1');
      defs.innerHTML = `
      <marker id="lmm-solid-arrow-end" viewBox="0 0 12 12" refX="10" refY="6"
              markerWidth="7" markerHeight="7" orient="auto">
        <path d="M 1 1.5 L 11 6 L 1 10.5 z" fill="#334155" />
      </marker>
      <marker id="lmm-solid-arrow-start" viewBox="0 0 12 12" refX="2" refY="6"
              markerWidth="7" markerHeight="7" orient="auto">
        <path d="M 11 1.5 L 1 6 L 11 10.5 z" fill="#334155" />
      </marker>
      <marker id="lmm-solid-arrow-end-sel" viewBox="0 0 12 12" refX="10" refY="6"
              markerWidth="7.5" markerHeight="7.5" orient="auto">
        <path d="M 1 1.5 L 11 6 L 1 10.5 z" fill="#dc2626" />
      </marker>
      <marker id="lmm-solid-arrow-start-sel" viewBox="0 0 12 12" refX="2" refY="6"
              markerWidth="7.5" markerHeight="7.5" orient="auto">
        <path d="M 11 1.5 L 1 6 L 11 10.5 z" fill="#dc2626" />
      </marker>
      <marker id="lmm-solid-arrow-end-inc" viewBox="0 0 12 12" refX="10" refY="6"
              markerWidth="7" markerHeight="7" orient="auto">
        <path d="M 1 1.5 L 11 6 L 1 10.5 z" fill="#3b82f6" />
      </marker>
      <marker id="lmm-solid-arrow-start-inc" viewBox="0 0 12 12" refX="2" refY="6"
              markerWidth="7" markerHeight="7" orient="auto">
        <path d="M 11 1.5 L 1 6 L 11 10.5 z" fill="#3b82f6" />
      </marker>
    `;
      backBucket = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      backBucket.setAttribute('class', 'lmm-arrows-back');
      frontBucket = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      frontBucket.setAttribute('class', 'lmm-arrows-front');
      this.svgEl.appendChild(defs);
      this.svgEl.appendChild(backBucket);
      this.svgEl.appendChild(frontBucket);
      this._arrowGroupMap = new Map();
    }
    if (!this._arrowGroupMap) this._arrowGroupMap = new Map();
    if (!this.svgEl._lmmArrowClickDelegated) {
      this.svgEl._lmmArrowClickDelegated = true;
      this.svgEl.addEventListener('click', (ev) => {
        const hitEl = ev.target && ev.target.closest ? ev.target.closest('.lmm-arrow-hit[data-edge-id]') : null;
        if (!hitEl) return;
        ev.stopPropagation();
        const edgeId = hitEl.getAttribute('data-edge-id');
        if (!edgeId) return;
        this.toggleEdgeSelectionInPlace(edgeId);
      });
    }
    return { backBucket, frontBucket };
  }

  syncEndpointRoleBadgesInPlace(prevEdgeId, nextEdgeId) {
    if (!this.nodeDomMap) return;
    const edges = this.doc && this.doc.edges ? this.doc.edges : [];
    const prevEdge = prevEdgeId ? edges.find((e) => e.id === prevEdgeId) : null;
    const nextEdge = nextEdgeId ? edges.find((e) => e.id === nextEdgeId) : null;
    const affectedIds = new Set();
    if (prevEdge) {
      affectedIds.add(prevEdge.fromNodeId);
      affectedIds.add(prevEdge.toNodeId);
    }
    if (nextEdge) {
      affectedIds.add(nextEdge.fromNodeId);
      affectedIds.add(nextEdge.toNodeId);
    }
    affectedIds.forEach((nid) => {
      const nodeEl = this.nodeDomMap.get(nid);
      if (!nodeEl || !nodeEl.isConnected || nodeEl.classList.contains('lmm-completely-hidden')) return;
      nodeEl.classList.remove('is-arrow-cause', 'is-arrow-effect', 'is-arrow-endpoint');
      if (nodeEl.querySelectorAll) {
        nodeEl.querySelectorAll('.lmm-cause-effect-badge').forEach((b) => b.remove());
      }
      if (nextEdge && (nextEdge.fromNodeId === nid || nextEdge.toNodeId === nid)) {
        if (nextEdge.type === 'uni') {
          const isCause = nextEdge.fromNodeId === nid;
          nodeEl.classList.add(isCause ? 'is-arrow-cause' : 'is-arrow-effect');
          const badge = document.createElement('div');
          badge.className = `lmm-cause-effect-badge ${isCause ? 'is-cause' : 'is-effect'}`;
          badge.textContent = isCause ? 'CAUSE' : 'EFFECT';
          nodeEl.appendChild(badge);
        } else {
          nodeEl.classList.add('is-arrow-endpoint');
        }
      }
    });
  }

  toggleEdgeSelectionInPlace(edgeId) {
    const prevEdgeId = this.selectedEdgeId;
    this.selectedEdgeId = prevEdgeId === edgeId ? null : edgeId;
    this.syncEndpointRoleBadgesInPlace(prevEdgeId, this.selectedEdgeId);
    this.renderSolidArrows(this.computeVisibleNodeSet());
  }

  patchSingleNodeDrawerInPlace(nodeId, opts = {}) {
    const node = this.doc && this.doc.nodes ? this.doc.nodes[nodeId] : null;
    const nodeEl = this.nodeDomMap && this.nodeDomMap.get(nodeId);
    if (!node || !nodeEl || !nodeEl.isConnected || nodeEl.classList.contains('lmm-completely-hidden')) {
      this.renderAll();
      return;
    }
    const existingDrawer = nodeEl.querySelector ? nodeEl.querySelector('.lmm-node-drawer') : null;
    if (existingDrawer) existingDrawer.remove();

    if (node.drawerOpen) {
      const drawerEl = this.buildNodeFourPartDrawerDOM(node);
      if (drawerEl) nodeEl.appendChild(drawerEl);
      flushRenderMathNow();
    }

    const chevron = nodeEl.querySelector ? nodeEl.querySelector('.lmm-drawer-chevron-btn') : null;
    if (chevron) {
      chevron.innerHTML = node.drawerOpen ? ICONS.chevronUp : ICONS.chevronDown;
      chevron.title = node.drawerOpen ? 'Collapse Details' : 'Expand Details';
      chevron.setAttribute('data-tooltip', chevron.title);
    }

    if (!this.nodeDimCache) this.nodeDimCache = new Map();
    if (nodeEl.offsetWidth > 0 && nodeEl.offsetHeight > 0) {
      this.nodeDimCache.set(nodeId, { w: nodeEl.offsetWidth, h: nodeEl.offsetHeight });
    }

    const vis = this.computeVisibleNodeSet();
    this.computeTransientPushOffsets(vis);
    this.renderSubgroups(vis);
    this.renderSolidArrows(vis);

    if (opts && opts.checkToolbarToggle) {
      const nowAnyDrawerOpen = Object.values(this.doc.nodes || {}).some((n) => vis.has(n.id) && Boolean(n.drawerOpen));
      if (Boolean(opts.hadAnyDrawerOpen) !== nowAnyDrawerOpen) {
        this.renderToolbar();
      }
    }
    this.syncTransientGeometryNow();
  }

  /**
   * 5. Render Unified Solid Arrows (`uni`: → and `bi`: ↔)
   */
  renderSolidArrows(visibleNodeIds) {
    const buckets = this.ensureArrowSvgStructure();
    if (!buckets) return;
    const { backBucket, frontBucket } = buckets;
    this.arrowControlsLayerEl.innerHTML = '';

    const visibleRectsMap = new Map();
    if (visibleNodeIds) {
      visibleNodeIds.forEach((nid) => {
        const n = this.doc.nodes[nid];
        if (n) visibleRectsMap.set(nid, this.getNodeRect(n));
      });
    }

    const activeEdges = (this.doc.edges || []).filter((edge) => {
      const fromNode = this.doc.nodes[edge.fromNodeId];
      const toNode = this.doc.nodes[edge.toNodeId];
      return fromNode && toNode && visibleNodeIds.has(fromNode.id) && visibleNodeIds.has(toNode.id);
    });

    const portMap = this.computeEdgePortMap(activeEdges, visibleRectsMap);
    const activeEdgeIds = new Set();

    activeEdges.forEach((edge) => {
      const fromNode = this.doc.nodes[edge.fromNodeId];
      const toNode = this.doc.nodes[edge.toNodeId];
      if (!fromNode || !toNode) return;
      activeEdgeIds.add(edge.id);

      const { midX, midY, dPath } = this.computeArrowGeometry(
        fromNode,
        toNode,
        portMap.get(edge.id),
        visibleRectsMap,
        edge.id
      );
      const isSelected = this.selectedEdgeId === edge.id;
      const isIncidentSelected =
        !isSelected &&
        Boolean(
          this.selectedNodeIds &&
            (this.selectedNodeIds.has(edge.fromNodeId) || this.selectedNodeIds.has(edge.toNodeId))
        );

      let entry = this._arrowGroupMap.get(edge.id);
      if (!entry || !entry.g || !entry.g.isConnected) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        hit.setAttribute('class', 'lmm-arrow-hit');
        hit.setAttribute('data-edge-id', edge.id);
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('class', 'lmm-arrow-path');
        g.append(hit, path);
        entry = { g, hit, path };
        this._arrowGroupMap.set(edge.id, entry);
      }

      const { g, hit, path } = entry;
      g.setAttribute(
        'class',
        'lmm-arrow-group' +
          (isSelected ? ' is-selected' : isIncidentSelected ? ' is-incident-selected' : '')
      );
      hit.setAttribute('d', dPath);
      path.setAttribute('d', dPath);
      path.setAttribute(
        'marker-end',
        isSelected
          ? 'url(#lmm-solid-arrow-end-sel)'
          : isIncidentSelected
            ? 'url(#lmm-solid-arrow-end-inc)'
            : 'url(#lmm-solid-arrow-end)'
      );
      if (edge.type === 'bi') {
        path.setAttribute(
          'marker-start',
          isSelected
            ? 'url(#lmm-solid-arrow-start-sel)'
            : isIncidentSelected
              ? 'url(#lmm-solid-arrow-start-inc)'
              : 'url(#lmm-solid-arrow-start)'
        );
      } else if (typeof path.removeAttribute === 'function') {
        path.removeAttribute('marker-start');
      }

      // Promotion AND Demotion across fixed back/front buckets
      if (isSelected || isIncidentSelected) {
        if (isSelected || g.parentNode !== frontBucket) {
          frontBucket.appendChild(g);
        }
      } else if (g.parentNode !== backBucket) {
        backBucket.appendChild(g);
      }

      if (isSelected && this.mode === 'edit' && !this.isUniverseView) {
        const ctrl = document.createElement('div');
        ctrl.className = 'lmm-arrow-control-pill';
        ctrl.style.left = `${midX}px`;
        ctrl.style.top = `${midY}px`;

        const toggleBiBtn = this.createIconBtn(
          edge.type === 'uni' ? ICONS.arrowBi : ICONS.arrowUni,
          edge.type === 'uni' ? 'Convert to Two-Way Arrow (↔)' : 'Convert to One-Way Arrow (→)',
          () => {
            edge.type = edge.type === 'uni' ? 'bi' : 'uni';
            this.persistChanges(true);
            this.renderSolidArrows(this.computeVisibleNodeSet());
            this.syncEndpointRoleBadgesInPlace(edge.id, edge.id);
          }
        );
        toggleBiBtn.style.width = '22px';
        toggleBiBtn.style.height = '22px';

        const swapBtn = this.createIconBtn(ICONS.swapDir, 'Reverse Arrow Direction', () => {
          const tmp = edge.fromNodeId;
          edge.fromNodeId = edge.toNodeId;
          edge.toNodeId = tmp;
          this.persistChanges(true);
          this.renderSolidArrows(this.computeVisibleNodeSet());
          this.syncEndpointRoleBadgesInPlace(edge.id, edge.id);
        });
        swapBtn.style.width = '22px';
        swapBtn.style.height = '22px';

        const delBtn = this.createIconBtn(ICONS.trash, 'Delete Arrow', () => {
          this.deleteEdge(edge.id);
        });
        delBtn.style.width = '22px';
        delBtn.style.height = '22px';
        delBtn.style.color = '#dc2626';

        ctrl.append(toggleBiBtn, swapBtn, delBtn);
        this.arrowControlsLayerEl.appendChild(ctrl);
      }
    });

    // Prune deleted or filtered-out edge groups
    for (const [eid, entry] of Array.from(this._arrowGroupMap.entries())) {
      if (!activeEdgeIds.has(eid)) {
        if (entry && entry.g && typeof entry.g.remove === 'function') entry.g.remove();
        this._arrowGroupMap.delete(eid);
      }
    }
  }

  getNodeRect(node) {
    const { w, h } = this.getNodeBoxDimensions(node);
    const top = this.getEffectiveNodeY(node);
    const left = node.x;
    return {
      left,
      top,
      right: left + w,
      bottom: top + h,
      w,
      h,
      cx: left + w / 2,
      cy: top + h / 2,
      headerY: top + Math.min(22, h / 2)
    };
  }

  classifyEdgeSides(r1, r2) {
    if (r2.left >= r1.right - 16) return { fromSide: 'right', toSide: 'left' };
    if (r2.right <= r1.left + 16) return { fromSide: 'left', toSide: 'right' };
    if (r2.top >= r1.bottom - 16) return { fromSide: 'bottom', toSide: 'top' };
    if (r2.bottom <= r1.top + 16) return { fromSide: 'top', toSide: 'bottom' };
    if (Math.abs(r2.cx - r1.cx) >= Math.abs(r2.cy - r1.cy)) {
      return r2.cx >= r1.cx
        ? { fromSide: 'right', toSide: 'left' }
        : { fromSide: 'left', toSide: 'right' };
    }
    return r2.cy >= r1.cy
      ? { fromSide: 'bottom', toSide: 'top' }
      : { fromSide: 'top', toSide: 'bottom' };
  }

  computeEdgePortMap(activeEdges, visibleRectsMap = null) {
    const portMap = new Map();
    const rectCache = new Map();
    const getRect = (node) => {
      if (visibleRectsMap && visibleRectsMap.has(node.id)) {
        return visibleRectsMap.get(node.id);
      }
      if (!rectCache.has(node.id)) {
        rectCache.set(node.id, this.getNodeRect(node));
      }
      return rectCache.get(node.id);
    };

    const sideBuckets = new Map();
    const addPortReq = (nodeId, side, item) => {
      const key = `${nodeId}::${side}`;
      if (!sideBuckets.has(key)) sideBuckets.set(key, []);
      sideBuckets.get(key).push(item);
    };

    activeEdges.forEach((edge) => {
      const fromNode = this.doc.nodes[edge.fromNodeId];
      const toNode = this.doc.nodes[edge.toNodeId];
      if (!fromNode || !toNode) return;
      const r1 = getRect(fromNode);
      const r2 = getRect(toNode);
      const { fromSide, toSide } = this.classifyEdgeSides(r1, r2);
      portMap.set(edge.id, { fromSide, toSide, x1: null, y1: null, x2: null, y2: null });

      addPortReq(fromNode.id, fromSide, {
        edgeId: edge.id,
        role: 'from',
        fromNodeId: fromNode.id,
        toNodeId: toNode.id,
        fromSide,
        toSide,
        selfRect: r1,
        otherRect: r2
      });
      addPortReq(toNode.id, toSide, {
        edgeId: edge.id,
        role: 'to',
        fromNodeId: fromNode.id,
        toNodeId: toNode.id,
        fromSide,
        toSide,
        selfRect: r2,
        otherRect: r1
      });
    });

    sideBuckets.forEach((items, bucketKey) => {
      const side = bucketKey.split('::')[1];
      const count = items.length;
      const r = items[0].selfRect;

      if (side === 'left' || side === 'right') {
        items.forEach((it) => {
          it.targetY = computeMutualPortTargetY(it.selfRect, it.otherRect);
          it.orderY = it.otherRect.h > 80 ? it.otherRect.headerY : it.otherRect.cy;
        });

        items.sort(
          (a, b) =>
            a.targetY - b.targetY ||
            a.orderY - b.orderY ||
            a.otherRect.cx - b.otherRect.cx
        );

        const fixedX = side === 'right' ? r.right : r.left;
        const minY = r.top + Math.min(18, r.h * 0.28);
        const maxY = Math.max(minY, r.bottom - Math.min(18, r.h * 0.28));
        const ys = solve1DProjectedPorts(
          items.map((it) => it.targetY),
          minY,
          maxY,
          14
        );

        items.forEach((it, idx) => {
          const p = portMap.get(it.edgeId);
          const portY = ys[idx];
          if (it.role === 'from') {
            p.x1 = fixedX;
            p.y1 = portY;
          } else {
            p.x2 = fixedX;
            p.y2 = portY;
          }
        });
      } else {
        items.sort((a, b) => {
          const dx = a.otherRect.cx - b.otherRect.cx;
          if (Math.abs(dx) > 4) return dx;
          return a.otherRect.cy - b.otherRect.cy;
        });

        const fixedY = side === 'bottom' ? r.bottom : r.top;
        const minX = r.left + 22;
        const maxX = Math.max(minX + 8, r.right - 22);
        const availW = Math.max(8, maxX - minX);
        const step = count > 1 ? Math.min(22, availW / (count - 1)) : 0;
        const totalSpan = step * (count - 1);
        const startX = Math.max(minX, Math.min(maxX - totalSpan, r.cx - totalSpan / 2));

        items.forEach((it, idx) => {
          const p = portMap.get(it.edgeId);
          const portX = Math.round(count === 1 ? r.cx : startX + idx * step);
          if (it.role === 'from') {
            p.x1 = portX;
            p.y1 = fixedY;
          } else {
            p.x2 = portX;
            p.y2 = fixedY;
          }
        });
      }
    });

    return portMap;
  }

  computeArrowGeometry(fromNode, toNode, portInfo = null, visibleRectsMap = null, edgeId = null) {
    const r1 = visibleRectsMap && visibleRectsMap.has(fromNode.id) ? visibleRectsMap.get(fromNode.id) : this.getNodeRect(fromNode);
    const r2 = visibleRectsMap && visibleRectsMap.has(toNode.id) ? visibleRectsMap.get(toNode.id) : this.getNodeRect(toNode);
    const sides = portInfo || this.classifyEdgeSides(r1, r2);
    const fromSide = sides.fromSide;
    const toSide = sides.toSide;

    let x1 = portInfo && typeof portInfo.x1 === 'number' ? portInfo.x1 : null;
    let y1 = portInfo && typeof portInfo.y1 === 'number' ? portInfo.y1 : null;
    let x2 = portInfo && typeof portInfo.x2 === 'number' ? portInfo.x2 : null;
    let y2 = portInfo && typeof portInfo.y2 === 'number' ? portInfo.y2 : null;

    if (x1 === null || y1 === null) {
      if (fromSide === 'right') {
        x1 = r1.right;
        y1 = r1.cy;
      } else if (fromSide === 'left') {
        x1 = r1.left;
        y1 = r1.cy;
      } else if (fromSide === 'bottom') {
        x1 = r1.cx;
        y1 = r1.bottom;
      } else {
        x1 = r1.cx;
        y1 = r1.top;
      }
    }

    if (x2 === null || y2 === null) {
      if (toSide === 'left') {
        x2 = r2.left;
        y2 = r2.cy;
      } else if (toSide === 'right') {
        x2 = r2.right;
        y2 = r2.cy;
      } else if (toSide === 'top') {
        x2 = r2.cx;
        y2 = r2.top;
      } else {
        x2 = r2.cx;
        y2 = r2.bottom;
      }
    }

    let cx1;
    let cy1;
    let cx2;
    let cy2;
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);

    if (fromSide === 'right' || fromSide === 'left') {
      const outDirX = fromSide === 'right' ? 1 : -1;
      const inDirX = toSide === 'left' ? -1 : toSide === 'right' ? 1 : -outDirX;
      const tLen = Math.max(40, Math.min(200, dx * 0.45));
      cx1 = Math.round(x1 + outDirX * tLen);
      cy1 = y1;
      cx2 = Math.round(x2 + inDirX * tLen);
      cy2 = y2;

      // P3b: Optional C1-smooth pre-reserved corridor curve for long-span edges whose single Bezier pierces a card
      if (dx > 280 && edgeId && this.doc && this.doc.edgeCorridors && this.doc.edgeCorridors[edgeId]) {
        const corridor = this.doc.edgeCorridors[edgeId];
        const shiftFn = (baseY) => this.getTransientCorridorShiftForEdge(fromNode.id, baseY);
        const corrGeom = computePreReservedCorridorPath(
          x1,
          y1,
          cx1,
          cy1,
          cx2,
          cy2,
          x2,
          y2,
          fromNode,
          toNode,
          corridor,
          shiftFn,
          visibleRectsMap
        );
        if (corrGeom) {
          return { x1, y1, cx1, cy1, cx2, cy2, x2, y2, midX: corrGeom.midX, midY: corrGeom.midY, dPath: corrGeom.dPath };
        }
      }

      // Cross-layer obstacle avoidance for long horizontal arrows (visible nodes only)
      if (dx > 280) {
        const minSpanX = Math.min(x1, x2) + 28;
        const maxSpanX = Math.max(x1, x2) - 28;
        const obsRects = [];
        if (visibleRectsMap && visibleRectsMap.size > 0) {
          visibleRectsMap.forEach((ro, oid) => {
            if (oid !== fromNode.id && oid !== toNode.id) obsRects.push(ro);
          });
        } else {
          Object.values(this.doc.nodes || {}).forEach((obs) => {
            if (obs && obs.id !== fromNode.id && obs.id !== toNode.id) {
              obsRects.push(this.getNodeRect(obs));
            }
          });
        }
        obsRects.forEach((ro) => {
          if (ro.right < minSpanX || ro.left > maxSpanX) return;
          const t = Math.max(0.15, Math.min(0.85, (ro.cx - x1) / (x2 - x1 || 1)));
          const mt = 1 - t;
          const curveY =
            mt * mt * mt * y1 +
            3 * mt * mt * t * cy1 +
            3 * mt * t * t * cy2 +
            t * t * t * y2;
          if (curveY >= ro.top - 8 && curveY <= ro.bottom + 8) {
            const detourTop = ro.top - 26;
            const detourBottom = ro.bottom + 26;
            const targetDetour =
              Math.abs(curveY - detourTop) <= Math.abs(detourBottom - curveY) ? detourTop : detourBottom;
            const deltaY = targetDetour - curveY;
            const w1 = Math.min(1.15, Math.max(0.25, 1.35 - t));
            const w2 = Math.min(1.15, Math.max(0.25, 0.35 + t));
            cy1 = Math.round(cy1 + deltaY * w1 * 0.72);
            cy2 = Math.round(cy2 + deltaY * w2 * 0.72);
          }
        });
      }
    } else {
      const outDirY = fromSide === 'bottom' ? 1 : -1;
      const inDirY = toSide === 'top' ? -1 : toSide === 'bottom' ? 1 : -outDirY;
      const tLen = Math.max(36, Math.min(160, dy * 0.45));
      cx1 = x1;
      cy1 = Math.round(y1 + outDirY * tLen);
      cx2 = x2;
      cy2 = Math.round(y2 + inDirY * tLen);
    }

    const midX = Math.round(0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2);
    const midY = Math.round(0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2);
    const dPath = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
    return { x1, y1, cx1, cy1, cx2, cy2, x2, y2, midX, midY, dPath };
  }

  buildProblemTagIndex() {
    const index = new Map();
    const probs = this.doc && this.doc.problems ? this.doc.problems : [];
    for (let i = 0; i < probs.length; i++) {
      const p = probs[i];
      const tags = p && p.tags ? p.tags : [];
      const seenForProb = new Set();
      for (let j = 0; j < tags.length; j++) {
        const raw = stripMarkup(String(tags[j] || '')).trim();
        const tl = raw.toLowerCase();
        if (!tl || seenForProb.has(tl)) continue;
        seenForProb.add(tl);
        let bucket = index.get(tl);
        if (!bucket) {
          bucket = [];
          index.set(tl, bucket);
        }
        bucket.push({ prob: p, order: i, rawTag: raw });
      }
    }
    return index;
  }

  queryProblemTagIndex(rawTitleOrTag, tagIndex = null) {
    if (!rawTitleOrTag) return [];
    const key = stripMarkup(String(rawTitleOrTag)).trim().toLowerCase();
    if (!key) return [];
    const idx = tagIndex || this.buildProblemTagIndex();
    const bucket = idx.get(key);
    if (!bucket || bucket.length === 0) return [];
    return bucket.map((item) => item.prob);
  }

  /**
   * Find all problems tagged with a Title Block's tag (Requirement 5.2 & 5.3):
   * - In Independent Mindmap: matches problems in this mindmap's `this.doc.problems`.
   * - In Mindmap Universe: matches all problems across the Universe Problem Set (`this.doc.problems`).
   */
  getProblemsTaggedForNode(node, tagIndex = null) {
    if (!node || !node.title) return [];
    return this.queryProblemTagIndex(node.title, tagIndex);
  }

  /**
   * 6. Render Title Blocks:
   * - Apple Spotlight-style hover action icons (hidden by default, shown on hover, suppressed when Shift is pressed - Req 1)
   * - Multi-Subgroup badges on top-left when belonging to multiple subgroups (Req 3.1)
   * - Fast Triple-Click to isolate/exit Spanned Mindmap (Req 3.7)
   * - Right-Click Context Menu on Title Block with Enable/Disable Title Anchor & Scrollable Subgroup Checklist (Req 3.5 & 5.1)
   * - Header "Problem Set" button opening a scrollable problem link list (Req 5.2 & 5.3)
   */
  renderNodes(visibleNodeIds) {
    this.nodesLayerEl.innerHTML = '';
    if (!this.nodeDomMap) this.nodeDomMap = new Map();
    this.nodeDomMap.clear();
    if (!this.nodeDimCache) this.nodeDimCache = new Map();
    this.nodeDimCache.clear();
    const nodePassTagIndex = this.buildProblemTagIndex();

    const activeArrow = this.selectedEdgeId
      ? (this.doc.edges || []).find((e) => e.id === this.selectedEdgeId)
      : null;

    Object.values(this.doc.nodes).forEach((node) => {
      const nodeEl = document.createElement('div');
      this.nodeDomMap.set(node.id, nodeEl);
      if (!visibleNodeIds.has(node.id)) {
        nodeEl.className = 'lmm-node lmm-completely-hidden';
        this.nodesLayerEl.appendChild(nodeEl);
        return;
      }

      const classes = ['lmm-node'];
      if (this.selectedNodeIds.has(node.id)) classes.push('is-selected');
      if (node.needsEdit) classes.push('is-needs-edit');
      if (this.connectArrowType && this.connectSourceNodeId === node.id) classes.push('is-connect-source');
      if (Array.from(this.openPopupKeys || []).some((k) => k.includes(node.id))) classes.push('has-open-popup');

      let roleBadgeText = null;
      let roleBadgeClass = '';
      if (activeArrow) {
        if (activeArrow.fromNodeId === node.id || activeArrow.toNodeId === node.id) {
          if (activeArrow.type === 'uni') {
            if (activeArrow.fromNodeId === node.id) {
              classes.push('is-arrow-cause');
              roleBadgeText = 'CAUSE';
              roleBadgeClass = 'is-cause';
            } else {
              classes.push('is-arrow-effect');
              roleBadgeText = 'EFFECT';
              roleBadgeClass = 'is-effect';
            }
          } else {
            classes.push('is-arrow-endpoint');
          }
        }
      }

      nodeEl.className = classes.join(' ');
      nodeEl.setAttribute('data-node-id', node.id);
      nodeEl.style.left = `${node.x}px`;
      nodeEl.style.top = `${node.y}px`;
      if (typeof node.width === 'number' && node.width >= 80) {
        nodeEl.style.width = `${node.width}px`;
      } else {
        nodeEl.style.width = '240px';
      }
      if (typeof node.height === 'number' && node.height >= 28) {
        nodeEl.style.height = `${node.height}px`;
      } else {
        nodeEl.style.height = 'auto';
      }
      if (node.color) nodeEl.style.backgroundColor = node.color;

      // 8-Directional Resize Handles
      this.attachEightWayNodeResizers(nodeEl, node);

      if (roleBadgeText) {
        const badge = document.createElement('div');
        badge.className = `lmm-cause-effect-badge ${roleBadgeClass}`;
        badge.textContent = roleBadgeText;
        nodeEl.appendChild(badge);
      }

      // Header Row
      const headerEl = document.createElement('div');
      headerEl.className = 'lmm-node-header';
      headerEl.setAttribute('data-lmm-owner-type', 'node-title');
      headerEl.setAttribute('data-lmm-owner-id', node.id);

      // Prevent Shift+Click from triggering browser text selection across nodes (Requirement 3a fix!)
      headerEl.addEventListener('mousedown', (ev) => {
        if (ev.shiftKey) {
          ev.preventDefault();
          const sel = window.getSelection();
          if (sel) sel.removeAllRanges();
        }
      });

      // Right-Click Context Menu on Title Block (Requirement 3.5 & 5.1)
      headerEl.addEventListener('contextmenu', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (!this.selectedNodeIds.has(node.id)) {
          this.selectedNodeIds = new Set([node.id]);
        }
        this.showNodeContextMenu(ev.clientX, ev.clientY, node);
      });

      const drag = document.createElement('span');
      drag.className = 'lmm-node-drag-handle';
      drag.textContent = '⋮⋮';
      drag.title = 'Drag Block';
      this.setupNodeDragging(drag, node, nodeEl);
      headerEl.appendChild(drag);

      // Title Editing or Display
      if (this.canEditDirectly() && this.editingNodeTitleId === node.id) {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'lmm-node-title-input';
        inp.value = node.title;
        inp.addEventListener('click', (ev) => ev.stopPropagation());

        this.attachDualAutocomplete(inp, {
          isTitleInput: true,
          nodeId: node.id,
          placement: 'right',
          onCommitText: (val) => {
            node.title = stripMarkup(val);
          }
        });

        inp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' && ev.shiftKey) {
            ev.preventDefault();
            ev.stopPropagation();
            this.autocompleteEl.style.display = 'none';
            node.drawerOpen = true;
            this.activeEditingSection = { nodeId: node.id, fieldKey: 'globalDef' };
            this.pendingFocusDrawerField = { nodeId: node.id, fieldKey: 'globalDef' };
            this.commitNodeTitleEdit(node, inp.value);
          } else if (ev.key === 'Enter' && this.autocompleteEl.style.display === 'none') {
            ev.preventDefault();
            this.commitNodeTitleEdit(node, inp.value);
          } else if (ev.key === 'Escape') {
            this.editingNodeTitleId = null;
            this.renderAll();
          }
        });
        inp.addEventListener('blur', () => {
          setTimeout(() => {
            if (this.editingNodeTitleId === node.id) {
              this.commitNodeTitleEdit(node, inp.value);
            }
          }, 180);
        });

        headerEl.appendChild(inp);
        const targetTitleNodeId = node.id;
        this.syncTransientGeometryNow(() => {
          if (!this.rootEl || !this.rootEl.isConnected || !inp.isConnected) return;
          if (this.app && this.app.workspace && this.app.workspace.activeLeaf?.view !== this) return;
          if (this.editingNodeTitleId !== targetTitleNodeId) return;
          inp.focus({ preventScroll: true });
          inp.select();
          const liveNode = this.doc && this.doc.nodes ? this.doc.nodes[targetTitleNodeId] : null;
          if (liveNode) this.ensureNodeVisibleInViewport(liveNode, { focusEl: inp, onlyIfClipped: true });
        }, { tag: 'nav' });
      } else {
        const titleWrap = document.createElement('div');
        titleWrap.className = 'lmm-node-title-display' + (node.isTitleAnchor ? ' is-title-anchor' : '');
        renderRichContent(titleWrap, stripMarkup(node.title), this, {
          ownerType: 'node-title-plain',
          ownerId: node.id,
          field: 'title',
          placeholder: 'Untitled'
        });

        const titlePopupUid = `title_anchor_${node.id}`;
        if (node.isTitleAnchor && this.openPopupKeys.has(titlePopupUid)) {
          const zeroBox = document.createElement('span');
          zeroBox.className = 'lmm-popup-zero-box';
          const card = document.createElement('div');
          card.className = 'lmm-popup-card';
          card.setAttribute('data-popup-uid', titlePopupUid);
          card.addEventListener('click', (ev) => ev.stopPropagation());

          const head = document.createElement('div');
          head.className = 'lmm-popup-card-header';
          const tSpan = document.createElement('span');
          tSpan.className = 'lmm-popup-card-title';
          renderInlineRichLabel(tSpan, node.title);

          const rightControls = document.createElement('span');
          rightControls.style.display = 'inline-flex';
          rightControls.style.alignItems = 'center';
          rightControls.style.gap = '4px';
          rightControls.style.flexShrink = '0';

          const obsLink = document.createElement('a');
          obsLink.className = 'lmm-obsidian-link-badge';
          obsLink.textContent = formatObsidianBadgeLabel(node.title);
          obsLink.title = `Open Obsidian Note [[${node.title}]] in reference folder`;
          obsLink.addEventListener('click', async (ev) => {
            ev.stopPropagation();
            await this.openOrSyncObsidianAnchorNote(node.title, this.getCombinedDefinitionForNode(node), {
              shouldOpenNote: true,
              isFirstCreation: false
            });
          });

          const closeBtn = document.createElement('button');
          closeBtn.className = 'lmm-mini-icon-btn';
          closeBtn.innerHTML = ICONS.close;
          closeBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            this.closePopupUid(titlePopupUid, card);
          });

          rightControls.append(obsLink, closeBtn);
          head.append(tSpan, rightControls);
          card.appendChild(head);

          const body = document.createElement('div');
          const combinedDef = this.getCombinedDefinitionForNode(node);
          renderRichContent(body, combinedDef, this, {
            ownerType: 'node-title-popup',
            ownerId: node.id,
            field: 'def'
          });
          card.appendChild(body);

          if (this.problemLinkageActive) {
            const linkedBox = this.buildLinkedProblemsDOM(node.title);
            if (linkedBox) card.appendChild(linkedBox);
          }

          zeroBox.appendChild(card);
          titleWrap.appendChild(zeroBox);
        }

        headerEl.appendChild(titleWrap);
      }

      // Apple Spotlight-Style Right Icons (Requirement 1, 5.1, 5.2, 5.3):
      // - No "Cancel Title Anchor" button here (moved to Right-Click Context Menu per 5.1).
      // - Instead, features the "Open Problem Set" button (5.2 & 5.3), Title Popup button, and Drawer Chevron!
      const iconsWrap = document.createElement('div');
      iconsWrap.className = 'lmm-node-header-icons';

      const taggedProblems = this.getProblemsTaggedForNode(node, nodePassTagIndex);
      const isProbSetOpen = this.problemsPaneOpen && this.problemsFilterNodeId === node.id;
      const probSetBtn = document.createElement('button');
      probSetBtn.className = 'lmm-mini-icon-btn' + (isProbSetOpen || taggedProblems.length > 0 ? ' is-active' : '');
      probSetBtn.innerHTML = ICONS.problemsPanel;
      probSetBtn.title = `Open Tagged Problems (${taggedProblems.length}) (Cmd+Shift+P)`;
      probSetBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.openProblemsPaneForNode(node.id, { fromShortcut: false });
      });
      iconsWrap.appendChild(probSetBtn);

      if (node.isTitleAnchor) {
        const popToggleBtn = document.createElement('button');
        popToggleBtn.className = 'lmm-mini-icon-btn';
        popToggleBtn.innerHTML = ICONS.popup;
        popToggleBtn.title = 'Toggle Title Definition Popup Box';
        popToggleBtn.setAttribute('data-popup-trigger-uid', `title_anchor_${node.id}`);
        popToggleBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const key = `title_anchor_${node.id}`;
          if (this.openPopupKeys.has(key)) this.closePopupUid(key);
          else {
            this.openPopupKeys.add(key);
            this.renderAll();
          }
        });
        iconsWrap.appendChild(popToggleBtn);
      }

      const drawerChevron = document.createElement('button');
      drawerChevron.className = 'lmm-mini-icon-btn lmm-drawer-chevron-btn';
      drawerChevron.innerHTML = node.drawerOpen ? ICONS.chevronUp : ICONS.chevronDown;
      drawerChevron.title = node.drawerOpen ? 'Collapse Details' : 'Expand Details';
      drawerChevron.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const hadAnyDrawerOpen = Object.values(this.doc.nodes || {}).some((n) => Boolean(n.drawerOpen));
        node.drawerOpen = !node.drawerOpen;
        this.navTempExpandedNodeId = null;
        this.navLastEdge = null;
        if (!node.drawerOpen) this.navEditedPinnedNodeIds.delete(node.id);
        this.patchSingleNodeDrawerInPlace(node.id, { checkToolbarToggle: true, hadAnyDrawerOpen });
      });
      iconsWrap.appendChild(drawerChevron);

      headerEl.appendChild(iconsWrap);

      // Single-Click (Toggle Drawer) & Instant Double-Click (Edit Title) Handler on Header
      const enterHeaderTitleEdit = (ev) => {
        if (ev) {
          ev.preventDefault();
          ev.stopPropagation();
        }
        const tracker = this.nodeClickTracker;
        if (tracker.singleClickTimer) {
          clearTimeout(tracker.singleClickTimer);
          tracker.singleClickTimer = null;
        }
        tracker.count = 0;
        const sel = window.getSelection();
        if (sel) sel.removeAllRanges();

        if (this.editingProblemId && node.isTitleAnchor) {
          this.addTagToProblem(this.editingProblemId, node.title);
          return;
        }
        if (!this.isUniverseView && this.mode !== 'edit') return;
        this.guardUniverseEdit(() => {
          this.selectedNodeIds = new Set([node.id]);
          this.editingNodeTitleId = node.id;
          this.renderAll();
        });
      };

      headerEl.addEventListener('dblclick', (ev) => {
        if (ev.shiftKey) return;
        enterHeaderTitleEdit(ev);
      });

      headerEl.addEventListener('click', (ev) => {
        // 1. Shift+Click Multi-Selection (Always works regardless of subgroup membership)
        if (ev.shiftKey) {
          ev.preventDefault();
          ev.stopPropagation();
          if (this.selectedNodeIds.has(node.id)) {
            if (this.selectedNodeIds.size > 1) this.selectedNodeIds.delete(node.id);
          } else {
            this.selectedNodeIds.add(node.id);
          }
          nodeEl.classList.toggle('is-selected', this.selectedNodeIds.has(node.id));
          if (node.drawerOpen && this.canEditDirectly()) {
            this.patchSingleNodeDrawerInPlace(node.id);
          } else {
            this.renderSolidArrows(this.computeVisibleNodeSet());
          }
          return;
        }

        if (this.connectArrowType && !this.isUniverseView) {
          this.handleConnectArrowNodeClick(node.id);
          return;
        }

        // Treat rapid 2nd click as instant double-click before browser text-selection guard can swallow it
        const now = Date.now();
        const tracker = this.nodeClickTracker;
        const isRapidSecondClick = ev.detail >= 2 || (tracker.nodeId === node.id && now - tracker.lastTime < 340);
        if (isRapidSecondClick) {
          enterHeaderTitleEdit(ev);
          return;
        }

        // Ignore click only if user deliberately dragged a text selection on a single click
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.toString().trim()) return;

        tracker.nodeId = node.id;
        tracker.count = 1;
        tracker.lastTime = now;

        if (tracker.singleClickTimer) {
          clearTimeout(tracker.singleClickTimer);
          tracker.singleClickTimer = null;
        }

        // Single-Click: Select node & toggle drawer after brief delay to distinguish from dblclick
        this.focusedProblemId = null;
        const prevSelectedIds = Array.from(this.selectedNodeIds || []);
        this.selectedNodeIds = new Set([node.id]);
        prevSelectedIds.forEach((pid) => {
          if (pid === node.id) return;
          const pEl = this.nodeDomMap && this.nodeDomMap.get(pid);
          if (pEl) pEl.classList.remove('is-selected');
        });
        nodeEl.classList.add('is-selected');
        tracker.singleClickTimer = setTimeout(() => {
          tracker.singleClickTimer = null;
          if (tracker.count !== 1) return;
          tracker.count = 0;
          let closedPopup = false;
          for (const k of Array.from(this.openPopupKeys)) {
            if (k.includes(node.id)) {
              this.openPopupKeys.delete(k);
              closedPopup = true;
            }
          }
          if (closedPopup) {
            this.renderAll();
            return;
          }
          if (this.canEditDirectly()) {
            prevSelectedIds.forEach((pid) => {
              if (pid !== node.id && this.doc.nodes[pid] && this.doc.nodes[pid].drawerOpen) {
                this.patchSingleNodeDrawerInPlace(pid);
              }
            });
          }
          const hadAnyDrawerOpen = Object.values(this.doc.nodes || {}).some((n) => Boolean(n.drawerOpen));
          node.drawerOpen = !node.drawerOpen;
          this.navTempExpandedNodeId = null;
          this.navLastEdge = null;
          if (!node.drawerOpen) this.navEditedPinnedNodeIds.delete(node.id);
          this.patchSingleNodeDrawerInPlace(node.id, { checkToolbarToggle: true, hadAnyDrawerOpen });
        }, 210);
      });

      nodeEl.appendChild(headerEl);

      // Corner Unreviewed / Tagged Problem Badge (Dual-Layer Visual Separation)
      this.updateSingleNodeProblemBadge(nodeEl, node, taggedProblems);

      // 4-Section Collapsible Node Drawer
      if (node.drawerOpen) {
        const drawerEl = this.buildNodeFourPartDrawerDOM(node, nodePassTagIndex);
        if (drawerEl) nodeEl.appendChild(drawerEl);
      }

      this.nodesLayerEl.appendChild(nodeEl);
    });

    flushRenderMathNow();
    this.refreshNodeDimensionsCache(visibleNodeIds);
  }

  /**
   * Right-Click Context Menu on Title Block (Requirements 3.5, 3.7, 5.1):
   * - 5.1: Enable / Disable Title Anchor
   * - 3.7: Isolate / Exit Spanned Mindmap
   * - 3.5: Create a New Subgroup for this block OR check/uncheck from a scrollable Subgroup Checklist
   *        (listing current mindmap's subgroups first, then other Universe subgroups, displaying full names)
   */
  showNodeContextMenu(clientX, clientY, node) {
    this.hidePopovers();
    const menuEl = document.createElement('div');
    menuEl.className = 'lmm-context-menu';
    menuEl.style.left = `${Math.min(window.innerWidth - 280, Math.max(10, clientX))}px`;
    menuEl.style.top = `${Math.min(window.innerHeight - 360, Math.max(10, clientY))}px`;
    menuEl.addEventListener('click', (ev) => ev.stopPropagation());

    // 1. Requirement 5.1: Enable / Disable Title Anchor in Right-Click Context Menu
    const anchorItem = document.createElement('div');
    anchorItem.className = 'lmm-context-menu-item';
    anchorItem.innerHTML = `<span>${node.isTitleAnchor ? 'Disable Title Anchor' : 'Enable Title Anchor'}</span>${
      node.isTitleAnchor ? ICONS.anchorOff : ICONS.anchorOn
    }`;
    anchorItem.addEventListener('click', () => {
      menuEl.remove();
      this.guardUniverseEdit(() => {
        node.isTitleAnchor = !node.isTitleAnchor;
        if (!node.isTitleAnchor) {
          if (this.isUniverseView) {
            delete this.doc.popupDictionary[node.title];
            this.doc.invokedAnchorKeys = (this.doc.invokedAnchorKeys || []).filter((k) => k !== node.title);
            this.universeStagedOps.push({ type: 'delete-anchor', key: node.title });
          } else {
            const entry = this.doc.popupDictionary[node.title];
            delete this.doc.popupDictionary[node.title];
            this.doc.invokedAnchorKeys = (this.doc.invokedAnchorKeys || []).filter((k) => k !== node.title);
            this.deleteObsidianAnchorNoteForMindmap(node.title, entry);
          }
        } else {
          this.syncNodeDefinitionToAnchor(node, { isFirstCreation: !isDefaultPlaceholderTitle(node.title) });
        }
        this.persistChanges(true);
        this.renderAll();
      });
    });
    menuEl.appendChild(anchorItem);

    // 2. Open Tagged Problems Panel
    const probItem = document.createElement('div');
    probItem.className = 'lmm-context-menu-item';
    const taggedCount = this.getProblemsTaggedForNode(node).length;
    probItem.innerHTML = `<span>Open Problem Set (${taggedCount})</span>${ICONS.problemsPanel}`;
    probItem.addEventListener('click', () => {
      menuEl.remove();
      this.openProblemsPaneForNode(node.id, { fromShortcut: false });
    });
    menuEl.appendChild(probItem);

    // 3. Isolate / Exit Spanned Mindmap (Requirement 3.7)
    const spanItem = document.createElement('div');
    spanItem.className = 'lmm-context-menu-item';
    const isSpanned = this.spannedNodeId === node.id;
    spanItem.innerHTML = `<span>${isSpanned ? 'Exit Spanned Mindmap' : 'Open Spanned Mindmap (Triple-Click)'}</span>${ICONS.spanTree}`;
    spanItem.addEventListener('click', () => {
      menuEl.remove();
      this.spannedNodeId = isSpanned ? null : node.id;
      this.renderAll();
    });
    menuEl.appendChild(spanItem);

    // 3.5 Toggle Needs Edit Flag (Cmd+Shift+E)
    const flagItem = document.createElement('div');
    flagItem.className = 'lmm-context-menu-item';
    flagItem.innerHTML = `<span>${node.needsEdit ? 'Clear Needs Edit Flag (⌘⇧E)' : 'Toggle Needs Edit Flag (⌘⇧E)'}</span>${ICONS.flag}`;
    flagItem.addEventListener('click', () => {
      menuEl.remove();
      if (this.isUniverseView && !this.universeSafeEditMode) {
        this.promptEnterUniverseSafeEditModal(() => {
          this.toggleNodesNeedsEditInPlace([node.id]);
        });
        return;
      }
      this.toggleNodesNeedsEditInPlace([node.id]);
    });
    menuEl.appendChild(flagItem);

    // 4. Requirement 3.4 & 3.5: Subgroup Creation & Scrollable Subgroup Checklist (Independent Mindmaps Only)
    if (!this.isUniverseView) {
      const div1 = document.createElement('div');
      div1.className = 'lmm-context-menu-divider';
      menuEl.appendChild(div1);

      const targetNodeIds = this.selectedNodeIds.has(node.id)
        ? Array.from(this.selectedNodeIds)
        : [node.id];

      const newSgItem = document.createElement('div');
      newSgItem.className = 'lmm-context-menu-item';
      newSgItem.innerHTML = `<span>+ New Subgroup for Block${targetNodeIds.length > 1 ? 's' : ''}...</span>${ICONS.subgroup}`;
      newSgItem.addEventListener('click', () => {
        menuEl.remove();
        this.openSubgroupModal(targetNodeIds);
      });
      menuEl.appendChild(newSgItem);

      // Scrollable Subgroup Checklist: Local Subgroups first, then other Universe Subgroups (Requirement 3.5)
      const localSubgroups = this.doc.subgroups || [];
      const localNamesLower = new Set(localSubgroups.map((g) => g.name.toLowerCase()));
      const universeSubgroups = Object.values(this.plugin.universe.subgroups || {}).filter(
        (uSg) => uSg && uSg.name && !localNamesLower.has(uSg.name.toLowerCase())
      );

      if (localSubgroups.length > 0 || universeSubgroups.length > 0) {
        const scrollWrap = document.createElement('div');
        scrollWrap.className = 'lmm-context-subgroup-scroll';

        if (localSubgroups.length > 0) {
          const lbl1 = document.createElement('div');
          lbl1.className = 'lmm-context-menu-section-label';
          lbl1.textContent = 'Subgroups in This Mindmap';
          scrollWrap.appendChild(lbl1);

          localSubgroups.forEach((sg, idx) => {
            const row = document.createElement('label');
            row.className = 'lmm-context-subgroup-row';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = targetNodeIds.every((nid) => (sg.nodeIds || []).includes(nid));
            cb.addEventListener('change', (ev) => {
              if (ev.target.checked) {
                const set = new Set([...(sg.nodeIds || []), ...targetNodeIds]);
                sg.nodeIds = Array.from(set);
              } else {
                sg.nodeIds = (sg.nodeIds || []).filter((id) => !targetNodeIds.includes(id));
              }
              this.persistChanges(true);
              this.renderAll();
            });

            const dot = document.createElement('span');
            dot.className = 'lmm-subgroup-swatch';
            dot.style.backgroundColor = sg.color || pickSubgroupColor(idx);

            const nameSpan = document.createElement('span');
            nameSpan.style.flex = '1';
            nameSpan.textContent = sg.name;

            row.append(cb, dot, nameSpan);
            scrollWrap.appendChild(row);
          });
        }

        if (universeSubgroups.length > 0) {
          const lbl2 = document.createElement('div');
          lbl2.className = 'lmm-context-menu-section-label';
          lbl2.textContent = 'Other Subgroups in Universe';
          scrollWrap.appendChild(lbl2);

          universeSubgroups.forEach((uSg, idx) => {
            const row = document.createElement('label');
            row.className = 'lmm-context-subgroup-row';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = false;
            cb.addEventListener('change', (ev) => {
              if (ev.target.checked) {
                let existing = (this.doc.subgroups || []).find(
                  (g) => g.name.toLowerCase() === uSg.name.toLowerCase()
                );
                if (!existing) {
                  existing = {
                    id: uid('sg'),
                    name: uSg.name,
                    color: uSg.color || pickSubgroupColor(localSubgroups.length + idx),
                    nodeIds: [...targetNodeIds]
                  };
                  this.doc.subgroups.push(existing);
                  this.checkedSubgroupIds.add(existing.id);
                } else {
                  existing.nodeIds = Array.from(new Set([...existing.nodeIds, ...targetNodeIds]));
                }
                this.persistChanges(true);
                menuEl.remove();
                this.renderAll();
              }
            });

            const dot = document.createElement('span');
            dot.className = 'lmm-subgroup-swatch';
            dot.style.backgroundColor = uSg.color || pickSubgroupColor(idx);

            const nameSpan = document.createElement('span');
            nameSpan.style.flex = '1';
            nameSpan.textContent = uSg.name;

            row.append(cb, dot, nameSpan);
            scrollWrap.appendChild(row);
          });
        }

        menuEl.appendChild(scrollWrap);
      }
    }

    // 5. Delete Selected Block(s)
    const delDivider = document.createElement('div');
    delDivider.className = 'lmm-context-menu-divider';
    menuEl.appendChild(delDivider);

    const selCount = this.selectedNodeIds.size > 0 ? this.selectedNodeIds.size : 1;
    const delItem = document.createElement('div');
    delItem.className = 'lmm-context-menu-item is-danger';
    delItem.innerHTML = `<span>${
      selCount > 1 ? `Delete Selected Blocks (${selCount})` : 'Delete Selected Block'
    }</span>${ICONS.trash}`;
    delItem.addEventListener('click', () => {
      menuEl.remove();
      this.guardUniverseEdit(() => {
        this.deleteSelectedNodes();
      });
    });
    menuEl.appendChild(delItem);

    document.body.appendChild(menuEl);
    this.activeContextMenuEl = menuEl;
    setTimeout(() => {
      window.addEventListener('click', () => menuEl.remove(), { once: true });
    }, 10);
  }

  /**
   * 8-Directional Node Resize Handles
   */
  attachEightWayNodeResizers(nodeEl, node) {
    const dirs = ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'];
    dirs.forEach((dir) => {
      const handle = document.createElement('div');
      handle.className = `lmm-node-resizer is-${dir}`;
      handle.title = 'Drag to resize block in any direction (Double-click to auto-fit height)';

      handle.addEventListener('dblclick', (ev) => {
        ev.stopPropagation();
        node.height = null;
        this.persistChanges(true);
        this.renderAll();
      });

      handle.addEventListener('mousedown', (ev) => {
        ev.stopPropagation();
        ev.preventDefault();

        const startClientX = ev.clientX;
        const startClientY = ev.clientY;
        const startX = node.x;
        const startY = node.y;
        const rect = nodeEl.getBoundingClientRect();
        const startW = typeof node.width === 'number' && node.width >= 80 ? node.width : Math.round(rect.width / this.zoom);
        const startH = typeof node.height === 'number' && node.height >= 28 ? node.height : Math.round(rect.height / this.zoom);
        const visibleSet = this.computeVisibleNodeSet();
        this.refreshNodeDimensionsCache(visibleSet);
        if (this.rootEl) this.rootEl.classList.add('is-interacting');

        let resizeFrame = null;
        const syncAfterResize = () => {
          resizeFrame = null;
          if (this.nodeDimCache) {
            const w = node.width || startW;
            const h = node.height || (nodeEl.offsetHeight > 0 ? nodeEl.offsetHeight : startH);
            this.nodeDimCache.set(node.id, { w, h });
          }
          this.computeTransientPushOffsets(visibleSet);
          this.renderSubgroups(visibleSet);
          this.renderSolidArrows(visibleSet);
        };

        const onMove = (moveEv) => {
          const dx = (moveEv.clientX - startClientX) / this.zoom;
          const dy = (moveEv.clientY - startClientY) / this.zoom;

          let newX = startX;
          let newY = startY;
          let newW = startW;
          let newH = startH;

          if (dir.includes('e')) {
            newW = Math.max(80, Math.round(startW + dx));
          }
          if (dir.includes('w')) {
            const candidateW = Math.round(startW - dx);
            if (candidateW >= 80) {
              newW = candidateW;
              newX = Math.round(startX + dx);
            } else {
              newW = 80;
              newX = Math.round(startX + (startW - 80));
            }
          }
          if (dir.includes('s')) {
            newH = Math.max(28, Math.round(startH + dy));
          }
          if (dir.includes('n')) {
            const candidateH = Math.round(startH - dy);
            if (candidateH >= 28) {
              newH = candidateH;
              newY = Math.round(startY + dy);
            } else {
              newH = 28;
              newY = Math.round(startY + (startH - 28));
            }
          }

          node.x = newX;
          node.y = newY;
          node.width = newW;
          if (dir.includes('n') || dir.includes('s')) {
            node.height = newH;
          }

          nodeEl.style.left = `${node.x}px`;
          nodeEl.style.top = `${node.y + ((this.transientNodeOffsets && this.transientNodeOffsets[node.id]) || 0)}px`;
          nodeEl.style.width = `${node.width}px`;
          if (node.height) {
            nodeEl.style.height = `${node.height}px`;
          }
          if (!resizeFrame) {
            resizeFrame = requestAnimationFrame(syncAfterResize);
          }
        };

        const onUp = () => {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          if (resizeFrame) {
            cancelAnimationFrame(resizeFrame);
            resizeFrame = null;
          }
          if (this.rootEl) this.rootEl.classList.remove('is-interacting');
          syncAfterResize();
          this.persistChanges(true);
        };

        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      });

      nodeEl.appendChild(handle);
    });
  }

  /**
   * Build the 4-Section Collapsible Drawer for a Title Block
   */
  buildNodeFourPartDrawerDOM(node, tagIndex = null) {
    const drawerEl = document.createElement('div');
    drawerEl.className = 'lmm-node-drawer';
    drawerEl.addEventListener('click', (ev) => ev.stopPropagation());

    const mapName = this.doc.mapName || 'Mindmap';

    const sectionOrder = [];
    const canEdit = this.canEditDirectly();
    const isNodeSelected = this.selectedNodeIds.has(node.id);
    const isNodeActivelyEdited = Boolean(
      canEdit && this.activeEditingSection && this.activeEditingSection.nodeId === node.id
    );

    const appendSection = (secEl) => {
      if (secEl) drawerEl.appendChild(secEl);
    };

    const buildSection = (label, fieldKey, value, onUpdate, isDef = false, isLocal = false) => {
      sectionOrder.push(fieldKey);
      const hasContent = Boolean(value && String(value).trim());
      const isActiveSection = Boolean(
        canEdit &&
          this.activeEditingSection &&
          this.activeEditingSection.nodeId === node.id &&
          this.activeEditingSection.fieldKey === fieldKey
      );

      // Hide empty sections in Reading Mode OR on unselected/unfocused blocks in Edit Mode
      if (!hasContent && !isActiveSection) {
        if (!canEdit || (!isNodeSelected && !isNodeActivelyEdited)) {
          return null;
        }
        // On a selected block in Edit Mode, render an ultra-compact 1-line pill to start editing
        const compactSec = document.createElement('div');
        compactSec.className =
          'lmm-drawer-section is-compact-empty' +
          (isDef ? ' is-def-section' : '') +
          (isLocal ? ' is-local-section' : '');
        compactSec.innerHTML = `<div class="lmm-drawer-section-header" style="margin-bottom:0;"><span>${label}</span><span style="font-size:12px;opacity:0.65;">+</span></div>`;
        compactSec.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.selectedNodeIds = new Set([node.id]);
          this.activeEditingSection = { nodeId: node.id, fieldKey };
          this.pendingFocusDrawerField = { nodeId: node.id, fieldKey };
          this.renderAll();
        });
        return compactSec;
      }

      const sec = document.createElement('div');
      sec.className =
        'lmm-drawer-section' +
        (isDef ? ' is-def-section' : '') +
        (isLocal ? ' is-local-section' : '') +
        (canEdit && !isActiveSection ? ' is-editable-section' : '') +
        (isActiveSection ? ' is-active-editing' : '');
      sec.setAttribute('data-lmm-owner-type', 'node-drawer');
      sec.setAttribute('data-lmm-owner-id', node.id);
      sec.setAttribute('data-lmm-field', fieldKey);

      const head = document.createElement('div');
      head.className = 'lmm-drawer-section-header';
      head.innerHTML = `<span>${label}</span>`;
      sec.appendChild(head);

      const rendered = document.createElement('div');
      rendered.className = 'lmm-drawer-rendered';
      renderRichContent(rendered, value, this, {
        ownerType: 'node',
        ownerId: node.id,
        field: fieldKey
      });
      sec.appendChild(rendered);

      if (this.isUniverseView && !this.universeSafeEditMode) {
        rendered.style.cursor = 'pointer';
        rendered.title = 'Double-click to enter Universe Safe Edit Mode';
        rendered.addEventListener('dblclick', (ev) => {
          ev.stopPropagation();
          this.guardUniverseEdit(() => this.renderAll());
        });
      }

      if (canEdit && !isActiveSection) {
        sec.title = 'Click to edit LaTeX source';
        sec.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (ev.target && ev.target.closest && ev.target.closest('.lmm-popup-anchor, .lmm-popup-card, .lmm-problem-link-chip')) return;
          const sel = window.getSelection();
          if (sel && !sel.isCollapsed && sel.toString().trim()) return;
          this.selectedNodeIds = new Set([node.id]);
          this.activeEditingSection = { nodeId: node.id, fieldKey };
          this.pendingFocusDrawerField = { nodeId: node.id, fieldKey };
          this.renderAll();
        });
      }

      if (isActiveSection) {
        const ta = document.createElement('textarea');
        ta.className = 'lmm-drawer-textarea';
        ta.setAttribute('data-lmm-textarea-field', fieldKey);
        ta.setAttribute('wrap', 'soft');
        ta.value = value || '';

        const adjustHeight = () => {
          ta.style.height = 'auto';
          ta.style.height = `${Math.min(220, Math.max(52, ta.scrollHeight))}px`;
        };
        setTimeout(adjustHeight, 0);

        ta.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' && ev.shiftKey) {
            ev.preventDefault();
            ev.stopPropagation();
            this.autocompleteEl.style.display = 'none';
            if (sectionOrder.length > 0) {
              const idx = sectionOrder.indexOf(fieldKey);
              const nextKey = sectionOrder[(idx + 1) % sectionOrder.length];
              this.activeEditingSection = { nodeId: node.id, fieldKey: nextKey };
              this.pendingFocusDrawerField = { nodeId: node.id, fieldKey: nextKey };
              this.flushPendingEditsSoft();
              this.patchSingleNodeDrawerInPlace(node.id);
            }
          } else if (ev.key === 'Escape') {
            ev.preventDefault();
            ev.stopPropagation();
            this.activeEditingSection = null;
            this.flushPendingEditsSoft();
            this.patchSingleNodeDrawerInPlace(node.id);
          }
        });

        let lastMeasuredNodeH = 0;
        ta.addEventListener('input', (ev) => {
          const newVal = ev.target.value;
          const nodeEl = this.nodeDomMap && this.nodeDomMap.get(node.id);
          const preInputH = nodeEl ? nodeEl.offsetHeight : 0;
          adjustHeight();
          if (typeof onUpdate === 'function') {
            onUpdate(newVal, { debounced: true });
          }
          const postTaH = nodeEl ? nodeEl.offsetHeight : 0;
          lastMeasuredNodeH = postTaH;
          if (Math.abs(postTaH - preInputH) > 1) {
            this.syncTransientGeometryNow();
          }
          if (typeof this.schedulePreviewRender === 'function') {
            this.schedulePreviewRender(
              `node:${node.id}:${fieldKey}`,
              rendered,
              newVal,
              {
                ownerType: 'node',
                ownerId: node.id,
                field: fieldKey
              },
              () => {
                const liveNodeEl = this.nodeDomMap && this.nodeDomMap.get(node.id);
                const postPreviewH = liveNodeEl ? liveNodeEl.offsetHeight : 0;
                if (Math.abs(postPreviewH - lastMeasuredNodeH) > 1) {
                  lastMeasuredNodeH = postPreviewH;
                  this.syncTransientGeometryNow();
                }
              },
              180
            );
          } else {
            renderRichContent(rendered, newVal, this, {
              ownerType: 'node',
              ownerId: node.id,
              field: fieldKey
            });
            this.syncTransientGeometryNow();
          }
        });

        ta.addEventListener('blur', () => {
          const genAtBlur = this._drawerBlurGen || 0;
          setTimeout(() => {
            if ((this._drawerBlurGen || 0) !== genAtBlur) return;
            if (this.pendingFocusDrawerField) return;
            const activeEl = document.activeElement;
            if (activeEl && this.autocompleteEl && this.autocompleteEl.contains(activeEl)) return;
            const dirtyPending = (this._dirtyRev || 0) > (this._flushedRev || 0) || Boolean(this._pendingPersistTimer);
            if (this.activeEditingSection && this.activeEditingSection.nodeId === node.id && this.activeEditingSection.fieldKey === fieldKey) {
              this.activeEditingSection = null;
              this.flushPendingEditsSoft();
              this.patchSingleNodeDrawerInPlace(node.id);
            } else if (dirtyPending) {
              this.flushPendingEditsSoft();
            }
          }, 120);
        });

        this.attachDualAutocomplete(ta, {
          isTitleInput: false,
          nodeId: node.id,
          placement: 'right',
          onCommitText: (val) => {
            adjustHeight();
            onUpdate(val, { debounced: false });
            renderRichContent(rendered, val, this, {
              ownerType: 'node',
              ownerId: node.id,
              field: fieldKey
            });
            flushRenderMathNow();
            this.syncTransientGeometryNow();
          }
        });

        if (
          this.pendingFocusDrawerField &&
          this.pendingFocusDrawerField.nodeId === node.id &&
          this.pendingFocusDrawerField.fieldKey === fieldKey
        ) {
          this.pendingFocusDrawerField = null;
          const targetDrawerNodeId = node.id;
          const targetDrawerFieldKey = fieldKey;
          this.syncTransientGeometryNow(() => {
            if (!this.rootEl || !this.rootEl.isConnected || !ta.isConnected) return;
            if (this.app && this.app.workspace && this.app.workspace.activeLeaf?.view !== this) return;
            if (
              !this.activeEditingSection ||
              this.activeEditingSection.nodeId !== targetDrawerNodeId ||
              this.activeEditingSection.fieldKey !== targetDrawerFieldKey
            ) {
              return;
            }
            ta.focus({ preventScroll: true });
            const len = ta.value.length;
            ta.setSelectionRange(len, len);
            const liveNode = this.doc && this.doc.nodes ? this.doc.nodes[targetDrawerNodeId] : null;
            if (liveNode) this.ensureNodeVisibleInViewport(liveNode, { focusEl: ta, onlyIfClipped: true });
          }, { tag: 'nav' });
        }

        sec.appendChild(ta);
      }

      return sec;
    };

    appendSection(
      buildSection(
        'Global Definition',
        'globalDef',
        node.globalDef,
        (val, updOpts = {}) => {
          node.globalDef = val;
          if (updOpts && updOpts.debounced) {
            this.syncNodeDefinitionToAnchor(node, { isFirstCreation: true, deferNoteSync: true });
            this.markDirty(`node:${node.id}:globalDef`);
            this.scheduleDebouncedPersist(800);
          } else {
            this.syncNodeDefinitionToAnchor(node, { isFirstCreation: true });
            this.persistChanges(false);
          }
        },
        true,
        false
      )
    );

    appendSection(
      buildSection(
        'Global Notes',
        'globalNotes',
        node.globalNotes,
        (val, updOpts = {}) => {
          node.globalNotes = val;
          if (updOpts && updOpts.debounced) {
            this.markDirty(`node:${node.id}:globalNotes`);
            this.scheduleDebouncedPersist(800);
          } else {
            this.persistChanges(false);
          }
        },
        false,
        false
      )
    );

    if (this.isUniverseView) {
      const extra = node.extraMapSections || {};
      Object.entries(extra).forEach(([mName, secData]) => {
        appendSection(
          buildSection(
            `def in ${mName}`,
            `mapDef_${mName}`,
            secData.def || '',
            (val, updOpts = {}) => {
              secData.def = val;
              if (updOpts && updOpts.debounced) {
                this.markDirty(`node:${node.id}:mapDef_${mName}`);
                this.scheduleDebouncedPersist(800);
              } else {
                this.persistChanges(false);
              }
            },
            true,
            true
          )
        );
        appendSection(
          buildSection(
            `${mName}`,
            `mapNotes_${mName}`,
            secData.notes || '',
            (val, updOpts = {}) => {
              secData.notes = val;
              if (updOpts && updOpts.debounced) {
                this.markDirty(`node:${node.id}:mapNotes_${mName}`);
                this.scheduleDebouncedPersist(800);
              } else {
                this.persistChanges(false);
              }
            },
            false,
            true
          )
        );
      });
    } else {
      appendSection(
        buildSection(
          `def in ${mapName}`,
          'localDef',
          node.localDef,
          (val, updOpts = {}) => {
            node.localDef = val;
            if (updOpts && updOpts.debounced) {
              this.syncNodeDefinitionToAnchor(node, { isFirstCreation: true, deferNoteSync: true });
              this.markDirty(`node:${node.id}:localDef`);
              this.scheduleDebouncedPersist(800);
            } else {
              this.syncNodeDefinitionToAnchor(node, { isFirstCreation: true });
              this.persistChanges(false);
            }
          },
          true,
          true
        )
      );

      appendSection(
        buildSection(
          `${mapName}`,
          'localNotes',
          node.localNotes,
          (val, updOpts = {}) => {
            node.localNotes = val;
            if (updOpts && updOpts.debounced) {
              this.markDirty(`node:${node.id}:localNotes`);
              this.scheduleDebouncedPersist(800);
            } else {
              this.persistChanges(false);
            }
          },
          false,
          true
        )
      );

      const uBlock = this.plugin.getUniverseBlock(node.universeBlockKey || node.title);
      if (uBlock && uBlock.mapSections && Array.isArray(node.importedMapKeys)) {
        node.importedMapKeys.forEach((otherMap) => {
          if (otherMap === mapName || !uBlock.mapSections[otherMap]) return;
          const otherSec = uBlock.mapSections[otherMap];
          const uBlkKey = node.universeBlockKey || node.title;
          appendSection(
            buildSection(
              `def in ${otherMap}`,
              `impDef_${otherMap}`,
              otherSec.def || '',
              (val, updOpts = {}) => {
                otherSec.def = val;
                if (updOpts && updOpts.debounced) {
                  if (!this._pendingImportedSections) this._pendingImportedSections = new Map();
                  this._pendingImportedSections.set(`${uBlkKey}::${otherMap}`, {
                    blockKey: uBlkKey,
                    targetMapName: otherMap,
                    secData: otherSec
                  });
                  this.markDirty(`imp:${uBlkKey}:${otherMap}`);
                  this.scheduleDebouncedPersist(800);
                } else {
                  this.plugin.updateSpecificMapSectionFromUniverse(uBlkKey, otherMap, otherSec, mapName);
                }
              },
              true,
              true
            )
          );
          appendSection(
            buildSection(
              `${otherMap}`,
              `impNotes_${otherMap}`,
              otherSec.notes || '',
              (val, updOpts = {}) => {
                otherSec.notes = val;
                if (updOpts && updOpts.debounced) {
                  if (!this._pendingImportedSections) this._pendingImportedSections = new Map();
                  this._pendingImportedSections.set(`${uBlkKey}::${otherMap}`, {
                    blockKey: uBlkKey,
                    targetMapName: otherMap,
                    secData: otherSec
                  });
                  this.markDirty(`imp:${uBlkKey}:${otherMap}`);
                  this.scheduleDebouncedPersist(800);
                } else {
                  this.plugin.updateSpecificMapSectionFromUniverse(uBlkKey, otherMap, otherSec, mapName);
                }
              },
              false,
              true
            )
          );
        });
      }

      if (this.canEditDirectly()) {
        const footer = document.createElement('div');
        footer.className = 'lmm-drawer-footer';

        const plusBtn = document.createElement('button');
        plusBtn.className = 'lmm-subtle-plus-btn';
        plusBtn.textContent = '+';
        plusBtn.title = 'Add sections from other mindmaps in Universe';
        plusBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.showImportOtherMapSectionsMenu(ev.clientX, ev.clientY, node);
        });

        footer.appendChild(plusBtn);
        drawerEl.appendChild(footer);
      }
    }

    if (this.problemLinkageActive && node.isTitleAnchor) {
      const linked = this.buildLinkedProblemsDOM(node.title, tagIndex);
      if (linked) drawerEl.appendChild(linked);
    }

    if (drawerEl.children.length === 0) {
      return null;
    }

    return drawerEl;
  }

  getCombinedDefinitionForNode(node) {
    const parts = [];
    if (node.globalDef && node.globalDef.trim()) parts.push(node.globalDef.trim());
    if (node.localDef && node.localDef.trim()) parts.push(node.localDef.trim());
    return parts.join('\n\n');
  }

  syncNodeDefinitionToAnchor(node, options = { isFirstCreation: false }) {
    if (!node.isTitleAnchor || !node.title) return;
    const key = stripMarkup(node.title).trim();
    if (!key) return;
    const combinedDef = this.getCombinedDefinitionForNode(node) || `Definition of ${key}`;
    const existingEntry = this.doc.popupDictionary[key] || (this.plugin.universe.anchors && this.plugin.universe.anchors[key]);

    this.doc.popupDictionary[key] = {
      term: key,
      content: combinedDef,
      originMap: existingEntry?.originMap || this.doc.mapName,
      isFromTitleBlock: true,
      notePath: existingEntry?.notePath || null
    };
    if (!this.doc.invokedAnchorKeys.includes(key)) {
      this.doc.invokedAnchorKeys.push(key);
    }

    if (options && options.deferNoteSync) {
      if (!this.isUniverseView && ((options.isFirstCreation && !isDefaultPlaceholderTitle(key)) || existingEntry?.notePath)) {
        if (!this._pendingAnchorSyncMap) this._pendingAnchorSyncMap = new Map();
        const prevPending = this._pendingAnchorSyncMap.get(key);
        this._pendingAnchorSyncMap.set(key, {
          content: combinedDef,
          isFirstCreation: Boolean((prevPending && prevPending.isFirstCreation) || options.isFirstCreation)
        });
      }
      return;
    }

    if (options.isFirstCreation && !isDefaultPlaceholderTitle(key)) {
      this.openOrSyncObsidianAnchorNote(key, combinedDef, {
        shouldOpenNote: false,
        isFirstCreation: true
      });
    } else if (existingEntry?.notePath) {
      this.openOrSyncObsidianAnchorNote(key, combinedDef, {
        shouldOpenNote: false,
        isFirstCreation: false
      });
    }
  }

  showImportOtherMapSectionsMenu(clientX, clientY, node) {
    this.hidePopovers();
    const uBlock = this.plugin.getUniverseBlock(node.universeBlockKey || node.title);
    const otherMaps = uBlock && uBlock.mapSections
      ? Object.keys(uBlock.mapSections).filter((m) => m !== this.doc.mapName)
      : [];

    const menuEl = document.createElement('div');
    menuEl.className = 'lmm-context-menu';
    menuEl.style.left = `${clientX}px`;
    menuEl.style.top = `${clientY}px`;

    if (otherMaps.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'lmm-context-menu-item';
      empty.style.color = '#94a3b8';
      empty.textContent = 'No sections from other mindmaps in Universe';
      menuEl.appendChild(empty);
    } else {
      otherMaps.forEach((mName) => {
        const already = (node.importedMapKeys || []).includes(mName);
        const item = document.createElement('div');
        item.className = 'lmm-context-menu-item';
        item.textContent = `${already ? '✓ ' : '+ '}def in ${mName} / ${mName}`;
        item.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (!Array.isArray(node.importedMapKeys)) node.importedMapKeys = [];
          if (already) {
            node.importedMapKeys = node.importedMapKeys.filter((k) => k !== mName);
          } else {
            node.importedMapKeys.push(mName);
          }
          this.persistChanges(true);
          menuEl.remove();
          this.renderAll();
        });
        menuEl.appendChild(item);
      });
    }

    document.body.appendChild(menuEl);
    this.activeContextMenuEl = menuEl;
    setTimeout(() => {
      window.addEventListener('click', () => menuEl.remove(), { once: true });
    }, 10);
  }

  async commitNodeTitleEdit(node, rawNewTitle) {
    const clean = stripMarkup(rawNewTitle).trim() || 'Topic';
    const prevTitle = stripMarkup(node.title).trim();
    const prevBlockKey = node.universeBlockKey || prevTitle;
    this.editingNodeTitleId = null;

    if (clean === prevTitle) {
      this.renderAll();
      return;
    }

    const existingOtherNode = Object.values(this.doc.nodes).find(
      (n) => n.id !== node.id && stripMarkup(n.title).toLowerCase() === clean.toLowerCase()
    );
    const existingAnchor = this.doc.popupDictionary[clean];

    if ((existingOtherNode || existingAnchor) && node.isTitleAnchor && !this.isUniverseView) {
      this.promptSameMindmapHomonymModal(
        clean,
        () => {
          if (prevTitle && this.doc.popupDictionary[prevTitle] && prevTitle !== clean) {
            const oldEntry = this.doc.popupDictionary[prevTitle];
            delete this.doc.popupDictionary[prevTitle];
            this.doc.invokedAnchorKeys = (this.doc.invokedAnchorKeys || []).filter((k) => k !== prevTitle);
            this.deleteObsidianAnchorNoteForMindmap(prevTitle, oldEntry);
          }
          node.title = clean;
          node.universeBlockKey = clean;
          if (existingAnchor) {
            node.globalDef = existingAnchor.content || node.globalDef;
          }
          this.renameProblemTagInMindmap(prevTitle, clean);
          this.syncNodeDefinitionToAnchor(node, { isFirstCreation: false });
          this.persistChanges(true);
          this.renderAll();
        },
        (suffixOld, suffixNew) => {
          const oldRenamed = `${clean}(${suffixOld})`;
          const newRenamed = `${clean}(${suffixNew})`;
          if (existingOtherNode) {
            existingOtherNode.title = oldRenamed;
            existingOtherNode.universeBlockKey = oldRenamed;
          }
          this.renameAnchorEverywhereInMindmap(clean, oldRenamed);
          this.renameProblemTagInMindmap(clean, oldRenamed);
          node.title = newRenamed;
          node.universeBlockKey = newRenamed;
          this.renameProblemTagInMindmap(prevTitle, newRenamed);
          this.syncNodeDefinitionToAnchor(node, { isFirstCreation: true });
          this.persistChanges(true);
          this.renderAll();
        }
      );
      return;
    }

    node.title = clean;
    node.universeBlockKey = clean;

    if (this.isUniverseView) {
      this.renameAnchorEverywhereInMindmap(prevTitle, clean);
      this.renameProblemTagInMindmap(prevTitle, clean);
      this.universeStagedOps.push({
        type: 'rename-block',
        oldKey: prevBlockKey,
        oldTitle: prevTitle,
        newKey: clean,
        newTitle: clean
      });
      this.persistChanges(true);
      this.renderAll();
      return;
    }

    if (prevTitle && prevTitle !== clean) {
      await this.renameAnchorEverywhereInMindmap(prevTitle, clean);
      this.renameProblemTagInMindmap(prevTitle, clean);
      if (!isDefaultPlaceholderTitle(prevBlockKey)) {
        await this.plugin.renameUniverseBlockGlobal(prevBlockKey, clean, this.doc.mapName);
      }
    }

    this.syncNodeDefinitionToAnchor(node, { isFirstCreation: true });
    await this.persistChanges(true);
    this.renderAll();
  }

  promptSameMindmapHomonymModal(baseName, onReuse, onDisambiguate) {
    const backdrop = document.createElement('div');
    backdrop.className = 'lmm-modal-backdrop';

    const card = document.createElement('div');
    card.className = 'lmm-modal-card';

    const title = document.createElement('div');
    title.className = 'lmm-modal-title';
    title.textContent = `Duplicate Anchor: "${baseName}"`;

    const desc = document.createElement('div');
    desc.className = 'lmm-modal-desc';
    desc.textContent = `An anchor named "${baseName}" already exists in this mindmap. Do you want to reuse the existing anchor, or rename both as "${baseName}(abc)" with distinct qualifiers?`;

    const inputsWrap = document.createElement('div');
    inputsWrap.style.display = 'flex';
    inputsWrap.style.flexDirection = 'column';
    inputsWrap.style.gap = '6px';

    const inp1 = document.createElement('input');
    inp1.type = 'text';
    inp1.className = 'lmm-search-input';
    inp1.placeholder = `Qualifier for 1st "${baseName}(...)" (e.g. topology)`;

    const inp2 = document.createElement('input');
    inp2.type = 'text';
    inp2.className = 'lmm-search-input';
    inp2.placeholder = `Qualifier for 2nd "${baseName}(...)" (e.g. algebra)`;

    inputsWrap.append(inp1, inp2);

    const actions = document.createElement('div');
    actions.className = 'lmm-modal-actions';

    const reuseBtn = this.createIconBtn(ICONS.check, 'Reuse Existing Anchor', () => {
      backdrop.remove();
      onReuse();
    }, 'is-active');

    const renameBtn = this.createIconBtn(ICONS.tag, 'Rename Both as Name(abc)', () => {
      const s1 = inp1.value.trim();
      const s2 = inp2.value.trim();
      if (!s1 || !s2 || s1.toLowerCase() === s2.toLowerCase()) {
        new Notice('Qualifiers (abc) must both be non-empty and distinct.');
        return;
      }
      backdrop.remove();
      onDisambiguate(s1, s2);
    });

    actions.append(reuseBtn, renameBtn);
    card.append(title, desc, inputsWrap, actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  /**
   * Dual Separate Autocomplete Recommendation Tables
   */
  attachDualAutocomplete(inputEl, options) {
    let activeTable = 'anchor';
    let activeIdx = 0;
    let blockMatches = [];
    let anchorMatches = [];
    let problemMatches = [];
    let tokenInfo = null;
    const placement = this.resolveAutocompletePlacement(inputEl, options && options.placement);

    const extractToken = () => {
      const pos = inputEl.selectionStart || 0;
      const before = inputEl.value.slice(0, pos);
      const lineStart = Math.max(before.lastIndexOf('\n'), before.lastIndexOf('\r')) + 1;
      const lineBefore = before.slice(lineStart);

      // Problem link autocomplete triggers ONLY after typing `[[prob:`
      const probOpenIdx = lineBefore.lastIndexOf('[[prob:');
      if (probOpenIdx !== -1) {
        const afterOpen = lineBefore.slice(probOpenIdx + 7);
        if (!afterOpen.includes(']]')) {
          return {
            word: afterOpen,
            start: lineStart + probOpenIdx,
            end: pos,
            isProbLink: true
          };
        }
      }

      // Mask out already-completed [[popup:...]] tokens on this line so their internal '$' never counts as unclosed
      let maskedLine = lineBefore;
      let tok;
      let scanFrom = 0;
      while ((tok = findNextPopupToken(maskedLine, scanFrom)) !== null) {
        maskedLine =
          maskedLine.slice(0, tok.start) +
          ' '.repeat(tok.end - tok.start) +
          maskedLine.slice(tok.end);
        scanFrom = tok.end;
      }

      // Check for an unclosed $ or $$ math fragment leading up to the cursor
      let unclosedStart = -1;
      let unclosedDouble = false;
      let idx = 0;
      while (idx < maskedLine.length) {
        if (maskedLine[idx] === '\\') {
          idx += 2;
          continue;
        }
        if (maskedLine[idx] === '$') {
          const end = findMathSpanEnd(maskedLine, idx);
          if (end > idx) {
            idx = end;
            continue;
          }
          unclosedStart = idx;
          unclosedDouble = maskedLine.startsWith('$$', idx);
          break;
        }
        idx++;
      }

      if (unclosedStart !== -1) {
        const frag = lineBefore.slice(unclosedStart);
        const minLen = unclosedDouble ? 3 : 2;
        if (frag.length >= minLen && frag.length <= 36 && !frag.includes('[[')) {
          return {
            word: frag,
            start: lineStart + unclosedStart,
            end: pos,
            isMathQuery: true,
            mathDelim: unclosedDouble ? '$$' : '$'
          };
        }
      }

      const cmdMatch = before.match(/(\\[a-zA-Z0-9_.\-]{2,24})$/);
      if (cmdMatch) {
        return { word: cmdMatch[1], start: pos - cmdMatch[1].length, end: pos, isLatexCmd: true };
      }

      const m = before.match(/([a-zA-Z0-9_.\-\u4e00-\u9fa5]{1,20})$/);
      if (!m) return null;
      const word = m[1];
      const isAscii = /^[a-zA-Z0-9_.\-]+$/.test(word);
      if (isAscii && word.length < 2) return null;
      return { word, start: pos - word.length, end: pos };
    };

    const renderTables = () => {
      if (blockMatches.length === 0 && anchorMatches.length === 0 && problemMatches.length === 0) {
        this.hideAutocomplete();
        return;
      }

      this.autocompleteEl.innerHTML = '';

      const tablesWrap = document.createElement('div');
      tablesWrap.className = 'lmm-autocomplete-tables-wrap';

      const previewEl = document.createElement('div');
      previewEl.className = 'lmm-autocomplete-preview';

      const updatePreview = (type, item) => {
        previewEl.innerHTML = '';
        if (!item) return;
        const pTitle = document.createElement('div');
        pTitle.style.fontWeight = '700';
        pTitle.style.marginBottom = '4px';
        pTitle.style.borderBottom = '1px solid #e2e8f0';
        pTitle.style.paddingBottom = '3px';
        const pBody = document.createElement('div');

        const setPreviewTitle = (prefix, label) => {
          pTitle.appendChild(document.createTextNode(prefix));
          const lblSpan = document.createElement('span');
          renderInlineRichLabel(lblSpan, label);
          pTitle.appendChild(lblSpan);
        };

        if (type === 'block') {
          setPreviewTitle('Universe Block: ', item.title);
          renderRichContent(pBody, item.globalDef || item.globalNotes || 'Universe Title Block', this, {
            ownerType: 'preview',
            ownerId: item.key,
            field: 'preview'
          });
        } else if (type === 'anchor') {
          setPreviewTitle('Anchor: ', item.term);
          renderRichContent(pBody, item.content || '', this, {
            ownerType: 'preview',
            ownerId: item.term,
            field: 'preview'
          });
        } else if (type === 'problem') {
          setPreviewTitle('Problem: ', item.name);
          renderRichContent(pBody, item.question || '', this, {
            ownerType: 'preview',
            ownerId: item.id,
            field: 'preview'
          });
        }
        previewEl.append(pTitle, pBody);
      };

      const buildRowLabel = (iconEmoji, labelText) => {
        const wrap = document.createElement('span');
        wrap.className = 'lmm-autocomplete-item-label';
        const iconSpan = document.createElement('span');
        iconSpan.textContent = iconEmoji;
        iconSpan.style.flexShrink = '0';
        const lblSpan = document.createElement('span');
        renderInlineRichLabel(lblSpan, labelText);
        wrap.append(iconSpan, lblSpan);
        return wrap;
      };

      if (blockMatches.length > 0) {
        const blockList = document.createElement('div');
        blockList.className = 'lmm-autocomplete-list';
        const h = document.createElement('div');
        h.className = 'lmm-autocomplete-header';
        h.textContent = 'Universe Title Blocks';
        blockList.appendChild(h);

        blockMatches.forEach((bItem, idx) => {
          const row = document.createElement('div');
          const isAct = activeTable === 'block' && activeIdx === idx;
          row.className = 'lmm-autocomplete-item' + (isAct ? ' is-active' : '');
          row.appendChild(buildRowLabel('📦', bItem.title));
          row.addEventListener('mouseenter', () => {
            activeTable = 'block';
            activeIdx = idx;
            updatePreview('block', bItem);
            if (this.autocompleteEl.style.display !== 'none' && this._activeAutocompleteTarget && this._activeAutocompleteTarget.inputEl === inputEl) {
              this.positionAutocompleteEl(inputEl, placement);
            }
          });
          row.addEventListener('mousedown', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            commitSelection('block', bItem);
          });
          blockList.appendChild(row);
        });
        tablesWrap.appendChild(blockList);
      }

      if (anchorMatches.length > 0) {
        const anchorList = document.createElement('div');
        anchorList.className = 'lmm-autocomplete-list';
        const h = document.createElement('div');
        h.className = 'lmm-autocomplete-header';
        h.textContent = 'Popup Anchors';
        anchorList.appendChild(h);

        anchorMatches.forEach((aItem, idx) => {
          const row = document.createElement('div');
          const isAct = activeTable === 'anchor' && activeIdx === idx;
          row.className = 'lmm-autocomplete-item' + (isAct ? ' is-active' : '');
          row.appendChild(buildRowLabel('⚓', aItem.term));
          row.addEventListener('mouseenter', () => {
            activeTable = 'anchor';
            activeIdx = idx;
            updatePreview('anchor', aItem);
            if (this.autocompleteEl.style.display !== 'none' && this._activeAutocompleteTarget && this._activeAutocompleteTarget.inputEl === inputEl) {
              this.positionAutocompleteEl(inputEl, placement);
            }
          });
          row.addEventListener('mousedown', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            commitSelection('anchor', aItem);
          });
          anchorList.appendChild(row);
        });
        tablesWrap.appendChild(anchorList);
      }

      if (problemMatches.length > 0) {
        const probList = document.createElement('div');
        probList.className = 'lmm-autocomplete-list';
        const h = document.createElement('div');
        h.className = 'lmm-autocomplete-header';
        h.textContent = 'Local Problems';
        probList.appendChild(h);

        problemMatches.forEach((pEntry, idx) => {
          const pItem = pEntry && pEntry.prob ? pEntry.prob : pEntry;
          const isNodeTagged = Boolean(pEntry && pEntry.isNodeTagged);
          const row = document.createElement('div');
          const isAct = activeTable === 'problem' && activeIdx === idx;
          row.className = 'lmm-autocomplete-item' + (isAct ? ' is-active' : '');
          row.appendChild(buildRowLabel('📝', pItem.name));
          if (isNodeTagged) {
            row.title = 'Tagged with this node';
            const dot = document.createElement('span');
            dot.className = 'lmm-qp-tag-ac-dot';
            dot.setAttribute('aria-hidden', 'true');
            row.appendChild(dot);
          }
          row.addEventListener('mouseenter', () => {
            activeTable = 'problem';
            activeIdx = idx;
            updatePreview('problem', pItem);
            if (this.autocompleteEl.style.display !== 'none' && this._activeAutocompleteTarget && this._activeAutocompleteTarget.inputEl === inputEl) {
              this.positionAutocompleteEl(inputEl, placement);
            }
          });
          row.addEventListener('mousedown', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            commitSelection('problem', pItem);
          });
          probList.appendChild(row);
        });
        tablesWrap.appendChild(probList);
      }

      const currentPool =
        activeTable === 'block' ? blockMatches : activeTable === 'anchor' ? anchorMatches : problemMatches;
      if (currentPool[activeIdx]) {
        const cur = currentPool[activeIdx];
        updatePreview(activeTable, activeTable === 'problem' && cur.prob ? cur.prob : cur);
      }

      this.autocompleteEl.append(tablesWrap, previewEl);
      this.autocompleteEl.style.display = 'flex';
      flushRenderMathNow();
      this.positionAutocompleteEl(inputEl, placement);
    };

    const commitSelection = (type, item) => {
      if (!tokenInfo || !item) return;
      const typedSurface = tokenInfo.word;

      if (type === 'block' && options.nodeId) {
        this.invokeUniverseTitleBlockIntoNode(options.nodeId, item);
        this.hideAutocomplete();
        return;
      }

      if (type === 'anchor') {
        const aliases = splitAliases(item.term);
        const matchedAlias =
          aliases.find((al) => al.toLowerCase() === typedSurface.toLowerCase()) ||
          aliases.find((al) => al.toLowerCase().startsWith(typedSurface.toLowerCase())) ||
          aliases.find((al) => al.toLowerCase().includes(typedSurface.toLowerCase())) ||
          aliases[0];

        this.invokeUniverseAnchor(item.term, item.content, item.notePath);

        if (options.isTitleInput && options.nodeId) {
          const node = this.doc.nodes[options.nodeId];
          if (node) {
            const oldTitle = stripMarkup(node.title).trim();
            if (oldTitle && oldTitle !== matchedAlias && this.doc.popupDictionary[oldTitle]) {
              delete this.doc.popupDictionary[oldTitle];
              this.doc.invokedAnchorKeys = (this.doc.invokedAnchorKeys || []).filter((k) => k !== oldTitle);
            }
            node.title = matchedAlias;
            node.universeBlockKey = `${this.doc.mapName}::${matchedAlias}`;
            node.globalDef = item.content || '';
            this.editingNodeTitleId = null;
            this.persistChanges(true);
            this.hideAutocomplete();
            this.renderAll();
          }
          return;
        }

        const before = inputEl.value.slice(0, tokenInfo.start);
        let after = inputEl.value.slice(tokenInfo.end);
        const isAscii = /^[a-zA-Z0-9_.\-]+$/.test(typedSurface);
        const aliasHasLatex = /[$\\]/.test(matchedAlias);
        const isTooShort = isAscii
          ? (typedSurface.length <= 3 || (typedSurface.length <= 4 && matchedAlias.length >= 8)) &&
            typedSurface.length < matchedAlias.length
          : typedSurface.length <= 1 && typedSurface.length < matchedAlias.length;
        const surfaceToInsert =
          aliasHasLatex && typedSurface.toLowerCase() !== matchedAlias.toLowerCase()
            ? matchedAlias
            : isTooShort
              ? matchedAlias
              : typedSurface;
        if (
          tokenInfo.isMathQuery &&
          tokenInfo.mathDelim &&
          surfaceToInsert.endsWith(tokenInfo.mathDelim) &&
          after.startsWith(tokenInfo.mathDelim)
        ) {
          after = after.slice(tokenInfo.mathDelim.length);
        }
        const token = `[[popup:${surfaceToInsert}|${item.term}]]`;
        inputEl.value = before + token + after;
        const newCursorPos = before.length + token.length;
        if (typeof inputEl.setSelectionRange === 'function') {
          inputEl.setSelectionRange(newCursorPos, newCursorPos);
        }
        options.onCommitText(inputEl.value);
        this.hideAutocomplete();
        return;
      }

      if (type === 'problem') {
        const probItem = item && item.prob ? item.prob : item;
        if (!probItem || !probItem.name) return;
        const before = inputEl.value.slice(0, tokenInfo.start);
        let after = inputEl.value.slice(tokenInfo.end);
        if (after.startsWith(']]')) {
          after = after.slice(2);
        }
        const token = `[[prob:${probItem.name}]]`;
        inputEl.value = before + token + after;
        const newCursorPos = before.length + token.length;
        if (typeof inputEl.setSelectionRange === 'function') {
          inputEl.setSelectionRange(newCursorPos, newCursorPos);
        }
        options.onCommitText(inputEl.value);
        this.hideAutocomplete();
      }
    };

    inputEl.addEventListener('input', () => {
      tokenInfo = extractToken();
      if (!tokenInfo) {
        this.hideAutocomplete();
        return;
      }

      if (tokenInfo.isProbLink) {
        blockMatches = [];
        anchorMatches = [];
        if (options.isTitleInput) {
          problemMatches = [];
        } else {
          const contextNodeId = options && options.nodeId ? options.nodeId : null;
          problemMatches = this.searchProblemsForAutocomplete(tokenInfo.word, contextNodeId).slice(0, 10);
        }
        activeTable = 'problem';
        activeIdx = 0;
        renderTables();
        return;
      }

      const q = tokenInfo.word;

      blockMatches = options.isTitleInput
        ? this.plugin.searchUniverseTitleBlocks(q).slice(0, 6)
        : [];

      anchorMatches = this.searchAllAvailableAnchors(q).slice(0, 6);

      problemMatches = [];

      if (blockMatches.length > 0) activeTable = 'block';
      else activeTable = 'anchor';
      activeIdx = 0;

      renderTables();
    });

    inputEl.addEventListener('keydown', (ev) => {
      if (this.autocompleteEl.style.display === 'none') return;
      const pool =
        activeTable === 'block' ? blockMatches : activeTable === 'anchor' ? anchorMatches : problemMatches;
      if (pool.length === 0) return;

      if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && ev.key === 'ArrowDown') {
        ev.preventDefault();
        activeIdx = (activeIdx + 1) % pool.length;
        renderTables();
      } else if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && ev.key === 'ArrowUp') {
        ev.preventDefault();
        activeIdx = (activeIdx - 1 + pool.length) % pool.length;
        renderTables();
      } else if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) {
        const availableTables = [];
        if (blockMatches.length > 0) availableTables.push('block');
        if (anchorMatches.length > 0) availableTables.push('anchor');
        if (problemMatches.length > 0) availableTables.push('problem');
        if (availableTables.length > 1) {
          ev.preventDefault();
          const curIdx = availableTables.indexOf(activeTable);
          const dir = ev.key === 'ArrowRight' ? 1 : -1;
          activeTable = availableTables[(curIdx + dir + availableTables.length) % availableTables.length];
          activeIdx = 0;
          renderTables();
        }
      } else if (ev.key === 'Tab') {
        ev.preventDefault();
        commitSelection(activeTable, pool[activeIdx]);
      } else if (ev.key === 'Escape') {
        this.hideAutocomplete();
      }
    });

    inputEl.addEventListener('blur', (ev) => {
      if (ev && ev.relatedTarget && this.autocompleteEl && this.autocompleteEl.contains(ev.relatedTarget)) return;
      if (this._activeAutocompleteTarget && this._activeAutocompleteTarget.inputEl === inputEl && ev && ev.relatedTarget) {
        this.hideAutocomplete();
      }
    });
  }

  invokeUniverseTitleBlockIntoNode(nodeId, uBlock) {
    const node = this.doc.nodes[nodeId];
    if (!node) return;
    const oldTitle = stripMarkup(node.title).trim();
    if (oldTitle && oldTitle !== uBlock.title && this.doc.popupDictionary[oldTitle]) {
      delete this.doc.popupDictionary[oldTitle];
      this.doc.invokedAnchorKeys = (this.doc.invokedAnchorKeys || []).filter((k) => k !== oldTitle);
    }

    node.title = uBlock.title;
    node.universeBlockKey = uBlock.key;
    node.globalDef = uBlock.globalDef || '';
    node.globalNotes = uBlock.globalNotes || '';
    const mySec = (uBlock.mapSections && uBlock.mapSections[this.doc.mapName]) || {};
    node.localDef = mySec.def || '';
    node.localNotes = mySec.notes || '';
    node.drawerOpen = true;
    this.editingNodeTitleId = null;

    this.syncNodeDefinitionToAnchor(node, { isFirstCreation: false });
    this.persistChanges(true);
    this.renderAll();
  }

  invokeUniverseAnchor(term, content, existingNotePath = null) {
    const uAnchor = this.plugin.universe.anchors && this.plugin.universe.anchors[term];
    if (!this.doc.popupDictionary[term]) {
      this.doc.popupDictionary[term] = {
        term,
        content: content || (uAnchor ? uAnchor.content : ''),
        originMap: uAnchor?.originMap || this.doc.mapName,
        notePath: existingNotePath || uAnchor?.notePath || null
      };
    }
    if (!this.doc.invokedAnchorKeys.includes(term)) {
      this.doc.invokedAnchorKeys.push(term);
    }
  }

  searchAllAvailableAnchors(query) {
    const combined = new Map();
    const aliveInThisDoc = this.isUniverseView
      ? new Set(Object.keys(this.doc.popupDictionary || {}))
      : computeAliveAnchorKeysInDoc(this.doc);

    aliveInThisDoc.forEach((k) => {
      const a = this.doc.popupDictionary[k];
      if (a && !isDefaultPlaceholderTitle(a.term)) {
        combined.set(a.term, a);
      }
    });

    Object.values(this.plugin.universe.anchors || {}).forEach((a) => {
      if (!a || !a.term || isDefaultPlaceholderTitle(a.term)) return;
      if (!combined.has(a.term)) combined.set(a.term, a);
    });

    return Array.from(combined.values())
      .map((entry) => ({ entry, score: matchAliasScore(query, entry.term) }))
      .filter((x) => x.score >= 0.45)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.entry);
  }

  searchProblemsForAutocomplete(query, contextNodeId = null) {
    const probs = this.doc && Array.isArray(this.doc.problems) ? this.doc.problems : [];
    const q = String(query || '').trim().toLowerCase();
    const qToks = q ? q.split(/\s+/).filter(Boolean) : [];

    const nodeTaggedIds = new Set();
    if (contextNodeId && this.doc && this.doc.nodes && this.doc.nodes[contextNodeId]) {
      this.getProblemsTaggedForNode(this.doc.nodes[contextNodeId]).forEach((p) => {
        if (p && p.id) nodeTaggedIds.add(p.id);
      });
    }

    const scored = [];
    for (let i = 0; i < probs.length; i++) {
      const p = probs[i];
      if (!p || !p.name) continue;
      const nameLow = String(p.name).trim().toLowerCase();
      const rawNameLow = String(p.rawName || '').trim().toLowerCase();
      const withoutBank = nameLow.replace(/^\[[^\]]*\]\s*/, '').trim();
      const numOnly = withoutBank.replace(/^(?:ex|eg|thm|lem|prop|cor|def|sec|prob|problem)\.?\s*/i, '').trim();
      const isNodeTagged = nodeTaggedIds.has(p.id) ? 1 : 0;

      let tier = 0;
      let fineScore = 0;
      if (!q) {
        tier = 1;
        fineScore = 0;
      } else if (nameLow === q || rawNameLow === q || withoutBank === q || numOnly === q) {
        tier = 4;
        fineScore = 1;
      } else if (
        nameLow.startsWith(q) ||
        rawNameLow.startsWith(q) ||
        withoutBank.startsWith(q) ||
        numOnly.startsWith(q)
      ) {
        tier = 3;
        fineScore = 1 / (nameLow.length + 1);
      } else if (nameLow.includes(q) || (qToks.length > 1 && qToks.every((t) => nameLow.includes(t)))) {
        tier = 2;
        fineScore = nameLow.includes(q) ? 0.5 : 0.3;
      } else {
        const fuzzy = Math.max(
          matchAliasScore(q, p.name || ''),
          withoutBank ? matchAliasScore(q, withoutBank) : 0
        );
        if (fuzzy >= 0.45) {
          tier = 1;
          fineScore = fuzzy;
        }
      }

      if (tier > 0) {
        scored.push({ prob: p, isNodeTagged, tier, fineScore, origIdx: i });
      }
    }

    scored.sort(
      (a, b) =>
        b.tier - a.tier ||
        b.isNodeTagged - a.isNodeTagged ||
        b.fineScore - a.fineScore ||
        a.origIdx - b.origIdx
    );

    return scored.map((item) => ({ prob: item.prob, isNodeTagged: item.isNodeTagged === 1 }));
  }

  getKnownAnchorKeysSet() {
    const keys = new Set(Object.keys((this.doc && this.doc.popupDictionary) || {}));
    const uAnchors = this.plugin && this.plugin.universe && this.plugin.universe.anchors;
    if (uAnchors) {
      Object.keys(uAnchors).forEach((k) => keys.add(k));
    }
    return keys;
  }

  resolveAnchorData(canonicalKey) {
    if (this.doc.popupDictionary && this.doc.popupDictionary[canonicalKey]) {
      return this.doc.popupDictionary[canonicalKey];
    }
    if (this.plugin.universe.anchors && this.plugin.universe.anchors[canonicalKey]) {
      return this.plugin.universe.anchors[canonicalKey];
    }
    for (const entry of Object.values(this.doc.popupDictionary || {})) {
      if (splitAliases(entry.term).some((al) => al.toLowerCase() === canonicalKey.toLowerCase())) {
        return entry;
      }
    }
    return { term: canonicalKey, content: '' };
  }

  updateAnchorContent(canonicalKey, newContent, opts = {}) {
    const prev = this.doc.popupDictionary[canonicalKey] || (this.plugin.universe.anchors && this.plugin.universe.anchors[canonicalKey]) || {};
    this.doc.popupDictionary[canonicalKey] = {
      ...prev,
      term: canonicalKey,
      content: newContent,
      originMap: prev.originMap || this.doc.mapName
    };
    if (!this.doc.invokedAnchorKeys.includes(canonicalKey)) {
      this.doc.invokedAnchorKeys.push(canonicalKey);
    }
    Object.values(this.doc.nodes).forEach((n) => {
      if (n.isTitleAnchor && stripMarkup(n.title).trim() === canonicalKey) {
        n.globalDef = newContent;
      }
    });
    if (opts && opts.deferWrite) {
      if (!this.isUniverseView) {
        if (!this._pendingAnchorSyncMap) this._pendingAnchorSyncMap = new Map();
        const prevPending = this._pendingAnchorSyncMap.get(canonicalKey);
        this._pendingAnchorSyncMap.set(canonicalKey, {
          content: newContent,
          isFirstCreation: Boolean(prevPending && prevPending.isFirstCreation)
        });
      }
      this.markDirty(`anchor:${canonicalKey}`);
      this.scheduleDebouncedPersist(800);
      return;
    }
    if (!this.isUniverseView) {
      this.openOrSyncObsidianAnchorNote(canonicalKey, newContent, {
        shouldOpenNote: false,
        isFirstCreation: false
      });
    }
    this.persistChanges(false);
  }

  getMindmapParentFolderPath() {
    if (this.file && this.file.parent && this.file.parent.path && this.file.parent.path !== '/') {
      return this.file.parent.path;
    }
    return '';
  }

  async ensureReferenceSubfolderPath(customParentFolder = null) {
    const parentPath = customParentFolder !== null ? customParentFolder : this.getMindmapParentFolderPath();
    const refStandard = parentPath ? `${parentPath}/reference` : 'reference';
    const refAlt = parentPath ? `${parentPath}/refernece` : 'refernece';

    const existingStandard = this.app.vault.getAbstractFileByPath(refStandard);
    if (existingStandard && existingStandard instanceof TFolder) {
      return refStandard;
    }
    const existingAlt = this.app.vault.getAbstractFileByPath(refAlt);
    if (existingAlt && existingAlt instanceof TFolder) {
      return refAlt;
    }
    try {
      await this.app.vault.createFolder(refStandard);
    } catch (e) {}
    return refStandard;
  }

  findExistingAnchorMarkdownFile(anchorTerm, preferredPath = null) {
    const safeName = sanitizeNoteFileName(anchorTerm);
    if (!safeName) return null;

    if (preferredPath) {
      const f = this.app.vault.getAbstractFileByPath(preferredPath);
      if (f && f instanceof TFile) return f;
    }

    const uAnchor = this.plugin.universe.anchors && this.plugin.universe.anchors[anchorTerm];
    if (uAnchor && uAnchor.notePath) {
      const uf = this.app.vault.getAbstractFileByPath(uAnchor.notePath);
      if (uf && uf instanceof TFile) return uf;
    }

    const parentPath = this.getMindmapParentFolderPath();
    const candidates = [
      parentPath ? `${parentPath}/reference/${safeName}.md` : `reference/${safeName}.md`,
      parentPath ? `${parentPath}/refernece/${safeName}.md` : `refernece/${safeName}.md`
    ];
    for (const c of candidates) {
      const cf = this.app.vault.getAbstractFileByPath(c);
      if (cf && cf instanceof TFile) return cf;
    }

    const allMd = this.app.vault.getMarkdownFiles ? this.app.vault.getMarkdownFiles() : [];
    const foundInRef = allMd.find(
      (f) =>
        f.basename.toLowerCase() === safeName.toLowerCase() &&
        f.parent &&
        (f.parent.name.toLowerCase() === 'reference' || f.parent.name.toLowerCase() === 'refernece')
    );
    if (foundInRef) return foundInRef;

    return null;
  }

  async openOrSyncObsidianAnchorNote(
    anchorTerm,
    content,
    options = { shouldOpenNote: false, isFirstCreation: false }
  ) {
    try {
      const safeFileName = sanitizeNoteFileName(anchorTerm);
      if (!safeFileName) return;

      const aliases = splitAliases(anchorTerm);
      const frontmatter =
        aliases.length > 1 ? `---\naliases: [${aliases.map((a) => JSON.stringify(a)).join(', ')}]\n---\n\n` : '';
      const fullMarkdown = `${frontmatter}# ${anchorTerm}\n\n${content || ''}\n`;

      const localEntry = this.doc.popupDictionary && this.doc.popupDictionary[anchorTerm];
      let existingFile = this.findExistingAnchorMarkdownFile(anchorTerm, localEntry?.notePath);

      if (existingFile) {
        if (localEntry) localEntry.notePath = existingFile.path;
        if (this.plugin.universe.anchors && this.plugin.universe.anchors[anchorTerm]) {
          this.plugin.universe.anchors[anchorTerm].notePath = existingFile.path;
        }
        await this.app.vault.modify(existingFile, fullMarkdown);
        if (options.shouldOpenNote) {
          await this.app.workspace.openLinkText(existingFile.path, '', true);
        }
        return;
      }

      if (!options.isFirstCreation && !options.shouldOpenNote) {
        return;
      }

      const refFolder = await this.ensureReferenceSubfolderPath();
      const targetPath = `${refFolder}/${safeFileName}.md`;
      const checkAgain = this.app.vault.getAbstractFileByPath(targetPath);
      if (checkAgain && checkAgain instanceof TFile) {
        existingFile = checkAgain;
        await this.app.vault.modify(existingFile, fullMarkdown);
      } else {
        existingFile = await this.app.vault.create(targetPath, fullMarkdown);
      }

      if (localEntry) localEntry.notePath = existingFile.path;
      if (this.plugin.universe.anchors && this.plugin.universe.anchors[anchorTerm]) {
        this.plugin.universe.anchors[anchorTerm].notePath = existingFile.path;
      }

      if (options.shouldOpenNote && existingFile) {
        await this.app.workspace.openLinkText(existingFile.path, '', true);
      }
    } catch (e) {
      if (options && options.throwOnError) throw e;
    }
  }

  async deleteObsidianAnchorNoteForMindmap(anchorTerm, anchorEntry = null) {
    try {
      const safeName = sanitizeNoteFileName(anchorTerm);
      if (!safeName) return;

      const parentPath = this.getMindmapParentFolderPath();
      const candidatePaths = new Set();
      if (anchorEntry && anchorEntry.notePath) candidatePaths.add(anchorEntry.notePath);
      candidatePaths.add(parentPath ? `${parentPath}/reference/${safeName}.md` : `reference/${safeName}.md`);
      candidatePaths.add(parentPath ? `${parentPath}/refernece/${safeName}.md` : `refernece/${safeName}.md`);

      for (const p of candidatePaths) {
        const f = this.app.vault.getAbstractFileByPath(p);
        if (f && f instanceof TFile) {
          await this.app.vault.delete(f);
        }
      }
    } catch (e) {}
  }

  async renameObsidianAnchorNote(oldTerm, newTerm, anchorEntry = null) {
    try {
      const existingFile = this.findExistingAnchorMarkdownFile(oldTerm, anchorEntry?.notePath);
      if (!existingFile) return;

      const safeNewName = sanitizeNoteFileName(newTerm);
      if (!safeNewName) return;

      const parentDir = existingFile.parent && existingFile.parent.path !== '/' ? existingFile.parent.path : '';
      const newPath = parentDir ? `${parentDir}/${safeNewName}.md` : `${safeNewName}.md`;

      if (existingFile.path !== newPath && !this.app.vault.getAbstractFileByPath(newPath)) {
        await this.app.fileManager.renameFile(existingFile, newPath);
      }
      const content = anchorEntry?.content || this.doc.popupDictionary[newTerm]?.content || '';
      const aliases = splitAliases(newTerm);
      const frontmatter =
        aliases.length > 1 ? `---\naliases: [${aliases.map((a) => JSON.stringify(a)).join(', ')}]\n---\n\n` : '';
      await this.app.vault.modify(existingFile, `${frontmatter}# ${newTerm}\n\n${content}\n`);

      if (this.doc.popupDictionary[newTerm]) {
        this.doc.popupDictionary[newTerm].notePath = newPath;
      }
    } catch (e) {}
  }

  handleToolbarCreatePopup() {
    if (!this.lastTextSelection || !this.lastTextSelection.text) {
      new Notice('Select text inside a block drawer or problem first.');
      return;
    }
    const sel = this.lastTextSelection;
    if (sel.ownerType === 'node-title' || sel.ownerType === 'node-title-plain') {
      new Notice('Block titles automatically act as their own anchor; sub-anchors inside titles are disabled.');
      return;
    }

    const term = sel.text.trim();
    const existing = this.doc.popupDictionary[term] || (this.plugin.universe.anchors && this.plugin.universe.anchors[term]);

    if (existing) {
      this.promptSameMindmapHomonymModal(
        term,
        () => {
          this.insertPopupTokenIntoSelection(sel, term, term, existing.content, false, false);
        },
        (s1, s2) => {
          const oldName = `${term}(${s1})`;
          const newName = `${term}(${s2})`;
          this.renameAnchorEverywhereInMindmap(term, oldName);
          this.insertPopupTokenIntoSelection(sel, term, newName, `Definition of ${newName}`, false, true);
        }
      );
      return;
    }

    this.insertPopupTokenIntoSelection(sel, term, term, `Definition of ${term}`, false, true);
  }

  async renameAnchorEverywhereInMindmap(oldKey, newKey) {
    if (!oldKey || !newKey || oldKey === newKey) return;
    const oldEntry = this.doc.popupDictionary[oldKey];
    if (oldEntry) {
      this.doc.popupDictionary[newKey] = {
        ...oldEntry,
        term: newKey
      };
      delete this.doc.popupDictionary[oldKey];
    }
    this.doc.invokedAnchorKeys = (this.doc.invokedAnchorKeys || []).map((k) => (k === oldKey ? newKey : k));

    const knownKeys = this.getKnownAnchorKeysSet();
    knownKeys.add(oldKey);
    const replaceFn = (str) =>
      replacePopupTokens(
        str || '',
        (tok) => (tok.canonicalKey === oldKey ? `[[popup:${tok.surfaceText || newKey}|${newKey}]]` : tok.raw),
        knownKeys
      );

    Object.values(this.doc.nodes).forEach((n) => {
      if (stripMarkup(n.title).trim() === oldKey) {
        n.title = newKey;
        if (!n.universeBlockKey || n.universeBlockKey === oldKey) {
          n.universeBlockKey = newKey;
        }
      }
      n.globalDef = replaceFn(n.globalDef);
      n.globalNotes = replaceFn(n.globalNotes);
      n.localDef = replaceFn(n.localDef);
      n.localNotes = replaceFn(n.localNotes);
      if (n.extraMapSections) {
        Object.values(n.extraMapSections).forEach((sec) => {
          if (sec) {
            sec.def = replaceFn(sec.def);
            sec.notes = replaceFn(sec.notes);
          }
        });
      }
    });

    (this.doc.problems || []).forEach((p) => {
      p.question = replaceFn(p.question);
      p.solution = replaceFn(p.solution);
      if (Array.isArray(p.tags)) {
        p.tags = p.tags.map((t) => (t === oldKey ? newKey : t));
      }
    });

    Object.values(this.doc.popupDictionary || {}).forEach((entry) => {
      if (entry && entry.content) {
        entry.content = replaceFn(entry.content);
      }
    });

    if (!this.isUniverseView) {
      await this.renameObsidianAnchorNote(oldKey, newKey, oldEntry);
    }
  }

  async deleteAnchorEverywhereInMindmap(canonicalKey) {
    if (!canonicalKey) return;
    const oldEntry = this.doc.popupDictionary[canonicalKey];
    const knownKeys = this.getKnownAnchorKeysSet();
    knownKeys.add(canonicalKey);
    const stripAll = (str) =>
      replacePopupTokens(
        str || '',
        (tok) => (tok.canonicalKey === canonicalKey ? tok.surfaceText : tok.raw),
        knownKeys
      );

    Object.values(this.doc.nodes).forEach((n) => {
      if (n.isTitleAnchor && stripMarkup(n.title).trim() === canonicalKey) {
        n.isTitleAnchor = false;
      }
      n.globalDef = stripAll(n.globalDef);
      n.globalNotes = stripAll(n.globalNotes);
      n.localDef = stripAll(n.localDef);
      n.localNotes = stripAll(n.localNotes);
      if (n.extraMapSections) {
        Object.values(n.extraMapSections).forEach((sec) => {
          if (sec) {
            sec.def = stripAll(sec.def);
            sec.notes = stripAll(sec.notes);
          }
        });
      }
    });

    (this.doc.problems || []).forEach((p) => {
      p.question = stripAll(p.question);
      p.solution = stripAll(p.solution);
      if (Array.isArray(p.tags)) {
        p.tags = p.tags.filter((t) => t !== canonicalKey);
      }
    });

    Object.values(this.doc.popupDictionary || {}).forEach((entry) => {
      if (entry && entry.content) {
        entry.content = stripAll(entry.content);
      }
    });

    delete this.doc.popupDictionary[canonicalKey];
    this.doc.invokedAnchorKeys = (this.doc.invokedAnchorKeys || []).filter((k) => k !== canonicalKey);

    if (this.isUniverseView) {
      this.universeStagedOps.push({ type: 'delete-anchor', key: canonicalKey });
    } else {
      await this.deleteObsidianAnchorNoteForMindmap(canonicalKey, oldEntry);
    }

    await this.persistChanges(true);
    this.renderAll();
  }

  insertPopupTokenIntoSelection(selInfo, surfaceText, canonicalKey, content, applyAll = false, isFirstCreation = true) {
    const existing = this.doc.popupDictionary[canonicalKey] || (this.plugin.universe.anchors && this.plugin.universe.anchors[canonicalKey]);
    this.doc.popupDictionary[canonicalKey] = {
      term: canonicalKey,
      content: content || existing?.content || '',
      originMap: existing?.originMap || this.doc.mapName,
      notePath: existing?.notePath || null
    };
    if (!this.doc.invokedAnchorKeys.includes(canonicalKey)) {
      this.doc.invokedAnchorKeys.push(canonicalKey);
    }

    if (isFirstCreation && !existing) {
      this.openOrSyncObsidianAnchorNote(canonicalKey, content, {
        shouldOpenNote: false,
        isFirstCreation: true
      });
    }

    const token = `[[popup:${surfaceText}|${canonicalKey}]]`;

    if (applyAll) {
      const replaceAllPlain = (str) => {
        if (!str) return str;
        return splitByPopupTokens(str)
          .map((seg) => (seg.startsWith('[[popup:') ? seg : seg.split(surfaceText).join(token)))
          .join('');
      };
      Object.values(this.doc.nodes).forEach((n) => {
        n.globalDef = replaceAllPlain(n.globalDef);
        n.globalNotes = replaceAllPlain(n.globalNotes);
        n.localDef = replaceAllPlain(n.localDef);
        n.localNotes = replaceAllPlain(n.localNotes);
      });
    } else if (
      selInfo.isTextareaSelection &&
      typeof selInfo.selectionStart === 'number' &&
      typeof selInfo.selectionEnd === 'number' &&
      selInfo.ownerType === 'node-drawer' &&
      this.doc.nodes[selInfo.ownerId]
    ) {
      const n = this.doc.nodes[selInfo.ownerId];
      const cur = n[selInfo.field];
      if (typeof cur === 'string' && cur.slice(selInfo.selectionStart, selInfo.selectionEnd) === surfaceText) {
        n[selInfo.field] = cur.slice(0, selInfo.selectionStart) + token + cur.slice(selInfo.selectionEnd);
      } else {
        this.replaceFirstPlainInOwner(selInfo.ownerType, selInfo.ownerId, selInfo.field, surfaceText, token);
      }
    } else {
      this.replaceFirstPlainInOwner(selInfo.ownerType, selInfo.ownerId, selInfo.field, surfaceText, token);
    }

    this.activeEditingSection = null;
    this.pendingFocusDrawerField = null;
    this.lastTextSelection = null;
    const ownerCat = selInfo.ownerType.startsWith('node') ? 'node' : 'problem';
    this.openPopupKeys.add(`${ownerCat}_${selInfo.ownerId}_${selInfo.field}_${canonicalKey}`);
    this.persistChanges(true);
    this.renderAll();
  }

  replaceFirstPlainInOwner(ownerType, ownerId, field, target, replacement) {
    const repOnce = (str) => {
      if (!str) return str;
      let done = false;
      return splitByPopupTokens(str)
        .map((seg) => {
          if (done || seg.startsWith('[[popup:')) return seg;
          const idx = seg.indexOf(target);
          if (idx === -1) return seg;
          done = true;
          return seg.slice(0, idx) + replacement + seg.slice(idx + target.length);
        })
        .join('');
    };

    if (ownerType === 'node-drawer' && this.doc.nodes[ownerId]) {
      const n = this.doc.nodes[ownerId];
      if (field && n[field] !== undefined) n[field] = repOnce(n[field]);
    } else if (ownerType === 'problem') {
      const p = (this.doc.problems || []).find((x) => x.id === ownerId);
      if (p && field && p[field] !== undefined) p[field] = repOnce(p[field]);
    }
  }

  promptReadingModePopupScope(selInfo) {
    const term = selInfo.text.trim();
    const existing = this.doc.popupDictionary[term] || (this.plugin.universe.anchors && this.plugin.universe.anchors[term]);
    const backdrop = document.createElement('div');
    backdrop.className = 'lmm-modal-backdrop';

    const card = document.createElement('div');
    card.className = 'lmm-modal-card';

    const title = document.createElement('div');
    title.className = 'lmm-modal-title';
    title.textContent = `Add Popup Anchor: "${term}"`;

    const desc = document.createElement('div');
    desc.className = 'lmm-modal-desc';
    desc.textContent = `Apply this Popup Box to all identical occurrences of "${term}" in this mindmap, or only to the selected text?`;

    const ta = document.createElement('textarea');
    ta.className = 'lmm-drawer-textarea';
    ta.value = existing?.content || '';

    const actions = document.createElement('div');
    actions.className = 'lmm-modal-actions';

    const cancelBtn = this.createIconBtn(ICONS.close, 'Cancel', () => backdrop.remove());
    const singleBtn = this.createIconBtn(ICONS.popup, 'Selected Text Only', () => {
      this.insertPopupTokenIntoSelection(selInfo, term, term, ta.value.trim(), false, !existing);
      backdrop.remove();
    });
    const allBtn = this.createIconBtn(ICONS.check, 'All Identical Text in Mindmap', () => {
      this.insertPopupTokenIntoSelection(selInfo, term, term, ta.value.trim(), true, !existing);
      backdrop.remove();
    }, 'is-active');

    actions.append(cancelBtn, singleBtn, allBtn);
    card.append(title, desc, ta, actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  applyHighlightToSelection(selInfo) {
    const term = selInfo.text.trim();
    if (!term) return;
    this.replaceFirstPlainInOwner(selInfo.ownerType, selInfo.ownerId, selInfo.field, term, `==${term}==`);
    this.persistChanges(true);
    this.renderAll();
  }

  removeHighlightToken(contextInfo, fullToken, innerText) {
    if (contextInfo.ownerType === 'node' && this.doc.nodes[contextInfo.ownerId]) {
      const n = this.doc.nodes[contextInfo.ownerId];
      if (n[contextInfo.field]) n[contextInfo.field] = n[contextInfo.field].replace(fullToken, innerText);
    } else if (contextInfo.ownerType === 'problem') {
      const p = (this.doc.problems || []).find((x) => x.id === contextInfo.ownerId);
      if (p && p[contextInfo.field]) p[contextInfo.field] = p[contextInfo.field].replace(fullToken, innerText);
    }
    this.persistChanges(true);
    this.renderAll();
  }

  showAnchorContextMenu(clientX, clientY, surfaceText, canonicalKey, contextInfo) {
    this.hidePopovers();
    const menuEl = document.createElement('div');
    menuEl.className = 'lmm-context-menu';
    menuEl.style.left = `${clientX}px`;
    menuEl.style.top = `${clientY}px`;

    const singleItem = document.createElement('div');
    singleItem.className = 'lmm-context-menu-item';
    singleItem.textContent = 'Unlink This Occurrence Only';
    singleItem.addEventListener('click', (ev) => {
      ev.stopPropagation();
      menuEl.remove();
      this.guardUniverseEdit(() => {
        const token1 = `[[popup:${surfaceText}|${canonicalKey}]]`;
        const token2 = `[[popup:${surfaceText}]]`;
        if (contextInfo.ownerType === 'node' && this.doc.nodes[contextInfo.ownerId]) {
          const n = this.doc.nodes[contextInfo.ownerId];
          if (n[contextInfo.field]) {
            n[contextInfo.field] = n[contextInfo.field]
              .replace(token1, () => surfaceText)
              .replace(token2, () => surfaceText);
          }
        } else if (contextInfo.ownerType === 'problem') {
          const p = (this.doc.problems || []).find((x) => x.id === contextInfo.ownerId);
          if (p && p[contextInfo.field]) {
            p[contextInfo.field] = p[contextInfo.field]
              .replace(token1, () => surfaceText)
              .replace(token2, () => surfaceText);
          }
        }
        this.persistChanges(true);
        this.renderAll();
      });
    });

    const allItem = document.createElement('div');
    allItem.className = 'lmm-context-menu-item is-danger';
    allItem.textContent = `Delete All "${canonicalKey}" Anchors`;
    allItem.addEventListener('click', (ev) => {
      ev.stopPropagation();
      menuEl.remove();
      this.guardUniverseEdit(() => {
        this.deleteAnchorEverywhereInMindmap(canonicalKey);
      });
    });

    menuEl.append(singleItem, allItem);
    document.body.appendChild(menuEl);
    this.activeContextMenuEl = menuEl;
    setTimeout(() => window.addEventListener('click', () => menuEl.remove(), { once: true }), 10);
  }

  hidePopovers() {
    if (this.activeContextMenuEl) {
      this.activeContextMenuEl.remove();
      this.activeContextMenuEl = null;
    }
    if (this.autocompleteEl) this.autocompleteEl.style.display = 'none';
    if (this.selectionPopoverEl) this.selectionPopoverEl.style.display = 'none';
    if (this.magnifierLensEl) this.magnifierLensEl.style.display = 'none';
  }

  attachPaneLeftResizer(paneEl, onWidthChange) {
    const resizer = document.createElement('div');
    resizer.className = 'lmm-pane-left-resizer';
    resizer.title = 'Drag leftward/rightward to resize panel width';

    resizer.addEventListener('mousedown', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      resizer.classList.add('is-dragging');
      const startX = ev.clientX;
      const startW = paneEl.getBoundingClientRect().width;
      const maxW = Math.max(400, this.mainBodyEl.getBoundingClientRect().width - 80);

      const onMove = (moveEv) => {
        const delta = startX - moveEv.clientX;
        const newW = Math.min(maxW, Math.max(200, Math.round(startW + delta)));
        onWidthChange(newW);
        paneEl.style.width = `${newW}px`;
      };

      const onUp = () => {
        resizer.classList.remove('is-dragging');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    paneEl.appendChild(resizer);
  }

  /**
   * 7. Render Wiki Anchor Dictionary Sidebar
   */
  renderWikiSidebar() {
    const probFull = this.problemsPaneOpen && this.problemsLayoutMode === 'fullscreen';
    if (!this.wikiSidebarOpen || probFull) {
      this.wikiSidebarEl.style.display = 'none';
      return;
    }

    this.wikiSidebarEl.style.display = 'flex';
    this.wikiSidebarEl.className =
      'lmm-wiki-sidebar' +
      (this.wikiLayoutMode === 'split' ? ' is-split-pane' : '') +
      (this.wikiLayoutMode === 'fullscreen' ? ' is-fullscreen-pane' : '');
    if (this.wikiLayoutMode === 'normal') {
      this.wikiSidebarEl.style.width = `${this.wikiSidebarWidth}px`;
    } else {
      this.wikiSidebarEl.style.width = '';
    }
    this.wikiSidebarEl.innerHTML = '';

    this.attachPaneLeftResizer(this.wikiSidebarEl, (newW) => {
      this.wikiLayoutMode = 'normal';
      this.wikiSidebarEl.classList.remove('is-split-pane', 'is-fullscreen-pane');
      this.wikiSidebarWidth = newW;
    });

    const header = document.createElement('div');
    header.className = 'lmm-panel-header';

    const activeKeys = this.isUniverseView
      ? Object.keys(this.doc.popupDictionary || {})
      : Array.from(computeAliveAnchorKeysInDoc(this.doc));

    const titleRow = document.createElement('div');
    titleRow.className = 'lmm-panel-title-row';

    const titleText = document.createElement('span');
    titleText.textContent = `Anchors (${activeKeys.length})`;
    titleRow.appendChild(titleText);

    const controls = document.createElement('div');
    controls.className = 'lmm-panel-header-controls';

    const splitBtn = this.createIconBtn(
      ICONS.splitScreen,
      this.wikiLayoutMode === 'split' ? 'Exit Split Screen' : 'Split Screen (50% Width for LaTeX Editing)',
      () => {
        this.wikiLayoutMode = this.wikiLayoutMode === 'split' ? 'normal' : 'split';
        this.renderAll();
      },
      this.wikiLayoutMode === 'split' ? 'is-active' : ''
    );
    splitBtn.style.width = '22px';
    splitBtn.style.height = '22px';

    const fullBtn = this.createIconBtn(
      this.wikiLayoutMode === 'fullscreen' ? ICONS.restoreScreen : ICONS.fullscreen,
      this.wikiLayoutMode === 'fullscreen' ? 'Exit Fullscreen' : 'Fullscreen Anchor List (100% Width for LaTeX Editing)',
      () => {
        this.wikiLayoutMode = this.wikiLayoutMode === 'fullscreen' ? 'normal' : 'fullscreen';
        this.renderAll();
      },
      this.wikiLayoutMode === 'fullscreen' ? 'is-active' : ''
    );
    fullBtn.style.width = '22px';
    fullBtn.style.height = '22px';

    controls.append(splitBtn, fullBtn);
    titleRow.appendChild(controls);
    header.appendChild(titleRow);

    const search = document.createElement('input');
    search.type = 'text';
    search.className = 'lmm-search-input';
    search.placeholder = 'Search anchors or content...';
    search.value = this.wikiSearchQuery;
    search.addEventListener('input', (ev) => {
      this.wikiSearchQuery = ev.target.value;
      this.renderWikiList(listEl, activeKeys);
    });
    header.appendChild(search);
    this.wikiSidebarEl.appendChild(header);

    const listEl = document.createElement('div');
    listEl.className = 'lmm-panel-list';
    this.wikiSidebarEl.appendChild(listEl);

    this.renderWikiList(listEl, activeKeys);
  }

  renderWikiList(listEl, activeKeys) {
    listEl.innerHTML = '';
    const q = (this.wikiSearchQuery || '').trim();

    let items = activeKeys
      .map((k) => this.resolveAnchorData(k))
      .filter((entry) => entry && entry.term);

    if (q) {
      items = items
        .map((entry) => ({
          entry,
          score: Math.max(matchAliasScore(q, entry.term), matchAliasScore(q, entry.content || ''))
        }))
        .filter((x) => x.score >= 0.35 || entryContentIncludes(x.entry.content, q))
        .sort((a, b) => b.score - a.score)
        .map((x) => x.entry);
    }

    const wikiTagIndex = this.problemLinkageActive ? this.buildProblemTagIndex() : null;

    items.forEach((entry) => {
      const card = document.createElement('div');
      card.className = 'lmm-accordion-card';
      const isExp = this.expandedWikiTerms.has(entry.term) || Boolean(q);
      const isRenaming = this.editingWikiAnchorKey === entry.term;

      const h = document.createElement('div');
      h.className = 'lmm-accordion-header';

      if (isRenaming) {
        const renInp = document.createElement('input');
        renInp.type = 'text';
        renInp.className = 'lmm-node-title-input';
        renInp.value = entry.term;
        renInp.addEventListener('click', (ev) => ev.stopPropagation());

        const commitRename = async () => {
          const newTerm = renInp.value.trim();
          this.editingWikiAnchorKey = null;
          if (!newTerm || newTerm === entry.term) {
            this.renderWikiList(listEl, activeKeys);
            return;
          }
          const oldTerm = entry.term;
          await this.renameAnchorEverywhereInMindmap(oldTerm, newTerm);
          if (this.isUniverseView) {
            this.universeStagedOps.push({ type: 'rename-anchor', oldKey: oldTerm, newKey: newTerm });
          } else {
            await this.plugin.renameUniverseAnchorGlobal(oldTerm, newTerm, this.doc.mapName);
          }
          if (this.expandedWikiTerms.has(oldTerm)) {
            this.expandedWikiTerms.delete(oldTerm);
            this.expandedWikiTerms.add(newTerm);
          }
          await this.persistChanges(true);
          this.renderAll();
        };

        renInp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            commitRename();
          } else if (ev.key === 'Escape') {
            this.editingWikiAnchorKey = null;
            this.renderWikiList(listEl, activeKeys);
          }
        });

        const okBtn = this.createIconBtn(ICONS.check, 'Confirm Anchor Rename', () => commitRename(), 'is-active');
        okBtn.style.width = '22px';
        okBtn.style.height = '22px';

        h.append(renInp, okBtn);
        setTimeout(() => renInp.focus({ preventScroll: true }), 10);
      } else {
        const termSpan = document.createElement('span');
        termSpan.style.color = '#0033cc';
        termSpan.style.flex = '1';
        termSpan.style.wordBreak = 'break-word';
        renderInlineRichLabel(termSpan, entry.term);
        h.appendChild(termSpan);

        const rightBox = document.createElement('div');
        rightBox.className = 'lmm-panel-card-icons';

        const renBtn = this.createIconBtn(ICONS.editMode, 'Rename Anchor (Updates all occurrences in mindmap)', () => {
          this.guardUniverseEdit(() => {
            this.editingWikiAnchorKey = entry.term;
            this.renderWikiList(listEl, activeKeys);
          });
        });
        renBtn.style.width = '20px';
        renBtn.style.height = '20px';

        const delBtn = this.createIconBtn(
          ICONS.trash,
          'Delete Anchor (Converts all occurrences to plain text & deletes reference note)',
          () => {
            this.guardUniverseEdit(() => {
              this.deleteAnchorEverywhereInMindmap(entry.term);
            });
          }
        );
        delBtn.style.width = '20px';
        delBtn.style.height = '20px';

        const expIcon = document.createElement('span');
        expIcon.style.marginLeft = '4px';
        expIcon.textContent = isExp ? '−' : '+';

        rightBox.append(renBtn, delBtn, expIcon);
        h.appendChild(rightBox);
      }

      h.addEventListener('click', () => {
        if (isRenaming) return;
        if (this.expandedWikiTerms.has(entry.term)) this.expandedWikiTerms.delete(entry.term);
        else this.expandedWikiTerms.add(entry.term);
        this.renderWikiList(listEl, activeKeys);
      });
      card.appendChild(h);

      if (isExp) {
        const body = document.createElement('div');
        body.className = 'lmm-accordion-body';

        const topLinks = document.createElement('div');
        topLinks.style.display = 'flex';
        topLinks.style.justifyContent = 'flex-end';
        const obsBadge = document.createElement('a');
        obsBadge.className = 'lmm-obsidian-link-badge';
        obsBadge.textContent = formatObsidianBadgeLabel(entry.term);
        obsBadge.title = `Open Obsidian reference note [[${entry.term}]]`;
        obsBadge.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          await this.flushPendingEditsDurable();
          const liveEntry = this.resolveAnchorData(entry.term);
          await this.openOrSyncObsidianAnchorNote(entry.term, (liveEntry && liveEntry.content) || '', {
            shouldOpenNote: true,
            isFirstCreation: false
          });
        });
        topLinks.appendChild(obsBadge);
        body.appendChild(topLinks);

        const contentBox = document.createElement('div');
        contentBox.className = 'lmm-drawer-rendered';
        renderRichContent(contentBox, entry.content, this, {
          ownerType: 'wiki',
          ownerId: entry.term,
          field: 'wiki'
        });
        body.appendChild(contentBox);

        if (this.canEditDirectly()) {
          const ta = document.createElement('textarea');
          ta.className = 'lmm-drawer-textarea';
          ta.setAttribute('wrap', 'soft');
          ta.value = entry.content || '';
          ta.addEventListener('input', (ev) => {
            const val = ev.target.value;
            this.updateAnchorContent(entry.term, val, { deferWrite: true });
            this.schedulePreviewRender(`wiki:${entry.term}`, contentBox, val, {
              ownerType: 'wiki',
              ownerId: entry.term,
              field: 'wiki'
            });
          });
          ta.addEventListener('blur', () => {
            this.flushPendingEditsSoft();
          });
          body.appendChild(ta);
        } else if (this.isUniverseView && !this.universeSafeEditMode) {
          contentBox.style.cursor = 'pointer';
          contentBox.title = 'Double-click to enter Universe Safe Edit Mode';
          contentBox.addEventListener('dblclick', (ev) => {
            ev.stopPropagation();
            this.guardUniverseEdit(() => this.renderAll());
          });
        }

        if (this.problemLinkageActive) {
          const linked = this.buildLinkedProblemsDOM(entry.term, wikiTagIndex);
          if (linked) body.appendChild(linked);
        }
        card.appendChild(body);
      }
      listEl.appendChild(card);
    });
  }

  /**
   * O(1) In-Place Problem Card Patcher:
   * Replaces ONLY the target `.lmm-accordion-card` inside `.lmm-panel-list` without tearing down
   * the other 100+ cards or resetting IntersectionObserver / MathJax, and pins the card's exact
   * viewport Y position so expanding, collapsing, entering/exiting edit, or toggling preview never jumps.
   */
  rerenderProblemCardInPlace(probId, { preserveAnchor = true, focusRole = null, ensureVisible = true } = {}) {
    if (!probId || !this.problemsPaneOpen || !this.problemsPaneEl) return false;
    const listEl = this.problemsPaneEl.querySelector('.lmm-panel-list');
    if (!listEl) return false;
    const escId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(probId) : String(probId).replace(/"/g, '\\"');
    const oldCard = listEl.querySelector(`.lmm-accordion-card[data-problem-id="${escId}"]`);
    if (!oldCard) return false;
    const prob = (this.doc.problems || []).find((p) => p.id === probId);
    if (!prob) return false;

    const listRectBefore = listEl.getBoundingClientRect();
    const cardRectBefore = oldCard.getBoundingClientRect();
    const beforeRelTop = cardRectBefore.top - listRectBefore.top;
    const wasVisibleInList =
      cardRectBefore.bottom > listRectBefore.top + 2 && cardRectBefore.top < listRectBefore.bottom - 2;

    const wasEditingOld = oldCard.classList.contains('is-editing-problem');
    const willBeEditing = this.editingProblemId === prob.id && (this.canEditDirectly() || Boolean(prob._isNewDraft));
    if (wasEditingOld && !willBeEditing && this._problemEditorResizeObserver) {
      this._problemEditorResizeObserver.disconnect();
      this._problemEditorResizeObserver = null;
    }

    const newCard = this.buildProblemCardDOM(prob, false, null, null);
    oldCard.replaceWith(newCard);
    flushRenderMathNow();

    // Synchronously size auto-height textareas BEFORE anchoring/focusing so no 1-frame rAF jump occurs
    newCard.querySelectorAll('textarea').forEach((ta) => {
      if (typeof ta._lmmAutoResize === 'function') ta._lmmAutoResize(true);
    });

    if (
      !willBeEditing &&
      !this.expandedProblemIds.has(prob.id) &&
      this._problemCardHeightCache &&
      newCard.offsetHeight > 0
    ) {
      this._problemCardHeightCache.set(prob.id, newCard.offsetHeight);
    }

    listEl.querySelectorAll('.lmm-accordion-card[data-problem-id]').forEach((el) => {
      el.classList.toggle('is-selected-problem', el.getAttribute('data-problem-id') === this.selectedProblemId);
    });

    if (preserveAnchor && wasVisibleInList) {
      const listRectAfter = listEl.getBoundingClientRect();
      const cardRectAfter = newCard.getBoundingClientRect();
      const drift = cardRectAfter.top - listRectAfter.top - beforeRelTop;
      if (Math.abs(drift) > 0.5) {
        listEl.scrollTop += drift;
      }
    }

    this.focusAndRevealProblemCard(listEl, newCard, focusRole, ensureVisible);
    return true;
  }

  focusAndRevealProblemCard(listEl, cardEl, focusRole = null, ensureVisible = true) {
    if (!listEl || !cardEl) return;
    const nudgeListToKeepCardReadable = () => {
      if (!ensureVisible || !listEl.isConnected || !cardEl.isConnected) return;
      const lr = listEl.getBoundingClientRect();
      const cr = cardEl.getBoundingClientRect();
      if (lr.height <= 0) return;
      // If card top is above the visible viewport top, scroll up just enough to show its header
      if (cr.top < lr.top + 4) {
        listEl.scrollTop += Math.round(cr.top - lr.top - 8);
        return;
      }
      // If card top is below the visible viewport bottom, bring it into view cleanly
      if (cr.top > lr.bottom - 48) {
        listEl.scrollTop += Math.round(cr.top - lr.top - Math.min(80, lr.height * 0.15));
        return;
      }
      // When entering edit / expanding, if the focused input is clipped below bottom, scroll down minimally
      // without ever pushing the card's top header off the top edge
      if (focusRole) {
        const focusTarget =
          cardEl.querySelector(`[data-pe-role="${focusRole}"]`) ||
          cardEl.querySelector('[data-pe-role="question"]');
        if (focusTarget) {
          const fr = focusTarget.getBoundingClientRect();
          if (fr.bottom > lr.bottom - 12) {
            const maxDown = Math.max(0, cr.top - (lr.top + 8));
            const wantDown = fr.bottom - (lr.bottom - 16);
            const delta = Math.min(maxDown, wantDown);
            if (delta > 1) listEl.scrollTop += Math.round(delta);
          }
        }
      }
    };

    nudgeListToKeepCardReadable();

    if (focusRole) {
      const focusEl =
        cardEl.querySelector(`[data-pe-role="${focusRole}"]`) ||
        cardEl.querySelector('[data-pe-role="question"]');
      if (focusEl) {
        try {
          focusEl.focus({ preventScroll: true });
        } catch (e) {
          focusEl.focus();
        }
      }
    }
  }

  /**
   * 8. Render Collapsible Problem Set Panel & Secondary Cascade Problem Pane
   */
  renderProblemsPane() {
    const wikiFull = this.wikiSidebarOpen && this.wikiLayoutMode === 'fullscreen';
    if (!this.problemsPaneOpen || wikiFull) {
      if (this._problemEditorResizeObserver) {
        this._problemEditorResizeObserver.disconnect();
        this._problemEditorResizeObserver = null;
      }
      this.problemsPaneEl.style.display = 'none';
      return;
    }

    this.problemsPaneEl.style.display = 'flex';
    this.problemsPaneEl.className =
      'lmm-problem-pane' +
      (this.problemsLayoutMode === 'split' ? ' is-split-pane' : '') +
      (this.problemsLayoutMode === 'fullscreen' ? ' is-fullscreen-pane' : '');
    if (this.problemsLayoutMode === 'normal') {
      this.problemsPaneEl.style.width = `${this.problemsPaneWidth}px`;
    } else {
      this.problemsPaneEl.style.width = '';
    }
    if (!this._problemCardHeightCache) this._problemCardHeightCache = new Map();
    const visibleProblems = this.getVisibleProblemsList();
    const totalCount = (this.doc.problems || []).length;
    const activeFilterEntries = this.getActiveProblemFilterTags();
    const isFiltered = activeFilterEntries.length > 0;
    const visibleIdSet = new Set(visibleProblems.map((p) => p.id));

    const customScrollRestore = this._pendingProblemsScrollRestore || null;
    this._pendingProblemsScrollRestore = null;
    const hasValidCustomAnchor = Boolean(
      customScrollRestore && customScrollRestore.anchorProblemId && visibleIdSet.has(customScrollRestore.anchorProblemId)
    );
    const prevListEl = this.problemsPaneEl.querySelector('.lmm-panel-list');
    const prevScrollTop = customScrollRestore ? (customScrollRestore.scrollTop || 0) : (prevListEl ? prevListEl.scrollTop : 0);

    // Capture rendered browse heights AND an exact visible surviving anchor card (ID + visual offset from viewport top)
    // so full re-renders restore the exact reading position even after deletions on 100+ lazy-loaded problem lists
    let anchorProblemId = hasValidCustomAnchor ? customScrollRestore.anchorProblemId : null;
    let anchorRelTop = hasValidCustomAnchor ? (customScrollRestore.anchorRelTop || 0) : 0;
    if (prevListEl) {
      const prevListRect = prevListEl.getBoundingClientRect();
      const prevCards = prevListEl.querySelectorAll('.lmm-accordion-card[data-problem-id]');
      let firstVisibleId = null;
      let firstVisibleRelTop = 0;
      const preferredId = this.editingProblemId || this.selectedProblemId;
      prevCards.forEach((cardEl) => {
        const pid = cardEl.getAttribute('data-problem-id');
        if (!pid || !visibleIdSet.has(pid)) return;
        if (
          cardEl.dataset.lmmLazyPending !== '1' &&
          !cardEl.classList.contains('is-editing-problem') &&
          !this.expandedProblemIds.has(pid) &&
          cardEl.offsetHeight > 0
        ) {
          this._problemCardHeightCache.set(pid, cardEl.offsetHeight);
        }
        if (!hasValidCustomAnchor) {
          const r = cardEl.getBoundingClientRect();
          const isVis = r.bottom > prevListRect.top + 8 && r.top < prevListRect.bottom - 8;
          if (isVis) {
            if (firstVisibleId === null) {
              firstVisibleId = pid;
              firstVisibleRelTop = r.top - prevListRect.top;
            }
            if (pid === preferredId) {
              anchorProblemId = pid;
              anchorRelTop = r.top - prevListRect.top;
            }
          }
        }
      });
      if (!hasValidCustomAnchor && !anchorProblemId && firstVisibleId) {
        anchorProblemId = firstVisibleId;
        anchorRelTop = firstVisibleRelTop;
      }
    }

    if (this._problemCardObserver) {
      this._problemCardObserver.disconnect();
      this._problemCardObserver = null;
    }
    if (this._problemEditorResizeObserver) {
      this._problemEditorResizeObserver.disconnect();
      this._problemEditorResizeObserver = null;
    }

    this.problemsPaneEl.innerHTML = '';
    this.problemsPaneEl.onmousedown = () => {
      this.problemsListKeyboardActive = true;
    };

    this.attachPaneLeftResizer(this.problemsPaneEl, (newW) => {
      this.problemsLayoutMode = 'normal';
      this.problemsPaneEl.classList.remove('is-split-pane', 'is-fullscreen-pane');
      this.problemsPaneWidth = newW;
    });

    if (visibleProblems.length > 0 && !visibleIdSet.has(this.selectedProblemId)) {
      this.selectedProblemId = visibleProblems[0].id;
    } else if (visibleProblems.length === 0) {
      this.selectedProblemId = null;
    }

    const header = document.createElement('div');
    header.className = 'lmm-panel-header';
    const titleRow = document.createElement('div');
    titleRow.className = 'lmm-panel-title-row';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'lmm-panel-title-group';
    if (isFiltered && activeFilterEntries.length === 1 && activeFilterEntries[0].fromNode) {
      const nodeTitle = activeFilterEntries[0].tag;
      const filterChip = document.createElement('span');
      filterChip.className = 'lmm-panel-filter-chip';
      renderInlineRichLabel(filterChip, `#${nodeTitle}`);
      filterChip.title = `Filtered by #${nodeTitle}`;

      const countSpan = document.createElement('span');
      countSpan.className = 'lmm-panel-count';
      countSpan.textContent = `(${visibleProblems.length}/${totalCount})`;

      const clearFilterBtn = this.createIconBtn(ICONS.close, 'Show all problems', () => {
        this.problemsFilterNodeId = null;
        this.problemsFilterTags = [];
        this.problemsTagFilterOpen = false;
        this.renderAll();
      });
      clearFilterBtn.style.width = '18px';
      clearFilterBtn.style.height = '18px';
      titleGroup.append(filterChip, countSpan, clearFilterBtn);
    } else if (isFiltered) {
      const titleSpan = document.createElement('span');
      titleSpan.textContent = 'Filtered';
      const countSpan = document.createElement('span');
      countSpan.className = 'lmm-panel-count';
      countSpan.textContent = `(${visibleProblems.length}/${totalCount})`;

      const clearFilterBtn = this.createIconBtn(ICONS.close, 'Clear all tag filters', () => {
        this.problemsFilterNodeId = null;
        this.problemsFilterTags = [];
        this.problemsTagFilterOpen = false;
        this.renderAll();
      });
      clearFilterBtn.style.width = '18px';
      clearFilterBtn.style.height = '18px';
      titleGroup.append(titleSpan, countSpan, clearFilterBtn);
    } else {
      const titleSpan = document.createElement('span');
      titleSpan.textContent = 'Problems';
      const countSpan = document.createElement('span');
      countSpan.className = 'lmm-panel-count';
      countSpan.textContent = `(${totalCount})`;
      titleGroup.append(titleSpan, countSpan);
    }
    titleRow.appendChild(titleGroup);

    const controls = document.createElement('div');
    controls.className = 'lmm-panel-header-controls';

    const filterTagBtn = this.createIconBtn(
      ICONS.tag,
      this.problemsTagFilterOpen ? 'Hide Tag Filter' : 'Filter by Tags (Multi-Tag)',
      () => {
        this.problemsTagFilterOpen = !this.problemsTagFilterOpen;
        if (this.problemsTagFilterOpen) {
          this._pendingFocusTagFilterInput = true;
        }
        this.renderProblemsPane();
      },
      this.problemsTagFilterOpen || (this.problemsFilterTags && this.problemsFilterTags.length > 0) ? 'is-active' : ''
    );
    filterTagBtn.style.width = '22px';
    filterTagBtn.style.height = '22px';

    const splitBtn = this.createIconBtn(
      ICONS.splitScreen,
      this.problemsLayoutMode === 'split' ? 'Exit Split Screen' : 'Split Screen (50% Width)',
      () => {
        this.problemsLayoutMode = this.problemsLayoutMode === 'split' ? 'normal' : 'split';
        this.renderAll();
      },
      this.problemsLayoutMode === 'split' ? 'is-active' : ''
    );
    splitBtn.style.width = '22px';
    splitBtn.style.height = '22px';

    const fullBtn = this.createIconBtn(
      this.problemsLayoutMode === 'fullscreen' ? ICONS.restoreScreen : ICONS.fullscreen,
      this.problemsLayoutMode === 'fullscreen' ? 'Exit Fullscreen' : 'Fullscreen',
      () => {
        this.problemsLayoutMode = this.problemsLayoutMode === 'fullscreen' ? 'normal' : 'fullscreen';
        this.renderAll();
      },
      this.problemsLayoutMode === 'fullscreen' ? 'is-active' : ''
    );
    fullBtn.style.width = '22px';
    fullBtn.style.height = '22px';

    const importTexBtn = this.createIconBtn(
      ICONS.texImport,
      'Batch Import',
      async () => {
        this._recentBlankProblemCreation = null;
        this.batchImportOpen = !this.batchImportOpen;
        if (this.batchImportOpen && this.plugin && this.plugin.texBankIndex) {
          await this.plugin.texBankIndex.refresh(false);
        }
        if (this.isUniverseView && !this.problemTargetLmmPath) {
          this.problemTargetLmmPath = this.getDefaultUniverseTargetLmmPath(this.problemsFilterNodeId);
        }
        this.renderProblemsPane();
      },
      this.batchImportOpen ? 'is-active' : ''
    );
    importTexBtn.style.width = '24px';
    importTexBtn.style.height = '24px';

    const addProbBtn = this.createIconBtn(ICONS.plus, 'New Problem (Cmd+↓)', () => {
      this.createNewProblem({ insertAfterId: null });
    });
    addProbBtn.style.width = '24px';
    addProbBtn.style.height = '24px';

    const closePaneBtn = this.createIconBtn(ICONS.close, 'Close (Cmd+Shift+P)', () => {
      this.closeProblemsPaneAndReturnToNode();
    });
    closePaneBtn.style.width = '22px';
    closePaneBtn.style.height = '22px';

    controls.append(filterTagBtn, splitBtn, fullBtn, importTexBtn, addProbBtn, closePaneBtn);
    titleRow.appendChild(controls);
    header.appendChild(titleRow);

    if (this.problemsTagFilterOpen || (this.problemsFilterTags && this.problemsFilterTags.length > 0)) {
      this.renderProblemsTagFilterBar(header, activeFilterEntries);
    }

    if (this.batchImportOpen) {
      this.renderBatchImportSection(header);
    }

    this.problemsPaneEl.appendChild(header);

    const listEl = document.createElement('div');
    listEl.className = 'lmm-panel-list';
    this.problemsPaneEl.appendChild(listEl);

    const lazyRenderTasks = [];
    // Render the anchor card + its immediate neighbors eagerly so restored viewport has zero height collapse
    const eagerIds = new Set();
    const eagerCenterId = this.editingProblemId || anchorProblemId || this.selectedProblemId;
    if (eagerCenterId) {
      const centerIdx = visibleProblems.findIndex((p) => p.id === eagerCenterId);
      if (centerIdx >= 0) {
        for (let k = Math.max(0, centerIdx - 5); k <= Math.min(visibleProblems.length - 1, centerIdx + 6); k++) {
          eagerIds.add(visibleProblems[k].id);
        }
      }
    }

    if (visibleProblems.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'lmm-qp-muted';
      emptyEl.style.padding = '12px 4px';
      emptyEl.textContent = isFiltered
        ? 'No problems for this block. Press ⌘↓ to add.'
        : 'No problems yet. Press ⌘↓ to add.';
      listEl.appendChild(emptyEl);
    } else {
      visibleProblems.forEach((prob) => {
        const card = this.buildProblemCardDOM(prob, false, lazyRenderTasks, eagerIds);
        listEl.appendChild(card);
      });
    }

    if (lazyRenderTasks.length > 0 && (visibleProblems.length <= 20 || typeof IntersectionObserver === 'undefined')) {
      lazyRenderTasks.forEach((task) => task.render());
    }
    flushRenderMathNow();

    listEl.querySelectorAll('.is-editing-problem textarea').forEach((ta) => {
      if (typeof ta._lmmAutoResize === 'function') ta._lmmAutoResize(true);
    });

    // Restore exact visual position by anchor card AFTER synchronous rendering and editor sizing
    const escIdFn = (id) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : String(id).replace(/"/g, '\\"'));
    let restoredByAnchor = false;
    if (anchorProblemId) {
      const anchorCard = listEl.querySelector(`.lmm-accordion-card[data-problem-id="${escIdFn(anchorProblemId)}"]`);
      if (anchorCard) {
        const listRect = listEl.getBoundingClientRect();
        const cardRect = anchorCard.getBoundingClientRect();
        const cardTopInList = cardRect.top - listRect.top + listEl.scrollTop;
        listEl.scrollTop = Math.max(0, Math.round(cardTopInList - anchorRelTop));
        restoredByAnchor = true;
      }
    }
    if (!restoredByAnchor && prevScrollTop > 0) {
      listEl.scrollTop = prevScrollTop;
    }

    if (lazyRenderTasks.length > 0 && visibleProblems.length > 20 && typeof IntersectionObserver !== 'undefined') {
      const taskByCard = new Map(lazyRenderTasks.map((t) => [t.el, t]));
      this._problemCardObserver = new IntersectionObserver(
        (entries, obs) => {
          const pending = [];
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const task = taskByCard.get(entry.target);
            obs.unobserve(entry.target);
            if (task && !task.done) pending.push(task);
          });
          if (pending.length === 0) return;

          // Phase 1 (Batch Read): locate visible anchor card and measure top before DOM writes
          const listRect = listEl.getBoundingClientRect();
          const allCards = Array.from(listEl.querySelectorAll('.lmm-accordion-card[data-problem-id]'));
          let visAnchorCard = null;
          let visAnchorTopBefore = null;
          for (const card of allCards) {
            if (card.dataset && card.dataset.lmmLazyPending === '1') continue;
            const r = card.getBoundingClientRect();
            if (r.bottom > listRect.top + 2 && r.top < listRect.bottom - 2) {
              visAnchorCard = card;
              visAnchorTopBefore = r.top;
              break;
            }
          }
          if (!visAnchorCard) {
            for (const card of allCards) {
              const r = card.getBoundingClientRect();
              if (r.bottom > listRect.top + 2 && r.top < listRect.bottom - 2) {
                visAnchorCard = card;
                visAnchorTopBefore = r.top;
                break;
              }
            }
          }

          // Phase 2 (Batch Write + Single MathJax Flush)
          const prevOverflowAnchor = listEl.style.overflowAnchor;
          listEl.style.overflowAnchor = 'none';
          pending.forEach((task) => {
            task.done = true;
            task.render();
            if (task.el.dataset) delete task.el.dataset.lmmLazyPending;
          });
          flushRenderMathNow();

          // Phase 3 (Batch Read + Single Scroll Compensation; CSS overflow-anchor owns subsequent image decode)
          pending.forEach((task) => {
            const cardEl = task.el;
            const afterH = cardEl.offsetHeight;
            const hasPendingImg = Array.from(cardEl.querySelectorAll('img')).some((im) => !im.complete);
            if (
              afterH > 0 &&
              !hasPendingImg &&
              this._problemCardHeightCache &&
              !cardEl.classList.contains('is-editing-problem') &&
              !this.expandedProblemIds.has(task.probId)
            ) {
              this._problemCardHeightCache.set(task.probId, afterH);
            }
          });
          if (visAnchorCard && visAnchorCard.isConnected && visAnchorTopBefore !== null) {
            const visAnchorTopAfter = visAnchorCard.getBoundingClientRect().top;
            const drift = visAnchorTopAfter - visAnchorTopBefore;
            if (Math.abs(drift) > 0.5) {
              listEl.scrollTop += Math.round(drift);
            }
          }
          listEl.style.overflowAnchor = prevOverflowAnchor || '';
        },
        { root: listEl, rootMargin: '260px 0px' }
      );
      lazyRenderTasks.forEach((task) => {
        this._problemCardObserver.observe(task.el);
      });
    }

    if (this.pendingProblemFocusRole && this.editingProblemId) {
      const role = this.pendingProblemFocusRole;
      this.pendingProblemFocusRole = null;
      const editCard = this.problemsPaneEl.querySelector(
        `.lmm-accordion-card[data-problem-id="${escIdFn(this.editingProblemId)}"]`
      );
      if (editCard) {
        if (role === 'search') {
          const listRect = listEl.getBoundingClientRect();
          const cardRect = editCard.getBoundingClientRect();
          if (cardRect.top < listRect.top + 4 || cardRect.bottom > listRect.bottom - 12) {
            listEl.scrollTop += Math.round(cardRect.top - listRect.top - 8);
          }
        }
        this.focusAndRevealProblemCard(listEl, editCard, role, true);
      }
    }
  }

  renderProblemsTagFilterBar(headerEl, activeFilterEntries = []) {
    const bar = document.createElement('div');
    bar.className = 'lmm-prob-tag-filter-bar';

    if (activeFilterEntries.length > 0) {
      const chipsRow = document.createElement('div');
      chipsRow.className = 'lmm-prob-tag-filter-chips';

      activeFilterEntries.forEach(({ tag, fromNode }) => {
        const chip = document.createElement('span');
        chip.className = 'lmm-tag-pill is-filter-chip';
        const lbl = document.createElement('span');
        renderInlineRichLabel(lbl, `#${tag}`);
        const removeBtn = document.createElement('span');
        removeBtn.textContent = '×';
        removeBtn.style.cursor = 'pointer';
        removeBtn.title = `Remove #${tag} filter`;
        removeBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (fromNode) {
            this.problemsFilterNodeId = null;
            this.renderAll();
          } else {
            const targetLow = stripMarkup(tag).trim().toLowerCase();
            this.problemsFilterTags = (this.problemsFilterTags || []).filter(
              (t) => stripMarkup(String(t)).trim().toLowerCase() !== targetLow
            );
            this.renderProblemsPane();
          }
        });
        chip.append(lbl, removeBtn);
        chipsRow.appendChild(chip);
      });

      if (activeFilterEntries.length >= 2) {
        const isAnd = this.problemsTagFilterMode === 'and';
        const modeBtn = document.createElement('button');
        modeBtn.type = 'button';
        modeBtn.className = 'lmm-prob-filter-mode-btn' + (isAnd ? ' is-and' : '');
        modeBtn.textContent = isAnd ? 'ALL (AND)' : 'ANY (OR)';
        modeBtn.title = isAnd
          ? 'Showing problems matching ALL selected tags — click to switch to ANY (OR)'
          : 'Showing problems matching ANY selected tag — click to switch to ALL (AND)';
        modeBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.problemsTagFilterMode = isAnd ? 'or' : 'and';
          this.renderProblemsPane();
        });
        chipsRow.appendChild(modeBtn);
      }

      bar.appendChild(chipsRow);
    }

    const inpWrap = document.createElement('div');
    inpWrap.className = 'lmm-qp-tag-input-wrap';

    const filterInp = document.createElement('input');
    filterInp.type = 'text';
    filterInp.className = 'lmm-search-input';
    filterInp.placeholder = activeFilterEntries.length > 0 ? 'Add another tag to filter...' : 'Filter by tag...';

    const acEl = document.createElement('div');
    acEl.className = 'lmm-qp-tag-ac';
    acEl.style.display = 'none';

    const tagIndex = this.buildProblemTagIndex();
    const activeLowSet = new Set(activeFilterEntries.map((e) => e.tag.toLowerCase()));

    let candMatches = [];
    let candActiveIdx = 0;

    const buildFilterCandidates = (query) => {
      const q = (query || '').trim().toLowerCase();
      const candMap = new Map();
      const addCand = (name, count = 0) => {
        const clean = stripMarkup(String(name || '')).trim();
        const low = clean.toLowerCase();
        if (!clean || activeLowSet.has(low) || isDefaultPlaceholderTitle(clean)) return;
        if (q && !low.includes(q)) return;
        const prev = candMap.get(low);
        if (!prev) {
          candMap.set(low, { name: clean, count });
        } else if (count > prev.count) {
          prev.count = count;
          prev.name = clean;
        }
      };

      tagIndex.forEach((bucket) => {
        if (bucket && bucket.length > 0) {
          addCand(bucket[0].rawTag, bucket.length);
        }
      });
      this.getAllMindmapTags().forEach((t) => addCand(t, 0));
      Object.values(this.doc.nodes || {}).forEach((n) => addCand(n.title, 0));

      return Array.from(candMap.values())
        .sort((a, b) => (b.count - a.count) || a.name.localeCompare(b.name))
        .slice(0, 12);
    };

    const renderFilterDropdown = (showWhenEmpty = false) => {
      const q = filterInp.value.trim();
      if (!q && !showWhenEmpty) {
        candMatches = [];
        acEl.style.display = 'none';
        return;
      }
      candMatches = buildFilterCandidates(q);
      if (candMatches.length === 0) {
        acEl.style.display = 'none';
        return;
      }
      if (candActiveIdx >= candMatches.length) candActiveIdx = 0;
      acEl.innerHTML = '';
      acEl.style.display = 'flex';
      let activeBtn = null;

      candMatches.forEach((cand, idx) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'lmm-qp-tag-ac-item' + (idx === candActiveIdx ? ' is-active' : '');
        if (idx === candActiveIdx) activeBtn = item;
        const labelSpan = document.createElement('span');
        labelSpan.className = 'lmm-qp-tag-ac-label';
        renderInlineRichLabel(labelSpan, cand.name);
        item.appendChild(labelSpan);
        if (cand.count > 0) {
          const cntSpan = document.createElement('span');
          cntSpan.className = 'lmm-qp-tag-ac-count';
          cntSpan.textContent = `${cand.count}`;
          item.appendChild(cntSpan);
        }
        item.addEventListener('mousedown', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          commitFilterTag(cand.name);
        });
        acEl.appendChild(item);
      });

      if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
        activeBtn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };

    const commitFilterTag = (rawTag) => {
      const clean = stripMarkup(String(rawTag || '')).trim();
      const low = clean.toLowerCase();
      if (!clean || activeLowSet.has(low)) return;
      if (!Array.isArray(this.problemsFilterTags)) this.problemsFilterTags = [];
      this.problemsFilterTags.push(clean);
      this.problemsTagFilterOpen = true;
      this._pendingFocusTagFilterInput = true;
      this.renderProblemsPane();
    };

    filterInp.addEventListener('focus', () => {
      candActiveIdx = 0;
      renderFilterDropdown(true);
    });
    filterInp.addEventListener('input', () => {
      candActiveIdx = 0;
      renderFilterDropdown(true);
    });
    filterInp.addEventListener('keydown', (ev) => {
      const acOpen = acEl.style.display !== 'none' && candMatches.length > 0;
      if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && (ev.key === 'ArrowDown' || (ev.key === 'ArrowRight' && filterInp.value === '')) && acOpen) {
        ev.preventDefault();
        ev.stopPropagation();
        candActiveIdx = (candActiveIdx + 1) % candMatches.length;
        renderFilterDropdown(true);
        return;
      }
      if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && (ev.key === 'ArrowUp' || (ev.key === 'ArrowLeft' && filterInp.value === '')) && acOpen) {
        ev.preventDefault();
        ev.stopPropagation();
        candActiveIdx = (candActiveIdx - 1 + candMatches.length) % candMatches.length;
        renderFilterDropdown(true);
        return;
      }
      if (ev.key === 'Tab' && acOpen) {
        ev.preventDefault();
        ev.stopPropagation();
        commitFilterTag(candMatches[candActiveIdx].name);
        return;
      }
      if (ev.key === 'Enter' && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) {
        ev.preventDefault();
        ev.stopPropagation();
        if (acOpen && candMatches[candActiveIdx]) {
          commitFilterTag(candMatches[candActiveIdx].name);
        } else if (filterInp.value.trim()) {
          commitFilterTag(filterInp.value);
        }
        return;
      }
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        if (acOpen) {
          acEl.style.display = 'none';
        } else {
          this.problemsTagFilterOpen = false;
          this.renderProblemsPane();
        }
      }
    });
    filterInp.addEventListener('blur', () => {
      setTimeout(() => {
        acEl.style.display = 'none';
      }, 140);
    });

    inpWrap.append(filterInp, acEl);
    bar.appendChild(inpWrap);
    headerEl.appendChild(bar);

    if (this._pendingFocusTagFilterInput) {
      this._pendingFocusTagFilterInput = false;
      requestAnimationFrame(() => {
        if (filterInp.isConnected) filterInp.focus({ preventScroll: true });
      });
    }
  }

  renderBatchImportSection(headerEl) {
    const box = document.createElement('div');
    box.className = 'lmm-batch-import-box';
    box.addEventListener('click', (ev) => ev.stopPropagation());

    const autoTag = this.getFilterNodeAutoTag();
    if (autoTag) {
      const autoHint = document.createElement('div');
      autoHint.className = 'lmm-prob-autotag-hint';
      autoHint.textContent = `Auto-tag on import: #${autoTag}`;
      box.appendChild(autoHint);
    }

    if (this.isUniverseView && this.app && this.app.vault) {
      const lmmFiles = this.app.vault
        .getFiles()
        .filter((f) => f.extension === EXTENSION_LMM)
        .sort((a, b) => a.basename.localeCompare(b.basename));
      if (!this.problemTargetLmmPath || !lmmFiles.some((f) => f.path === this.problemTargetLmmPath)) {
        this.problemTargetLmmPath = this.getDefaultUniverseTargetLmmPath(this.problemsFilterNodeId);
      }
      const targetSel = document.createElement('select');
      targetSel.className = 'lmm-search-input';
      targetSel.title = 'Target .lmm Mindmap';
      if (lmmFiles.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'No .lmm files found in Vault';
        targetSel.appendChild(opt);
      } else {
        lmmFiles.forEach((f) => {
          const opt = document.createElement('option');
          opt.value = f.path;
          opt.textContent = `Target: ${f.basename}`;
          if (f.path === this.problemTargetLmmPath) opt.selected = true;
          targetSel.appendChild(opt);
        });
      }
      targetSel.addEventListener('change', () => {
        this.problemTargetLmmPath = targetSel.value;
        updatePreview();
      });
      box.appendChild(targetSel);
    }

    const bankIndex = this.plugin && this.plugin.texBankIndex;
    const banks = bankIndex ? bankIndex.getBanksList() : [];
    if (!this.batchImportBank || !banks.some((b) => b.bank === this.batchImportBank)) {
      this.batchImportBank = banks.length > 0 ? banks[0].bank : '';
    }

    const row1 = document.createElement('div');
    row1.className = 'lmm-batch-row';

    const bankSel = document.createElement('select');
    bankSel.className = 'lmm-search-input lmm-batch-bank-select';
    if (banks.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'No problem banks found';
      bankSel.appendChild(opt);
    } else {
      banks.forEach((b) => {
        const opt = document.createElement('option');
        opt.value = b.bank;
        opt.textContent = b.title ? `${b.bank} — ${b.title}` : b.bank;
        if (b.bank === this.batchImportBank) opt.selected = true;
        bankSel.appendChild(opt);
      });
    }

    const refreshBtn = this.createIconBtn(ICONS.refresh, 'Refresh bank index', async () => {
      if (bankIndex) {
        await bankIndex.refresh(true);
        this.renderProblemsPane();
        new Notice('Problem bank index refreshed.');
      }
    });
    refreshBtn.style.width = '24px';
    refreshBtn.style.height = '24px';
    row1.append(bankSel, refreshBtn);

    const exprInput = document.createElement('input');
    exprInput.type = 'text';
    exprInput.className = 'lmm-search-input';
    exprInput.placeholder = 'ex ch3 | ex 3.2.1-3.2.6, 3.2.9';
    exprInput.value = this.batchImportExpr || '';

    const previewEl = document.createElement('div');
    previewEl.className = 'lmm-batch-preview';

    const getExistingSourceIdsForBatch = () => {
      if (this.isUniverseView && this.problemTargetLmmPath) {
        const targetFile = this.app.vault.getAbstractFileByPath(this.problemTargetLmmPath);
        const targetMap = targetFile ? targetFile.basename : '';
        return new Set(
          (this.doc.problems || [])
            .filter((p) => !targetMap || p.originMap === targetMap)
            .map((p) => p.sourceId)
            .filter(Boolean)
        );
      }
      return new Set((this.doc.problems || []).map((p) => p.sourceId).filter(Boolean));
    };

    const updatePreview = () => {
      previewEl.innerHTML = '';
      const selectedBank = bankIndex ? bankIndex.getBank(this.batchImportBank) : null;
      if (!selectedBank) {
        const err = document.createElement('div');
        err.className = 'lmm-batch-error';
        err.textContent = 'No .tex problem bank found with "% @lmm-problem-bank" on line 1.';
        previewEl.appendChild(err);
        return;
      }

      const parsed = parseProblemQueryExpression(this.batchImportExpr, selectedBank);
      if (parsed.error) {
        const err = document.createElement('div');
        err.className = 'lmm-batch-error';
        err.textContent = parsed.error;
        previewEl.appendChild(err);
        return;
      }

      const existingIds = getExistingSourceIdsForBatch();
      const newItems = parsed.items.filter((it) => !existingIds.has(it.id));
      const skippedCount = parsed.items.length - newItems.length;

      const meta = document.createElement('div');
      meta.className = 'lmm-batch-preview-meta';
      meta.textContent = `Matched ${parsed.items.length} · Import ${newItems.length} · Skip ${skippedCount} existing`;
      previewEl.appendChild(meta);

      if (parsed.items.length > 0) {
        const chips = document.createElement('div');
        chips.className = 'lmm-batch-preview-chips';
        parsed.items.slice(0, 60).forEach((it) => {
          const isDup = existingIds.has(it.id);
          const chip = document.createElement('span');
          chip.className = 'lmm-batch-chip' + (isDup ? ' is-existing' : '');
          chip.textContent = `${it.type} ${it.num}`;
          chip.title = isDup ? 'Already in mindmap (skipped)' : it.id;
          chips.appendChild(chip);
        });
        if (parsed.items.length > 60) {
          const more = document.createElement('span');
          more.className = 'lmm-batch-chip';
          more.textContent = `+${parsed.items.length - 60} more`;
          chips.appendChild(more);
        }
        previewEl.appendChild(chips);
      }

      const actions = document.createElement('div');
      actions.className = 'lmm-batch-actions';
      const importBtn = document.createElement('button');
      importBtn.type = 'button';
      importBtn.className = 'lmm-pill-btn is-primary';
      importBtn.textContent = `Import (${newItems.length})`;
      importBtn.disabled = newItems.length === 0;
      importBtn.addEventListener('click', () => runBatchImport(newItems, skippedCount));
      actions.appendChild(importBtn);
      previewEl.appendChild(actions);
    };

    const runBatchImport = async (newItems, skippedCount) => {
      if (!newItems || newItems.length === 0) {
        new Notice('No new problems to import.');
        return;
      }
      const tagToAttach = this.getFilterNodeAutoTag();
      const createdList = newItems.map((item) => ({
        id: uid('prob'),
        name: `[${item.bank}] ${item.type} ${item.num}`,
        question: item.question,
        images: [],
        imageScales: {},
        solution: '',
        tags: tagToAttach ? [tagToAttach] : [],
        sourceId: item.id,
        sourceBank: item.bank,
        sourceType: item.type,
        sourceNum: item.num,
        needsReview: true
      }));

      let added = 0;
      let firstCreatedId = null;
      if (this.isUniverseView) {
        if (!this.problemTargetLmmPath) {
          new Notice('Select a target .lmm mindmap.');
          return;
        }
        const res = await this.plugin.appendProblemsToTargetMindmap(this.problemTargetLmmPath, createdList);
        added = res.addedCount;
        skippedCount += res.duplicateCount;
      } else {
        if (!Array.isArray(this.doc.problems)) this.doc.problems = [];
        const existingIds = new Set(this.doc.problems.map((p) => p.sourceId).filter(Boolean));
        createdList.forEach((prob) => {
          if (existingIds.has(prob.sourceId)) return;
          existingIds.add(prob.sourceId);
          if (!firstCreatedId) firstCreatedId = prob.id;
          this.doc.problems.push(prob);
          added++;
        });
        await this.persistChanges(true);
      }

      if (newItems[0]) this.lastUsedTexBank = newItems[0].bank;
      this.editingProblemId = null;
      this.problemsListKeyboardActive = true;
      if (firstCreatedId) {
        this.selectedProblemId = firstCreatedId;
        this.focusedProblemId = firstCreatedId;
      }
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      this.renderAll();
      new Notice(`Imported ${added} problem(s)${skippedCount > 0 ? ` (${skippedCount} existing skipped)` : ''}.`);
    };

    bankSel.addEventListener('change', () => {
      this.batchImportBank = bankSel.value;
      updatePreview();
    });

    exprInput.addEventListener('input', () => {
      this.batchImportExpr = exprInput.value;
      if (this._batchPreviewTimer) clearTimeout(this._batchPreviewTimer);
      this._batchPreviewTimer = setTimeout(() => {
        this._batchPreviewTimer = null;
        updatePreview();
      }, 120);
    });

    exprInput.addEventListener('keydown', (ev) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        const selectedBank = bankIndex ? bankIndex.getBank(this.batchImportBank) : null;
        if (!selectedBank) return;
        const parsed = parseProblemQueryExpression(this.batchImportExpr, selectedBank);
        if (parsed.error) return;
        const existingIds = getExistingSourceIdsForBatch();
        const newItems = parsed.items.filter((it) => !existingIds.has(it.id));
        runBatchImport(newItems, parsed.items.length - newItems.length);
      }
    });

    updatePreview();
    box.append(row1, exprInput, previewEl);
    headerEl.appendChild(box);
  }

  renderSecondaryCascadeProblemPane() {
    const wikiFull = this.wikiSidebarOpen && this.wikiLayoutMode === 'fullscreen';
    const probFull = this.problemsPaneOpen && this.problemsLayoutMode === 'fullscreen';
    if (!this.problemsPaneOpen || !this.secondaryCascadeProblemId || wikiFull || probFull) {
      this.secondaryProblemPaneEl.style.display = 'none';
      return;
    }
    const prob = (this.doc.problems || []).find((p) => p.id === this.secondaryCascadeProblemId);
    if (!prob) {
      this.secondaryProblemPaneEl.style.display = 'none';
      return;
    }

    this.secondaryProblemPaneEl.style.display = 'flex';
    this.secondaryProblemPaneEl.style.width = `${this.secondaryProblemPaneWidth}px`;
    this.secondaryProblemPaneEl.innerHTML = '';

    this.attachPaneLeftResizer(this.secondaryProblemPaneEl, (newW) => {
      this.secondaryProblemPaneWidth = newW;
    });

    const header = document.createElement('div');
    header.className = 'lmm-panel-header';
    const titleRow = document.createElement('div');
    titleRow.className = 'lmm-panel-title-row';
    titleRow.innerHTML = `<span>Linked Problem: ${prob.name}</span>`;
    const closeBtn = this.createIconBtn(ICONS.close, 'Close Linked Problem Pane', () => {
      this.secondaryCascadeProblemId = null;
      this.renderSecondaryCascadeProblemPane();
    });
    closeBtn.style.width = '22px';
    closeBtn.style.height = '22px';
    titleRow.appendChild(closeBtn);
    header.appendChild(titleRow);
    this.secondaryProblemPaneEl.appendChild(header);

    const listEl = document.createElement('div');
    listEl.className = 'lmm-panel-list';
    const card = this.buildProblemCardDOM(prob, true);
    listEl.appendChild(card);
    this.secondaryProblemPaneEl.appendChild(listEl);
  }

  buildProblemCardDOM(prob, forceExpanded = false, lazyRenderTasks = null, eagerIds = null) {
    const isEditing = this.editingProblemId === prob.id && (this.canEditDirectly() || Boolean(prob._isNewDraft));
    const isExpanded = forceExpanded || isEditing || this.expandedProblemIds.has(prob.id);
    const isSelected = !forceExpanded && this.selectedProblemId === prob.id;
    const hasSolution = Boolean(prob.solution && prob.solution.trim());

    const card = document.createElement('div');
    card.className =
      'lmm-accordion-card' +
      (prob.needsReview ? ' is-needs-review' : '') +
      (isSelected ? ' is-selected-problem' : '') +
      (isEditing ? ' is-editing-problem' : '');
    card.setAttribute('data-problem-id', prob.id);
    card.addEventListener('mousedown', () => {
      if (this._recentBlankProblemCreation && this._recentBlankProblemCreation.problemId !== prob.id) {
        this._recentBlankProblemCreation = null;
      }
      this.selectedProblemId = prob.id;
      this.focusedProblemId = prob.id;
      this.problemsListKeyboardActive = true;
      if (!forceExpanded && this.problemsPaneEl) {
        this.problemsPaneEl.querySelectorAll('.lmm-accordion-card[data-problem-id]').forEach((el) => {
          el.classList.toggle('is-selected-problem', el.getAttribute('data-problem-id') === prob.id);
        });
      }
    });

    const head = document.createElement('div');
    head.className = 'lmm-accordion-header';

    const nameSpan = document.createElement('span');
    nameSpan.style.flex = '1';
    nameSpan.style.wordBreak = 'break-word';
    renderInlineRichLabel(nameSpan, prob.name);
    head.appendChild(nameSpan);

    const headIcons = document.createElement('div');
    headIcons.className = 'lmm-panel-card-icons';

    if (isEditing) {
      card.addEventListener('input', () => this.markRecentBlankProblemTouched(prob.id), true);
      card.addEventListener('compositionstart', () => this.markRecentBlankProblemTouched(prob.id), true);
      const texSearchToggleBtn = this.createIconBtn(
        ICONS.search,
        'Quick lookup',
        () => {
          if (this.problemShowTexSearchIds.has(prob.id)) {
            this.problemShowTexSearchIds.delete(prob.id);
          } else {
            this.problemShowTexSearchIds.add(prob.id);
            if (this.plugin && this.plugin.texBankIndex) {
              this.plugin.texBankIndex.refresh(false).catch(() => {});
            }
          }
          const nextRole = this.problemShowTexSearchIds.has(prob.id) ? 'search' : 'question';
          if (!this.rerenderProblemCardInPlace(prob.id, { preserveAnchor: true, focusRole: nextRole, ensureVisible: true })) {
            this.pendingProblemFocusRole = nextRole;
            this.renderProblemsPane();
          }
        },
        this.problemShowTexSearchIds.has(prob.id) ? 'is-active' : ''
      );
      texSearchToggleBtn.style.width = '22px';
      texSearchToggleBtn.style.height = '22px';

      const flagBtn = this.createIconBtn(
        ICONS.flag,
        prob.needsReview
          ? 'Needs Review — Click to mark done (Cmd+Shift+E)'
          : 'Reviewed — Click to flag for review (Cmd+Shift+E)',
        () => {
          this.toggleProblemNeedsReviewInPlace(prob);
        },
        'lmm-prob-flag-btn' + (prob.needsReview ? ' is-flag-active' : '')
      );
      flagBtn.style.width = '22px';
      flagBtn.style.height = '22px';

      const doneBtn = this.createIconBtn(ICONS.check, 'Done (Cmd+Enter)', () => {
        this.finishEditingProblem({ staySelected: true, rerender: true });
      });
      doneBtn.style.width = '22px';
      doneBtn.style.height = '22px';
      doneBtn.style.color = '#16a34a';
      headIcons.append(texSearchToggleBtn, flagBtn, doneBtn);
    } else {
      if (!forceExpanded && hasSolution) {
        const solInd = document.createElement('span');
        solInd.className = 'lmm-prob-sol-chevron' + (isExpanded ? ' is-open' : '');
        solInd.innerHTML = isExpanded ? ICONS.chevronUp : ICONS.chevronDown;
        solInd.title = isExpanded ? 'Hide solution (Space)' : 'Show solution (Space)';
        head.appendChild(solInd);
      }

      const flagBtn = this.createIconBtn(
        ICONS.flag,
        prob.needsReview
          ? 'Needs Review — Click to mark done (Cmd+Shift+E)'
          : 'Reviewed — Click to flag for review (Cmd+Shift+E)',
        () => {
          if (this.isUniverseView && !this.universeSafeEditMode) {
            this.promptEnterUniverseSafeEditModal(() => {
              const liveProb = (this.doc.problems || []).find((p) => p.id === prob.id) || prob;
              this.toggleProblemNeedsReviewInPlace(liveProb);
            });
            return;
          }
          this.toggleProblemNeedsReviewInPlace(prob);
        },
        'lmm-prob-flag-btn' + (prob.needsReview ? ' is-flag-active' : '')
      );
      flagBtn.style.width = '22px';
      flagBtn.style.height = '22px';

      const editBtn = this.createIconBtn(ICONS.editMode, 'Edit Problem (Enter)', () => {
        this.enterProblemEditMode(prob.id, 'question');
      });
      editBtn.style.width = '22px';
      editBtn.style.height = '22px';

      const delBtn = this.createIconBtn(ICONS.trash, 'Delete Problem', () => {
        this.guardUniverseEdit(() => {
          const visBefore = this.getVisibleProblemsList();
          const delIdx = visBefore.findIndex((p) => p.id === prob.id);
          const nextProb = (delIdx >= 0 && (visBefore[delIdx + 1] || visBefore[delIdx - 1])) || null;
          const survivingScroll = this.captureProblemsListScrollState(prob.id);

          if (this.isUniverseView) {
            this.universeStagedOps.push({
              type: 'delete-problem',
              probId: prob.id,
              originMap: prob.originMap,
              rawId: prob.rawId || (prob.id && prob.originMap ? prob.id.replace(`${prob.originMap}_`, '') : prob.id),
              rawName: prob.rawName || prob.name
            });
          }
          this.doc.problems = (this.doc.problems || []).filter((p) => p.id !== prob.id);
          if (this.expandedProblemIds) this.expandedProblemIds.delete(prob.id);
          if (this.problemShowTexSearchIds) this.problemShowTexSearchIds.delete(prob.id);
          if (this._problemCardHeightCache) this._problemCardHeightCache.delete(prob.id);
          if (this._problemPreviewTimers) {
            for (const k of Array.from(this._problemPreviewTimers.keys())) {
              if (String(k).startsWith(`${prob.id}:`)) {
                clearTimeout(this._problemPreviewTimers.get(k));
                this._problemPreviewTimers.delete(k);
              }
            }
          }
          if (this.editingProblemId === prob.id) {
            this.editingProblemId = null;
            this.pendingProblemFocusRole = null;
          }
          if (this._recentBlankProblemCreation && this._recentBlankProblemCreation.problemId === prob.id) {
            this._recentBlankProblemCreation = null;
          }
          const wasSecondary = this.secondaryCascadeProblemId === prob.id;
          if (wasSecondary) this.secondaryCascadeProblemId = null;

          this.selectedProblemId = nextProb ? nextProb.id : null;
          this.focusedProblemId = this.selectedProblemId;
          this.persistChanges(true);

          const visAfter = this.getVisibleProblemsList();
          if (!forceExpanded && !this.problemLinkageActive && this.problemsPaneEl && card.isConnected && visAfter.length > 0) {
            card.remove();
            const countEl = this.problemsPaneEl.querySelector('.lmm-panel-count');
            if (countEl) {
              const totalAfter = (this.doc.problems || []).length;
              const isFilt = this.getActiveProblemFilterTags().length > 0;
              countEl.textContent = isFilt ? `(${visAfter.length}/${totalAfter})` : `(${totalAfter})`;
            }
            this.problemsPaneEl.querySelectorAll('.lmm-accordion-card[data-problem-id]').forEach((el) => {
              el.classList.toggle('is-selected-problem', el.getAttribute('data-problem-id') === this.selectedProblemId);
            });
            this.refreshNodeUnreviewedBadgesInPlace();
            if (wasSecondary) this.renderSecondaryProblemPane();
          } else {
            this._pendingProblemsScrollRestore = survivingScroll;
            this.renderAll();
          }
        });
      });
      delBtn.style.width = '22px';
      delBtn.style.height = '22px';
      headIcons.append(flagBtn, editBtn, delBtn);
    }

    head.appendChild(headIcons);
    head.addEventListener('click', () => {
      if (isEditing) return;
      this.selectedProblemId = prob.id;
      this.focusedProblemId = prob.id;
      this.problemsListKeyboardActive = true;
      if (this.expandedProblemIds.has(prob.id)) this.expandedProblemIds.delete(prob.id);
      else this.expandedProblemIds.add(prob.id);
      if (!this.rerenderProblemCardInPlace(prob.id, { preserveAnchor: true, ensureVisible: true })) {
        this.renderProblemsPane();
      }
    });
    card.appendChild(head);

    if (isEditing) {
      const body = document.createElement('div');
      body.className = 'lmm-accordion-body';

      // Universe Target .lmm Selector (only for new drafts created from Universe)
      if (this.isUniverseView && prob._isNewDraft && this.app && this.app.vault) {
        const lmmFiles = this.app.vault
          .getFiles()
          .filter((f) => f.extension === EXTENSION_LMM)
          .sort((a, b) => a.basename.localeCompare(b.basename));
        const targetSec = document.createElement('div');
        targetSec.className = 'lmm-qp-section';
        const tLbl = document.createElement('div');
        tLbl.className = 'lmm-qp-label';
        tLbl.textContent = 'Target Mindmap';
        const tSel = document.createElement('select');
        tSel.className = 'lmm-search-input';
        lmmFiles.forEach((f) => {
          const opt = document.createElement('option');
          opt.value = f.path;
          opt.textContent = f.basename;
          if (f.path === prob._universeTargetPath) opt.selected = true;
          tSel.appendChild(opt);
        });
        tSel.addEventListener('change', () => {
          this.markRecentBlankProblemTouched(prob.id);
          prob._universeTargetPath = tSel.value;
          this.problemTargetLmmPath = tSel.value;
        });
        targetSec.append(tLbl, tSel);
        body.appendChild(targetSec);
      }

      let qTaRef = null;
      let qPrevRef = null;
      let sPrevRef = null;
      let titleInpRef = null;

      const scheduleLivePreview = (key, targetEl, text, field) => {
        if (!targetEl || !this.problemPreviewVisible) return;
        const timerKey = `${prob.id}:${key}`;
        if (this._problemPreviewTimers.has(timerKey)) {
          clearTimeout(this._problemPreviewTimers.get(timerKey));
        }
        const tid = setTimeout(() => {
          this._problemPreviewTimers.delete(timerKey);
          if (targetEl.isConnected) {
            renderRichContent(targetEl, text, this, {
              ownerType: 'problem',
              ownerId: prob.id,
              field
            });
          }
        }, 80);
        this._problemPreviewTimers.set(timerKey, tid);
      };

      // 0. Minimalist Silent Quick Lookup (above Question, shown when empty or toggled)
      if (this.problemShowTexSearchIds.has(prob.id)) {
        const bankIndex = this.plugin && this.plugin.texBankIndex;
        const banks = bankIndex ? bankIndex.getBanksList() : [];
        const defaultBank = this.lastUsedTexBank || (banks.length === 1 ? banks[0].bank : '');

        const sBox = document.createElement('div');
        sBox.className = 'lmm-qp-section';

        const searchRow = document.createElement('div');
        searchRow.className = 'lmm-qp-search-row';

        const sIcon = document.createElement('span');
        sIcon.className = 'lmm-qp-search-icon';
        sIcon.innerHTML = ICONS.search;

        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'lmm-qp-search-input';
        searchInput.setAttribute('data-pe-role', 'search');
        searchInput.placeholder = defaultBank ? `${defaultBank} · ex 3.2.1` : 'bank ex 3.2.1';

        const refBtn = this.createIconBtn(ICONS.refresh, 'Refresh bank index', async () => {
          if (bankIndex) {
            await bankIndex.refresh(true);
            this.renderProblemsPane();
            new Notice('Problem bank index refreshed.');
          }
        });
        refBtn.style.width = '20px';
        refBtn.style.height = '20px';
        searchRow.append(sIcon, searchInput, refBtn);

        const resultBox = document.createElement('div');
        const getExistingIds = () =>
          new Set((this.doc.problems || []).filter((p) => p.id !== prob.id).map((p) => p.sourceId).filter(Boolean));

        const applyHit = (hit) => {
          if (!hit) return;
          this.markRecentBlankProblemTouched(prob.id);
          this.lastUsedTexBank = hit.bank;
          const nextName = `[${hit.bank}] ${hit.type} ${hit.num}`;
          const oldName = prob.name;
          prob.name = nextName;
          if (!this.isUniverseView) {
            this.renameProblemLinksInMindmap(oldName, nextName);
          }
          prob.question = hit.question;
          prob.sourceId = hit.id;
          prob.sourceBank = hit.bank;
          prob.sourceType = hit.type;
          prob.sourceNum = hit.num;

          renderInlineRichLabel(nameSpan, prob.name);
          if (titleInpRef) titleInpRef.value = prob.name;
          if (qTaRef) {
            qTaRef.value = prob.question;
            if (typeof qTaRef._lmmAutoResize === 'function') qTaRef._lmmAutoResize(true);
          }
          if (qPrevRef && this.problemPreviewVisible) {
            renderRichContent(qPrevRef, prob.question, this, {
              ownerType: 'problem',
              ownerId: prob.id,
              field: 'question'
            });
          }
          this.problemShowTexSearchIds.delete(prob.id);
          sBox.remove();
          if (qTaRef) qTaRef.focus({ preventScroll: true });
        };

        const renderHitFeedback = (onSubmit = false) => {
          resultBox.innerHTML = '';
          const raw = searchInput.value;
          const trimmed = raw.trim();
          if (!trimmed) return;

          // Quiet bank prefix hint when typing a single token without space
          if (!/\s/.test(trimmed) && banks.length > 0) {
            const matchedBank = banks.find((b) => b.bank.startsWith(trimmed.toLowerCase()));
            if (matchedBank && matchedBank.bank !== trimmed.toLowerCase()) {
              const hint = document.createElement('div');
              hint.className = 'lmm-qp-search-subtle';
              hint.textContent = `Tab → ${matchedBank.bank}`;
              resultBox.appendChild(hint);
              return;
            }
          }

          const parsed = parseSingleTexQuickQuery(raw, defaultBank);
          if (parsed.status === 'missing-type') {
            if (onSubmit) {
              const miss = document.createElement('div');
              miss.className = 'lmm-qp-search-miss';
              miss.textContent = `Specify ex or eg (e.g. ${defaultBank || 'bank'} ex 3.2.1)`;
              resultBox.appendChild(miss);
            }
            return;
          }
          if (parsed.status !== 'valid') return;
          const hit = bankIndex ? bankIndex.findExactProblem(parsed.bank, parsed.type, parsed.num) : null;
          if (!hit) {
            if (onSubmit) {
              const miss = document.createElement('div');
              miss.className = 'lmm-qp-search-miss';
              miss.textContent = `Not found: ${parsed.bank} ${parsed.type} ${parsed.num}`;
              resultBox.appendChild(miss);
            }
            return;
          }

          const alreadyExists = getExistingIds().has(hit.id);
          if (onSubmit && alreadyExists) {
            const miss = document.createElement('div');
            miss.className = 'lmm-qp-search-miss';
            miss.textContent = `Already in bank: [${hit.bank}] ${hit.type} ${hit.num}`;
            resultBox.appendChild(miss);
            return;
          }

          const row = document.createElement('div');
          row.className = 'lmm-qp-search-result' + (alreadyExists ? ' is-existing' : '');
          const headLine = document.createElement('div');
          headLine.className = 'lmm-qp-search-result-head';
          const idSpan = document.createElement('span');
          idSpan.textContent = `[${hit.bank}] ${hit.type} ${hit.num}`;
          const badge = document.createElement('span');
          badge.className = 'lmm-qp-search-badge';
          badge.textContent = alreadyExists ? 'Already in bank' : 'Enter';
          headLine.append(idSpan, badge);
          const snip = document.createElement('div');
          snip.className = 'lmm-qp-search-snippet';
          snip.textContent = hit.question.replace(/\s+/g, ' ').slice(0, 80);
          row.append(headLine, snip);
          if (!alreadyExists) {
            row.addEventListener('click', () => applyHit(hit));
          }
          resultBox.appendChild(row);
        };

        searchInput.addEventListener('input', () => renderHitFeedback(false));
        searchInput.addEventListener('keydown', (ev) => {
          if (ev.key === 'Tab' && !ev.shiftKey) {
            const t = searchInput.value.trim().toLowerCase();
            if (t && !/\s/.test(t) && banks.length > 0) {
              const matchedBank = banks.find((b) => b.bank.startsWith(t));
              if (matchedBank) {
                ev.preventDefault();
                ev.stopPropagation();
                searchInput.value = `${matchedBank.bank} `;
                renderHitFeedback(false);
              }
            }
          } else if (ev.key === 'Enter' && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) {
            ev.preventDefault();
            ev.stopPropagation();
            const parsed = parseSingleTexQuickQuery(searchInput.value, defaultBank);
            if (parsed.status === 'valid' && bankIndex) {
              const hit = bankIndex.findExactProblem(parsed.bank, parsed.type, parsed.num);
              if (hit && !getExistingIds().has(hit.id)) {
                applyHit(hit);
                return;
              }
            }
            renderHitFeedback(true);
          }
        });

        sBox.append(searchRow, resultBox);
        body.appendChild(sBox);
      }

      if (this._problemEditorResizeObserver) {
        this._problemEditorResizeObserver.disconnect();
        this._problemEditorResizeObserver = null;
      }
      if (typeof ResizeObserver !== 'undefined') {
        this._problemEditorResizeObserver = new ResizeObserver((entries) => {
          for (const entry of entries) {
            const el = entry.target;
            const w = entry.contentRect ? entry.contentRect.width : 0;
            if (w > 0 && (el._lmmLastW === 0 || Math.abs(w - el._lmmLastW) > 1.5)) {
              el._lmmLastW = w;
              if (typeof el._lmmAutoResize === 'function') el._lmmAutoResize(false);
            }
          }
        });
      }

      const bindProblemTextareaAutoHeight = (ta, opts) => {
        let lastAutoHeight = 0;
        let lastScrollH = 0;
        let userResized = false;
        let pointerStartH = 0;
        ta._lmmLastW = 0;
        ta._lmmInitSized = false;

        ta.addEventListener('pointerdown', () => {
          pointerStartH = ta.offsetHeight;
        });
        ta.addEventListener('mouseup', () => {
          if (pointerStartH > 0 && Math.abs(ta.offsetHeight - pointerStartH) > 4) {
            userResized = true;
            lastAutoHeight = ta.offsetHeight;
          }
          pointerStartH = 0;
        });

        const adjust = (force = false) => {
          if (!ta.isConnected || ta.offsetWidth === 0) return;
          if (!force && userResized) return;
          const listContainer = ta.closest('.lmm-panel-list');
          const prevListScrollTop = listContainer ? listContainer.scrollTop : null;
          const prevTaScrollTop = ta.scrollTop;
          const paneH = listContainer && listContainer.clientHeight > 0 ? listContainer.clientHeight : window.innerHeight;
          const maxAutoH = Math.max(opts.maxFloor, Math.min(opts.maxCeil, Math.round(paneH * opts.maxRatio)));
          if (!force && lastAutoHeight > 0 && ta.offsetHeight === lastAutoHeight && lastScrollH > 0 && ta.scrollHeight === lastScrollH) {
            return;
          }
          const borderOffset = Math.max(0, ta.offsetHeight - ta.clientHeight);
          ta.style.height = 'auto';
          const sh = ta.scrollHeight;
          const rawH = Math.ceil(sh + borderOffset);
          const nextH = Math.max(opts.minH, Math.min(maxAutoH, rawH));
          ta.style.height = `${nextH}px`;
          lastAutoHeight = nextH;
          lastScrollH = sh;
          const cs = typeof getComputedStyle === 'function' ? getComputedStyle(ta) : null;
          const padX = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 16;
          ta._lmmLastW = Math.max(0, ta.clientWidth - padX);
          ta._lmmInitSized = true;
          if (listContainer && prevListScrollTop !== null) listContainer.scrollTop = prevListScrollTop;
          ta.scrollTop = prevTaScrollTop;
        };

        ta._lmmAutoResize = (force = false) => adjust(force);
        requestAnimationFrame(() => {
          if (!ta._lmmInitSized && ta.isConnected) adjust(true);
        });
        if (this._problemEditorResizeObserver) {
          this._problemEditorResizeObserver.observe(ta);
        }
      };

      // 1. Question (LaTeX + Default-ON Live Preview)
      const qSec = document.createElement('div');
      qSec.className = 'lmm-drawer-section';
      qSec.setAttribute('data-lmm-owner-type', 'problem');
      qSec.setAttribute('data-lmm-owner-id', prob.id);
      qSec.setAttribute('data-lmm-field', 'question');
      this.attachProblemQuestionImageDropzone(qSec, prob);

      const qHead = document.createElement('div');
      qHead.className = 'lmm-drawer-section-header';
      qHead.innerHTML = `<span>Question</span>`;

      const qHeadControls = document.createElement('div');
      qHeadControls.style.display = 'inline-flex';
      qHeadControls.style.alignItems = 'center';
      qHeadControls.style.gap = '4px';

      const prevToggleBtn = this.createIconBtn(
        ICONS.readMode,
        this.problemPreviewVisible ? 'Hide live preview' : 'Show live preview',
        () => {
          this.problemPreviewVisible = !this.problemPreviewVisible;
          if (!this.rerenderProblemCardInPlace(prob.id, { preserveAnchor: true, focusRole: 'question', ensureVisible: true })) {
            this.pendingProblemFocusRole = 'question';
            this.renderProblemsPane();
          }
        },
        this.problemPreviewVisible ? 'is-active' : ''
      );
      prevToggleBtn.style.width = '20px';
      prevToggleBtn.style.height = '20px';

      const imgBtn = this.createIconBtn(ICONS.image, 'Insert / Drag Image into Question', () => {
        this.guardUniverseEdit(() => {
          this.promptImageUploadForProblem(prob);
        });
      });
      imgBtn.style.width = '20px';
      imgBtn.style.height = '20px';
      qHeadControls.append(prevToggleBtn, imgBtn);
      qHead.appendChild(qHeadControls);
      qSec.appendChild(qHead);

      const qTa = document.createElement('textarea');
      qTa.className = 'lmm-drawer-textarea lmm-qp-textarea';
      qTa.setAttribute('data-pe-role', 'question');
      qTa.setAttribute('wrap', 'soft');
      qTa.placeholder = 'Question';
      qTa.value = prob.question || '';
      qTaRef = qTa;
      bindProblemTextareaAutoHeight(
        qTa,
        this.problemPreviewVisible
          ? { minH: 76, maxRatio: 0.42, maxFloor: 240, maxCeil: 420 }
          : { minH: 96, maxRatio: 0.56, maxFloor: 280, maxCeil: 540 }
      );

      qTa.addEventListener('keydown', (ev) => {
        if (ev.key === 'Tab' && !ev.shiftKey && this.autocompleteEl.style.display === 'none') {
          ev.preventDefault();
          ev.stopPropagation();
          this.markRecentBlankProblemTouched(prob.id);
          const s = qTa.selectionStart;
          const e = qTa.selectionEnd;
          qTa.value = qTa.value.slice(0, s) + '  ' + qTa.value.slice(e);
          qTa.selectionStart = qTa.selectionEnd = s + 2;
          prob.question = qTa.value;
          qTa._lmmAutoResize();
          scheduleLivePreview('q', qPrevRef, prob.question, 'question');
        }
      });
      qTa.addEventListener('paste', (ev) => {
        const items = ev.clipboardData?.items || [];
        for (const item of items) {
          if (item.type.startsWith('image/')) {
            ev.preventDefault();
            this.markRecentBlankProblemTouched(prob.id);
            const file = item.getAsFile();
            this.readImageFileIntoProblem(prob, file);
          }
        }
      });
      qSec.appendChild(qTa);

      if (Array.isArray(prob.images) && prob.images.length > 0) {
        const imgsBox = document.createElement('div');
        imgsBox.className = 'lmm-problem-images';
        if (!prob.imageScales || typeof prob.imageScales !== 'object') prob.imageScales = {};
        prob.images.forEach((dataUrl, idx) => {
          imgsBox.appendChild(this.buildZoomableProblemImageDOM(prob, dataUrl, idx, true));
        });
        qSec.appendChild(imgsBox);
      }

      const qPrev = document.createElement('div');
      qPrev.className = 'lmm-qp-preview-box lmm-drawer-rendered';
      if (this.problemPreviewVisible) {
        renderRichContent(qPrev, prob.question, this, {
          ownerType: 'problem',
          ownerId: prob.id,
          field: 'question'
        });
        qSec.appendChild(qPrev);
      }
      qPrevRef = qPrev;

      qTa.addEventListener('input', (ev) => {
        prob.question = ev.target.value;
        qTa._lmmAutoResize();
        scheduleLivePreview('q', qPrevRef, prob.question, 'question');
      });
      this.attachDualAutocomplete(qTa, {
        isTitleInput: false,
        placement: 'below',
        onCommitText: (val) => {
          prob.question = val;
          qTa._lmmAutoResize();
          if (qPrevRef && this.problemPreviewVisible) {
            renderRichContent(qPrevRef, val, this, {
              ownerType: 'problem',
              ownerId: prob.id,
              field: 'question'
            });
          }
        }
      });
      body.appendChild(qSec);

      // 2. Solution
      const sSec = document.createElement('div');
      sSec.className = 'lmm-drawer-section is-local-section';
      sSec.setAttribute('data-lmm-owner-type', 'problem');
      sSec.setAttribute('data-lmm-owner-id', prob.id);
      sSec.setAttribute('data-lmm-field', 'solution');

      const sHead = document.createElement('div');
      sHead.className = 'lmm-drawer-section-header';
      sHead.innerHTML = `<span>Solution</span>`;
      sSec.appendChild(sHead);

      const sTa = document.createElement('textarea');
      sTa.className = 'lmm-drawer-textarea lmm-qp-textarea lmm-qp-textarea-solution';
      sTa.setAttribute('data-pe-role', 'solution');
      sTa.setAttribute('wrap', 'soft');
      sTa.placeholder = 'Solution';
      sTa.value = prob.solution || '';
      bindProblemTextareaAutoHeight(
        sTa,
        this.problemPreviewVisible
          ? { minH: 104, maxRatio: 0.54, maxFloor: 300, maxCeil: 560 }
          : { minH: 128, maxRatio: 0.72, maxFloor: 360, maxCeil: 720 }
      );

      sTa.addEventListener('keydown', (ev) => {
        if (ev.key === 'Tab' && !ev.shiftKey && this.autocompleteEl.style.display === 'none') {
          ev.preventDefault();
          ev.stopPropagation();
          this.markRecentBlankProblemTouched(prob.id);
          const s = sTa.selectionStart;
          const e = sTa.selectionEnd;
          sTa.value = sTa.value.slice(0, s) + '  ' + sTa.value.slice(e);
          sTa.selectionStart = sTa.selectionEnd = s + 2;
          prob.solution = sTa.value;
          sTa._lmmAutoResize();
          scheduleLivePreview('s', sPrevRef, prob.solution, 'solution');
        }
      });
      sSec.appendChild(sTa);

      const sPrev = document.createElement('div');
      sPrev.className = 'lmm-qp-preview-box lmm-drawer-rendered';
      if (this.problemPreviewVisible) {
        if ((prob.solution || '').trim()) {
          renderRichContent(sPrev, prob.solution, this, {
            ownerType: 'problem',
            ownerId: prob.id,
            field: 'solution'
          });
        } else {
          sPrev.style.display = 'none';
        }
        sSec.appendChild(sPrev);
      }
      sPrevRef = sPrev;

      sTa.addEventListener('input', (ev) => {
        prob.solution = ev.target.value;
        sTa._lmmAutoResize();
        if (this.problemPreviewVisible) {
          sPrev.style.display = prob.solution.trim() ? '' : 'none';
          scheduleLivePreview('s', sPrevRef, prob.solution, 'solution');
        }
      });
      this.attachDualAutocomplete(sTa, {
        isTitleInput: false,
        placement: 'below',
        onCommitText: (val) => {
          prob.solution = val;
          sTa._lmmAutoResize();
          if (this.problemPreviewVisible) {
            sPrev.style.display = val.trim() ? '' : 'none';
            renderRichContent(sPrevRef, val, this, {
              ownerType: 'problem',
              ownerId: prob.id,
              field: 'solution'
            });
          }
        }
      });
      body.appendChild(sSec);

      // 3. Title
      const titleSec = document.createElement('div');
      titleSec.className = 'lmm-qp-section';
      const titleLbl = document.createElement('div');
      titleLbl.className = 'lmm-qp-label';
      titleLbl.textContent = 'Title';
      const titleInp = document.createElement('input');
      titleInp.type = 'text';
      titleInp.className = 'lmm-search-input';
      titleInp.setAttribute('data-pe-role', 'title');
      titleInp.value = prob.name || '';
      titleInp.placeholder = 'Title';
      titleInpRef = titleInp;
      titleInp.addEventListener('input', (ev) => {
        const oldName = prob.name;
        const newVal = ev.target.value;
        prob.name = newVal;
        renderInlineRichLabel(nameSpan, newVal || 'Untitled');
        if (this.isUniverseView && prob.originMap) {
          const prefix = `[${prob.originMap}]`;
          prob.rawName = newVal.startsWith(prefix) ? newVal.slice(prefix.length).trim() : newVal.trim();
        } else {
          this.renameProblemLinksInMindmap(oldName, newVal);
        }
      });
      titleSec.append(titleLbl, titleInp);
      body.appendChild(titleSec);

      // 4. Tags (Selected + Adaptive Keyboard Dropdown with Adjacent Parent/Child Candidates)
      const tagSec = document.createElement('div');
      tagSec.className = 'lmm-qp-section';
      const tagLbl = document.createElement('div');
      tagLbl.className = 'lmm-qp-label';
      tagLbl.textContent = 'Tags';

      const tagsBar = document.createElement('div');
      tagsBar.className = 'lmm-problem-tags-bar';
      const renderEditTags = () => {
        tagsBar.innerHTML = '';
        if (!Array.isArray(prob.tags) || prob.tags.length === 0) {
          tagsBar.style.display = 'none';
        } else {
          tagsBar.style.display = '';
          prob.tags.forEach((t) => {
            const pill = document.createElement('span');
            pill.className = 'lmm-tag-pill';
            const tagTextSpan = document.createElement('span');
            renderInlineRichLabel(tagTextSpan, `#${t}`);
            const x = document.createElement('span');
            x.textContent = '×';
            x.style.cursor = 'pointer';
            x.addEventListener('click', () => {
              this.markRecentBlankProblemTouched(prob.id);
              prob.tags = prob.tags.filter((k) => k !== t);
              renderEditTags();
              this.refreshNodeUnreviewedBadgesInPlace();
              this.persistChanges(false);
            });
            pill.append(tagTextSpan, x);
            tagsBar.appendChild(pill);
          });
        }
      };
      renderEditTags();

      const tagInpWrap = document.createElement('div');
      tagInpWrap.className = 'lmm-qp-tag-input-wrap';
      const tagInp = document.createElement('input');
      tagInp.type = 'text';
      tagInp.className = 'lmm-search-input';
      tagInp.setAttribute('data-pe-role', 'tag');
      tagInp.placeholder = 'Add tag';
      const tagAcEl = document.createElement('div');
      tagAcEl.className = 'lmm-qp-tag-ac';
      tagAcEl.style.display = 'none';

      let tagMatches = [];
      let tagActiveIdx = 0;

      const buildTagCandidatesList = (query) => {
        const q = (query || '').trim().toLowerCase();
        const existingLow = new Set((prob.tags || []).map((t) => String(t).trim().toLowerCase()));
        const adj = this.getCandidateTagsForProblem(prob);
        const adjLow = new Set(adj.map((a) => a.toLowerCase()));

        const pool = [];
        const seen = new Set();
        const pushCand = (name, isAdj) => {
          const clean = stripMarkup(name).trim();
          const low = clean.toLowerCase();
          if (!clean || existingLow.has(low) || seen.has(low)) return;
          if (q && !low.includes(q)) return;
          seen.add(low);
          pool.push({ name: clean, isAdjacent: isAdj });
        };

        adj.forEach((a) => pushCand(a, true));
        if (q) {
          this.getAllMindmapTags().forEach((t) => pushCand(t, adjLow.has(String(t).toLowerCase())));
          Object.values(this.doc.nodes || {}).forEach((n) => {
            const clean = stripMarkup(n.title).trim();
            if (clean && !isDefaultPlaceholderTitle(clean)) {
              pushCand(clean, adjLow.has(clean.toLowerCase()));
            }
          });
        }
        return pool.slice(0, 8);
      };

      const renderTagDropdown = (showWhenEmpty = false) => {
        const q = tagInp.value.trim();
        if (!q && !showWhenEmpty) {
          tagMatches = [];
          tagAcEl.style.display = 'none';
          return;
        }
        tagMatches = buildTagCandidatesList(q);
        if (tagMatches.length === 0) {
          tagAcEl.style.display = 'none';
          return;
        }
        if (tagActiveIdx >= tagMatches.length) tagActiveIdx = 0;
        tagAcEl.innerHTML = '';
        tagAcEl.style.display = 'flex';
        let activeBtn = null;
        tagMatches.forEach((cand, idx) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'lmm-qp-tag-ac-item'
            + (cand.isAdjacent ? ' is-adjacent' : '')
            + (idx === tagActiveIdx ? ' is-active' : '');
          if (idx === tagActiveIdx) activeBtn = item;
          if (cand.isAdjacent) {
            item.title = 'Adjacent node';
            const dot = document.createElement('span');
            dot.className = 'lmm-qp-tag-ac-dot';
            dot.setAttribute('aria-hidden', 'true');
            item.appendChild(dot);
          }
          const labelSpan = document.createElement('span');
          labelSpan.className = 'lmm-qp-tag-ac-label';
          renderInlineRichLabel(labelSpan, cand.name);
          item.appendChild(labelSpan);
          item.addEventListener('mousedown', (ev) => {
            ev.preventDefault();
            commitTagName(cand.name);
          });
          tagAcEl.appendChild(item);
        });

        const listContainer = tagInpWrap.closest('.lmm-panel-list');
        if (listContainer) {
          const listRect = listContainer.getBoundingClientRect();
          const acRect = tagAcEl.getBoundingClientRect();
          if (acRect.bottom > listRect.bottom - 8) {
            listContainer.scrollTop += Math.ceil(acRect.bottom - listRect.bottom + 12);
          }
        }
        if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
          activeBtn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      };

      const commitTagName = (rawName) => {
        const clean = stripMarkup(rawName).trim();
        if (!clean) return;
        this.markRecentBlankProblemTouched(prob.id);
        if (!Array.isArray(prob.tags)) prob.tags = [];
        if (!prob.tags.some((t) => String(t).toLowerCase() === clean.toLowerCase())) {
          prob.tags.push(clean);
        }
        tagInp.value = '';
        tagActiveIdx = 0;
        renderEditTags();
        renderTagDropdown(true);
        this.refreshNodeUnreviewedBadgesInPlace();
        this.persistChanges(false);
        tagInp.focus({ preventScroll: true });
      };

      tagInp.addEventListener('focus', () => {
        tagActiveIdx = 0;
        renderTagDropdown(true);
      });
      tagInp.addEventListener('input', () => {
        tagActiveIdx = 0;
        renderTagDropdown(true);
      });
      tagInp.addEventListener('keydown', (ev) => {
        const acOpen = tagAcEl.style.display !== 'none' && tagMatches.length > 0;
        if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && (ev.key === 'ArrowDown' || (ev.key === 'ArrowRight' && tagInp.value === '')) && acOpen) {
          ev.preventDefault();
          ev.stopPropagation();
          tagActiveIdx = (tagActiveIdx + 1) % tagMatches.length;
          renderTagDropdown(true);
          return;
        }
        if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && (ev.key === 'ArrowUp' || (ev.key === 'ArrowLeft' && tagInp.value === '')) && acOpen) {
          ev.preventDefault();
          ev.stopPropagation();
          tagActiveIdx = (tagActiveIdx - 1 + tagMatches.length) % tagMatches.length;
          renderTagDropdown(true);
          return;
        }
        if (ev.key === 'Tab' && acOpen) {
          ev.preventDefault();
          ev.stopPropagation();
          commitTagName(tagMatches[tagActiveIdx].name);
          return;
        }
        if (ev.key === 'Enter' && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) {
          ev.preventDefault();
          ev.stopPropagation();
          if (acOpen && tagMatches[tagActiveIdx]) {
            commitTagName(tagMatches[tagActiveIdx].name);
          } else if (tagInp.value.trim()) {
            commitTagName(tagInp.value);
          }
          return;
        }
        if (ev.key === 'Escape' && acOpen) {
          ev.preventDefault();
          ev.stopPropagation();
          tagAcEl.style.display = 'none';
        }
      });
      tagInp.addEventListener('blur', () => {
        setTimeout(() => {
          tagAcEl.style.display = 'none';
        }, 140);
      });

      tagInpWrap.append(tagInp, tagAcEl);
      tagSec.append(tagLbl, tagsBar, tagInpWrap);
      body.appendChild(tagSec);

      card.appendChild(body);
      return card;
    }

    // Option 1A Browse Mode: Title + Full Question (+ Images) + Tags always shown; Solution revealed when isExpanded
    const hasQuestionText = Boolean(prob.question && prob.question.trim());
    const hasQuestionImages = Array.isArray(prob.images) && prob.images.length > 0;
    const hasQuestion = hasQuestionText || hasQuestionImages;
    const hasTags = Array.isArray(prob.tags) && prob.tags.length > 0;

    if (hasQuestion || isExpanded || hasTags) {
      const body = document.createElement('div');
      body.className = 'lmm-accordion-body is-browse-body';

      if (hasQuestion) {
        const qWrap = document.createElement('div');
        qWrap.className = 'lmm-browse-question';
        qWrap.setAttribute('data-lmm-owner-type', 'problem');
        qWrap.setAttribute('data-lmm-owner-id', prob.id);
        qWrap.setAttribute('data-lmm-field', 'question');
        this.attachProblemQuestionImageDropzone(qWrap, prob);

        if (hasQuestionText) {
          const qRendered = document.createElement('div');
          qRendered.className = 'lmm-drawer-rendered';
          const renderQ = () => {
            renderRichContent(qRendered, prob.question, this, {
              ownerType: 'problem',
              ownerId: prob.id,
              field: 'question'
            });
          };
          if (!lazyRenderTasks || forceExpanded || isSelected || isExpanded || (eagerIds && eagerIds.has(prob.id))) {
            renderQ();
          } else {
            card.dataset.lmmLazyPending = '1';
            const cachedH = this._problemCardHeightCache && this._problemCardHeightCache.get(prob.id);
            const estCardH = cachedH
              ? cachedH
              : Math.max(76, Math.min(260, 56 + Math.ceil(String(prob.question || '').length / 65) * 20));
            qRendered.style.minHeight = `${Math.max(24, estCardH - 42)}px`;
            lazyRenderTasks.push({
              el: card,
              probId: prob.id,
              done: false,
              render: () => {
                qRendered.style.minHeight = '';
                renderQ();
              }
            });
          }
          qWrap.appendChild(qRendered);
        }

        if (hasQuestionImages) {
          const imgsBox = document.createElement('div');
          imgsBox.className = 'lmm-problem-images';
          if (!prob.imageScales || typeof prob.imageScales !== 'object') prob.imageScales = {};
          prob.images.forEach((dataUrl, idx) => {
            imgsBox.appendChild(this.buildZoomableProblemImageDOM(prob, dataUrl, idx, false));
          });
          qWrap.appendChild(imgsBox);
        }
        body.appendChild(qWrap);
      }

      if (isExpanded) {
        const sWrap = document.createElement('div');
        sWrap.className = 'lmm-browse-solution';
        sWrap.setAttribute('data-lmm-owner-type', 'problem');
        sWrap.setAttribute('data-lmm-owner-id', prob.id);
        sWrap.setAttribute('data-lmm-field', 'solution');

        if (hasSolution) {
          const sLabel = document.createElement('div');
          sLabel.className = 'lmm-browse-solution-label';
          sLabel.textContent = 'Solution';
          const sRendered = document.createElement('div');
          sRendered.className = 'lmm-drawer-rendered';
          renderRichContent(sRendered, prob.solution, this, {
            ownerType: 'problem',
            ownerId: prob.id,
            field: 'solution'
          });
          sWrap.append(sLabel, sRendered);
        } else {
          const emptySol = document.createElement('div');
          emptySol.className = 'lmm-qp-muted';
          emptySol.textContent = 'No solution yet';
          sWrap.appendChild(emptySol);
        }
        body.appendChild(sWrap);
      }

      if (hasTags) {
        const tagsBar = document.createElement('div');
        tagsBar.className = 'lmm-problem-tags-bar';
        (prob.tags || []).forEach((t) => {
          const pill = document.createElement('span');
          pill.className = 'lmm-tag-pill is-clickable';
          pill.title = `Click to filter by #${stripMarkup(String(t || '')).trim()}`;
          const tagTextSpan = document.createElement('span');
          renderInlineRichLabel(tagTextSpan, `#${t}`);
          pill.appendChild(tagTextSpan);
          pill.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const clean = stripMarkup(String(t || '')).trim();
            const low = clean.toLowerCase();
            if (!clean) return;
            if (!Array.isArray(this.problemsFilterTags)) this.problemsFilterTags = [];
            const nodeTitleLow =
              this.problemsFilterNodeId && this.doc.nodes && this.doc.nodes[this.problemsFilterNodeId]
                ? stripMarkup(this.doc.nodes[this.problemsFilterNodeId].title).trim().toLowerCase()
                : '';
            const existsInExtra = this.problemsFilterTags.some(
              (x) => stripMarkup(String(x)).trim().toLowerCase() === low
            );
            if (existsInExtra) {
              this.problemsFilterTags = this.problemsFilterTags.filter(
                (x) => stripMarkup(String(x)).trim().toLowerCase() !== low
              );
            } else if (low !== nodeTitleLow) {
              this.problemsFilterTags.push(clean);
            }
            this.problemsTagFilterOpen = true;
            this.renderProblemsPane();
          });
          tagsBar.appendChild(pill);
        });
        body.appendChild(tagsBar);
      }

      card.appendChild(body);
    }

    return card;
  }

  attachProblemQuestionImageDropzone(qSecEl, prob) {
    qSecEl.addEventListener('dragenter', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      qSecEl.classList.add('is-dragover');
    });

    qSecEl.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
      qSecEl.classList.add('is-dragover');
    });

    qSecEl.addEventListener('dragleave', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (!qSecEl.contains(ev.relatedTarget)) {
        qSecEl.classList.remove('is-dragover');
      }
    });

    qSecEl.addEventListener('drop', async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      qSecEl.classList.remove('is-dragover');

      this.guardUniverseEdit(async () => {
        const dt = ev.dataTransfer;
        if (!dt) return;

        if (dt.files && dt.files.length > 0) {
          let added = 0;
          for (const file of Array.from(dt.files)) {
            if (file.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(file.name)) {
              this.markRecentBlankProblemTouched(prob.id);
              this.readImageFileIntoProblem(prob, file);
              added++;
            }
          }
          if (added > 0) return;
        }

        const rawText = dt.getData('text/plain') || dt.getData('text/uri-list') || '';
        if (rawText) {
          if (rawText.startsWith('data:image/')) {
            this.markRecentBlankProblemTouched(prob.id);
            if (!Array.isArray(prob.images)) prob.images = [];
            prob.images.push(rawText);
            this.persistChanges(true);
            this.renderAll();
            return;
          }

          let filePath = rawText.trim();
          if (filePath.startsWith('obsidian://')) {
            try {
              const url = new URL(filePath);
              const fileParam = url.searchParams.get('file');
              if (fileParam) filePath = decodeURIComponent(fileParam);
            } catch (e) {}
          }
          filePath = filePath.replace(/^\[\[|\]\]$/g, '').replace(/^!/, '');
          const tfile =
            this.app.vault.getAbstractFileByPath(filePath) ||
            this.app.metadataCache.getFirstLinkpathDest(filePath, '');
          if (tfile && tfile instanceof TFile && /^(png|jpe?g|gif|webp|svg|bmp)$/i.test(tfile.extension)) {
            this.markRecentBlankProblemTouched(prob.id);
            try {
              const arrayBuf = await this.app.vault.readBinary(tfile);
              const ext = tfile.extension.toLowerCase() === 'jpg' ? 'jpeg' : tfile.extension.toLowerCase();
              const base64 = this.arrayBufferToBase64(arrayBuf);
              const dataUrl = `data:image/${ext};base64,${base64}`;
              if (!Array.isArray(prob.images)) prob.images = [];
              prob.images.push(dataUrl);
              this.persistChanges(true);
              this.renderAll();
            } catch (e) {}
          }
        }
      });
    });
  }

  arrayBufferToBase64(buffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  /**
   * Build Question Image with Minimalist Icon-Only English Toolbar (Requirement 2 & 7)
   */
  buildZoomableProblemImageDOM(prob, dataUrl, idx, isEditing) {
    const wrap = document.createElement('div');
    wrap.className = 'lmm-problem-img-wrap';

    const magKey = `${prob.id}_${idx}`;
    const isLocalMagActive = this.activeImageMagnifiers.has(magKey);
    const currentScale = (prob.imageScales && prob.imageScales[idx]) || 100;

    const toolbar = document.createElement('div');
    toolbar.className = 'lmm-img-toolbar';

    const localMagBtn = document.createElement('button');
    localMagBtn.className = 'lmm-img-tool-btn' + (isLocalMagActive ? ' is-active' : '');
    localMagBtn.innerHTML = ICONS.loupe;
    localMagBtn.title = 'Local Magnifier (Hover to Inspect Local Area, Scroll Wheel to Adjust Power)';
    localMagBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (this.activeImageMagnifiers.has(magKey)) {
        this.activeImageMagnifiers.delete(magKey);
        if (this.magnifierLensEl) this.magnifierLensEl.style.display = 'none';
      } else {
        this.activeImageMagnifiers.add(magKey);
      }
      this.renderAll();
    });

    const zoomOutBtn = document.createElement('button');
    zoomOutBtn.className = 'lmm-img-tool-btn';
    zoomOutBtn.innerHTML = ICONS.minus;
    zoomOutBtn.title = 'Shrink Overall Image Size';
    zoomOutBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!prob.imageScales) prob.imageScales = {};
      prob.imageScales[idx] = Math.max(40, currentScale - 25);
      img.style.width = `${prob.imageScales[idx]}%`;
      img.style.maxWidth = prob.imageScales[idx] > 100 ? 'none' : '100%';
      scaleLabel.textContent = `${prob.imageScales[idx]}%`;
    });

    const scaleLabel = document.createElement('span');
    scaleLabel.style.fontSize = '10.5px';
    scaleLabel.style.padding = '0 3px';
    scaleLabel.textContent = `${currentScale}%`;

    const zoomInBtn = document.createElement('button');
    zoomInBtn.className = 'lmm-img-tool-btn';
    zoomInBtn.innerHTML = ICONS.plus;
    zoomInBtn.title = 'Enlarge Overall Image Size Inline';
    zoomInBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!prob.imageScales) prob.imageScales = {};
      prob.imageScales[idx] = Math.min(400, currentScale + 25);
      img.style.width = `${prob.imageScales[idx]}%`;
      img.style.maxWidth = prob.imageScales[idx] > 100 ? 'none' : '100%';
      scaleLabel.textContent = `${prob.imageScales[idx]}%`;
    });

    const lightboxBtn = document.createElement('button');
    lightboxBtn.className = 'lmm-img-tool-btn';
    lightboxBtn.innerHTML = ICONS.fullscreen;
    lightboxBtn.title = 'Overall Fullscreen Zoom Lightbox (or Double-Click Image)';
    lightboxBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.openImageOverallZoomLightbox(dataUrl, `${prob.name} - Image ${idx + 1}`);
    });

    toolbar.append(localMagBtn, zoomOutBtn, scaleLabel, zoomInBtn, lightboxBtn);

    if (isEditing) {
      const rmBtn = document.createElement('button');
      rmBtn.className = 'lmm-img-tool-btn';
      rmBtn.style.color = '#fca5a5';
      rmBtn.innerHTML = ICONS.close;
      rmBtn.title = 'Remove Image';
      rmBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        prob.images.splice(idx, 1);
        this.persistChanges(false);
        this.renderAll();
      });
      toolbar.appendChild(rmBtn);
    }

    wrap.appendChild(toolbar);

    const img = document.createElement('img');
    img.src = dataUrl;
    img.style.width = `${currentScale}%`;
    img.style.maxWidth = currentScale > 100 ? 'none' : '100%';
    img.style.cursor = isLocalMagActive ? 'crosshair' : 'zoom-in';
    img.title = isLocalMagActive
      ? 'Move cursor to magnify local area (Scroll wheel to change magnification power)'
      : 'Double-click for Overall Fullscreen Zoom, or click Loupe icon for Local Magnifier';

    img.addEventListener('dblclick', (ev) => {
      ev.stopPropagation();
      this.openImageOverallZoomLightbox(dataUrl, `${prob.name} - Image ${idx + 1}`);
    });

    const updateLocalMagnifier = (ev) => {
      const active = this.activeImageMagnifiers.has(magKey) || ev.altKey;
      if (!active) {
        if (this.magnifierLensEl) this.magnifierLensEl.style.display = 'none';
        return;
      }
      const rect = img.getBoundingClientRect();
      const relX = ev.clientX - rect.left;
      const relY = ev.clientY - rect.top;
      if (relX < 0 || relY < 0 || relX > rect.width || relY > rect.height) {
        this.magnifierLensEl.style.display = 'none';
        return;
      }

      const lensSize = 170;
      const z = this.magnifierZoomFactor || 2.6;
      this.magnifierLensEl.style.display = 'block';
      this.magnifierLensEl.style.left = `${ev.clientX - lensSize / 2}px`;
      this.magnifierLensEl.style.top = `${ev.clientY - lensSize / 2}px`;
      this.magnifierLensEl.style.backgroundImage = `url("${dataUrl}")`;
      this.magnifierLensEl.style.backgroundSize = `${rect.width * z}px ${rect.height * z}px`;
      const bgX = -(relX * z - lensSize / 2);
      const bgY = -(relY * z - lensSize / 2);
      this.magnifierLensEl.style.backgroundPosition = `${bgX}px ${bgY}px`;
    };

    img.addEventListener('mousemove', updateLocalMagnifier);
    img.addEventListener('mouseleave', () => {
      if (this.magnifierLensEl) this.magnifierLensEl.style.display = 'none';
    });
    img.addEventListener('wheel', (ev) => {
      if (this.activeImageMagnifiers.has(magKey) || ev.altKey) {
        ev.preventDefault();
        ev.stopPropagation();
        const delta = ev.deltaY < 0 ? 0.3 : -0.3;
        this.magnifierZoomFactor = Math.min(6.0, Math.max(1.5, (this.magnifierZoomFactor || 2.6) + delta));
        updateLocalMagnifier(ev);
      }
    }, { passive: false });

    wrap.appendChild(img);
    return wrap;
  }

  openImageOverallZoomLightbox(dataUrl, titleText = 'Image Preview') {
    const ownerDoc = (this.rootEl && this.rootEl.ownerDocument) || document;
    const ownerWin = ownerDoc.defaultView || window;
    closeActiveLightboxForWindow(ownerWin);

    const prevActiveEl = ownerDoc.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'lmm-lightbox-backdrop';
    backdrop.tabIndex = -1;
    backdrop.style.outline = 'none';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', titleText);

    let scale = 1.0;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let lightboxLocalMag = false;

    const toolbar = document.createElement('div');
    toolbar.className = 'lmm-lightbox-toolbar';
    toolbar.addEventListener('click', (ev) => ev.stopPropagation());

    const titleSpan = document.createElement('span');
    titleSpan.style.fontSize = '12px';
    titleSpan.style.fontWeight = '700';
    titleSpan.textContent = titleText;

    const zoomOutBtn = document.createElement('button');
    zoomOutBtn.className = 'lmm-img-tool-btn';
    zoomOutBtn.innerHTML = `${ICONS.minus}<span>Zoom Out</span>`;

    const scaleText = document.createElement('span');
    scaleText.style.fontSize = '12px';
    scaleText.style.minWidth = '48px';
    scaleText.style.textAlign = 'center';
    scaleText.textContent = '100%';

    const zoomInBtn = document.createElement('button');
    zoomInBtn.className = 'lmm-img-tool-btn';
    zoomInBtn.innerHTML = `${ICONS.plus}<span>Overall Zoom</span>`;

    const resetBtn = document.createElement('button');
    resetBtn.className = 'lmm-img-tool-btn';
    resetBtn.textContent = '100% Reset';

    const localMagBtn = document.createElement('button');
    localMagBtn.className = 'lmm-img-tool-btn';
    localMagBtn.innerHTML = `${ICONS.loupe}<span>Local Magnifier</span>`;

    const closeBtn = document.createElement('button');
    closeBtn.className = 'lmm-img-tool-btn';
    closeBtn.style.color = '#fca5a5';
    closeBtn.innerHTML = `${ICONS.close}<span>Close</span>`;

    toolbar.append(titleSpan, zoomOutBtn, scaleText, zoomInBtn, resetBtn, localMagBtn, closeBtn);

    const viewport = document.createElement('div');
    viewport.className = 'lmm-lightbox-viewport';

    const img = document.createElement('img');
    img.className = 'lmm-lightbox-img';
    img.src = dataUrl;
    img.alt = titleText || 'Image Preview';
    img.draggable = false;

    const applyTransform = () => {
      img.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
      scaleText.textContent = `${Math.round(scale * 100)}%`;
    };

    zoomOutBtn.addEventListener('click', () => {
      scale = Math.max(0.25, scale - 0.25);
      applyTransform();
    });
    zoomInBtn.addEventListener('click', () => {
      scale = Math.min(6.0, scale + 0.25);
      applyTransform();
    });
    resetBtn.addEventListener('click', () => {
      scale = 1.0;
      panX = 0;
      panY = 0;
      applyTransform();
    });
    localMagBtn.addEventListener('click', () => {
      lightboxLocalMag = !lightboxLocalMag;
      localMagBtn.classList.toggle('is-active', lightboxLocalMag);
      if (!lightboxLocalMag && this.magnifierLensEl) {
        this.magnifierLensEl.style.display = 'none';
      }
    });

    let closed = false;
    const onWindowMouseUp = () => {
      isDragging = false;
      viewport.classList.remove('is-panning');
    };
    const onKey = (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        closeLightbox();
      }
    };
    const closeLightbox = () => {
      if (closed) return;
      closed = true;
      ownerWin.removeEventListener('mouseup', onWindowMouseUp);
      ownerWin.removeEventListener('keydown', onKey, true);
      const active = _lmmActiveLightboxesByWin.get(ownerWin);
      if (active && active.close === closeLightbox) {
        _lmmActiveLightboxesByWin.delete(ownerWin);
      }
      if (this.magnifierLensEl) {
        this.magnifierLensEl.style.display = 'none';
        this.magnifierLensEl.style.backgroundImage = 'none';
      }
      backdrop.remove();
      if (prevActiveEl && prevActiveEl.isConnected && typeof prevActiveEl.focus === 'function') {
        prevActiveEl.focus({ preventScroll: true });
      }
    };
    closeBtn.addEventListener('click', closeLightbox);
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) closeLightbox();
    });

    viewport.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0) return;
      isDragging = true;
      startX = ev.clientX - panX;
      startY = ev.clientY - panY;
      viewport.classList.add('is-panning');
    });

    viewport.addEventListener('mousemove', (ev) => {
      if (isDragging) {
        panX = ev.clientX - startX;
        panY = ev.clientY - startY;
        applyTransform();
      }
      if (lightboxLocalMag || ev.altKey) {
        const rect = img.getBoundingClientRect();
        const relX = ev.clientX - rect.left;
        const relY = ev.clientY - rect.top;
        if (relX >= 0 && relY >= 0 && relX <= rect.width && relY <= rect.height) {
          const lensSize = 180;
          const z = 2.8;
          this.magnifierLensEl.style.display = 'block';
          this.magnifierLensEl.style.left = `${ev.clientX - lensSize / 2}px`;
          this.magnifierLensEl.style.top = `${ev.clientY - lensSize / 2}px`;
          this.magnifierLensEl.style.backgroundImage = `url("${dataUrl}")`;
          this.magnifierLensEl.style.backgroundSize = `${rect.width * z}px ${rect.height * z}px`;
          this.magnifierLensEl.style.backgroundPosition = `${-(relX * z - lensSize / 2)}px ${-(relY * z - lensSize / 2)}px`;
        } else {
          this.magnifierLensEl.style.display = 'none';
        }
      }
    });

    ownerWin.addEventListener('mouseup', onWindowMouseUp);

    viewport.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const factor = ev.deltaY < 0 ? 1.15 : 0.87;
      scale = Math.min(6.0, Math.max(0.25, scale * factor));
      applyTransform();
    }, { passive: false });

    ownerWin.addEventListener('keydown', onKey, true);
    _lmmActiveLightboxesByWin.set(ownerWin, { close: closeLightbox, ownerView: this });

    viewport.appendChild(img);
    backdrop.append(toolbar, viewport);
    ownerDoc.body.appendChild(backdrop);
    if (typeof backdrop.focus === 'function') {
      backdrop.focus({ preventScroll: true });
    }
  }

  renameProblemLinksInMindmap(oldProbName, newProbName) {
    if (!oldProbName || !newProbName || oldProbName === newProbName) return;
    const escaped = oldProbName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\[\\[prob:${escaped}\\]\\]`, 'g');
    const rep = (str) => (str || '').replace(re, () => `[[prob:${newProbName}]]`);

    Object.values(this.doc.nodes || {}).forEach((n) => {
      n.globalDef = rep(n.globalDef);
      n.globalNotes = rep(n.globalNotes);
      n.localDef = rep(n.localDef);
      n.localNotes = rep(n.localNotes);
    });
    (this.doc.problems || []).forEach((p) => {
      p.question = rep(p.question);
      p.solution = rep(p.solution);
    });
  }

  async createNewProblem({ insertAfterId = null } = {}) {
    if (this._creatingProblemInFlight) return;
    if (
      this._recentBlankProblemCreation &&
      !this._recentBlankProblemCreation.touched &&
      this.editingProblemId === this._recentBlankProblemCreation.problemId
    ) {
      const listEl = this.problemsPaneEl ? this.problemsPaneEl.querySelector('.lmm-panel-list') : null;
      const escId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(this.editingProblemId) : this.editingProblemId;
      const editCard = this.problemsPaneEl ? this.problemsPaneEl.querySelector(`.lmm-accordion-card[data-problem-id="${escId}"]`) : null;
      if (listEl && editCard) {
        this.focusAndRevealProblemCard(listEl, editCard, 'search', true);
      }
      return;
    }

    this._creatingProblemInFlight = true;
    try {
      const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
      const focusInProblems = Boolean(
        this.problemsPaneEl && activeEl && this.problemsPaneEl.contains(activeEl)
      );
      const prevEditingProblemId = this.editingProblemId || null;
      const prevEditingFieldRole =
        prevEditingProblemId && activeEl && activeEl.getAttribute
          ? activeEl.getAttribute('data-pe-role')
          : null;
      const prevP = prevEditingProblemId
        ? (this.doc.problems || []).find((p) => p.id === prevEditingProblemId)
        : null;
      const prevUniverseTargetMapName =
        this.isUniverseView && prevP && prevP._isNewDraft && prevP._universeTargetPath
          ? String(prevP._universeTargetPath).replace(/^.*\//, '').replace(/\.lmm$/i, '')
          : '';
      const prevCtx = {
        prevEditingProblemId,
        prevEditingFieldRole,
        prevUniverseTargetMapName,
        prevSelectedProblemId: this.selectedProblemId || null,
        prevFocusedProblemId: this.focusedProblemId || null,
        prevActiveEditingSection: this.activeEditingSection ? { ...this.activeEditingSection } : null,
        prevSelectedNodeIds: Array.from(this.selectedNodeIds || []),
        fromCanvas: !prevEditingProblemId && !this.problemsListKeyboardActive && !focusInProblems,
        scrollRestore: this.captureProblemsListScrollState()
      };
      const wasProblemsPaneOpen = Boolean(this.problemsPaneOpen);

      if (typeof this.commitActiveNodeInputIfFocused === 'function') {
        await this.commitActiveNodeInputIfFocused();
      }
      if (this.editingProblemId) {
        await this.finishEditingProblem({ staySelected: false, rerender: false });
      }
      this.problemsPaneOpen = true;
      this.problemsListKeyboardActive = true;

      let targetPath = '';
      if (this.isUniverseView) {
        targetPath = this.problemTargetLmmPath || this.getDefaultUniverseTargetLmmPath(this.problemsFilterNodeId);
        if (!targetPath) {
          new Notice('No .lmm file found in Vault.');
          return;
        }
        this.problemTargetLmmPath = targetPath;
      }

      const idx = (this.doc.problems || []).length + 1;
      const autoTag = this.getFilterNodeAutoTag();
      const newProb = {
        id: uid('prob'),
        name: `Problem ${idx}`,
        question: '',
        images: [],
        imageScales: {},
        solution: '',
        tags: autoTag ? [autoTag] : [],
        sourceId: null,
        sourceBank: null,
        sourceType: null,
        sourceNum: null,
        needsReview: true,
        _isBlankDraft: true
      };
      if (this.isUniverseView) {
        newProb._isNewDraft = true;
        newProb._universeTargetPath = targetPath;
      }

      if (!Array.isArray(this.doc.problems)) this.doc.problems = [];
      if (insertAfterId) {
        const pos = this.doc.problems.findIndex((p) => p.id === insertAfterId);
        if (pos !== -1) {
          this.doc.problems.splice(pos + 1, 0, newProb);
        } else {
          this.doc.problems.push(newProb);
        }
      } else {
        this.doc.problems.push(newProb);
      }

      this._recentBlankProblemCreation = {
        problemId: newProb.id,
        defaultName: newProb.name,
        touched: false,
        prevCtx
      };

      this.expandedProblemIds.add(newProb.id);
      this.problemShowTexSearchIds.add(newProb.id);
      this.editingProblemId = newProb.id;
      this.selectedProblemId = newProb.id;
      this.focusedProblemId = newProb.id;
      this.pendingProblemFocusRole = 'search';

      if (!wasProblemsPaneOpen || this.problemLinkageActive) {
        this.renderAll();
      } else {
        this.renderProblemsPane();
        this.refreshNodeUnreviewedBadgesInPlace();
      }
      if (this.plugin && this.plugin.texBankIndex) {
        this.plugin.texBankIndex.refresh(false).catch(() => {});
      }
    } finally {
      this._creatingProblemInFlight = false;
    }
  }

  addTagToProblem(problemId, tagKey) {
    const prob = (this.doc.problems || []).find((p) => p.id === problemId);
    if (!prob || !tagKey) return;
    this.markRecentBlankProblemTouched(problemId);
    if (!Array.isArray(prob.tags)) prob.tags = [];
    if (!prob.tags.includes(tagKey)) {
      prob.tags.push(tagKey);
      this.persistChanges(false);
      this.renderAll();
    }
  }

  getAllMindmapTags() {
    if (this.isUniverseView) {
      return Object.keys(this.doc.popupDictionary || {});
    }
    return Array.from(computeAliveAnchorKeysInDoc(this.doc));
  }

  promptImageUploadForProblem(prob) {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.multiple = true;
    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files.length > 0) {
        this.markRecentBlankProblemTouched(prob && prob.id);
        Array.from(fileInput.files).forEach((file) => {
          this.readImageFileIntoProblem(prob, file);
        });
      }
    });
    fileInput.click();
  }

  readImageFileIntoProblem(prob, file) {
    if (prob && prob.id) {
      this.markRecentBlankProblemTouched(prob.id);
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (!Array.isArray(prob.images)) prob.images = [];
      prob.images.push(e.target.result);
      this.persistChanges(false);
      this.renderAll();
    };
    reader.readAsDataURL(file);
  }

  openProblemLink(problemName, fromProblemId = null) {
    const targetProb = (this.doc.problems || []).find(
      (p) =>
        p.name.toLowerCase() === problemName.toLowerCase() ||
        (p.rawName && p.rawName.toLowerCase() === problemName.toLowerCase())
    );
    if (!targetProb) {
      new Notice(`Problem "${problemName}" not found in this mindmap.`);
      return;
    }

    this.problemsPaneOpen = true;
    this.expandedProblemIds.add(targetProb.id);
    this.selectedProblemId = targetProb.id;
    this.focusedProblemId = targetProb.id;
    this.problemsListKeyboardActive = true;
    if (this.getActiveProblemFilterTags().length > 0 && !this.getVisibleProblemsList().some((p) => p.id === targetProb.id)) {
      this.problemsFilterNodeId = null;
      this.problemsFilterTags = [];
      this.problemsTagFilterOpen = false;
    }

    if (fromProblemId && fromProblemId !== targetProb.id) {
      this.secondaryCascadeProblemId = targetProb.id;
    }

    this.renderAll();

    setTimeout(() => {
      const cardEl = this.problemsPaneEl.querySelector(`[data-problem-id="${targetProb.id}"]`);
      if (cardEl) {
        cardEl.classList.add('is-highlighted-problem');
        cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 40);
  }

  buildLinkedProblemsDOM(tagKey, tagIndex = null) {
    const matchedProblems = this.queryProblemTagIndex(tagKey, tagIndex);
    if (matchedProblems.length === 0) return null;

    const box = document.createElement('div');
    box.className = 'lmm-linked-problems-box';
    const title = document.createElement('div');
    title.className = 'lmm-linked-problems-title';
    renderInlineRichLabel(title, `Linked Problems (#${tagKey})`);
    box.appendChild(title);

    matchedProblems.forEach((p) => {
      const chip = document.createElement('a');
      chip.className = 'lmm-problem-link-chip';
      chip.textContent = p.name;
      chip.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.openProblemLink(p.name, null);
      });
      box.appendChild(chip);
    });

    return box;
  }

  setupNodeDragging(handleEl, node, nodeEl) {
    handleEl.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0) return;
      ev.stopPropagation();
      ev.preventDefault();

      const sx = ev.clientX;
      const sy = ev.clientY;
      const ox = node.x;
      const oy = node.y;
      let moved = false;
      let dragFrame = null;

      const visibleSet = this.computeVisibleNodeSet();
      this.refreshNodeDimensionsCache(visibleSet);
      if (this.rootEl) this.rootEl.classList.add('is-interacting');

      const syncDraggedFrame = () => {
        dragFrame = null;
        this.computeTransientPushOffsets(visibleSet);
        this.renderSubgroups(visibleSet);
        this.renderSolidArrows(visibleSet);
      };

      const onMove = (moveEv) => {
        const nextX = Math.round(ox + (moveEv.clientX - sx) / this.zoom);
        const nextY = Math.round(oy + (moveEv.clientY - sy) / this.zoom);
        if (nextX === node.x && nextY === node.y) return;
        moved = true;
        node.x = nextX;
        node.y = nextY;
        if (nodeEl) {
          nodeEl.style.left = `${node.x}px`;
          nodeEl.style.top = `${node.y + ((this.transientNodeOffsets && this.transientNodeOffsets[node.id]) || 0)}px`;
        }
        if (!dragFrame) {
          dragFrame = requestAnimationFrame(syncDraggedFrame);
        }
      };

      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        if (dragFrame) {
          cancelAnimationFrame(dragFrame);
          dragFrame = null;
        }
        if (this.rootEl) this.rootEl.classList.remove('is-interacting');
        if (moved) {
          if (nodeEl) {
            nodeEl.style.left = `${node.x}px`;
          }
          syncDraggedFrame();
          this.persistChanges(true);
        }
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  }

  handleConnectArrowNodeClick(nodeId) {
    if (!this.connectSourceNodeId) {
      this.connectSourceNodeId = nodeId;
      this.renderAll();
      return;
    }
    if (this.connectSourceNodeId === nodeId) return;

    this.doc.edges.push({
      id: uid('edge'),
      fromNodeId: this.connectSourceNodeId,
      toNodeId: nodeId,
      type: this.connectArrowType || 'uni'
    });
    this.connectArrowType = null;
    this.connectSourceNodeId = null;
    this.viewportEl.classList.remove('is-connecting-mode');
    this.persistChanges(true);
    this.renderAll();
  }

  /**
   * P5: Ensure a newly inserted node at (targetX, targetY) never overlaps existing cards.
   * If a card in the same column occupies the target Y band, opens a clean local row-band slot
   * across the same macro-region (shifting nodes at y >= targetY - 12 downward) without global re-layout.
   */
  openLocalSlotForNewNode(anchorNodeId, targetX, targetY, newW = 250, newH = 46) {
    const allNodes = Object.values(this.doc.nodes || {});
    const vGap = 44;
    const minClear = 22;

    const getCollapsedH = (n) => {
      const d = this.getNodeBoxDimensions(n);
      return n.drawerOpen ? 46 : Math.max(46, Math.min(84, d.h));
    };

    // First, if any card whose top is STRICTLY ABOVE targetY still overlaps into targetY, step below it
    let y = Math.round(targetY);
    for (let pass = 0; pass < 4; pass++) {
      let bumped = false;
      for (const n of allNodes) {
        const nw = this.getNodeBoxDimensions(n).w;
        const nh = getCollapsedH(n);
        const horizOverlap = Math.min(targetX + newW, n.x + nw) - Math.max(targetX, n.x);
        if (horizOverlap <= -18) continue;
        if (n.y < y - 6 && n.y + nh + minClear > y) {
          y = Math.round(n.y + nh + vGap);
          bumped = true;
        }
      }
      if (!bumped) break;
    }

    // Check if any card at y >= y - 6 in the same column collides with [y, y + newH + minClear]
    const collidingBelow = [];
    for (const n of allNodes) {
      const nw = this.getNodeBoxDimensions(n).w;
      const horizOverlap = Math.min(targetX + newW, n.x + nw) - Math.max(targetX, n.x);
      if (horizOverlap <= -18) continue;
      if (n.y >= y - 6 && n.y < y + newH + minClear) {
        collidingBelow.push(n);
      }
    }

    if (collidingBelow.length > 0) {
      const earliestColY = Math.min(...collidingBelow.map((n) => n.y));
      const shiftDelta = Math.round(y + newH + vGap - earliestColY);
      if (shiftDelta > 0) {
        // Partition macro-region containing anchorNodeId (plus any colliding node's region)
        const parentUF = {};
        allNodes.forEach((n) => {
          parentUF[n.id] = n.id;
        });
        const findUF = (id) => {
          let cur = id;
          while (parentUF[cur] !== cur) {
            parentUF[cur] = parentUF[parentUF[cur]];
            cur = parentUF[cur];
          }
          return cur;
        };
        const unionUF = (a, b) => {
          if (!parentUF[a] || !parentUF[b]) return;
          const ra = findUF(a);
          const rb = findUF(b);
          if (ra !== rb) parentUF[rb] = ra;
        };
        (this.doc.edges || []).forEach((e) => unionUF(e.fromNodeId, e.toNodeId));
        (this.doc.subgroups || []).forEach((sg) => {
          const valid = (sg.nodeIds || []).filter((id) => Boolean(this.doc.nodes[id]));
          for (let i = 1; i < valid.length; i++) unionUF(valid[0], valid[i]);
        });

        const affectedRoots = new Set();
        if (anchorNodeId && parentUF[anchorNodeId]) affectedRoots.add(findUF(anchorNodeId));
        collidingBelow.forEach((n) => affectedRoots.add(findUF(n.id)));

        const cutY = earliestColY - 6;
        allNodes.forEach((n) => {
          if (n.id === anchorNodeId) return;
          if (affectedRoots.has(findUF(n.id)) && n.y >= cutY) {
            n.y = Math.round(n.y + shiftDelta);
          }
        });
      }
    }

    return y;
  }

  addChildNode(parentId) {
    const parent = this.doc.nodes[parentId];
    if (!parent) return;
    const newId = uid('node');
    let idx = Object.keys(this.doc.nodes).length + 1;
    let title = `Topic ${idx}`;
    while (Object.values(this.doc.nodes).some((n) => stripMarkup(n.title).trim() === title)) {
      idx++;
      title = `Topic ${idx}`;
    }

    const horizontalGap = 148;
    const verticalGap = 44;
    const parentDim = this.getNodeBoxDimensions(parent);
    const rightChildren = (this.doc.edges || [])
      .filter((e) => e.fromNodeId === parent.id && this.doc.nodes[e.toNodeId])
      .map((e) => this.doc.nodes[e.toNodeId])
      .filter((c) => c.x >= parent.x + 60);

    let targetX;
    let targetY;
    if (rightChildren.length > 0) {
      const xs = rightChildren.map((c) => c.x).sort((a, b) => a - b);
      targetX = Math.round(xs[Math.floor(xs.length / 2)]);
      let maxBot = -Infinity;
      rightChildren.forEach((c) => {
        const ch = c.drawerOpen ? 46 : Math.max(46, Math.min(84, this.getNodeBoxDimensions(c).h));
        if (c.y + ch > maxBot) maxBot = c.y + ch;
      });
      targetY = Math.round(maxBot + verticalGap);
    } else {
      targetX = Math.round(parent.x + parentDim.w + horizontalGap);
      targetY = Math.round(parent.y);
    }
    targetY = this.openLocalSlotForNewNode(parent.id, targetX, targetY, 250, 46);

    this.doc.nodes[newId] = {
      id: newId,
      title,
      isTitleAnchor: true,
      universeBlockKey: title,
      globalDef: '',
      globalNotes: '',
      localDef: '',
      localNotes: '',
      importedMapKeys: [],
      drawerOpen: false,
      x: targetX,
      y: targetY,
      width: null,
      height: null,
      collapsed: false,
      color: '#ffffff'
    };
    this.doc.edges.push({
      id: uid('edge'),
      fromNodeId: parent.id,
      toNodeId: newId,
      type: 'uni'
    });
    this.syncNodeDefinitionToAnchor(this.doc.nodes[newId], { isFirstCreation: false });
    this.selectedNodeIds = new Set([newId]);
    this.editingNodeTitleId = newId;
    this.persistChanges(true);
    this.renderAll();
  }

  addParentNode(childId) {
    const child = this.doc.nodes[childId];
    if (!child) return;
    const newId = uid('node');
    let idx = Object.keys(this.doc.nodes).length + 1;
    let title = `Topic ${idx}`;
    while (Object.values(this.doc.nodes).some((n) => stripMarkup(n.title).trim() === title)) {
      idx++;
      title = `Topic ${idx}`;
    }

    const horizontalGap = 148;
    const verticalGap = 44;
    const leftParents = (this.doc.edges || [])
      .filter((e) => e.toNodeId === child.id && this.doc.nodes[e.fromNodeId])
      .map((e) => this.doc.nodes[e.fromNodeId])
      .filter((p) => p.x <= child.x - 60);

    let targetX;
    let targetY;
    if (leftParents.length > 0) {
      const xs = leftParents.map((p) => p.x).sort((a, b) => a - b);
      targetX = Math.round(xs[Math.floor(xs.length / 2)]);
      let maxBot = -Infinity;
      leftParents.forEach((p) => {
        const ph = p.drawerOpen ? 46 : Math.max(46, Math.min(84, this.getNodeBoxDimensions(p).h));
        if (p.y + ph > maxBot) maxBot = p.y + ph;
      });
      targetY = Math.round(maxBot + verticalGap);
    } else {
      targetX = Math.round(child.x - 250 - horizontalGap);
      targetY = Math.round(child.y);
    }
    targetY = this.openLocalSlotForNewNode(child.id, targetX, targetY, 250, 46);

    this.doc.nodes[newId] = {
      id: newId,
      title,
      isTitleAnchor: true,
      universeBlockKey: title,
      globalDef: '',
      globalNotes: '',
      localDef: '',
      localNotes: '',
      importedMapKeys: [],
      drawerOpen: false,
      x: targetX,
      y: targetY,
      width: null,
      height: null,
      collapsed: false,
      color: '#ffffff'
    };
    this.doc.edges.push({
      id: uid('edge'),
      fromNodeId: newId,
      toNodeId: child.id,
      type: 'uni'
    });
    this.syncNodeDefinitionToAnchor(this.doc.nodes[newId], { isFirstCreation: false });
    this.selectedNodeIds = new Set([newId]);
    this.editingNodeTitleId = newId;
    this.persistChanges(true);
    this.renderAll();
  }

  addSiblingNode(nodeId) {
    const incoming = (this.doc.edges || []).find((e) => e.toNodeId === nodeId);
    if (incoming) {
      this.addChildNode(incoming.fromNodeId);
    } else {
      const n = this.doc.nodes[nodeId];
      const targetX = n ? Math.round(n.x) : 200;
      const baseH = n ? (n.drawerOpen ? 46 : Math.max(46, Math.min(84, this.getNodeBoxDimensions(n).h))) : 46;
      const rawY = n ? Math.round(n.y + baseH + 44) : 300;
      const targetY = this.openLocalSlotForNewNode(nodeId, targetX, rawY, 250, 46);
      this.addFloatingNode(targetX, targetY);
    }
  }

  addFloatingNodeAtViewportCenter() {
    if (!this.viewportEl) {
      this.addFloatingNode(360, 180);
      return;
    }
    const rect = this.viewportEl.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    let worldX = (centerX - this.panX) / this.zoom - 120;
    let worldY = (centerY - this.panY) / this.zoom - 22;

    const existingNodes = Object.values(this.doc.nodes || {});
    let attempts = 0;
    while (
      attempts < 8 &&
      existingNodes.some((n) => Math.abs(n.x - worldX) < 30 && Math.abs(n.y - worldY) < 30)
    ) {
      worldX += 32;
      worldY += 32;
      attempts++;
    }
    this.addFloatingNode(worldX, worldY);
  }

  addFloatingNode(x, y) {
    const newId = uid('node');
    let idx = Object.keys(this.doc.nodes).length + 1;
    let title = `Topic ${idx}`;
    while (Object.values(this.doc.nodes).some((n) => stripMarkup(n.title).trim() === title)) {
      idx++;
      title = `Topic ${idx}`;
    }

    this.doc.nodes[newId] = {
      id: newId,
      title,
      isTitleAnchor: true,
      universeBlockKey: title,
      globalDef: '',
      globalNotes: '',
      localDef: '',
      localNotes: '',
      importedMapKeys: [],
      drawerOpen: false,
      x: Math.round(x),
      y: Math.round(y),
      width: null,
      height: null,
      collapsed: false,
      color: '#ffffff'
    };
    this.syncNodeDefinitionToAnchor(this.doc.nodes[newId], { isFirstCreation: false });
    this.selectedNodeIds = new Set([newId]);
    this.editingNodeTitleId = newId;
    this.persistChanges(true);
    this.renderAll();
  }

  deleteSelectedNodes() {
    if (this.selectedNodeIds.size === 0) return;

    this.selectedNodeIds.forEach((nid) => {
      const node = this.doc.nodes[nid];
      if (!node) return;
      const uKey = node.universeBlockKey || stripMarkup(node.title).trim();
      const cleanTitle = stripMarkup(node.title).trim();

      if (this.isUniverseView) {
        this.universeStagedOps.push({
          type: 'delete-block',
          blockKey: uKey,
          title: cleanTitle
        });
      }

      delete this.doc.nodes[nid];
    });

    const remainingIds = Object.keys(this.doc.nodes);
    if (remainingIds.length === 0) {
      const freshId = uid('node');
      this.doc.nodes[freshId] = {
        id: freshId,
        title: 'Topic',
        isTitleAnchor: true,
        universeBlockKey: 'Topic',
        globalDef: '',
        globalNotes: '',
        localDef: '',
        localNotes: '',
        importedMapKeys: [],
        drawerOpen: false,
        x: 220,
        y: 220,
        width: null,
        height: null,
        collapsed: false,
        color: '#ffffff'
      };
      this.doc.rootId = freshId;
    } else if (!this.doc.nodes[this.doc.rootId]) {
      this.doc.rootId = remainingIds[0];
    }

    this.doc.edges = (this.doc.edges || []).filter(
      (e) => this.doc.nodes[e.fromNodeId] && this.doc.nodes[e.toNodeId]
    );

    if (this.isUniverseView) {
      const alive = computeAliveAnchorKeysInDoc(this.doc);
      Object.keys(this.doc.popupDictionary || {}).forEach((k) => {
        if (!alive.has(k)) {
          delete this.doc.popupDictionary[k];
        }
      });
      this.doc.invokedAnchorKeys = Object.keys(this.doc.popupDictionary || {});
    }

    this.selectedNodeIds = new Set([this.doc.rootId]);
    this.persistChanges(true);
    this.renderAll();
  }

  deleteEdge(edgeId) {
    if (this.isUniverseView) return;
    this.doc.edges = (this.doc.edges || []).filter((e) => e.id !== edgeId);
    this.selectedEdgeId = null;
    this.persistChanges(true);
    this.renderAll();
  }

  /**
   * Requirement 4: Smart Logical & Subgroup-Aware Auto-Layout (`一键排版`):
   * - Analyzes logical arrow hierarchy (`this.doc.edges`) to assign nodes into topological layers (Causes on left -> Effects on right).
   * - Clusters nodes belonging to the same Subgroup together within and across layers so Subgroup contours stay compact and never needlessly cross.
   * - Reserves generous vertical and horizontal spacing accounting for each node's expanded drawer height in Reading Mode
   *   so expanding drawers NEVER causes nodes to crowd or overlap!
   */
  applyAutoLayout() {
    const allNodes = Object.values(this.doc.nodes || {});
    if (allNodes.length === 0) return;

    // Measure node heights at 100% title scale (--lmm-title-zoom-comp = 1) so zoomed-out semantic title wrapping
    // never inflates card heights or leaves stale arrow ports after zooming back in
    const visIdsForLayout = this.computeVisibleNodeSet();
    const prevTitleCompStr = this.stageEl ? this.stageEl.style.getPropertyValue('--lmm-title-zoom-comp') : '';
    const hadInteracting = Boolean(this.rootEl && this.rootEl.classList && this.rootEl.classList.contains('is-interacting'));
    const allVisInDom =
      Boolean(this.nodesLayerEl && this.nodeDomMap) &&
      allNodes.every((n) => {
        if (!visIdsForLayout.has(n.id)) return true;
        const el = this.nodeDomMap.get(n.id);
        return Boolean(el && el.isConnected);
      });
    if (this.rootEl && this.rootEl.classList) this.rootEl.classList.add('is-interacting');
    if (this.stageEl) {
      this.stageEl.style.setProperty('--lmm-title-zoom-comp', '1');
      void this.stageEl.offsetHeight;
    }
    if (!allVisInDom) {
      this.renderNodes(visIdsForLayout);
    }

    const edges = (this.doc.edges || []).filter(
      (e) => this.doc.nodes[e.fromNodeId] && this.doc.nodes[e.toNodeId] && e.fromNodeId !== e.toNodeId
    );
    const subgroups = this.doc.subgroups || [];

    // 1. Map each node to its full subgroup membership signature (supports intersections & nested subsets)
    const nodePrimarySgIdx = {};
    const nodeSgIndices = {};
    const nodeSgSignature = {};
    allNodes.forEach((n) => {
      const indices = [];
      subgroups.forEach((sg, idx) => {
        if ((sg.nodeIds || []).includes(n.id)) indices.push(idx);
      });
      nodeSgIndices[n.id] = indices;
      nodePrimarySgIdx[n.id] = indices.length > 0 ? indices[0] : 999;
      nodeSgSignature[n.id] = indices.length > 0 ? indices.join('_') : 'none';
    });

    // 2. Measure each node's collapsed horizontal & vertical footprint (drawer-invariant so Auto-Layout is stable
    //    regardless of which drawers are currently open; P4 Row-Band Insertion handles open drawers cleanly on render)
    const getNodeFootprint = (node) => {
      const domEl = this.nodesLayerEl ? this.nodesLayerEl.querySelector(`[data-node-id="${node.id}"]`) : null;
      const domW = domEl && domEl.offsetWidth > 0 ? domEl.offsetWidth : 0;
      const w = Math.max(domW, typeof node.width === 'number' && node.width >= 80 ? node.width : 250);

      let collapsedH = 46;
      if (domEl) {
        if (!node.drawerOpen && domEl.offsetHeight > 0 && domEl.offsetHeight <= 84) {
          collapsedH = Math.max(46, domEl.offsetHeight);
        } else {
          const headerEl = domEl.querySelector ? domEl.querySelector('.lmm-node-header') : null;
          if (headerEl && headerEl.offsetHeight > 0 && headerEl.offsetHeight <= 80) {
            collapsedH = Math.max(46, headerEl.offsetHeight + 4);
          }
        }
      }
      return {
        w,
        cardH: collapsedH,
        slotH: collapsedH + 34
      };
    };

    const fpCache = {};
    allNodes.forEach((n) => {
      fpCache[n.id] = getNodeFootprint(n);
    });
    if (this.stageEl && prevTitleCompStr) {
      this.stageEl.style.setProperty('--lmm-title-zoom-comp', prevTitleCompStr);
    }
    if (this.rootEl && this.rootEl.classList && !hadInteracting) {
      this.rootEl.classList.remove('is-interacting');
    }

    // 3. Build Adjacency & Degree Maps
    const inDegree = {};
    const outDegree = {};
    const outAdj = {};
    const inAdj = {};
    allNodes.forEach((n) => {
      inDegree[n.id] = 0;
      outDegree[n.id] = 0;
      outAdj[n.id] = [];
      inAdj[n.id] = [];
    });

    edges.forEach((e) => {
      outAdj[e.fromNodeId].push(e.toNodeId);
      inAdj[e.toNodeId].push(e.fromNodeId);
      inDegree[e.toNodeId] = (inDegree[e.toNodeId] || 0) + 1;
      outDegree[e.fromNodeId] = (outDegree[e.fromNodeId] || 0) + 1;
    });

    // 4. Partition Nodes into Disjoint Subgroup-Exclusive Macro-Regions via Union-Find:
    //    Nodes connected by directed edges OR sharing any common Subgroup belong to the same Macro-Region.
    //    This guarantees:
    //    (a) Different subgroups/components (e.g. `Group 2`, `Important examples`, `Preliminaries from set theory`)
    //        occupy 100% mutually exclusive rectangular territories on the canvas — ZERO non-member blocks ever
    //        fall inside another subgroup's bounding box!
    //    (b) Same-group isolated blocks (e.g. `Equality Criterion for Real Numbers` in `Preliminaries from set theory`)
    //        stay inside their own subgroup's Macro-Region and pack into its shortest column rather than being exiled to the far right!
    const parentUF = {};
    allNodes.forEach((n) => {
      parentUF[n.id] = n.id;
    });
    const findUF = (id) => {
      let curr = id;
      while (parentUF[curr] !== curr) {
        parentUF[curr] = parentUF[parentUF[curr]];
        curr = parentUF[curr];
      }
      return curr;
    };
    const unionUF = (a, b) => {
      if (!parentUF[a] || !parentUF[b]) return;
      const ra = findUF(a);
      const rb = findUF(b);
      if (ra !== rb) parentUF[rb] = ra;
    };

    edges.forEach((e) => {
      unionUF(e.fromNodeId, e.toNodeId);
    });
    subgroups.forEach((sg) => {
      const validIds = (sg.nodeIds || []).filter((id) => Boolean(this.doc.nodes[id]));
      for (let i = 1; i < validIds.length; i++) {
        unionUF(validIds[0], validIds[i]);
      }
    });

    // Group ungrouped isolated nodes (`sgIdx === 999` and no edges) into a single compact floating region
    const ungroupedIsolated = allNodes.filter(
      (n) => nodePrimarySgIdx[n.id] === 999 && inDegree[n.id] === 0 && outDegree[n.id] === 0
    );
    for (let i = 1; i < ungroupedIsolated.length; i++) {
      unionUF(ungroupedIsolated[0].id, ungroupedIsolated[i].id);
    }

    const regionMap = new Map();
    allNodes.forEach((n) => {
      const root = findUF(n.id);
      if (!regionMap.has(root)) regionMap.set(root, []);
      regionMap.get(root).push(n);
    });

    const horizontalGap = 148;
    const verticalGap = 44;
    const nodeYCenter = {};

    // Helper: Layout a single Macro-Region in local coordinates [0..regW, 0..regH]
    const layoutMacroRegion = (regNodes) => {
      const regSet = new Set(regNodes.map((n) => n.id));
      const regConnected = regNodes.filter((n) => inDegree[n.id] > 0 || outDegree[n.id] > 0);
      const regIsolated = regNodes.filter((n) => inDegree[n.id] === 0 && outDegree[n.id] === 0);

      let localX = 0;
      const regCorridors = [];

      if (regConnected.length > 0) {
        // P1: Gansner (1993) Exact Network Simplex Layering + Eades (1993) Cycle Breaker
        // Guarantees 0 backward edges on DAGs and strictly minimizes total directed edge span.
        const regEdges = edges.filter((e) => regSet.has(e.fromNodeId) && regSet.has(e.toNodeId));
        const { layerOf, reversedEdgeKeys } = computeOptimalDagLayers(
          regConnected.map((n) => n.id),
          regEdges
        );
        regConnected.forEach((n) => {
          if (layerOf[n.id] === undefined) layerOf[n.id] = 0;
        });

        // Build local layout node lookup & adjacency so long-span edges (spanning >= 2 columns)
        // insert compact Sugiyama virtual corridor nodes in intermediate columns and persist waypoints!
        const layoutNodeById = {};
        const regOutAdj = {};
        const regInAdj = {};
        regNodes.forEach((n) => {
          layoutNodeById[n.id] = n;
          regOutAdj[n.id] = [];
          regInAdj[n.id] = [];
        });

        const layersMap = new Map();
        regConnected.forEach((n) => {
          const l = layerOf[n.id] || 0;
          if (!layersMap.has(l)) layersMap.set(l, []);
          layersMap.get(l).push(n);
        });

        let dummySeq = 0;
        const edgeDummyRecords = [];
        const seenSimplePair = new Set();
        regEdges.forEach((e) => {
          const isRev = reversedEdgeKeys.has(`${e.fromNodeId}__${e.toNodeId}`);
          const u = isRev ? e.toNodeId : e.fromNodeId;
          const v = isRev ? e.fromNodeId : e.toNodeId;
          const uNode = layoutNodeById[u];
          const vNode = layoutNodeById[v];
          if (!uNode || !vNode) return;
          const uLayer = layerOf[u] || 0;
          const vLayer = layerOf[v] || 0;
          if (vLayer - uLayer >= 2) {
            let prevId = u;
            const spanLen = vLayer - uLayer;
            const uY = typeof uNode.y === 'number' ? uNode.y : 0;
            const vY = typeof vNode.y === 'number' ? vNode.y : uY;
            const sgIndicesU = nodeSgIndices[u] || [];
            const sgIndicesV = nodeSgIndices[v] || [];
            const commonSg = sgIndicesU.filter((idx) => sgIndicesV.includes(idx));
            const dummySgIndices =
              commonSg.length > 0 ? commonSg : sgIndicesU.length > 0 ? sgIndicesU : sgIndicesV;
            const dummyPrimarySg = dummySgIndices.length > 0 ? dummySgIndices[0] : 999;
            const dummySig = dummySgIndices.length > 0 ? dummySgIndices.join('_') : 'none';
            const dummies = [];

            for (let stepL = uLayer + 1; stepL < vLayer; stepL++) {
              const frac = (stepL - uLayer) / spanLen;
              const dId = `__dummy_${u}_${v}_${stepL}_${++dummySeq}`;
              const dummyNode = {
                id: dId,
                title: `__corridor_${u}_${v}`,
                isDummy: true,
                layer: stepL,
                x: 0,
                y: Math.round(uY + (vY - uY) * frac)
              };
              layoutNodeById[dId] = dummyNode;
              regSet.add(dId);
              layerOf[dId] = stepL;
              fpCache[dId] = { w: 0, cardH: 14, slotH: 28 };
              nodeSgIndices[dId] = dummySgIndices;
              nodePrimarySgIdx[dId] = dummyPrimarySg;
              nodeSgSignature[dId] = dummySig;
              inDegree[dId] = 1;
              outDegree[dId] = 1;
              regOutAdj[dId] = [];
              regInAdj[dId] = [prevId];
              regOutAdj[prevId].push(dId);
              if (!layersMap.has(stepL)) layersMap.set(stepL, []);
              layersMap.get(stepL).push(dummyNode);
              dummies.push(dummyNode);
              prevId = dId;
            }
            regOutAdj[prevId].push(v);
            regInAdj[v].push(prevId);
            if (!isRev) {
              edgeDummyRecords.push({ edge: e, fromNode: uNode, toNode: vNode, dummies });
            }
          } else if (vLayer > uLayer) {
            const pk = `${u}__${v}`;
            if (!seenSimplePair.has(pk)) {
              seenSimplePair.add(pk);
              regOutAdj[u].push(v);
              regInAdj[v].push(u);
            }
          }
        });

        const sortedLayers = Array.from(layersMap.keys()).sort((a, b) => a - b);
        const colBoundsByLayer = new Map();

        // Cohesive In-Group Bin Packing for Same-Group Isolated Nodes (e.g., `Equality Criterion for Real Numbers`):
        // Instead of exiling same-subgroup isolated cards to a new far-right column, pack each isolated card
        // into the column of its own Macro-Region that currently has the smallest total card height!
        if (regIsolated.length > 0) {
          regIsolated.sort((a, b) => {
            const sgA = nodePrimarySgIdx[a.id];
            const sgB = nodePrimarySgIdx[b.id];
            if (sgA !== sgB) return sgA - sgB;
            return stripMarkup(a.title).localeCompare(stripMarkup(b.title));
          });

          regIsolated.forEach((isoNode) => {
            let bestLayer = sortedLayers[0];
            let bestScore = Infinity;
            sortedLayers.forEach((lIdx, colOrderIdx) => {
              const colArr = layersMap.get(lIdx) || [];
              const colTotalH = colArr.reduce((acc, cn) => acc + fpCache[cn.id].cardH + verticalGap, 0);
              // Slight preference for earlier columns (like Column 0) when heights are close so foundational axioms sit on the left
              const score = colTotalH + colOrderIdx * 28;
              if (score < bestScore) {
                bestScore = score;
                bestLayer = lIdx;
              }
            });
            layersMap.get(bestLayer).push(isoNode);
          });
        }

        const resolveColumnVerticalPositions = (colNodes, desiredCenterFn) => {
          if (!colNodes || colNodes.length === 0) return;
          const targets = colNodes.map((n) => {
            const fp = fpCache[n.id];
            const desiredCy = desiredCenterFn(n);
            const cy =
              typeof desiredCy === 'number' && !isNaN(desiredCy)
                ? desiredCy
                : nodeYCenter[n.id] || fp.cardH / 2;
            return {
              node: n,
              fp,
              sgIdx: nodePrimarySgIdx[n.id],
              desiredTop: cy - fp.cardH / 2,
              y: cy - fp.cardH / 2
            };
          });

          // Forward pass: enforce minimum vertical spacing between adjacent cards in the column
          for (let i = 1; i < targets.length; i++) {
            const prev = targets[i - 1];
            const curr = targets[i];
            const gap = verticalGap + (curr.sgIdx !== prev.sgIdx ? 36 : 0);
            const minAllowedY = prev.y + prev.fp.cardH + gap;
            if (curr.y < minAllowedY) {
              curr.y = minAllowedY;
            }
          }

          // Backward pass: pull blocks back toward their desired vertical centers without violating spacing
          for (let i = targets.length - 2; i >= 0; i--) {
            const curr = targets[i];
            const next = targets[i + 1];
            const gap = verticalGap + (next.sgIdx !== curr.sgIdx ? 36 : 0);
            const maxAllowedY = next.y - gap - curr.fp.cardH;
            if (curr.y > maxAllowedY) {
              curr.y = maxAllowedY;
            }
          }

          // Recenter contiguous touching groups around the average of their desired positions
          let totalShift = 0;
          targets.forEach((t) => {
            totalShift += t.desiredTop - t.y;
          });
          const avgShift = totalShift / targets.length;
          if (Math.abs(avgShift) > 2) {
            targets.forEach((t) => {
              t.y += avgShift * 0.5;
            });
            for (let i = 1; i < targets.length; i++) {
              const prev = targets[i - 1];
              const curr = targets[i];
              const gap = verticalGap + (curr.sgIdx !== prev.sgIdx ? 36 : 0);
              const minAllowedY = prev.y + prev.fp.cardH + gap;
              if (curr.y < minAllowedY) curr.y = minAllowedY;
            }
          }

          targets.forEach((t) => {
            t.node.y = Math.round(t.y);
            nodeYCenter[t.node.id] = t.node.y + t.fp.cardH / 2;
          });
        };

        // Pass 1: Initial Left-to-Right ordering & stacking (Intersection-Aware & Barycenter-Ordered)
        sortedLayers.forEach((lIdx) => {
          const colNodes = layersMap.get(lIdx);
          const getNodeBary = (n) => {
            const parents = (regInAdj[n.id] || []).filter((pid) => nodeYCenter[pid] !== undefined);
            if (parents.length === 0) return null;
            return parents.reduce((acc, pid) => acc + nodeYCenter[pid], 0) / parents.length;
          };

          // Group column nodes by exact subgroup signature so intersection nodes (A∩B) can sit at the boundary
          const sigGroupsMap = new Map();
          colNodes.forEach((n) => {
            const sig = nodeSgSignature[n.id];
            if (!sigGroupsMap.has(sig)) sigGroupsMap.set(sig, []);
            sigGroupsMap.get(sig).push(n);
          });

          const sigGroups = Array.from(sigGroupsMap.entries()).map(([sig, items]) => {
            items.sort((a, b) => {
              const ba = getNodeBary(a);
              const bb = getNodeBary(b);
              if (ba !== null && bb !== null && Math.abs(ba - bb) > 10) return ba - bb;
              const ay = typeof a.y === 'number' ? a.y : 0;
              const by = typeof b.y === 'number' ? b.y : 0;
              if (Math.abs(ay - by) > 4) return ay - by;
              const isIsoA = inDegree[a.id] === 0 && outDegree[a.id] === 0;
              const isIsoB = inDegree[b.id] === 0 && outDegree[b.id] === 0;
              if (isIsoA !== isIsoB) return isIsoA ? 1 : -1;
              if (a.isDummy !== b.isDummy) return a.isDummy ? -1 : 1;
              return stripMarkup(a.title).localeCompare(stripMarkup(b.title));
            });

            // Shared-Target Anti-Sandwich:
            // If 2+ nodes share downstream targets (e.g. Codomain & Domain both -> Injectivity/Surjectivity),
            // prevent a leaf or unrelated node (e.g. Identity Mapping) from being sandwiched *inside* their span,
            // while allowing leaf nodes outside the span to stay freely on either top or bottom!
            if (items.length >= 3) {
              const downParent = {};
              items.forEach((n) => { downParent[n.id] = n.id; });
              const findDown = (id) => {
                while (downParent[id] !== id) {
                  downParent[id] = downParent[downParent[id]];
                  id = downParent[id];
                }
                return id;
              };
              const targetOwner = new Map();
              items.forEach((n) => {
                (regOutAdj[n.id] || []).forEach((tid) => {
                  if (!regSet.has(tid)) return;
                  if (!targetOwner.has(tid)) {
                    targetOwner.set(tid, n.id);
                  } else {
                    const ra = findDown(targetOwner.get(tid));
                    const rb = findDown(n.id);
                    if (ra !== rb) downParent[rb] = ra;
                  }
                });
              });

              const clusterBuckets = new Map();
              items.forEach((n, idx) => {
                if ((regOutAdj[n.id] || []).length === 0) return;
                const root = findDown(n.id);
                if (!clusterBuckets.has(root)) clusterBuckets.set(root, []);
                clusterBuckets.get(root).push({ node: n, idx });
              });

              clusterBuckets.forEach((members) => {
                if (members.length < 2) return;
                const memberIds = new Set(members.map((m) => m.node.id));
                let firstIdx = items.findIndex((n) => memberIds.has(n.id));
                let lastIdx = items.length - 1;
                while (lastIdx > firstIdx && !memberIds.has(items[lastIdx].id)) lastIdx--;
                if (lastIdx - firstIdx + 1 <= members.length) return;

                const baryOrY = (n) => {
                  const b = getNodeBary(n);
                  return b !== null ? b : (typeof n.y === 'number' ? n.y : 0);
                };
                const clusterMidY =
                  members.reduce((acc, m) => acc + baryOrY(m.node), 0) / members.length;
                const beforeSpan = items.slice(0, firstIdx);
                const afterSpan = items.slice(lastIdx + 1);
                const clusterOrdered = [];
                const pushAbove = [];
                const pushBelow = [];

                for (let k = firstIdx; k <= lastIdx; k++) {
                  const cand = items[k];
                  if (memberIds.has(cand.id)) {
                    clusterOrdered.push(cand);
                  } else {
                    const cy = baryOrY(cand);
                    if (cy < clusterMidY) pushAbove.push(cand);
                    else pushBelow.push(cand);
                  }
                }

                items.splice(0, items.length, ...beforeSpan, ...pushAbove, ...clusterOrdered, ...pushBelow, ...afterSpan);
              });
            }

            // Interleave in-group isolated nodes between top & bottom connected roots when >= 2 roots exist in this group
            const connInGrp = items.filter((n) => inDegree[n.id] > 0 || outDegree[n.id] > 0);
            const isoInGrp = items.filter((n) => inDegree[n.id] === 0 && outDegree[n.id] === 0);
            if (connInGrp.length >= 2 && isoInGrp.length > 0) {
              const reordered = [connInGrp[0], ...isoInGrp, ...connInGrp.slice(1)];
              items.splice(0, items.length, ...reordered);
            }

            const barys = items.map(getNodeBary).filter((v) => v !== null);
            const avgBary = barys.length > 0 ? barys.reduce((a, b) => a + b, 0) / barys.length : null;
            const indices = nodeSgIndices[items[0].id] || [];
            return {
              sig,
              indices,
              items,
              avgBary,
              minSg: indices.length > 0 ? indices[0] : 999
            };
          });

          // Order single-subgroup / ungrouped buckets by parent barycenter (to avoid arrow crossings across subgroups)
          const pureGroups = sigGroups.filter((g) => g.indices.length <= 1);
          const multiGroups = sigGroups.filter((g) => g.indices.length > 1);

          pureGroups.sort((a, b) => {
            if (a.avgBary !== null && b.avgBary !== null && Math.abs(a.avgBary - b.avgBary) > 12) {
              return a.avgBary - b.avgBary;
            }
            if (a.minSg !== b.minSg) return a.minSg - b.minSg;
            return a.sig.localeCompare(b.sig);
          });

          // Insert multi-subgroup intersection buckets (e.g. A∩B) right at the boundary between their constituent subgroups
          const orderedGroups = pureGroups.slice();
          multiGroups.forEach((mg) => {
            const matchingPositions = [];
            orderedGroups.forEach((og, pos) => {
              if (og.indices.length === 1 && mg.indices.includes(og.indices[0])) {
                matchingPositions.push(pos);
              }
            });
            if (matchingPositions.length >= 2) {
              // Place intersection A∩B right between A-only and B-only
              const midPos = Math.round((matchingPositions[0] + matchingPositions[matchingPositions.length - 1] + 1) / 2);
              orderedGroups.splice(midPos, 0, mg);
            } else if (matchingPositions.length === 1) {
              orderedGroups.splice(matchingPositions[0] + 1, 0, mg);
            } else {
              orderedGroups.push(mg);
            }
          });

          const flattened = orderedGroups.flatMap((g) => g.items);
          colNodes.splice(0, colNodes.length, ...flattened);

          let currentY = 0;
          let maxColWidth = 260;
          let prevSig = null;

          colNodes.forEach((n) => {
            const sig = nodeSgSignature[n.id];
            if (prevSig !== null && sig !== prevSig) {
              currentY += 36;
            }
            prevSig = sig;

            const fp = fpCache[n.id];
            if (!n.isDummy) {
              maxColWidth = Math.max(maxColWidth, fp.w);
            }

            n.x = Math.round(localX);
            n.y = Math.round(currentY);
            nodeYCenter[n.id] = n.y + fp.cardH / 2;

            currentY += fp.cardH + verticalGap;
          });

          colBoundsByLayer.set(lIdx, {
            xStart: Math.round(localX),
            xEnd: Math.round(localX + maxColWidth)
          });
          localX += maxColWidth + horizontalGap;
        });

        // Helper: P3a Crossing Minimization combining:
        // - Forster (2004): Atomic subgroup-block swaps preserving subgroup contiguity & intersection anchors
        // - Schulze et al. (2014): Port-order awareness on shared parents/children
        // - Dobler & Roithinger (2025) Few Gaps: Bundle skip-column dummy corridors to outer margins or shared lanes
        // - P5 Mental-Map Stability: Preserve existing Y-order on equal crossing count
        const minimizeColumnCrossings = (layerArrIdx) => {
          const lIdx = sortedLayers[layerArrIdx];
          const colNodes = layersMap.get(lIdx);
          if (!colNodes || colNodes.length < 2) return;

          const prevCol = layerArrIdx > 0 ? layersMap.get(sortedLayers[layerArrIdx - 1]) || [] : [];
          const nextCol = layerArrIdx < sortedLayers.length - 1 ? layersMap.get(sortedLayers[layerArrIdx + 1]) || [] : [];
          const prevRank = new Map();
          prevCol.forEach((n, idx) => prevRank.set(n.id, idx));
          const nextRank = new Map();
          nextCol.forEach((n, idx) => nextRank.set(n.id, idx));

          const countPairInversions = (topNode, botNode) => {
            let score = 0;
            const inTop = (regInAdj[topNode.id] || []).filter((pid) => prevRank.has(pid));
            const inBot = (regInAdj[botNode.id] || []).filter((pid) => prevRank.has(pid));
            const outTop = (regOutAdj[topNode.id] || []).filter((cid) => nextRank.has(cid));
            const outBot = (regOutAdj[botNode.id] || []).filter((cid) => nextRank.has(cid));

            // Schulze (2014) port-order aware incoming comparison
            const avgOutTop = outTop.length > 0 ? outTop.reduce((a, c) => a + nextRank.get(c), 0) / outTop.length : null;
            const avgOutBot = outBot.length > 0 ? outBot.reduce((a, c) => a + nextRank.get(c), 0) / outBot.length : null;
            for (const p1 of inTop) {
              const r1 = prevRank.get(p1);
              for (const p2 of inBot) {
                const r2 = prevRank.get(p2);
                if (r1 > r2) score += 1.0;
                else if (r1 === r2 && avgOutTop !== null && avgOutBot !== null && avgOutTop > avgOutBot + 0.05) {
                  score += 0.75;
                }
              }
            }

            // Schulze (2014) port-order aware outgoing comparison
            const avgInTop = inTop.length > 0 ? inTop.reduce((a, p) => a + prevRank.get(p), 0) / inTop.length : null;
            const avgInBot = inBot.length > 0 ? inBot.reduce((a, p) => a + prevRank.get(p), 0) / inBot.length : null;
            for (const c1 of outTop) {
              const r1 = nextRank.get(c1);
              for (const c2 of outBot) {
                const r2 = nextRank.get(c2);
                if (r1 > r2) score += 1.0;
                else if (r1 === r2 && avgInTop !== null && avgInBot !== null && avgInTop > avgInBot + 0.05) {
                  score += 0.75;
                }
              }
            }

            if (score === 0 && (topNode.isDummy || botNode.isDummy)) {
              const getEndCy = (n) => {
                const ch = (regOutAdj[n.id] || []).filter((cid) => nodeYCenter[cid] !== undefined);
                const pa = (regInAdj[n.id] || []).filter((pid) => nodeYCenter[pid] !== undefined);
                const cAvg = ch.length > 0 ? ch.reduce((a, c) => a + nodeYCenter[c], 0) / ch.length : null;
                const pAvg = pa.length > 0 ? pa.reduce((a, p) => a + nodeYCenter[p], 0) / pa.length : null;
                if (cAvg !== null && pAvg !== null) return (cAvg + pAvg) / 2;
                return cAvg ?? pAvg ?? nodeYCenter[n.id] ?? 0;
              };
              if (getEndCy(topNode) > getEndCy(botNode) + 12) {
                score += 0.5;
              }
            }

            return score;
          };

          // Level 1 (Forster 2004): Atomic Subgroup-Block Adjacent Swaps
          const buildSigBlocks = (arr) => {
            const blocks = [];
            for (let k = 0; k < arr.length; k++) {
              const n = arr[k];
              const sig = nodeSgSignature[n.id];
              const isMulti = (nodeSgIndices[n.id] || []).length > 1;
              if (blocks.length > 0 && blocks[blocks.length - 1].sig === sig) {
                blocks[blocks.length - 1].nodes.push(n);
              } else {
                blocks.push({ sig, isMulti, nodes: [n] });
              }
            }
            return blocks;
          };

          const sigBlocks = buildSigBlocks(colNodes);
          if (sigBlocks.length >= 2) {
            const sigBlockCount = new Map();
            sigBlocks.forEach((b) => sigBlockCount.set(b.sig, (sigBlockCount.get(b.sig) || 0) + 1));
            const countBlockInversions = (topB, botB) => {
              let s = 0;
              for (const a of topB.nodes) {
                for (const b of botB.nodes) s += countPairInversions(a, b);
              }
              return s;
            };
            let bSwapped = true;
            let bGuard = 0;
            while (bSwapped && bGuard < 6) {
              bSwapped = false;
              bGuard++;
              for (let k = 0; k < sigBlocks.length - 1; k++) {
                const B1 = sigBlocks[k];
                const B2 = sigBlocks[k + 1];
                if (B1.isMulti || B2.isMulti) continue;
                if (sigBlockCount.get(B1.sig) > 1 || sigBlockCount.get(B2.sig) > 1) continue;
                const invBefore = countBlockInversions(B1, B2);
                const invAfter = countBlockInversions(B2, B1);
                if (invAfter + 0.01 < invBefore) {
                  sigBlocks[k] = B2;
                  sigBlocks[k + 1] = B1;
                  bSwapped = true;
                }
              }
            }
            colNodes.splice(0, colNodes.length, ...sigBlocks.flatMap((b) => b.nodes));
          }

          // Level 2: Intra-Block Adjacent Swaps (P5: preserves existing order on ties)
          let swapped = true;
          let passGuard = 0;
          while (swapped && passGuard < 8) {
            swapped = false;
            passGuard++;
            for (let k = 0; k < colNodes.length - 1; k++) {
              const A = colNodes[k];
              const B = colNodes[k + 1];
              if (nodeSgSignature[A.id] !== nodeSgSignature[B.id]) continue;
              const invBefore = countPairInversions(A, B);
              const invAfter = countPairInversions(B, A);
              if (invAfter + 0.01 < invBefore) {
                colNodes[k] = B;
                colNodes[k + 1] = A;
                swapped = true;
              }
            }
          }

          // Level 3 (Dobler & Roithinger 2025 "Few Gaps"):
          // Bundle skip-column dummy corridor nodes to outer margins (0 internal gaps) or adjacent to other dummies
          // (shared corridor gap) whenever doing so keeps exact crossing count <= current!
          const hasDummies = colNodes.some((n) => n.isDummy);
          const hasReals = colNodes.some((n) => !n.isDummy);
          if (hasDummies && hasReals) {
            const evalOrderCost = (arr) => {
              let cross = 0;
              for (let a = 0; a < arr.length; a++) {
                const inA = (regInAdj[arr[a].id] || []).filter((pid) => prevRank.has(pid));
                const outA = (regOutAdj[arr[a].id] || []).filter((cid) => nextRank.has(cid));
                for (let b = a + 1; b < arr.length; b++) {
                  const inB = (regInAdj[arr[b].id] || []).filter((pid) => prevRank.has(pid));
                  const outB = (regOutAdj[arr[b].id] || []).filter((cid) => nextRank.has(cid));
                  for (const p1 of inA) {
                    const r1 = prevRank.get(p1);
                    for (const p2 of inB) if (r1 > prevRank.get(p2)) cross++;
                  }
                  for (const c1 of outA) {
                    const r1 = nextRank.get(c1);
                    for (const c2 of outB) if (r1 > nextRank.get(c2)) cross++;
                  }
                }
              }
              // Count internal dummy runs (maximal contiguous dummy runs bounded by real cards both above and below)
              let internalGaps = 0;
              let firstReal = -1;
              let lastReal = -1;
              for (let k = 0; k < arr.length; k++) {
                if (!arr[k].isDummy) {
                  if (firstReal === -1) firstReal = k;
                  lastReal = k;
                }
              }
              let inRun = false;
              for (let k = firstReal + 1; k < lastReal; k++) {
                if (arr[k].isDummy) {
                  if (!inRun) {
                    internalGaps++;
                    inRun = true;
                  }
                } else {
                  inRun = false;
                }
              }
              return { cross, internalGaps };
            };

            const dummyIds = colNodes.filter((n) => n.isDummy).map((n) => n.id);
            for (const dId of dummyIds) {
              const curIdx = colNodes.findIndex((n) => n.id === dId);
              if (curIdx === -1) continue;
              const dNode = colNodes[curIdx];
              const dSig = nodeSgSignature[dId];
              let blkStart = curIdx;
              while (blkStart > 0 && nodeSgSignature[colNodes[blkStart - 1].id] === dSig) blkStart--;
              let blkEnd = curIdx;
              while (blkEnd < colNodes.length - 1 && nodeSgSignature[colNodes[blkEnd + 1].id] === dSig) blkEnd++;
              if (blkEnd <= blkStart) continue;

              const baseEval = evalOrderCost(colNodes);
              if (baseEval.internalGaps === 0) continue;

              const candPos = new Set([blkStart, blkEnd]);
              for (let k = blkStart; k <= blkEnd; k++) {
                if (k !== curIdx && colNodes[k].isDummy) {
                  candPos.add(k);
                  if (k + 1 <= blkEnd) candPos.add(k + 1);
                }
              }

              let bestArr = null;
              let bestScore = baseEval.cross * 1000 + baseEval.internalGaps * 10;
              candPos.forEach((targetPos) => {
                const trial = colNodes.slice();
                trial.splice(curIdx, 1);
                const insPos = Math.max(blkStart, Math.min(blkEnd, targetPos > curIdx ? targetPos - 1 : targetPos));
                trial.splice(insPos, 0, dNode);
                const ev = evalOrderCost(trial);
                if (ev.cross <= baseEval.cross) {
                  const sc = ev.cross * 1000 + ev.internalGaps * 10;
                  if (sc < bestScore) {
                    bestScore = sc;
                    bestArr = trial;
                  }
                }
              });
              if (bestArr) {
                colNodes.splice(0, colNodes.length, ...bestArr);
              }
            }
          }
        };

        const getRightBary = (n) => {
          const children = (regOutAdj[n.id] || []).filter((cid) => regSet.has(cid) && fpCache[cid]);
          if (children.length === 0) return null;
          let minTop = Infinity;
          let maxBot = -Infinity;
          children.forEach((cid) => {
            const cn = layoutNodeById[cid] || this.doc.nodes[cid];
            const cfp = fpCache[cid];
            if (!cn || !cfp) return;
            minTop = Math.min(minTop, cn.y);
            maxBot = Math.max(maxBot, cn.y + cfp.cardH);
          });
          return minTop <= maxBot ? (minTop + maxBot) / 2 : null;
        };

        // Multi-Sweep Crossing Minimization Convergence (3 bidirectional sweeps)
        for (let iter = 0; iter < 3; iter++) {
          for (let i = sortedLayers.length - 2; i >= 0; i--) {
            minimizeColumnCrossings(i);
            const colNodes = layersMap.get(sortedLayers[i]);
            resolveColumnVerticalPositions(colNodes, (n) => {
              const rb = getRightBary(n);
              if (rb === null) return nodeYCenter[n.id];
              if (n.isDummy) {
                const parents = (regInAdj[n.id] || []).filter((pid) => regSet.has(pid) && nodeYCenter[pid] !== undefined);
                if (parents.length > 0) {
                  const lb = parents.reduce((acc, pid) => acc + nodeYCenter[pid], 0) / parents.length;
                  return (lb + rb) / 2;
                }
              }
              return rb;
            });
          }

          for (let i = 1; i < sortedLayers.length; i++) {
            minimizeColumnCrossings(i);
            const colNodes = layersMap.get(sortedLayers[i]);
            resolveColumnVerticalPositions(colNodes, (n) => {
              const parents = (regInAdj[n.id] || []).filter((pid) => regSet.has(pid) && nodeYCenter[pid] !== undefined);
              if (parents.length === 0) return nodeYCenter[n.id];
              const lb = parents.reduce((acc, pid) => acc + nodeYCenter[pid], 0) / parents.length;
              if (n.isDummy) {
                const children = (regOutAdj[n.id] || []).filter((cid) => regSet.has(cid) && nodeYCenter[cid] !== undefined);
                if (children.length > 0) {
                  const rb = children.reduce((acc, cid) => acc + nodeYCenter[cid], 0) / children.length;
                  return (lb + rb) / 2;
                }
              }
              return lb;
            });
          }
        }
        // Final right-to-left crossing pass on layer 0..n-2
        for (let i = sortedLayers.length - 2; i >= 0; i--) {
          minimizeColumnCrossings(i);
        }

        // P3a Final Coordinate Assignment: Brandes & Köpf (2002 + 2020 Erratum) fed through resolveColumnVerticalPositions
        // Straightens long-edge dummy chains and causal prerequisite spines while guaranteeing exact spacing!
        const bkY = computeBrandesKopfVerticalCoords(
          sortedLayers,
          layersMap,
          regInAdj,
          regOutAdj,
          fpCache,
          nodePrimarySgIdx,
          verticalGap
        );
        for (let i = 0; i < sortedLayers.length; i++) {
          const colNodes = layersMap.get(sortedLayers[i]);
          resolveColumnVerticalPositions(colNodes, (n) =>
            typeof bkY[n.id] === 'number' && !isNaN(bkY[n.id]) ? bkY[n.id] : nodeYCenter[n.id]
          );
        }

        // Record pre-reserved long-edge corridors in local coordinates for P3b
        edgeDummyRecords.forEach((rec) => {
          const waypoints = rec.dummies.map((d) => {
            const bounds = colBoundsByLayer.get(d.layer) || { xStart: d.x, xEnd: d.x + 250 };
            return {
              xStart: bounds.xStart,
              xEnd: bounds.xEnd,
              y: Math.round(d.y + fpCache[d.id].cardH / 2)
            };
          });
          if (waypoints.length > 0) {
            regCorridors.push({
              edgeId: rec.edge.id,
              fromNode: rec.fromNode,
              toNode: rec.toNode,
              waypoints
            });
          }
        });
      } else {
        // Purely Isolated Macro-Region (e.g., `Important examples` / `Function examples`):
        // Arrange cards in a compact multi-column grid (side-by-side up to 2 columns for small groups)
        regIsolated.sort((a, b) => {
          const sgA = nodePrimarySgIdx[a.id];
          const sgB = nodePrimarySgIdx[b.id];
          if (sgA !== sgB) return sgA - sgB;
          return stripMarkup(a.title).localeCompare(stripMarkup(b.title));
        });

        const colsInGrid = regIsolated.length <= 3 ? regIsolated.length : Math.min(3, Math.ceil(Math.sqrt(regIsolated.length)));
        const colBuckets = Array.from({ length: Math.max(1, colsInGrid) }, () => []);
        regIsolated.forEach((n, idx) => {
          colBuckets[idx % colBuckets.length].push(n);
        });

        let gridX = 0;
        colBuckets.forEach((colArr) => {
          if (colArr.length === 0) return;
          let currentY = 0;
          let maxW = 250;
          colArr.forEach((n) => {
            const fp = fpCache[n.id];
            maxW = Math.max(maxW, fp.w);
            n.x = Math.round(gridX);
            n.y = Math.round(currentY);
            nodeYCenter[n.id] = n.y + fp.cardH / 2;
            currentY += fp.cardH + verticalGap;
          });
          gridX += maxW + 76;
        });
      }

      // Normalize Macro-Region local coordinates so its top-left card starts at (0, 0)
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      regNodes.forEach((n) => {
        const fp = fpCache[n.id];
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + fp.w);
        maxY = Math.max(maxY, n.y + fp.cardH);
      });

      regNodes.forEach((n) => {
        n.x = Math.round(n.x - minX);
        n.y = Math.round(n.y - minY);
        nodeYCenter[n.id] = n.y + fpCache[n.id].cardH / 2;
      });
      regCorridors.forEach((corr) => {
        corr.waypoints.forEach((wp) => {
          wp.xStart = Math.round(wp.xStart - minX);
          wp.xEnd = Math.round(wp.xEnd - minX);
          wp.y = Math.round(wp.y - minY);
        });
      });

      const minSgIdx = Math.min(...regNodes.map((n) => nodePrimarySgIdx[n.id]));
      const hasSubgroup = minSgIdx < 999;
      const sgPad = hasSubgroup ? 38 : 16;

      return {
        nodes: regNodes,
        corridors: regCorridors,
        width: Math.max(240, maxX - minX) + sgPad * 2,
        height: Math.max(60, maxY - minY) + sgPad * 2,
        innerW: Math.max(240, maxX - minX),
        innerH: Math.max(60, maxY - minY),
        sgPad,
        minSgIdx,
        nodeCount: regNodes.length
      };
    };

    // 5. Layout Each Disjoint Macro-Region and Pack Them onto A4-Proportional Shelves
    const laidOutRegions = Array.from(regionMap.values()).map((regNodes) => layoutMacroRegion(regNodes));

    // Sort smaller header/example regions first (by minSgIdx) so compact groups (like `Group 2` and `Important examples`)
    // sit side-by-side on the Top Shelf, while large multi-column DAG regions (like `Preliminaries from set theory`)
    // sit cleanly on their own exclusive shelf below!
    laidOutRegions.sort((a, b) => {
      const aIsLarge = a.nodeCount >= 6 || a.innerW >= 950 ? 1 : 0;
      const bIsLarge = b.nodeCount >= 6 || b.innerW >= 950 ? 1 : 0;
      if (aIsLarge !== bIsLarge) return aIsLarge - bIsLarge;
      if (a.minSgIdx !== b.minSgIdx) return a.minSgIdx - b.minSgIdx;
      return b.nodeCount - a.nodeCount;
    });

    // Target shelf width matches the widest region (or ~1480px for balanced 2-column A4 Landscape tiling)
    const maxRegionW = Math.max(1420, ...laidOutRegions.map((r) => r.width));
    const shelfGapX = 76;
    const shelfGapY = 82;
    const canvasStartX = 110;
    let shelfY = 85;
    let cursorX = canvasStartX;
    let currentShelfMaxH = 0;
    const nextEdgeCorridors = {};

    laidOutRegions.forEach((reg) => {
      if (cursorX > canvasStartX && cursorX - canvasStartX + reg.width > maxRegionW) {
        // Wrap to next horizontal shelf
        shelfY += currentShelfMaxH + shelfGapY;
        cursorX = canvasStartX;
        currentShelfMaxH = 0;
      }

      const offsetX = cursorX + reg.sgPad;
      const offsetY = shelfY + reg.sgPad;
      reg.nodes.forEach((n) => {
        n.x = Math.round(n.x + offsetX);
        n.y = Math.round(n.y + offsetY);
        nodeYCenter[n.id] = n.y + fpCache[n.id].cardH / 2;
      });
      (reg.corridors || []).forEach((corr) => {
        nextEdgeCorridors[corr.edgeId] = {
          fromBaseX: corr.fromNode.x,
          fromBaseY: corr.fromNode.y,
          toBaseX: corr.toNode.x,
          toBaseY: corr.toNode.y,
          waypoints: corr.waypoints.map((wp) => ({
            xStart: Math.round(wp.xStart + offsetX),
            xEnd: Math.round(wp.xEnd + offsetX),
            y: Math.round(wp.y + offsetY)
          }))
        };
      });

      cursorX += reg.width + shelfGapX;
      currentShelfMaxH = Math.max(currentShelfMaxH, reg.height);
    });

    this.doc.edgeCorridors = nextEdgeCorridors;

    this.persistChanges(true);
    this.renderAll();
    requestAnimationFrame(() => {
      this.fitCanvasToView();
    });
  }

  /**
   * Open Subgroup Creation / Assignment Modal with Universe Subgroup Autocomplete (Requirements 3.2 & 3.5)
   */
  openSubgroupModal(targetNodeIds = null) {
    if (this.isUniverseView) return;
    const nodeIdsToAssign =
      Array.isArray(targetNodeIds) && targetNodeIds.length > 0
        ? targetNodeIds
        : Array.from(this.selectedNodeIds);

    const backdrop = document.createElement('div');
    backdrop.className = 'lmm-modal-backdrop';
    const card = document.createElement('div');
    card.className = 'lmm-modal-card';

    const title = document.createElement('div');
    title.className = 'lmm-modal-title';
    title.textContent = `Create or Merge Subgroup (${nodeIdsToAssign.length} Block${nodeIdsToAssign.length > 1 ? 's' : ''})`;

    const desc = document.createElement('div');
    desc.className = 'lmm-modal-desc';
    desc.textContent =
      'Enter a unique subgroup name, or pick an existing Universe subgroup from the autocomplete list to merge these blocks into that Universe subgroup.';

    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'lmm-search-input';
    inp.placeholder = 'Subgroup name (type to search Universe subgroups)...';
    inp.value = `Group ${(this.doc.subgroups || []).length + 1}`;

    const commitCreateOrMerge = (chosenName) => {
      const rawName = (chosenName !== undefined ? chosenName : inp.value).trim() || 'Group';
      const uSubgroups = this.plugin.universe.subgroups || {};
      const matchedUKey = Object.keys(uSubgroups).find((k) => k.toLowerCase() === rawName.toLowerCase());
      const finalName = matchedUKey ? uSubgroups[matchedUKey].name : rawName;
      const finalColor = matchedUKey
        ? uSubgroups[matchedUKey].color
        : pickSubgroupColor((this.doc.subgroups || []).length);

      let existingLocal = (this.doc.subgroups || []).find(
        (g) => g.name.toLowerCase() === finalName.toLowerCase()
      );
      if (existingLocal) {
        existingLocal.nodeIds = Array.from(new Set([...(existingLocal.nodeIds || []), ...nodeIdsToAssign]));
        this.checkedSubgroupIds.add(existingLocal.id);
      } else {
        const sg = {
          id: uid('sg'),
          name: finalName,
          color: finalColor,
          nodeIds: Array.from(new Set(nodeIdsToAssign))
        };
        if (!Array.isArray(this.doc.subgroups)) this.doc.subgroups = [];
        this.doc.subgroups.push(sg);
        this.checkedSubgroupIds.add(sg.id);
      }

      this.autocompleteEl.style.display = 'none';
      this.persistChanges(true);
      backdrop.remove();
      this.renderAll();
    };

    // Attach Universe Subgroup Name Autocomplete (Requirement 3.2)
    this.attachSubgroupNameAutocomplete(inp, (selectedUniverseSgName) => {
      commitCreateOrMerge(selectedUniverseSgName);
    });

    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        commitCreateOrMerge(inp.value);
      } else if (ev.key === 'Escape') {
        this.autocompleteEl.style.display = 'none';
        backdrop.remove();
      }
    });

    const actions = document.createElement('div');
    actions.className = 'lmm-modal-actions';
    const closeBtn = this.createIconBtn(ICONS.close, 'Cancel', () => {
      this.autocompleteEl.style.display = 'none';
      backdrop.remove();
    });
    const createBtn = this.createIconBtn(
      ICONS.check,
      'Confirm Subgroup',
      () => commitCreateOrMerge(inp.value),
      'is-active'
    );

    actions.append(closeBtn, createBtn);
    card.append(title, desc, inp, actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    setTimeout(() => {
      inp.focus();
      inp.select();
    }, 20);
  }
}

/**
 * Dedicated Universe View Subclass
 */
class LogicMindMapUniverseView extends LogicMindMapView {
  constructor(leaf, plugin) {
    super(leaf, plugin);
    this.isUniverseView = true;
  }

  getViewType() {
    return VIEW_TYPE_MINDMAP_UNIVERSE;
  }

  getDisplayText() {
    return 'Mindmap Universe';
  }

  getIcon() {
    return 'globe';
  }

  async setState(state, result) {
    this.isUniverseView = true;
    await this.plugin.reconcileUniverseWithVault();
    this.openAsUniverseView();
  }

  getState() {
    return { isUniverse: true };
  }
}

function entryContentIncludes(content, q) {
  return Boolean(content && content.toLowerCase().includes(q.toLowerCase()));
}

/**
 * Lazy, mtime-cached Vault .tex Problem Bank Indexer (Module B)
 */
class TexProblemBankIndex {
  constructor(app) {
    this.app = app;
    this.fileCache = new Map();
    this.banks = new Map();
    this._dirty = true;
  }

  invalidatePath(path) {
    if (path) {
      this._dirty = true;
      if (this.fileCache.has(path)) {
        this.fileCache.delete(path);
      }
    }
  }

  parseBankFile(content, filePath) {
    const clean = (content || '').replace(/^\uFEFF/, '');
    const lines = clean.split(/\r?\n/);
    if (!lines.length || lines[0].trim() !== '% @lmm-problem-bank') {
      return { isBank: false };
    }

    let bank = '';
    let title = '';
    let author = '';
    for (let i = 0; i < Math.min(lines.length, 60); i++) {
      const hl = lines[i].trim();
      if (hl.startsWith('\\begin{lmmproblem}')) break;
      const mb = hl.match(/^%\s*@lmm-bank:\s*(.+)$/);
      if (mb) bank = mb[1].trim().toLowerCase();
      const mt = hl.match(/^%\s*@lmm-title:\s*(.+)$/);
      if (mt) title = mt[1].trim();
      const ma = hl.match(/^%\s*@lmm-author:\s*(.+)$/);
      if (ma) author = ma[1].trim();
    }
    if (!bank) return { isBank: false };

    const macroMap = parseTexHeaderMacros(clean);
    const slashIdx = filePath.lastIndexOf('/');
    const texDir = slashIdx !== -1 ? filePath.slice(0, slashIdx) : '';

    const blockRe = /\\begin\{lmmproblem\}\s*\[([^\]]*)\]([\s\S]*?)\\end\{lmmproblem\}/g;
    const items = [];
    let m;
    while ((m = blockRe.exec(clean)) !== null) {
      const attrs = parseTexProblemAttrs(m[1]);
      const type = (attrs.type || '').toLowerCase();
      const num = (attrs.num || '').trim();
      if (!['ex', 'eg'].includes(type) || !num) continue;
      const id = (attrs.id || `${bank}-${type}-${num}`).trim();
      const ch = (attrs.ch || '').trim();
      const sec = (attrs.sec || '').trim();
      let body = (m[2] || '').replace(/^\s*\r?\n|\r?\n\s*$/g, '');
      body = expandTexMacros(body, macroMap);
      body = rewriteTexFigurePaths(body, texDir);
      items.push({
        id,
        bank,
        type,
        ch,
        sec,
        num,
        numTuple: toNumTuple(num),
        question: body,
        filePath
      });
    }

    return {
      isBank: true,
      bank,
      title,
      author,
      items
    };
  }

  async refresh(force = false) {
    if (!this.app || !this.app.vault) return;
    const texFiles = this.app.vault.getFiles().filter((f) => f.extension === 'tex');
    const livePaths = new Set(texFiles.map((f) => f.path));
    let anyChanged = Boolean(force || this._dirty);

    for (const cachedPath of Array.from(this.fileCache.keys())) {
      if (!livePaths.has(cachedPath)) {
        this.fileCache.delete(cachedPath);
        anyChanged = true;
      }
    }

    for (const file of texFiles) {
      const mtime = (file.stat && file.stat.mtime) || 0;
      const prev = this.fileCache.get(file.path);
      if (!force && prev && prev.mtime === mtime) continue;
      anyChanged = true;
      try {
        const content = await this.app.vault.read(file);
        const parsed = this.parseBankFile(content, file.path);
        this.fileCache.set(file.path, { mtime, ...parsed });
      } catch (e) {}
    }

    if (!anyChanged) return;

    const nextBanks = new Map();
    for (const entry of this.fileCache.values()) {
      if (!entry.isBank || !entry.bank) continue;
      let bankObj = nextBanks.get(entry.bank);
      if (!bankObj) {
        bankObj = {
          bank: entry.bank,
          title: entry.title || '',
          author: entry.author || '',
          items: [],
          byKey: new Map(),
          _seenIds: new Set()
        };
        nextBanks.set(entry.bank, bankObj);
      }
      if (!bankObj.title && entry.title) bankObj.title = entry.title;
      if (!bankObj.author && entry.author) bankObj.author = entry.author;
      (entry.items || []).forEach((item) => {
        if (bankObj._seenIds.has(item.id)) return;
        bankObj._seenIds.add(item.id);
        bankObj.items.push(item);
        bankObj.byKey.set(`${item.type}:${item.num}`, item);
      });
    }

    for (const b of nextBanks.values()) {
      delete b._seenIds;
      b.items.sort((a, c) => {
        if (a.type !== c.type) return a.type < c.type ? -1 : 1;
        return compareNumTuples(a.numTuple, c.numTuple);
      });
    }
    this.banks = nextBanks;
    this._dirty = false;
  }

  getBanksList() {
    return Array.from(this.banks.values()).sort((a, b) => a.bank.localeCompare(b.bank));
  }

  getBank(bankId) {
    if (!bankId) return null;
    return this.banks.get(String(bankId).toLowerCase()) || null;
  }

  findExactProblem(bankId, type, num) {
    const bank = this.getBank(bankId);
    if (!bank) return null;
    return bank.byKey.get(`${String(type).toLowerCase()}:${String(num).trim()}`) || null;
  }
}

/**
 * Main Obsidian Plugin Class
 */
class LogicMindMapPlugin extends Plugin {
  async onload() {
    try {
      if (typeof obsidian.loadMathJax === 'function') {
        await obsidian.loadMathJax();
      }
    } catch (e) {}
    await this.initializeStorageAndUniverse();
    this.texBankIndex = new TexProblemBankIndex(this.app);
    this._reconcileInFlight = null;
    this._reconcilePendingRerun = false;
    this._reconcileFileCache = new Map();
    this._lastSavedUniverseJson = null;

    this.registerView(
      VIEW_TYPE_LOGIC_MINDMAP,
      (leaf) => new LogicMindMapView(leaf, this)
    );

    this.registerView(
      VIEW_TYPE_MINDMAP_UNIVERSE,
      (leaf) => new LogicMindMapUniverseView(leaf, this)
    );

    try {
      this.registerExtensions([EXTENSION_LMM], VIEW_TYPE_LOGIC_MINDMAP);
    } catch (e) {}

    this.registerEvent(
      this.app.workspace.on('file-menu', (menu, abstractFile) => {
        const folderPath =
          abstractFile instanceof TFolder
            ? abstractFile.path
            : abstractFile.parent
            ? abstractFile.parent.path
            : '';

        menu.addItem((item) => {
          item
            .setTitle('New Logic & LaTeX MindMap')
            .setIcon('git-fork')
            .onClick(async () => {
              await this.createNewMindMapFileInFolder(folderPath);
            });
        });
      })
    );

    this.registerEvent(
      this.app.vault.on('delete', async (file) => {
        if (file && file.extension === 'tex' && this.texBankIndex) {
          this.texBankIndex.invalidatePath(file.path);
        }
        if (file && file.extension === EXTENSION_LMM) {
          this.invalidateReconcileCache(file.path);
          await this.reconcileUniverseWithVault();
          this.refreshOpenUniverseViews();
        }
      })
    );

    this.registerEvent(
      this.app.vault.on('modify', (file) => {
        if (file && file.extension === EXTENSION_LMM) {
          this.invalidateReconcileCache(file.path);
        }
      })
    );

    this.registerEvent(
      this.app.vault.on('rename', (file, oldPath) => {
        if (this.texBankIndex && ((file && file.extension === 'tex') || (oldPath && oldPath.endsWith('.tex')))) {
          this.texBankIndex.invalidatePath(oldPath);
          if (file) this.texBankIndex.invalidatePath(file.path);
        }
        if ((file && file.extension === EXTENSION_LMM) || (oldPath && oldPath.endsWith(`.${EXTENSION_LMM}`))) {
          this.invalidateReconcileCache(oldPath);
          if (file) this.invalidateReconcileCache(file.path);
        }
      })
    );

    if (this.app && this.app.workspace && typeof this.app.workspace.on === 'function') {
      this.registerEvent(
        this.app.workspace.on('quit', (tasks) => {
          if (tasks && typeof tasks.addPromise === 'function') {
            tasks.addPromise(this.flushAllOpenViewsDurable());
          }
        })
      );
    }

    this.addRibbonIcon('git-fork', 'New Logic & LaTeX MindMap', async () => {
      await this.createNewMindMapFileInFolder('');
    });

    this.addRibbonIcon('globe', 'Open Mindmap Universe', async () => {
      await this.openUniverseLeaf();
    });

    this.addCommand({
      id: 'create-new-logic-mindmap-file',
      name: 'New Logic & LaTeX MindMap File',
      callback: () => this.createNewMindMapFileInFolder('')
    });

    this.addCommand({
      id: 'open-mindmap-universe',
      name: 'Open Mindmap Universe (Mother Space)',
      callback: () => this.openUniverseLeaf()
    });

    this.addCommand({
      id: 'check-logic-mindmap-updates',
      name: 'Check for Plugin Updates (GitHub)',
      callback: () => this.checkForPluginUpdates({ silent: false, autoInstall: false })
    });

    this.addCommand({
      id: 'install-logic-mindmap-update',
      name: 'Update Plugin Now (GitHub Latest)',
      callback: () => this.checkForPluginUpdates({ silent: false, autoInstall: true })
    });

    if (typeof PluginSettingTab === 'function') {
      this.addSettingTab(new LogicMindMapSettingTab(this.app, this));
    }

    this.app.workspace.onLayoutReady(async () => {
      await this.reconcileUniverseWithVault();
      const settings = this.getPluginSettings();
      if (settings.autoCheckUpdates !== false) {
        this._startupUpdateTimer = setTimeout(() => {
          this._startupUpdateTimer = null;
          this.checkForPluginUpdates({ silent: true, autoInstall: false });
        }, 4000);
      }
    });
  }

  onunload() {
    if (this._startupUpdateTimer) {
      clearTimeout(this._startupUpdateTimer);
      this._startupUpdateTimer = null;
    }
  }

  getPluginSettings() {
    if (!this.store) this.store = {};
    if (!this.store.settings || typeof this.store.settings !== 'object') {
      this.store.settings = {
        autoCheckUpdates: true,
        updateRepo: GITHUB_UPDATE_REPO
      };
    }
    if (typeof this.store.settings.autoCheckUpdates !== 'boolean') {
      this.store.settings.autoCheckUpdates = true;
    }
    if (!this.store.settings.updateRepo || typeof this.store.settings.updateRepo !== 'string') {
      this.store.settings.updateRepo = GITHUB_UPDATE_REPO;
    }
    return this.store.settings;
  }

  async savePluginSettings() {
    await this.saveData(this.store);
  }

  async fetchLatestGithubRelease() {
    const repo = (this.getPluginSettings().updateRepo || GITHUB_UPDATE_REPO).trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
    const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
    const fetchText = async (url, headers = {}) => {
      if (typeof requestUrl === 'function') {
        const res = await requestUrl({ url, headers, throw: false });
        return { status: res.status, text: res.text };
      }
      const res = await fetch(url, { headers });
      const text = await res.text();
      return { status: res.status, text };
    };

    const res = await fetchText(apiUrl, {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'obsidian-logic-mindmap'
    });
    if (res.status === 404) {
      return { notFound: true, repo };
    }
    if (res.status !== 200) {
      throw new Error(`GitHub API error (HTTP ${res.status})`);
    }
    const data = JSON.parse(res.text || '{}');
    const tag = String(data.tag_name || '').trim();
    if (!tag) throw new Error('Release tag missing');
    const version = tag.replace(/^v/i, '');
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const pickAssetUrl = (fileName) => {
      const found = assets.find((a) => a && a.name === fileName && a.browser_download_url);
      if (found) return found.browser_download_url;
      return `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(tag)}/${fileName}`;
    };

    return {
      repo,
      tag,
      version,
      htmlUrl: data.html_url || `https://github.com/${repo}/releases/tag/${encodeURIComponent(tag)}`,
      files: {
        'manifest.json': pickAssetUrl('manifest.json'),
        'main.js': pickAssetUrl('main.js'),
        'styles.css': pickAssetUrl('styles.css')
      },
      fetchText
    };
  }

  async checkForPluginUpdates({ silent = false, autoInstall = false } = {}) {
    if (this._checkingPluginUpdate) {
      if (!silent) new Notice('Already checking for updates...');
      return null;
    }
    this._checkingPluginUpdate = true;
    try {
      const pluginId = (this.manifest && this.manifest.id) || 'obsidian-logic-mindmap';
      let currentVersion = (this.manifest && this.manifest.version) || '0.0.0';
      if (this.app && this.app.vault && this.app.vault.adapter && typeof this.app.vault.adapter.read === 'function') {
        try {
          const pluginDir = `${this.app.vault.configDir}/plugins/${pluginId}`;
          const diskManifestRaw = await this.app.vault.adapter.read(`${pluginDir}/manifest.json`);
          const diskManifest = JSON.parse(diskManifestRaw || '{}');
          if (diskManifest && typeof diskManifest.version === 'string' && diskManifest.version.trim()) {
            currentVersion = diskManifest.version.trim();
            if (this.manifest && compareSemverVersions(currentVersion, this.manifest.version || '0.0.0') > 0) {
              this.manifest.version = currentVersion;
            }
          }
        } catch (_) {}
      }
      const release = await this.fetchLatestGithubRelease();
      if (release.notFound) {
        if (!silent) new Notice(`No GitHub release found in ${release.repo}`);
        return { hasUpdate: false, currentVersion, latestVersion: null };
      }

      const hasUpdate = compareSemverVersions(release.version, currentVersion) > 0;
      if (!hasUpdate) {
        if (!silent) new Notice(`Logic & LaTeX MindMap Pro is up to date (v${currentVersion})`);
        return { hasUpdate: false, currentVersion, latestVersion: release.version };
      }

      if (autoInstall) {
        await this.installPluginUpdate(release);
        return { hasUpdate: true, installed: true, currentVersion, latestVersion: release.version };
      }

      const frag = document.createDocumentFragment();
      const wrap = document.createElement('div');
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.gap = '6px';

      const msg = document.createElement('div');
      msg.textContent = `Logic & LaTeX MindMap Pro v${release.version} available (current v${currentVersion})`;
      wrap.appendChild(msg);

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.gap = '8px';
      actions.style.alignItems = 'center';

      const updateBtn = document.createElement('button');
      updateBtn.textContent = 'Update now';
      updateBtn.style.cursor = 'pointer';
      updateBtn.style.padding = '3px 10px';
      updateBtn.style.borderRadius = '4px';
      updateBtn.style.border = 'none';
      updateBtn.style.background = 'var(--interactive-accent, #2563eb)';
      updateBtn.style.color = 'var(--text-on-accent, #ffffff)';
      updateBtn.style.fontWeight = '600';

      const notice = new Notice('', silent ? 9000 : 14000);
      updateBtn.addEventListener('click', async () => {
        updateBtn.disabled = true;
        updateBtn.textContent = 'Updating...';
        try {
          await this.installPluginUpdate(release);
        } finally {
          notice.hide();
        }
      });
      actions.appendChild(updateBtn);
      wrap.appendChild(actions);
      frag.appendChild(wrap);
      notice.setMessage(frag);

      return { hasUpdate: true, installed: false, currentVersion, latestVersion: release.version, release };
    } catch (err) {
      if (!silent) {
        new Notice(`Update check failed: ${err && err.message ? err.message : String(err)}`);
      }
      return { error: err };
    } finally {
      this._checkingPluginUpdate = false;
    }
  }

  async installPluginUpdate(release) {
    if (this._installingPluginUpdate) return false;
    this._installingPluginUpdate = true;
    const progressNotice = new Notice(`Downloading Logic & LaTeX MindMap Pro v${release.version}...`, 0);
    try {
      const pluginId = (this.manifest && this.manifest.id) || 'obsidian-logic-mindmap';
      const pluginDir = `${this.app.vault.configDir}/plugins/${pluginId}`;
      const fetchText = release.fetchText;

      const [manifestRes, mainRes, cssRes] = await Promise.all([
        fetchText(release.files['manifest.json']),
        fetchText(release.files['main.js']),
        fetchText(release.files['styles.css'])
      ]);

      if (manifestRes.status !== 200 || mainRes.status !== 200 || cssRes.status !== 200) {
        throw new Error(`Download failed (HTTP ${manifestRes.status}/${mainRes.status}/${cssRes.status})`);
      }

      const parsedManifest = JSON.parse(manifestRes.text);
      if (!parsedManifest || parsedManifest.id !== pluginId) {
        throw new Error(`Manifest ID mismatch (expected ${pluginId})`);
      }
      if (!mainRes.text || mainRes.text.length < 10000) {
        throw new Error('Downloaded main.js looks incomplete');
      }
      // Syntax verification gate before writing to disk so a bad download can never brick the plugin
      new Function(mainRes.text);

      // Write ONLY plugin code files — never touch data.json
      await this.app.vault.adapter.write(`${pluginDir}/manifest.json`, manifestRes.text);
      await this.app.vault.adapter.write(`${pluginDir}/main.js`, mainRes.text);
      await this.app.vault.adapter.write(`${pluginDir}/styles.css`, cssRes.text);

      const pluginsApi = this.app && this.app.plugins;
      const syncInMemoryManifest = () => {
        if (this.manifest) {
          Object.assign(this.manifest, parsedManifest);
        }
        if (pluginsApi && pluginsApi.manifests && pluginsApi.manifests[pluginId]) {
          const existingDir = pluginsApi.manifests[pluginId].dir;
          Object.assign(pluginsApi.manifests[pluginId], parsedManifest);
          if (existingDir && !pluginsApi.manifests[pluginId].dir) {
            pluginsApi.manifests[pluginId].dir = existingDir;
          }
        }
      };
      syncInMemoryManifest();

      progressNotice.hide();

      if (
        pluginsApi &&
        typeof pluginsApi.disablePlugin === 'function' &&
        typeof pluginsApi.enablePlugin === 'function'
      ) {
        new Notice(`Updated to v${release.version}! Reloading plugin...`, 4500);
        setTimeout(async () => {
          try {
            await pluginsApi.disablePlugin(pluginId);
            if (typeof pluginsApi.loadManifests === 'function') {
              try {
                await pluginsApi.loadManifests();
              } catch (_) {}
            }
            syncInMemoryManifest();
            await pluginsApi.enablePlugin(pluginId);
            new Notice(`Logic & LaTeX MindMap Pro v${release.version} is now active.`, 4000);
          } catch (e) {
            new Notice(`Updated to v${release.version}. Restart Obsidian to finish reload.`, 6000);
          }
        }, 120);
      } else {
        new Notice(`Updated to v${release.version}! Restart Obsidian to apply.`, 6000);
      }
      return true;
    } catch (err) {
      progressNotice.hide();
      new Notice(`Update failed: ${err && err.message ? err.message : String(err)}`, 7000);
      return false;
    } finally {
      this._installingPluginUpdate = false;
    }
  }

  async initializeStorageAndUniverse() {
    const rawSaved = (await this.loadData()) || {};
    if (rawSaved.universe && rawSaved.fallbackDoc) {
      if (!rawSaved.universe.subgroups) rawSaved.universe.subgroups = {};
      this.store = rawSaved;
    } else {
      const migrated = normalizeMindMapDocument(rawSaved, 'Main');
      this.store = {
        fallbackDoc: migrated,
        universe: {
          blocks: {},
          anchors: {},
          edges: [],
          subgroups: {},
          problems: {}
        }
      };
      await this.mirrorMindmapToUniverse(migrated);
    }
  }

  get universe() {
    return this.store.universe;
  }

  async getFallbackDocument() {
    return this.store.fallbackDoc;
  }

  async saveFallbackDocument(doc) {
    this.store.fallbackDoc = doc;
    await this.saveData(this.store);
  }

  async createNewMindMapFileInFolder(folderPath) {
    const cleanFolder = folderPath && folderPath !== '/' ? folderPath : '';
    const prefix = cleanFolder ? `${cleanFolder}/` : '';
    let idx = 1;
    let fileName = `Mindmap ${idx}.${EXTENSION_LMM}`;
    while (this.app.vault.getAbstractFileByPath(`${prefix}${fileName}`)) {
      idx++;
      fileName = `Mindmap ${idx}.${EXTENSION_LMM}`;
    }

    const refStandard = `${prefix}reference`;
    const refAlt = `${prefix}refernece`;
    if (
      !this.app.vault.getAbstractFileByPath(refStandard) &&
      !this.app.vault.getAbstractFileByPath(refAlt)
    ) {
      try {
        await this.app.vault.createFolder(refStandard);
      } catch (e) {}
    }

    const mapName = `Mindmap ${idx}`;
    const blankDoc = createBlankMindMapDocument(mapName);
    const fullPath = `${prefix}${fileName}`;
    const file = await this.app.vault.create(fullPath, JSON.stringify(blankDoc, null, 2));

    const leaf = this.app.workspace.getLeaf(true);
    await leaf.openFile(file);
    new Notice(`Created ${fileName}`);
  }

  invalidateReconcileCache(path) {
    if (path && this._reconcileFileCache) {
      this._reconcileFileCache.delete(path);
    }
  }

  async flushAllOpenViewsDurable() {
    if (!this.app || !this.app.workspace) return;
    const leaves = [
      ...this.app.workspace.getLeavesOfType(VIEW_TYPE_LOGIC_MINDMAP),
      ...this.app.workspace.getLeavesOfType(VIEW_TYPE_MINDMAP_UNIVERSE)
    ];
    for (const leaf of leaves) {
      const view = leaf && leaf.view;
      if (view && typeof view.flushPendingEditsDurable === 'function') {
        try {
          await view.flushPendingEditsDurable();
        } catch (e) {}
      }
    }
  }

  async openUniverseLeaf() {
    const existingLeaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_MINDMAP_UNIVERSE);
    if (existingLeaves.length > 0) {
      const leaf = existingLeaves[0];
      if (leaf.view instanceof LogicMindMapView) {
        if (leaf.view.universeSafeEditMode) {
          this.app.workspace.revealLeaf(leaf);
          return;
        }
        await this.reconcileUniverseWithVault();
        leaf.view.openAsUniverseView();
      }
      this.app.workspace.revealLeaf(leaf);
      return;
    }

    await this.reconcileUniverseWithVault();
    const leaf = this.app.workspace.getLeaf(true);
    await leaf.setViewState({
      type: VIEW_TYPE_MINDMAP_UNIVERSE,
      state: { isUniverse: true, _skipReconcile: true },
      active: true
    });
    if (leaf.view instanceof LogicMindMapView && !leaf.view.isUniverseView) {
      leaf.view.openAsUniverseView();
    }
    this.app.workspace.revealLeaf(leaf);
  }

  refreshOpenUniverseViews() {
    const leaves = [
      ...this.app.workspace.getLeavesOfType(VIEW_TYPE_MINDMAP_UNIVERSE),
      ...this.app.workspace.getLeavesOfType(VIEW_TYPE_LOGIC_MINDMAP)
    ];
    leaves.forEach((leaf) => {
      if (leaf.view instanceof LogicMindMapView && leaf.view.isUniverseView && !leaf.view.universeSafeEditMode) {
        leaf.view.doc = this.buildUniverseMindMapDocument();
        leaf.view.checkedSubgroupIds = new Set((leaf.view.doc.subgroups || []).map((g) => g.id));
        leaf.view.renderAll();
      }
    });
  }

  refreshOpenIndependentViews(skipMapName = null) {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_LOGIC_MINDMAP);
    leaves.forEach(async (leaf) => {
      if (leaf.view instanceof LogicMindMapView && !leaf.view.isUniverseView && leaf.view.file) {
        const view = leaf.view;
        if (skipMapName && view.file.basename === skipMapName) return;
        const targetFile = view.file;
        const filePath = targetFile.path;
        const revBefore = view._dirtyRev || 0;
        try {
          const raw = await this.app.vault.read(targetFile);
          if (!view.file || view.file.path !== filePath) return;
          const parsed = normalizeMindMapDocument(JSON.parse(raw), targetFile.basename);
          const isDirty =
            (view._dirtyRev || 0) !== revBefore ||
            (view._dirtyRev || 0) > (view._flushedRev || 0) ||
            Boolean(view._pendingPersistTimer);
          if (!isDirty) {
            view._recentBlankProblemCreation = null;
            view._pendingProblemsScrollRestore = null;
            view.doc = parsed;
            view.renderAll();
            return;
          }

          // Multi-tab field-level merge: integrate non-conflicting incoming global updates while preserving local edits & active textarea
          const dirtyFields = view._dirtyFields || new Set();
          const localNodes = (view.doc && view.doc.nodes) || {};
          const byUKey = new Map();
          Object.values(localNodes).forEach((ln) => {
            const k = ln.universeBlockKey || stripMarkup(ln.title).trim();
            if (k) byUKey.set(k, ln);
          });
          Object.values(parsed.nodes || {}).forEach((inNode) => {
            const k = inNode.universeBlockKey || stripMarkup(inNode.title).trim();
            const localNode = localNodes[inNode.id] || (k ? byUKey.get(k) : null);
            if (!localNode) return;
            for (const f of ['title', 'globalDef', 'globalNotes']) {
              const isActivelyEditing = Boolean(
                (f === 'title' && view.editingNodeTitleId === localNode.id) ||
                (view.activeEditingSection && view.activeEditingSection.nodeId === localNode.id && view.activeEditingSection.fieldKey === f)
              );
              if (!dirtyFields.has(`node:${localNode.id}:${f}`) && !isActivelyEditing) {
                if (typeof inNode[f] === 'string' && localNode[f] !== inNode[f]) {
                  localNode[f] = inNode[f];
                }
              }
            }
          });
          if (!view.doc.popupDictionary) view.doc.popupDictionary = {};
          Object.entries(parsed.popupDictionary || {}).forEach(([aKey, aEntry]) => {
            if (!dirtyFields.has(`anchor:${aKey}`)) {
              view.doc.popupDictionary[aKey] = aEntry;
            }
          });
        } catch (e) {}
      }
    });
  }

  /**
   * Reconcile `this.store.universe` against all `.lmm` files in the vault (including Subgroups per Req 3.1–3.3!)
   */
  async reconcileUniverseWithVault() {
    if (this._reconcileInFlight) {
      this._reconcilePendingRerun = true;
      return this._reconcileInFlight;
    }

    const run = (async () => {
      try {
        do {
          this._reconcilePendingRerun = false;
          const files = this.app.vault
            .getFiles()
            .filter((f) => f.extension === EXTENSION_LMM)
            .slice()
            .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

          const prevU = this.store.universe || { blocks: {}, anchors: {}, edges: [], subgroups: {}, problems: {} };

          if (files.length === 0) {
            if (this._reconcilePendingRerun) continue;
            const emptyUniverse = {
              blocks: {},
              anchors: {},
              edges: [],
              subgroups: {},
              problems: {}
            };
            this.store.universe = emptyUniverse;
            const nextJson = JSON.stringify(emptyUniverse);
            if (nextJson !== this._lastSavedUniverseJson) {
              await this.saveData(this.store);
              this._lastSavedUniverseJson = nextJson;
            }
            break;
          }

          if (!this._reconcileFileCache) this._reconcileFileCache = new Map();
          const livePaths = new Set(files.map((f) => f.path));
          for (const cachedPath of Array.from(this._reconcileFileCache.keys())) {
            if (!livePaths.has(cachedPath)) this._reconcileFileCache.delete(cachedPath);
          }

          // Parallel read + parse (non-mutating), keyed by mtime + size
          const parsedEntries = await Promise.all(
            files.map(async (file) => {
              const mapName = file.basename;
              const mtime = (file.stat && file.stat.mtime) || 0;
              const size = (file.stat && file.stat.size) || 0;
              const cached = this._reconcileFileCache.get(file.path);
              if (cached && cached.mtime === mtime && cached.size === size) {
                return { ok: true, file, mapName, doc: cached.doc };
              }
              try {
                const raw = await this.app.vault.read(file);
                const parsed = JSON.parse(raw);
                parsed.mapName = mapName;
                const doc = normalizeMindMapDocument(parsed, mapName);
                if (JSON.stringify(doc.invokedAnchorKeys) !== JSON.stringify(parsed.invokedAnchorKeys)) {
                  this.invalidateReconcileCache(file.path);
                  await this.app.vault.modify(file, JSON.stringify(doc, null, 2));
                }
                const afterMtime = (file.stat && file.stat.mtime) || mtime;
                const afterSize = (file.stat && file.stat.size) || size;
                this._reconcileFileCache.set(file.path, { mtime: afterMtime, size: afterSize, doc });
                return { ok: true, file, mapName, doc };
              } catch (e) {
                return { ok: false, file, mapName, error: e };
              }
            })
          );

          // If another reconcile was requested while reading/modifying, do NOT publish stale snapshot
          if (this._reconcilePendingRerun) continue;

          const oldPositions = {};
          Object.entries(prevU.blocks || {}).forEach(([k, b]) => {
            oldPositions[k] = { x: b.x, y: b.y, width: b.width, height: b.height };
          });

          const nextBlocks = {};
          const nextAnchors = {};
          const nextEdges = [];
          const nextSubgroups = {};
          const nextProblems = {};
          const failedMaps = new Set();

          // Deterministic sequential merge in sorted file.path order
          for (const item of parsedEntries) {
            if (!item.ok) {
              failedMaps.add(item.mapName);
              continue;
            }
            const { mapName, doc } = item;

            // 1. Collect Nodes -> Universe Blocks
            Object.values(doc.nodes || {}).forEach((node) => {
              const cleanTitle = stripMarkup(node.title).trim();
              if (!cleanTitle) return;
              const uKey = node.universeBlockKey || cleanTitle;

              if (!nextBlocks[uKey]) {
                const prevPos = oldPositions[uKey] || {};
                nextBlocks[uKey] = {
                  key: uKey,
                  title: cleanTitle,
                  globalDef: node.globalDef || '',
                  globalNotes: node.globalNotes || '',
                  isTitleAnchor: node.isTitleAnchor !== false,
                  needsEdit: Boolean(node.needsEdit),
                  needsEditByMap: { [mapName]: Boolean(node.needsEdit) },
                  color: node.color || '#ffffff',
                  x: prevPos.x,
                  y: prevPos.y,
                  width: node.width || prevPos.width || null,
                  height: node.height || prevPos.height || null,
                  mapSections: {},
                  originMaps: [mapName]
                };
              } else {
                if (!nextBlocks[uKey].originMaps.includes(mapName)) {
                  nextBlocks[uKey].originMaps.push(mapName);
                }
                if (!nextBlocks[uKey].needsEditByMap) nextBlocks[uKey].needsEditByMap = {};
                nextBlocks[uKey].needsEditByMap[mapName] = Boolean(node.needsEdit);
                nextBlocks[uKey].needsEdit = Object.values(nextBlocks[uKey].needsEditByMap).some(Boolean);
                if (node.globalDef) nextBlocks[uKey].globalDef = node.globalDef;
                if (node.globalNotes) nextBlocks[uKey].globalNotes = node.globalNotes;
              }

              nextBlocks[uKey].mapSections[mapName] = {
                def: node.localDef || '',
                notes: node.localNotes || ''
              };
            });

            // 2. Collect Alive Anchors -> Universe Anchors
            const aliveKeys = computeAliveAnchorKeysInDoc(doc);
            aliveKeys.forEach((aKey) => {
              const anchor = doc.popupDictionary[aKey];
              if (!anchor) return;
              if (!nextAnchors[aKey]) {
                nextAnchors[aKey] = {
                  term: aKey,
                  content: anchor.content || '',
                  originMap: anchor.originMap || mapName,
                  originMaps: [mapName],
                  notePath: anchor.notePath || (prevU.anchors && prevU.anchors[aKey] && prevU.anchors[aKey].notePath) || null
                };
              } else {
                if (!nextAnchors[aKey].originMaps.includes(mapName)) {
                  nextAnchors[aKey].originMaps.push(mapName);
                }
                if (anchor.content && !nextAnchors[aKey].content) {
                  nextAnchors[aKey].content = anchor.content;
                }
                if (anchor.notePath && !nextAnchors[aKey].notePath) {
                  nextAnchors[aKey].notePath = anchor.notePath;
                }
              }
            });

            // 3. Collect Edges -> Universe Edges
            (doc.edges || []).forEach((edge) => {
              const fromN = doc.nodes[edge.fromNodeId];
              const toN = doc.nodes[edge.toNodeId];
              if (!fromN || !toN) return;
              const fromKey = fromN.universeBlockKey || stripMarkup(fromN.title).trim();
              const toKey = toN.universeBlockKey || stripMarkup(toN.title).trim();
              nextEdges.push({
                id: `${mapName}_${edge.id}`,
                originMap: mapName,
                fromKey,
                toKey,
                type: edge.type || 'uni'
              });
            });

            // 4. Collect Subgroups -> Universe Subgroups (Requirements 3.1, 3.2, 3.3)
            (doc.subgroups || []).forEach((sg, idx) => {
              const sgName = (sg.name || '').trim();
              if (!sgName) return;
              const blockKeys = (sg.nodeIds || [])
                .map((nid) => doc.nodes[nid])
                .filter(Boolean)
                .map((n) => n.universeBlockKey || stripMarkup(n.title).trim())
                .filter(Boolean);
              if (blockKeys.length === 0) return;

              if (!nextSubgroups[sgName]) {
                nextSubgroups[sgName] = {
                  name: sgName,
                  color: sg.color || pickSubgroupColor(Object.keys(nextSubgroups).length + idx),
                  mapNodeKeys: {
                    [mapName]: Array.from(new Set(blockKeys))
                  }
                };
              } else {
                nextSubgroups[sgName].mapNodeKeys[mapName] = Array.from(
                  new Set([...(nextSubgroups[sgName].mapNodeKeys[mapName] || []), ...blockKeys])
                );
              }
            });

            // 5. Collect Problems -> Universe Problems
            (doc.problems || []).forEach((prob) => {
              const uProbName = `[${mapName}]${prob.name}`;
              nextProblems[uProbName] = {
                ...prob,
                id: `${mapName}_${prob.id}`,
                rawId: prob.id,
                name: uProbName,
                rawName: prob.name,
                originMap: mapName
              };
            });
          }

          // Preserve prior Universe entries belonging to failed/corrupt reads instead of treating them as deleted
          if (failedMaps.size > 0) {
            Object.entries(prevU.blocks || {}).forEach(([uKey, prevBlk]) => {
              if (!prevBlk) return;
              const orig = Array.isArray(prevBlk.originMaps) ? prevBlk.originMaps : [];
              const fromFailed = orig.filter((m) => failedMaps.has(m));
              if (fromFailed.length === 0) return;
              if (!nextBlocks[uKey]) {
                nextBlocks[uKey] = JSON.parse(JSON.stringify(prevBlk));
              } else {
                fromFailed.forEach((fm) => {
                  if (!nextBlocks[uKey].originMaps.includes(fm)) nextBlocks[uKey].originMaps.push(fm);
                  if (prevBlk.mapSections && prevBlk.mapSections[fm]) {
                    nextBlocks[uKey].mapSections[fm] = prevBlk.mapSections[fm];
                  }
                });
              }
            });
            Object.entries(prevU.anchors || {}).forEach(([aKey, prevAnc]) => {
              if (!prevAnc) return;
              const orig = Array.isArray(prevAnc.originMaps) ? prevAnc.originMaps : prevAnc.originMap ? [prevAnc.originMap] : [];
              if (orig.some((m) => failedMaps.has(m)) && !nextAnchors[aKey]) {
                nextAnchors[aKey] = JSON.parse(JSON.stringify(prevAnc));
              }
            });
            (prevU.edges || []).forEach((pe) => {
              if (pe && failedMaps.has(pe.originMap)) nextEdges.push(pe);
            });
            Object.entries(prevU.subgroups || {}).forEach(([sgName, prevSg]) => {
              if (!prevSg || !prevSg.mapNodeKeys) return;
              failedMaps.forEach((fm) => {
                if (prevSg.mapNodeKeys[fm]) {
                  if (!nextSubgroups[sgName]) {
                    nextSubgroups[sgName] = { name: sgName, color: prevSg.color, mapNodeKeys: {} };
                  }
                  nextSubgroups[sgName].mapNodeKeys[fm] = prevSg.mapNodeKeys[fm];
                }
              });
            });
            Object.entries(prevU.problems || {}).forEach(([pk, pp]) => {
              if (pp && failedMaps.has(pp.originMap) && !nextProblems[pk]) {
                nextProblems[pk] = pp;
              }
            });
          }

          if (this._reconcilePendingRerun) continue;

          const nextUniverse = {
            blocks: nextBlocks,
            anchors: nextAnchors,
            edges: nextEdges,
            subgroups: nextSubgroups,
            problems: nextProblems
          };
          this.store.universe = nextUniverse;
          const nextJson = JSON.stringify(nextUniverse);
          if (nextJson !== this._lastSavedUniverseJson) {
            await this.saveData(this.store);
            this._lastSavedUniverseJson = nextJson;
          }
        } while (this._reconcilePendingRerun);
      } catch (e) {
      } finally {
        this._reconcileInFlight = null;
      }
    })();

    this._reconcileInFlight = run;
    return run;
  }

  /**
   * Mirror an Independent Mindmap into the Mindmap Universe (including Subgroups per Req 3.1–3.3!)
   */
  async mirrorMindmapToUniverse(doc, file = null, opts = {}) {
    if (!doc || doc.isUniverse) return;
    const readOnlyOpen = Boolean(opts && opts.readOnlyOpen);
    const prevUniverseJson = readOnlyOpen ? JSON.stringify(this.store.universe) : null;
    const mapName = file ? file.basename : doc.mapName || 'Mindmap';
    doc.mapName = mapName;
    const u = this.store.universe;
    if (!u.subgroups) u.subgroups = {};

    const currentDocBlockKeys = new Set();
    Object.values(doc.nodes || {}).forEach((node) => {
      const cleanTitle = stripMarkup(node.title).trim();
      if (!cleanTitle) return;
      const uKey = node.universeBlockKey || cleanTitle;
      node.universeBlockKey = uKey;
      currentDocBlockKeys.add(uKey);
    });

    Object.keys(u.blocks || {}).forEach((bKey) => {
      const b = u.blocks[bKey];
      if (!b) return;
      const hadMap =
        (Array.isArray(b.originMaps) && b.originMaps.includes(mapName)) ||
        (b.mapSections && b.mapSections[mapName] !== undefined);
      if (hadMap && !currentDocBlockKeys.has(bKey)) {
        if (b.mapSections) delete b.mapSections[mapName];
        if (b.needsEditByMap) {
          delete b.needsEditByMap[mapName];
          b.needsEdit = Object.values(b.needsEditByMap).some(Boolean);
        }
        b.originMaps = (b.originMaps || []).filter((m) => m !== mapName);
        if (b.originMaps.length === 0) {
          delete u.blocks[bKey];
        }
      }
    });

    // 1. Mirror Title Blocks
    Object.values(doc.nodes || {}).forEach((node) => {
      const cleanTitle = stripMarkup(node.title).trim();
      if (!cleanTitle) return;
      const uKey = node.universeBlockKey || cleanTitle;

      if (!u.blocks[uKey]) {
        u.blocks[uKey] = {
          key: uKey,
          title: cleanTitle,
          globalDef: node.globalDef || '',
          globalNotes: node.globalNotes || '',
          isTitleAnchor: node.isTitleAnchor !== false,
          needsEdit: Boolean(node.needsEdit),
          needsEditByMap: { [mapName]: Boolean(node.needsEdit) },
          color: node.color || '#ffffff',
          width: node.width || null,
          height: node.height || null,
          mapSections: {},
          originMaps: [mapName]
        };
      } else {
        if (!Array.isArray(u.blocks[uKey].originMaps)) u.blocks[uKey].originMaps = [];
        if (!u.blocks[uKey].originMaps.includes(mapName)) {
          u.blocks[uKey].originMaps.push(mapName);
        }
        u.blocks[uKey].title = cleanTitle;
        u.blocks[uKey].isTitleAnchor = node.isTitleAnchor !== false;
        if (!u.blocks[uKey].needsEditByMap) u.blocks[uKey].needsEditByMap = {};
        u.blocks[uKey].needsEditByMap[mapName] = Boolean(node.needsEdit);
        u.blocks[uKey].needsEdit = Object.values(u.blocks[uKey].needsEditByMap).some(Boolean);
        if (node.globalDef !== undefined) u.blocks[uKey].globalDef = node.globalDef;
        if (node.globalNotes !== undefined) u.blocks[uKey].globalNotes = node.globalNotes;
        if (node.width) u.blocks[uKey].width = node.width;
        if (node.height) u.blocks[uKey].height = node.height;
      }

      if (!u.blocks[uKey].mapSections) u.blocks[uKey].mapSections = {};
      u.blocks[uKey].mapSections[mapName] = {
        def: node.localDef || '',
        notes: node.localNotes || ''
      };
    });

    // 2. Mirror Alive Popup Box Anchors
    const aliveInDoc = computeAliveAnchorKeysInDoc(doc);

    Object.keys(u.anchors || {}).forEach((aKey) => {
      const a = u.anchors[aKey];
      if (!a) return;
      if (!Array.isArray(a.originMaps)) {
        a.originMaps = a.originMap ? [a.originMap] : [];
      }
      if (a.originMaps.includes(mapName) && !aliveInDoc.has(aKey)) {
        a.originMaps = a.originMaps.filter((m) => m !== mapName);
        if (a.originMaps.length === 0) {
          delete u.anchors[aKey];
        } else if (a.originMap === mapName) {
          a.originMap = a.originMaps[0];
        }
      }
    });

    aliveInDoc.forEach((aKey) => {
      const anchor = doc.popupDictionary[aKey];
      if (!anchor) return;
      if (!u.anchors[aKey]) {
        u.anchors[aKey] = {
          term: aKey,
          content: anchor.content || '',
          originMap: anchor.originMap || mapName,
          originMaps: [mapName],
          notePath: anchor.notePath || null
        };
      } else {
        if (!Array.isArray(u.anchors[aKey].originMaps)) {
          u.anchors[aKey].originMaps = u.anchors[aKey].originMap ? [u.anchors[aKey].originMap] : [];
        }
        if (!u.anchors[aKey].originMaps.includes(mapName)) {
          u.anchors[aKey].originMaps.push(mapName);
        }
        u.anchors[aKey].content = anchor.content;
        if (anchor.notePath) u.anchors[aKey].notePath = anchor.notePath;
      }
    });

    // 3. Mirror Solid Arrow Connections
    u.edges = (u.edges || []).filter((e) => e.originMap !== mapName);
    (doc.edges || []).forEach((edge) => {
      const fromN = doc.nodes[edge.fromNodeId];
      const toN = doc.nodes[edge.toNodeId];
      if (!fromN || !toN) return;
      const fromKey = fromN.universeBlockKey || stripMarkup(fromN.title).trim();
      const toKey = toN.universeBlockKey || stripMarkup(toN.title).trim();
      u.edges.push({
        id: `${mapName}_${edge.id}`,
        originMap: mapName,
        fromKey,
        toKey,
        type: edge.type || 'uni'
      });
    });

    // 4. Mirror Subgroups (Requirements 3.1, 3.2, 3.3):
    // - First clear `mapName` from all existing Universe subgroups; if a subgroup has no remaining mindmaps, delete it from Universe (Req 3.3)!
    // - If another mindmap still has that subgroup, only blocks exclusively grouped by `mapName` are released (Req 3.3)!
    Object.keys(u.subgroups || {}).forEach((sgName) => {
      const uSg = u.subgroups[sgName];
      if (uSg && uSg.mapNodeKeys && uSg.mapNodeKeys[mapName]) {
        delete uSg.mapNodeKeys[mapName];
        if (Object.keys(uSg.mapNodeKeys).length === 0) {
          delete u.subgroups[sgName];
        }
      }
    });

    (doc.subgroups || []).forEach((sg, idx) => {
      const sgName = (sg.name || '').trim();
      if (!sgName) return;
      const blockKeys = (sg.nodeIds || [])
        .map((nid) => doc.nodes[nid])
        .filter(Boolean)
        .map((n) => n.universeBlockKey || stripMarkup(n.title).trim())
        .filter(Boolean);
      if (blockKeys.length === 0) return;

      // Match case-insensitively with any existing Universe subgroup (Req 3.2)
      const existingKey = Object.keys(u.subgroups).find((k) => k.toLowerCase() === sgName.toLowerCase());
      const canonicalName = existingKey || sgName;
      sg.name = canonicalName;

      if (!u.subgroups[canonicalName]) {
        u.subgroups[canonicalName] = {
          name: canonicalName,
          color: sg.color || pickSubgroupColor(Object.keys(u.subgroups).length + idx),
          mapNodeKeys: {
            [mapName]: Array.from(new Set(blockKeys))
          }
        };
      } else {
        sg.color = u.subgroups[canonicalName].color || sg.color;
        if (!u.subgroups[canonicalName].mapNodeKeys) u.subgroups[canonicalName].mapNodeKeys = {};
        u.subgroups[canonicalName].mapNodeKeys[mapName] = Array.from(new Set(blockKeys));
      }
    });

    // 5. Mirror Problem Set
    Object.keys(u.problems || {}).forEach((k) => {
      if (u.problems[k].originMap === mapName) delete u.problems[k];
    });
    (doc.problems || []).forEach((prob) => {
      const uProbName = `[${mapName}]${prob.name}`;
      u.problems[uProbName] = {
        ...prob,
        id: `${mapName}_${prob.id}`,
        rawId: prob.id,
        name: uProbName,
        rawName: prob.name,
        originMap: mapName
      };
    });

    if (readOnlyOpen) {
      if (JSON.stringify(this.store.universe) !== prevUniverseJson) {
        await this.saveData(this.store);
      }
      this.refreshOpenUniverseViews();
      return;
    }

    await this.saveData(this.store);
    await this.propagateGlobalChangesToIndependentFiles(u, mapName);
    this.refreshOpenUniverseViews();
  }

  async renameUniverseBlockGlobal(oldKey, newKey, sourceMapName = null) {
    if (!oldKey || !newKey || oldKey === newKey) return;
    const u = this.store.universe;

    if (u.blocks[oldKey]) {
      const oldBlock = u.blocks[oldKey];
      u.blocks[newKey] = {
        ...oldBlock,
        key: newKey,
        title: newKey
      };
      delete u.blocks[oldKey];
    }

    (u.edges || []).forEach((e) => {
      if (e.fromKey === oldKey) e.fromKey = newKey;
      if (e.toKey === oldKey) e.toKey = newKey;
    });

    // Update block references inside Universe subgroups
    Object.values(u.subgroups || {}).forEach((uSg) => {
      if (uSg && uSg.mapNodeKeys) {
        Object.keys(uSg.mapNodeKeys).forEach((m) => {
          uSg.mapNodeKeys[m] = (uSg.mapNodeKeys[m] || []).map((k) => (k === oldKey ? newKey : k));
        });
      }
    });

    await this.renameUniverseAnchorGlobal(oldKey, newKey, sourceMapName);

    const files = this.app.vault.getFiles().filter((f) => f.extension === EXTENSION_LMM);
    for (const file of files) {
      if (sourceMapName && file.basename === sourceMapName) continue;
      try {
        const raw = await this.app.vault.read(file);
        const doc = JSON.parse(raw);
        let modified = false;

        Object.values(doc.nodes || {}).forEach((node) => {
          const k = node.universeBlockKey || stripMarkup(node.title).trim();
          if (k === oldKey || stripMarkup(node.title).trim() === oldKey) {
            node.title = newKey;
            node.universeBlockKey = newKey;
            modified = true;
          }
        });

        if (modified) {
          await this.app.vault.modify(file, JSON.stringify(doc, null, 2));
        }
      } catch (e) {}
    }

    await this.saveData(this.store);
    this.refreshOpenIndependentViews(sourceMapName);
    this.refreshOpenUniverseViews();
  }

  async renameUniverseAnchorGlobal(oldKey, newKey, sourceMapName = null) {
    if (!oldKey || !newKey || oldKey === newKey) return;
    const u = this.store.universe;

    if (u.anchors[oldKey]) {
      u.anchors[newKey] = {
        ...u.anchors[oldKey],
        term: newKey
      };
      delete u.anchors[oldKey];
    }

    const knownKeys = new Set(Object.keys(u.anchors || {}));
    knownKeys.add(oldKey);
    const replaceFn = (str) =>
      replacePopupTokens(
        str || '',
        (tok) => (tok.canonicalKey === oldKey ? `[[popup:${tok.surfaceText || newKey}|${newKey}]]` : tok.raw),
        knownKeys
      );

    const files = this.app.vault.getFiles().filter((f) => f.extension === EXTENSION_LMM);
    for (const file of files) {
      if (sourceMapName && file.basename === sourceMapName) continue;
      try {
        const raw = await this.app.vault.read(file);
        const doc = JSON.parse(raw);
        let modified = false;

        if (doc.popupDictionary && doc.popupDictionary[oldKey]) {
          doc.popupDictionary[newKey] = {
            ...doc.popupDictionary[oldKey],
            term: newKey
          };
          delete doc.popupDictionary[oldKey];
          modified = true;
        }
        if (Array.isArray(doc.invokedAnchorKeys) && doc.invokedAnchorKeys.includes(oldKey)) {
          doc.invokedAnchorKeys = doc.invokedAnchorKeys.map((k) => (k === oldKey ? newKey : k));
          modified = true;
        }

        Object.values(doc.nodes || {}).forEach((n) => {
          if (stripMarkup(n.title).trim() === oldKey) {
            n.title = newKey;
            n.universeBlockKey = newKey;
            modified = true;
          }
          const gDef = replaceFn(n.globalDef);
          const gNotes = replaceFn(n.globalNotes);
          const lDef = replaceFn(n.localDef);
          const lNotes = replaceFn(n.localNotes);
          if (gDef !== n.globalDef || gNotes !== n.globalNotes || lDef !== n.localDef || lNotes !== n.localNotes) {
            n.globalDef = gDef;
            n.globalNotes = gNotes;
            n.localDef = lDef;
            n.localNotes = lNotes;
            modified = true;
          }
        });

        (doc.problems || []).forEach((p) => {
          const q = replaceFn(p.question);
          const s = replaceFn(p.solution);
          if (q !== p.question || s !== p.solution) {
            p.question = q;
            p.solution = s;
            modified = true;
          }
          if (Array.isArray(p.tags) && p.tags.includes(oldKey)) {
            p.tags = p.tags.map((t) => (t === oldKey ? newKey : t));
            modified = true;
          }
        });

        if (modified) {
          await this.app.vault.modify(file, JSON.stringify(doc, null, 2));
        }
      } catch (e) {}
    }

    await this.saveData(this.store);
    this.refreshOpenIndependentViews(sourceMapName);
  }

  /**
   * Build the interactive Mindmap Universe Document from `this.store.universe` (including Universe Subgroups per Req 3.1!)
   */
  buildUniverseMindMapDocument() {
    const u = this.store.universe;
    const nodes = {};
    const allKeys = Object.keys(u.blocks || {});
    const nonPlaceholderKeys = allKeys.filter((k) => !isDefaultPlaceholderTitle(k));
    const keys = nonPlaceholderKeys.length > 0 ? nonPlaceholderKeys : allKeys;
    const rootId = keys[0] ? `u_${keys[0]}` : 'u_root';

    if (keys.length === 0) {
      nodes[rootId] = {
        id: rootId,
        title: 'Universe Root',
        isTitleAnchor: false,
        globalDef: 'Create or open any independent .lmm mindmap to populate the Mindmap Universe.',
        globalNotes: '',
        extraMapSections: {},
        drawerOpen: true,
        x: 220,
        y: 220,
        width: 280,
        height: null
      };
    } else {
      keys.forEach((k, idx) => {
        const b = u.blocks[k];
        const nid = `u_${k}`;
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        nodes[nid] = {
          id: nid,
          universeBlockKey: k,
          title: b.title || k,
          isTitleAnchor: b.isTitleAnchor !== false,
          globalDef: b.globalDef || '',
          globalNotes: b.globalNotes || '',
          extraMapSections: JSON.parse(JSON.stringify(b.mapSections || {})),
          drawerOpen: false,
          x: typeof b.x === 'number' ? b.x : 140 + col * 380,
          y: typeof b.y === 'number' ? b.y : 100 + row * 280,
          width: b.width || null,
          height: b.height || null,
          needsEdit: Boolean(b.needsEdit),
          color: b.color || '#ffffff'
        };
      });
    }

    const edgeByPair = new Map();
    (u.edges || []).forEach((e) => {
      const fromNodeId = `u_${e.fromKey}`;
      const toNodeId = `u_${e.toKey}`;
      if (!nodes[fromNodeId] || !nodes[toNodeId] || fromNodeId === toNodeId) return;
      const pairKey = `${fromNodeId}__${toNodeId}`;
      const existing = edgeByPair.get(pairKey);
      if (!existing || (existing.type !== 'bi' && e.type === 'bi')) {
        edgeByPair.set(pairKey, {
          id: e.id,
          fromNodeId,
          toNodeId,
          type: e.type
        });
      }
    });
    const edges = Array.from(edgeByPair.values());

    // Requirement 3.1: Build Universe Subgroups from `u.subgroups`
    const universeSubgroups = [];
    Object.values(u.subgroups || {}).forEach((uSg, idx) => {
      if (!uSg || !uSg.name || !uSg.mapNodeKeys) return;
      const unionBlockKeys = new Set();
      Object.values(uSg.mapNodeKeys).forEach((arr) => {
        (arr || []).forEach((bk) => {
          if (nodes[`u_${bk}`]) unionBlockKeys.add(`u_${bk}`);
        });
      });
      if (unionBlockKeys.size > 0) {
        universeSubgroups.push({
          id: `usg_${uSg.name}`,
          name: uSg.name,
          color: uSg.color || pickSubgroupColor(idx),
          nodeIds: Array.from(unionBlockKeys)
        });
      }
    });

    const filteredAnchors = {};
    Object.entries(u.anchors || {}).forEach(([k, a]) => {
      if (nonPlaceholderKeys.length > 0 && isDefaultPlaceholderTitle(k)) return;
      filteredAnchors[k] = JSON.parse(JSON.stringify(a));
    });

    return {
      version: 2,
      mapName: 'Mindmap Universe',
      isUniverse: true,
      layout: 'logic-right',
      rootId,
      nodes,
      edges,
      subgroups: universeSubgroups,
      popupDictionary: filteredAnchors,
      invokedAnchorKeys: Object.keys(filteredAnchors),
      problems: Object.values(u.problems || {}).map((p) => JSON.parse(JSON.stringify(p)))
    };
  }

  saveUniverseLayoutPositions(uDoc) {
    const u = this.store.universe;
    Object.values(uDoc.nodes || {}).forEach((n) => {
      const k = n.universeBlockKey || n.title;
      if (u.blocks[k]) {
        u.blocks[k].x = n.x;
        u.blocks[k].y = n.y;
        u.blocks[k].width = n.width || null;
        u.blocks[k].height = n.height || null;
      }
    });
    this.saveData(this.store);
  }

  async commitUniverseSafeEditChanges(baselineDoc, editedDoc, stagedOps = []) {
    const u = this.store.universe;

    const deletedBlockKeys = new Set();
    const renamedBlocksMap = new Map();
    const deletedAnchorKeys = new Set();
    const renamedAnchorsMap = new Map();
    const deletedProblems = [];

    for (const op of stagedOps) {
      if (op.type === 'delete-block' && op.blockKey) {
        deletedBlockKeys.add(op.blockKey);
      } else if (op.type === 'rename-block' && op.oldKey && op.newKey) {
        renamedBlocksMap.set(op.oldKey, op.newKey);
        renamedAnchorsMap.set(op.oldTitle || op.oldKey, op.newTitle || op.newKey);
      } else if (op.type === 'delete-anchor' && op.key) {
        deletedAnchorKeys.add(op.key);
      } else if (op.type === 'rename-anchor' && op.oldKey && op.newKey) {
        renamedAnchorsMap.set(op.oldKey, op.newKey);
      } else if (op.type === 'delete-problem') {
        deletedProblems.push(op);
      }
    }

    for (const [oldK, newK] of renamedBlocksMap.entries()) {
      if (u.blocks[oldK]) {
        u.blocks[newK] = {
          ...u.blocks[oldK],
          key: newK,
          title: newK
        };
        delete u.blocks[oldK];
      }
      (u.edges || []).forEach((e) => {
        if (e.fromKey === oldK) e.fromKey = newK;
        if (e.toKey === oldK) e.toKey = newKey;
      });
    }

    for (const delK of deletedBlockKeys) {
      delete u.blocks[delK];
      u.edges = (u.edges || []).filter((e) => e.fromKey !== delK && e.toKey !== delK);
    }

    for (const [oldA, newA] of renamedAnchorsMap.entries()) {
      if (u.anchors[oldA]) {
        u.anchors[newA] = {
          ...u.anchors[oldA],
          term: newA
        };
        delete u.anchors[oldA];
      }
    }
    for (const delA of deletedAnchorKeys) {
      const entry = u.anchors[delA];
      if (entry && entry.notePath) {
        const nf = this.app.vault.getAbstractFileByPath(entry.notePath);
        if (nf && nf instanceof TFile) {
          try { await this.app.vault.delete(nf); } catch (e) {}
        }
      }
      delete u.anchors[delA];
    }

    Object.values(editedDoc.nodes || {}).forEach((n) => {
      const k = n.universeBlockKey || stripMarkup(n.title).trim();
      if (!k || k === 'Universe Root' || deletedBlockKeys.has(k)) return;
      if (!u.blocks[k]) {
        u.blocks[k] = {
          key: k,
          title: stripMarkup(n.title).trim(),
          globalDef: n.globalDef || '',
          globalNotes: n.globalNotes || '',
          isTitleAnchor: n.isTitleAnchor !== false,
          needsEdit: Boolean(n.needsEdit),
          needsEditByMap: {},
          x: n.x,
          y: n.y,
          width: n.width || null,
          height: n.height || null,
          mapSections: n.extraMapSections || {},
          originMaps: Object.keys(n.extraMapSections || {})
        };
      } else {
        u.blocks[k].title = stripMarkup(n.title).trim();
        u.blocks[k].isTitleAnchor = n.isTitleAnchor !== false;
        u.blocks[k].needsEdit = Boolean(n.needsEdit);
        if (!u.blocks[k].needsEditByMap) u.blocks[k].needsEditByMap = {};
        (u.blocks[k].originMaps || []).forEach((om) => {
          u.blocks[k].needsEditByMap[om] = Boolean(n.needsEdit);
        });
        u.blocks[k].globalDef = n.globalDef || '';
        u.blocks[k].globalNotes = n.globalNotes || '';
        u.blocks[k].x = n.x;
        u.blocks[k].y = n.y;
        u.blocks[k].width = n.width || null;
        u.blocks[k].height = n.height || null;
        u.blocks[k].mapSections = n.extraMapSections || u.blocks[k].mapSections || {};
      }
    });

    Object.entries(editedDoc.popupDictionary || {}).forEach(([k, a]) => {
      if (deletedAnchorKeys.has(k)) return;
      const prev = u.anchors[k] || {};
      u.anchors[k] = {
        ...prev,
        term: k,
        content: a.content || '',
        originMap: a.originMap || prev.originMap || 'Universe',
        originMaps: prev.originMaps || (a.originMap ? [a.originMap] : []),
        notePath: a.notePath || prev.notePath || null
      };
      if (u.anchors[k].notePath) {
        const nf = this.app.vault.getAbstractFileByPath(u.anchors[k].notePath);
        if (nf && nf instanceof TFile) {
          const aliases = splitAliases(k);
          const fm = aliases.length > 1 ? `---\naliases: [${aliases.map((al) => `"${al}"`).join(', ')}]\n---\n\n` : '';
          this.app.vault.modify(nf, `${fm}# ${k}\n\n${a.content || ''}\n`).catch(() => {});
        }
      }
    });

    const nextUProblems = {};
    (editedDoc.problems || []).forEach((p) => {
      const originMap = p.originMap || 'Main';
      const prefix = `[${originMap}]`;
      const rawName = p.rawName || (p.name.startsWith(prefix) ? p.name.slice(prefix.length).trim() : p.name.trim());
      const fullUName = `${prefix}${rawName}`;
      nextUProblems[fullUName] = {
        ...p,
        name: fullUName,
        rawName,
        originMap
      };
    });
    u.problems = nextUProblems;

    const files = this.app.vault.getFiles().filter((f) => f.extension === EXTENSION_LMM);
    for (const file of files) {
      try {
        const raw = await this.app.vault.read(file);
        const doc = JSON.parse(raw);
        const mapName = file.basename;
        let modified = false;

        for (const [oldK, newK] of renamedBlocksMap.entries()) {
          Object.values(doc.nodes || {}).forEach((node) => {
            const nk = node.universeBlockKey || stripMarkup(node.title).trim();
            if (nk === oldK || stripMarkup(node.title).trim() === oldK) {
              node.title = newK;
              node.universeBlockKey = newK;
              modified = true;
            }
          });
        }

        for (const delK of deletedBlockKeys) {
          Object.keys(doc.nodes || {}).forEach((nid) => {
            const n = doc.nodes[nid];
            const nk = n.universeBlockKey || stripMarkup(n.title).trim();
            if (nk === delK || stripMarkup(n.title).trim() === delK) {
              delete doc.nodes[nid];
              modified = true;
            }
          });
        }

        if (modified) {
          const remIds = Object.keys(doc.nodes || {});
          if (remIds.length === 0) {
            const freshId = uid('node');
            doc.nodes[freshId] = {
              id: freshId,
              title: 'Topic',
              isTitleAnchor: true,
              universeBlockKey: 'Topic',
              globalDef: '',
              globalNotes: '',
              localDef: '',
              localNotes: '',
              importedMapKeys: [],
              drawerOpen: false,
              x: 220,
              y: 220,
              collapsed: false,
              color: '#ffffff'
            };
            doc.rootId = freshId;
          } else if (!doc.nodes[doc.rootId]) {
            doc.rootId = remIds[0];
          }
          doc.edges = (doc.edges || []).filter((e) => doc.nodes[e.fromNodeId] && doc.nodes[e.toNodeId]);
        }

        for (const [oldA, newA] of renamedAnchorsMap.entries()) {
          const knownSet = new Set(Object.keys(doc.popupDictionary || {}));
          knownSet.add(oldA);
          const repFn = (str) =>
            replacePopupTokens(
              str || '',
              (tok) => (tok.canonicalKey === oldA ? `[[popup:${tok.surfaceText || newA}|${newA}]]` : tok.raw),
              knownSet
            );

          if (doc.popupDictionary && doc.popupDictionary[oldA]) {
            doc.popupDictionary[newA] = {
              ...doc.popupDictionary[oldA],
              term: newA
            };
            delete doc.popupDictionary[oldA];
            modified = true;
          }
          if (Array.isArray(doc.invokedAnchorKeys) && doc.invokedAnchorKeys.includes(oldA)) {
            doc.invokedAnchorKeys = doc.invokedAnchorKeys.map((k) => (k === oldA ? newA : k));
            modified = true;
          }
          Object.values(doc.nodes || {}).forEach((n) => {
            if (stripMarkup(n.title).trim() === oldA) {
              n.title = newA;
              n.universeBlockKey = newA;
              modified = true;
            }
            const gD = repFn(n.globalDef);
            const gN = repFn(n.globalNotes);
            const lD = repFn(n.localDef);
            const lN = repFn(n.localNotes);
            if (gD !== n.globalDef || gN !== n.globalNotes || lD !== n.localDef || lN !== n.localNotes) {
              n.globalDef = gD;
              n.globalNotes = gN;
              n.localDef = lD;
              n.localNotes = lN;
              modified = true;
            }
          });
          (doc.problems || []).forEach((p) => {
            const q = repFn(p.question);
            const s = repFn(p.solution);
            if (q !== p.question || s !== p.solution) {
              p.question = q;
              p.solution = s;
              modified = true;
            }
            if (Array.isArray(p.tags) && p.tags.includes(oldA)) {
              p.tags = p.tags.map((t) => (t === oldA ? newA : t));
              modified = true;
            }
          });
        }

        for (const delA of deletedAnchorKeys) {
          const knownSet = new Set(Object.keys(doc.popupDictionary || {}));
          knownSet.add(delA);
          const stripFn = (str) =>
            replacePopupTokens(
              str || '',
              (tok) => (tok.canonicalKey === delA ? tok.surfaceText : tok.raw),
              knownSet
            );

          if (doc.popupDictionary && doc.popupDictionary[delA]) {
            delete doc.popupDictionary[delA];
            modified = true;
          }
          if (Array.isArray(doc.invokedAnchorKeys) && doc.invokedAnchorKeys.includes(delA)) {
            doc.invokedAnchorKeys = doc.invokedAnchorKeys.filter((k) => k !== delA);
            modified = true;
          }
          Object.values(doc.nodes || {}).forEach((n) => {
            if (n.isTitleAnchor && stripMarkup(n.title).trim() === delA) {
              n.isTitleAnchor = false;
              modified = true;
            }
            const gD = stripFn(n.globalDef);
            const gN = stripFn(n.globalNotes);
            const lD = stripFn(n.localDef);
            const lN = stripFn(n.localNotes);
            if (gD !== n.globalDef || gN !== n.globalNotes || lD !== n.localDef || lN !== n.localNotes) {
              n.globalDef = gD;
              n.globalNotes = gN;
              n.localDef = lD;
              n.localNotes = lN;
              modified = true;
            }
          });
          (doc.problems || []).forEach((p) => {
            const q = stripFn(p.question);
            const s = stripFn(p.solution);
            if (q !== p.question || s !== p.solution) {
              p.question = q;
              p.solution = s;
              modified = true;
            }
            if (Array.isArray(p.tags) && p.tags.includes(delA)) {
              p.tags = p.tags.filter((t) => t !== delA);
              modified = true;
            }
          });
        }

        Object.values(doc.nodes || {}).forEach((node) => {
          const k = node.universeBlockKey || stripMarkup(node.title).trim();
          const uBlock = u.blocks[k];
          if (uBlock) {
            if (node.title !== uBlock.title) {
              node.title = uBlock.title;
              modified = true;
            }
            if (node.isTitleAnchor !== (uBlock.isTitleAnchor !== false)) {
              node.isTitleAnchor = uBlock.isTitleAnchor !== false;
              modified = true;
            }
            if (Boolean(node.needsEdit) !== Boolean(uBlock.needsEdit)) {
              node.needsEdit = Boolean(uBlock.needsEdit);
              modified = true;
            }
            if (node.globalDef !== uBlock.globalDef) {
              node.globalDef = uBlock.globalDef;
              modified = true;
            }
            if (node.globalNotes !== uBlock.globalNotes) {
              node.globalNotes = uBlock.globalNotes;
              modified = true;
            }
            const mySec = uBlock.mapSections && uBlock.mapSections[mapName];
            if (mySec) {
              if (node.localDef !== mySec.def) {
                node.localDef = mySec.def;
                modified = true;
              }
              if (node.localNotes !== mySec.notes) {
                node.localNotes = mySec.notes;
                modified = true;
              }
            }
          }
        });

        Object.keys(doc.popupDictionary || {}).forEach((aKey) => {
          if (u.anchors[aKey] && doc.popupDictionary[aKey].content !== u.anchors[aKey].content) {
            doc.popupDictionary[aKey].content = u.anchors[aKey].content;
            modified = true;
          }
        });

        for (const delP of deletedProblems) {
          if (delP.originMap === mapName) {
            const beforeLen = (doc.problems || []).length;
            doc.problems = (doc.problems || []).filter(
              (p) => p.id !== delP.rawId && p.name !== delP.rawName
            );
            if (doc.problems.length !== beforeLen) modified = true;
          }
        }

        const editedProbsForMap = (editedDoc.problems || []).filter((p) => p.originMap === mapName);
        editedProbsForMap.forEach((uProb) => {
          const rawId = uProb.rawId || (uProb.id && uProb.id.startsWith(`${mapName}_`) ? uProb.id.slice(mapName.length + 1) : uProb.id);
          const prefix = `[${mapName}]`;
          const newRawName = uProb.rawName || (uProb.name.startsWith(prefix) ? uProb.name.slice(prefix.length).trim() : uProb.name.trim());
          const localProb = (doc.problems || []).find((lp) => lp.id === rawId);
          if (localProb) {
            const oldLocalName = localProb.name;
            if (
              localProb.name !== newRawName ||
              localProb.question !== uProb.question ||
              localProb.solution !== uProb.solution ||
              Boolean(localProb.needsReview) !== Boolean(uProb.needsReview) ||
              JSON.stringify(localProb.images) !== JSON.stringify(uProb.images) ||
              JSON.stringify(localProb.tags) !== JSON.stringify(uProb.tags)
            ) {
              localProb.name = newRawName;
              localProb.question = uProb.question;
              localProb.solution = uProb.solution;
              localProb.needsReview = Boolean(uProb.needsReview);
              localProb.images = uProb.images || [];
              localProb.tags = uProb.tags || [];
              modified = true;

              if (oldLocalName && oldLocalName !== newRawName) {
                const esc = oldLocalName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const reProb = new RegExp(`\\[\\[prob:${esc}\\]\\]`, 'g');
                const repProb = (str) => (str || '').replace(reProb, () => `[[prob:${newRawName}]]`);
                Object.values(doc.nodes || {}).forEach((n) => {
                  n.globalDef = repProb(n.globalDef);
                  n.globalNotes = repProb(n.globalNotes);
                  n.localDef = repProb(n.localDef);
                  n.localNotes = repProb(n.localNotes);
                });
                (doc.problems || []).forEach((p) => {
                  p.question = repProb(p.question);
                  p.solution = repProb(p.solution);
                });
              }
            }
          }
        });

        if (modified) {
          pruneOrphanedAnchorsInDoc(doc);
          this.invalidateReconcileCache(file.path);
          await this.app.vault.modify(file, JSON.stringify(doc, null, 2));
        }
      } catch (e) {}
    }

    await this.reconcileUniverseWithVault();
    this.refreshOpenIndependentViews(null);
  }

  async updateSpecificMapSectionFromUniverse(blockKey, targetMapName, secData, skipMapName = null) {
    const u = this.store.universe;
    if (u.blocks[blockKey]) {
      if (!u.blocks[blockKey].mapSections) u.blocks[blockKey].mapSections = {};
      u.blocks[blockKey].mapSections[targetMapName] = secData;
      await this.saveData(this.store);
      await this.propagateGlobalChangesToIndependentFiles(u, skipMapName);
    }
  }

  async propagateGlobalChangesToIndependentFiles(u, skipMapName) {
    const files = this.app.vault.getFiles().filter((f) => f.extension === EXTENSION_LMM);
    for (const file of files) {
      if (skipMapName && file.basename === skipMapName) continue;
      try {
        const raw = await this.app.vault.read(file);
        const doc = JSON.parse(raw);
        let modified = false;

        Object.values(doc.nodes || {}).forEach((node) => {
          const k = node.universeBlockKey || stripMarkup(node.title).trim();
          const uBlock = u.blocks[k];
          if (uBlock) {
            if (node.title !== uBlock.title) {
              node.title = uBlock.title;
              modified = true;
            }
            if (node.globalDef !== uBlock.globalDef) {
              node.globalDef = uBlock.globalDef;
              modified = true;
            }
            if (node.globalNotes !== uBlock.globalNotes) {
              node.globalNotes = uBlock.globalNotes;
              modified = true;
            }
            const mySec = uBlock.mapSections && uBlock.mapSections[file.basename];
            if (mySec) {
              if (node.localDef !== mySec.def) {
                node.localDef = mySec.def;
                modified = true;
              }
              if (node.localNotes !== mySec.notes) {
                node.localNotes = mySec.notes;
                modified = true;
              }
            }
          }
        });

        Object.keys(doc.popupDictionary || {}).forEach((aKey) => {
          if (u.anchors[aKey] && doc.popupDictionary[aKey].content !== u.anchors[aKey].content) {
            doc.popupDictionary[aKey].content = u.anchors[aKey].content;
            modified = true;
          }
        });

        if (modified) {
          this.invalidateReconcileCache(file.path);
          await this.app.vault.modify(file, JSON.stringify(doc, null, 2));
        }
      } catch (e) {}
    }
    this.refreshOpenIndependentViews(skipMapName);
  }

  searchUniverseTitleBlocks(query) {
    return Object.values(this.store.universe.blocks || {})
      .filter((b) => b && b.title && !isDefaultPlaceholderTitle(b.title))
      .map((b) => ({ b, score: matchAliasScore(query, b.title) }))
      .filter((x) => x.score >= 0.45)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.b);
  }

  async appendProblemToTargetMindmap(targetFilePath, newProb) {
    const res = await this.appendProblemsToTargetMindmap(targetFilePath, [newProb]);
    return { added: res.addedCount > 0, duplicate: res.duplicateCount > 0 };
  }

  async appendProblemsToTargetMindmap(targetFilePath, newProbs = []) {
    if (!targetFilePath || !Array.isArray(newProbs) || newProbs.length === 0) {
      return { addedCount: 0, duplicateCount: 0 };
    }
    const insertIntoDoc = (doc) => {
      if (!Array.isArray(doc.problems)) doc.problems = [];
      const existingIds = new Set(doc.problems.map((p) => p.sourceId).filter(Boolean));
      let addedCount = 0;
      let duplicateCount = 0;
      newProbs.forEach((prob) => {
        if (!prob) return;
        if (prob.sourceId && existingIds.has(prob.sourceId)) {
          duplicateCount++;
          return;
        }
        if (prob.sourceId) existingIds.add(prob.sourceId);
        doc.problems.push(prob);
        addedCount++;
      });
      return { addedCount, duplicateCount };
    };

    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_LOGIC_MINDMAP);
    for (const leaf of leaves) {
      if (
        leaf.view instanceof LogicMindMapView &&
        !leaf.view.isUniverseView &&
        leaf.view.file &&
        leaf.view.file.path === targetFilePath
      ) {
        const res = insertIntoDoc(leaf.view.doc);
        if (res.addedCount > 0) {
          await leaf.view.persistChanges(true);
          leaf.view.renderAll();
        }
        return res;
      }
    }

    const file = this.app.vault.getAbstractFileByPath(targetFilePath);
    if (!(file && file instanceof TFile)) return { addedCount: 0, duplicateCount: 0 };
    try {
      const raw = await this.app.vault.read(file);
      const doc = normalizeMindMapDocument(JSON.parse(raw), file.basename);
      const res = insertIntoDoc(doc);
      if (res.addedCount > 0) {
        await this.app.vault.modify(file, JSON.stringify(doc, null, 2));
        await this.mirrorMindmapToUniverse(doc, file);
      }
      return res;
    } catch (e) {
      return { addedCount: 0, duplicateCount: 0 };
    }
  }

  getUniverseBlock(key) {
    return this.store.universe.blocks[key] || null;
  }
}

const _BaseSettingTab = typeof PluginSettingTab === 'function' ? PluginSettingTab : class {};
class LogicMindMapSettingTab extends _BaseSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    if (!containerEl || typeof Setting !== 'function') return;
    containerEl.empty();

    const curVer = (this.plugin.manifest && this.plugin.manifest.version) || '2.0.0';
    const settings = this.plugin.getPluginSettings();

    new Setting(containerEl)
      .setName('Remote updates (GitHub)')
      .setDesc(`Current version: v${curVer} — pulls manifest.json, main.js, and styles.css without touching local data.json.`)
      .addButton((btn) =>
        btn
          .setButtonText('Check & Update')
          .setCta()
          .onClick(async () => {
            btn.setDisabled(true);
            btn.setButtonText('Checking...');
            try {
              const res = await this.plugin.checkForPluginUpdates({ silent: false, autoInstall: true });
              if (res && res.hasUpdate && res.installed) {
                btn.setButtonText(`Updated to v${res.latestVersion}`);
              } else {
                btn.setButtonText('Check & Update');
                btn.setDisabled(false);
              }
            } catch (e) {
              btn.setButtonText('Check & Update');
              btn.setDisabled(false);
            }
          })
      );

    new Setting(containerEl)
      .setName('Check for updates on startup')
      .setDesc('Silently checks GitHub Releases 4 seconds after Obsidian starts and shows a one-click update banner.')
      .addToggle((toggle) =>
        toggle.setValue(settings.autoCheckUpdates !== false).onChange(async (val) => {
          settings.autoCheckUpdates = val;
          await this.plugin.savePluginSettings();
        })
      );

    new Setting(containerEl)
      .setName('GitHub repository')
      .setDesc('Format: owner/repo')
      .addText((text) =>
        text
          .setPlaceholder(GITHUB_UPDATE_REPO)
          .setValue(settings.updateRepo || GITHUB_UPDATE_REPO)
          .onChange(async (val) => {
            settings.updateRepo = val.trim() || GITHUB_UPDATE_REPO;
            await this.plugin.savePluginSettings();
          })
      );
  }
}

module.exports = LogicMindMapPlugin;
