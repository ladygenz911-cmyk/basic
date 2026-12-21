import { LAYER_KEYWORDS, ANIM_KEYWORDS } from './parser';

const STRUCTURAL_KEYWORDS = new Set([
  'image', 'video', 'let', 'const', 'background', 'bg', 'camera', 'def', 'fn',
  'repeat', 'as', 'for', 'in', 'step', 'if', 'else', 'scene', 'transition',
  'effect', 'group', 'at', 'over', 'ease', 'every', 'loop', 'noloop', 'center',
  'true', 'false', 'and', 'or', 'not', 'bpm',
]);

const BUILTIN_FNS = new Set([
  'linear', 'radial', 'conic', 'sin', 'cos', 'tan', 'abs', 'sqrt', 'pow', 'floor',
  'ceil', 'round', 'min', 'max', 'clamp', 'lerp', 'map', 'smoothstep', 'fract',
  'mod', 'deg', 'rad', 'rand', 'noise', 'fbm', 'hsl', 'hsla', 'rgb', 'rgba',
  'alpha', 'mix', 'fmt', 'pad', 'len', 'hypot', 'atan2',
]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function highlightPrismCode(code: string): string {
  const lines = code.split('\n');
  return lines.map((line) => highlightLine(line)).join('\n');
}

function highlightLine(line: string): string {
  let out = '';
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    // Comments: //
    if (ch === '/' && line[i + 1] === '/') {
      out += `<span class="prism-tok-comment">${escapeHtml(line.slice(i))}</span>`;
      break;
    }

    // Hex color OR # comment
    if (ch === '#') {
      const rest = line.slice(i + 1);
      const hexMatch = rest.match(/^([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_])/);
      if (hexMatch) {
        const raw = '#' + hexMatch[1];
        out += `<span class="prism-tok-color">${escapeHtml(raw)}</span>`;
        i += raw.length;
        continue;
      }
      out += `<span class="prism-tok-comment">${escapeHtml(line.slice(i))}</span>`;
      break;
    }

    // Strings
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      out += `<span class="prism-tok-string">${escapeHtml(line.slice(i, j))}</span>`;
      i = j;
      continue;
    }

    // Numbers & dimensions
    if (/[0-9]/.test(ch)) {
      const rest = line.slice(i);
      const dimMatch = rest.match(/^\d+x\d+(?![0-9a-zA-Z_])/i);
      if (dimMatch) {
        out += `<span class="prism-tok-number">${escapeHtml(dimMatch[0])}</span>`;
        i += dimMatch[0].length;
        continue;
      }
      const numMatch = rest.match(/^\d+(?:\.\d+)?/);
      if (numMatch) {
        const num = numMatch[0];
        const unitRest = line.slice(i + num.length);
        const unitMatch = unitRest.match(/^(ms|deg|px|fps|bpm|s|%)(?![a-zA-Z_])/);
        if (unitMatch) {
          out += `<span class="prism-tok-number">${escapeHtml(num)}</span><span class="prism-tok-unit">${escapeHtml(unitMatch[0])}</span>`;
          i += num.length + unitMatch[0].length;
        } else {
          out += `<span class="prism-tok-number">${escapeHtml(num)}</span>`;
          i += num.length;
        }
        continue;
      }
    }

    // Identifiers
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      const after = line.slice(j).trimStart();
      if (STRUCTURAL_KEYWORDS.has(word) || ANIM_KEYWORDS.has(word)) {
        out += `<span class="prism-tok-keyword">${escapeHtml(word)}</span>`;
      } else if (LAYER_KEYWORDS.has(word)) {
        out += `<span class="prism-tok-layer">${escapeHtml(word)}</span>`;
      } else if (BUILTIN_FNS.has(word)) {
        out += `<span class="prism-tok-fn">${escapeHtml(word)}</span>`;
      } else if (after.startsWith(':')) {
        out += `<span class="prism-tok-prop">${escapeHtml(word)}</span>`;
      } else {
        out += escapeHtml(word);
      }
      i = j;
      continue;
    }

    // Punctuation & arrows
    if (ch === '-' && line[i + 1] === '>') {
      out += `<span class="prism-tok-punct">-&gt;</span>`;
      i += 2;
      continue;
    }
    if (ch === '.' && line[i + 1] === '.') {
      out += `<span class="prism-tok-punct">..</span>`;
      i += 2;
      continue;
    }

    out += escapeHtml(ch);
    i++;
  }

  return out;
}
