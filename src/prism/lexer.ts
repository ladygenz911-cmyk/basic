import type { Diagnostic, Token } from './types';

export interface LexResult {
  tokens: Token[];
  diagnostics: Diagnostic[];
}

const KNOWN_UNITS = new Set(['s', 'ms', 'deg', 'px', '%']);

export function tokenize(source: string): LexResult {
  const tokens: Token[] = [];
  const diagnostics: Diagnostic[] = [];
  let i = 0;
  let line = 1;
  let column = 1;

  const advance = (count = 1) => {
    for (let k = 0; k < count; k++) {
      const ch = source[i++];
      if (ch === '\n') {
        line++;
        column = 1;
      } else {
        column++;
      }
    }
  };

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    // Spaces and tabs
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      advance();
      continue;
    }

    // Newline
    if (ch === '\n') {
      tokens.push({ type: 'newline', value: '\n', raw: '\n', line, column });
      advance();
      continue;
    }

    // Comments: // ...
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') advance();
      continue;
    }

    // Color literal (#abc, #aabbcc, #aabbccdd) OR line comment (# ...)
    if (ch === '#') {
      const rest = source.slice(i + 1);
      const hexMatch = rest.match(/^([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_])/);
      if (hexMatch) {
        const startLine = line;
        const startCol = column;
        const raw = '#' + hexMatch[1];
        advance(raw.length);
        tokens.push({ type: 'color', value: raw.toLowerCase(), raw, line: startLine, column: startCol });
        continue;
      }
      // Otherwise treat as comment
      while (i < source.length && source[i] !== '\n') advance();
      continue;
    }

    // Strings ("..." or '...')
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const startLine = line;
      const startCol = column;
      advance();
      let str = '';
      let closed = false;
      while (i < source.length) {
        const c = source[i];
        if (c === '\\' && i + 1 < source.length) {
          const esc = source[i + 1];
          if (esc === 'n') str += '\n';
          else if (esc === 't') str += '\t';
          else str += esc;
          advance(2);
          continue;
        }
        if (c === quote) {
          advance();
          closed = true;
          break;
        }
        str += c;
        advance();
      }
      if (!closed) {
        diagnostics.push({
          severity: 'error',
          message: 'Unterminated string literal.',
          line: startLine,
          column: startCol,
          hint: `Add a closing ${quote} quote.`,
        });
      }
      tokens.push({ type: 'string', value: str, raw: quote + str + quote, line: startLine, column: startCol });
      continue;
    }

    // Numbers with optional unit (including 1280x720 dimensions!)
    if (/[0-9]/.test(ch) || (ch === '.' && next && /[0-9]/.test(next))) {
      const startLine = line;
      const startCol = column;
      const rest = source.slice(i);

      // Dimension shorthand: e.g. 1280x720
      const dimMatch = rest.match(/^(\d+)x(\d+)(?![0-9a-zA-Z_])/i);
      if (dimMatch) {
        const raw = dimMatch[0];
        advance(raw.length);
        tokens.push({ type: 'number', value: raw, raw, unit: 'dim', line: startLine, column: startCol });
        continue;
      }

      const numMatch = rest.match(/^(\d+(?:\.\d+)?|\.\d+)/);
      if (numMatch) {
        const numStr = numMatch[1];
        advance(numStr.length);
        let unit: string | undefined;
        let raw = numStr;
        const unitRest = source.slice(i);
        const unitMatch = unitRest.match(/^(ms|deg|px|s|%)(?![a-zA-Z_])/);
        if (unitMatch && KNOWN_UNITS.has(unitMatch[1])) {
          unit = unitMatch[1];
          raw += unit;
          advance(unit.length);
        }
        tokens.push({ type: 'number', value: numStr, raw, unit, line: startLine, column: startCol });
        continue;
      }
    }

    // Two-character tokens
    const two = ch + (next ?? '');
    if (two === '->') {
      tokens.push({ type: 'arrow', value: '->', raw: '->', line, column });
      advance(2);
      continue;
    }
    if (two === '..') {
      tokens.push({ type: 'dotdot', value: '..', raw: '..', line, column });
      advance(2);
      continue;
    }
    if (two === '==' || two === '!=' || two === '<=' || two === '>=' || two === '&&' || two === '||') {
      tokens.push({ type: 'op', value: two, raw: two, line, column });
      advance(2);
      continue;
    }

    // Single-character punctuation
    if ('{}()[],:;?@'.includes(ch)) {
      tokens.push({ type: 'punct', value: ch, raw: ch, line, column });
      advance();
      continue;
    }

    // Operators
    if ('+-*/%^<>!='.includes(ch)) {
      tokens.push({ type: 'op', value: ch, raw: ch, line, column });
      advance();
      continue;
    }

    // Identifiers (letters, underscores)
    if (/[a-zA-Z_]/.test(ch)) {
      const startLine = line;
      const startCol = column;
      let ident = '';
      while (i < source.length && /[a-zA-Z0-9_]/.test(source[i])) {
        ident += source[i];
        advance();
      }
      tokens.push({ type: 'ident', value: ident, raw: ident, line: startLine, column: startCol });
      continue;
    }

    // Unexpected character
    diagnostics.push({
      severity: 'error',
      message: `Unexpected character '${ch}'.`,
      line,
      column,
      hint: 'Remove this character or wrap it in quotes if it belongs in text.',
    });
    advance();
  }

  tokens.push({ type: 'eof', value: '', raw: '', line, column });
  return { tokens, diagnostics };
}
