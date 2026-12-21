import { tokenize } from './lexer';
import type {
  AnimDirective,
  BackgroundStmt,
  CallStmt,
  CameraStmt,
  DefStmt,
  Diagnostic,
  EffectStmt,
  Expr,
  FadeSpec,
  ForStmt,
  GroupStmt,
  HeaderStmt,
  IfStmt,
  LayerStmt,
  LetStmt,
  MediaMode,
  PrismProgram,
  RepeatStmt,
  SceneInfo,
  SceneStmt,
  Statement,
  Token,
  TransitionType,
} from './types';

export const LAYER_KEYWORDS = new Set([
  'circle',
  'ellipse',
  'rect',
  'rounded',
  'square',
  'polygon',
  'star',
  'ring',
  'arc',
  'line',
  'wave',
  'path',
  'bezier',
  'grid',
  'dots',
  'burst',
  'text',
  'sky',
  'sun',
  'moon',
  'stars',
  'clouds',
  'aurora',
  'mountains',
  'water',
  'pineRow',
  'pinerow',
  'cityline',
  'particles',
  'rays',
  'chart',
  'barChart',
  'barchart',
  'ringChart',
  'ringchart',
  'lineChart',
  'linechart',
  'lantern',
  'badge',
  'crosshair',
  // Prism v2 Anime & Action VFX layers
  'fighter',
  'aura',
  'lightning',
  'shockwave',
  'energyOrb',
  'energyorb',
  'orb',
  'beam',
  'slash',
  'speedlines',
  'explosion',
  'debris',
  'crack',
  'domain',
  'callout',
  'lensFlare',
  'lensflare',
  // Prism v3 Sakuga / AMV / 3D Cinema layers
  'closeup',
  'animeFace',
  'animeface',
  'face',
  'splitFace',
  'splitface',
  'versus',
  'city3d',
  'skyline3d',
  'cube3d',
  'prisonCube',
  'prisoncube',
  'dharmaWheel',
  'dharmawheel',
  'wheel',
  'shrine',
  'malevolentShrine',
  'malevolentshrine',
  'vortex',
  'hollowPurple',
  'hollowpurple',
  'smoke',
  'smokeCloud',
  'smokecloud',
  'inkSplatter',
  'inksplatter',
  'splatter',
  'crosshatch',
  'hatch',
  'cleaveGrid',
  'cleavegrid',
  'mangaSlash',
  'mangaslash',
  'caption',
  'subtitle',
  // Prism v4 Photorealistic Media & Cinema layers
  'photo',
  'shot',
  'portrait',
  'clip',
  'videoShot',
  'videoshot',
]);

export const ANIM_KEYWORDS = new Set([
  'fade',
  'move',
  'moveX',
  'moveY',
  'scale',
  'spin',
  'rotate',
  'pulse',
  'bob',
  'orbit',
  'typewriter',
]);

export const VALID_TRANSITIONS = new Set<TransitionType>([
  'fade',
  'slideLeft',
  'slideRight',
  'slideUp',
  'zoom',
  'wipe',
  'flash',
  'glitch',
  'slash',
  'cut',
  'none',
]);

class Parser {
  private tokens: Token[];
  private pos = 0;
  public diagnostics: Diagnostic[];

  constructor(tokens: Token[], diagnostics: Diagnostic[]) {
    this.tokens = tokens;
    this.diagnostics = diagnostics;
  }

  private peek(offset = 0): Token {
    const idx = this.pos + offset;
    if (idx < 0) return this.tokens[0];
    if (idx >= this.tokens.length) return this.tokens[this.tokens.length - 1];
    return this.tokens[idx];
  }

  private advance(): Token {
    const t = this.peek();
    if (t.type !== 'eof') this.pos++;
    return t;
  }

  private match(type: Token['type'], value?: string): Token | null {
    const t = this.peek();
    if (t.type === type && (value === undefined || t.value === value)) {
      return this.advance();
    }
    return null;
  }

  private check(type: Token['type'], value?: string): boolean {
    const t = this.peek();
    return t.type === type && (value === undefined || t.value === value);
  }

  private skipNewlinesAndCommas(): void {
    while (this.check('newline') || this.check('punct', ',') || this.check('punct', ';')) {
      this.advance();
    }
  }

  private skipNewlines(): void {
    while (this.check('newline')) this.advance();
  }

  private isLineEnd(): boolean {
    const t = this.peek();
    return t.type === 'newline' || t.type === 'eof' || (t.type === 'punct' && (t.value === '}' || t.value === ';'));
  }

  private error(token: Token, message: string, hint?: string): void {
    this.diagnostics.push({
      severity: 'error',
      message,
      line: token.line,
      column: token.column,
      hint,
    });
  }

  private syncToNextStatement(): void {
    while (!this.isLineEnd() && !this.check('eof')) {
      this.advance();
    }
    if (this.check('newline') || this.check('punct', ';')) this.advance();
  }

  private parseDurationNumber(tok: Token): number {
    const v = parseFloat(tok.value);
    if (tok.unit === 'ms') return v / 1000;
    return v;
  }

  public parseProgram(): Statement[] {
    const stmts: Statement[] = [];
    this.skipNewlinesAndCommas();
    while (!this.check('eof')) {
      const stmt = this.parseStatement();
      if (stmt) stmts.push(stmt);
      this.skipNewlinesAndCommas();
    }
    return stmts;
  }

  private parseBlock(): Statement[] {
    const stmts: Statement[] = [];
    if (!this.match('punct', '{')) {
      this.error(this.peek(), "Expected '{' to start block.", 'Wrap statements inside { ... }.');
      return stmts;
    }
    this.skipNewlinesAndCommas();
    while (!this.check('eof') && !this.check('punct', '}')) {
      const stmt = this.parseStatement();
      if (stmt) stmts.push(stmt);
      this.skipNewlinesAndCommas();
    }
    if (!this.match('punct', '}')) {
      this.error(this.peek(), "Unclosed block: expected '}'.", "Add a closing '}' brace.");
    }
    return stmts;
  }

  private parseStatement(): Statement | null {
    const tok = this.peek();

    if (tok.type === 'punct' && tok.value === '}') {
      return null;
    }

    if (tok.type !== 'ident') {
      this.error(tok, `Unexpected token '${tok.raw}'.`, 'Start a line with a layer, scene, let, def, repeat, for, if, or effect keyword.');
      this.syncToNextStatement();
      return null;
    }

    const kw = tok.value;

    if (kw === 'image' || kw === 'video') return this.parseHeader(kw);
    if (kw === 'let' || kw === 'const') return this.parseLet();
    if (kw === 'background' || kw === 'bg') return this.parseBackground();
    if (kw === 'camera') return this.parseCamera();
    if (kw === 'def' || kw === 'fn') return this.parseDef();
    if (kw === 'repeat') return this.parseRepeat();
    if (kw === 'for') return this.parseFor();
    if (kw === 'if') return this.parseIf();
    if (kw === 'scene') return this.parseScene();
    if (kw === 'effect') return this.parseEffect();
    if (kw === 'group') return this.parseGroup();

    if (LAYER_KEYWORDS.has(kw)) {
      return this.parseLayer();
    }

    // Component call: MyComponent(arg1, arg2)
    if (this.peek(1).type === 'punct' && this.peek(1).value === '(') {
      return this.parseCallStmt();
    }

    this.error(
      tok,
      `Unknown keyword '${kw}'.`,
      'Use a valid layer (circle, rect, text, sky, mountains, particles, ...), scene, let, def, repeat, for, if, camera, or effect.'
    );
    this.syncToNextStatement();
    return null;
  }

  private parseHeader(mode: MediaMode): HeaderStmt {
    const tok = this.advance();
    const stmt: HeaderStmt = {
      kind: 'header',
      mode,
      line: tok.line,
      col: tok.column,
    };

    while (!this.isLineEnd()) {
      const p = this.peek();
      if (p.type === 'string' && stmt.title === undefined) {
        stmt.title = this.advance().value;
      } else if (p.type === 'number' && p.unit === 'dim') {
        const [wStr, hStr] = this.advance().value.split(/x/i);
        stmt.width = parseInt(wStr, 10);
        stmt.height = parseInt(hStr, 10);
      } else if (p.type === 'number' && (p.unit === 's' || p.unit === 'ms')) {
        stmt.duration = Math.max(0.2, this.parseDurationNumber(this.advance()));
      } else if (p.type === 'number' && this.peek(1).type === 'ident' && this.peek(1).value === 'fps') {
        stmt.fps = Math.max(1, Math.min(60, parseInt(this.advance().value, 10)));
        this.advance(); // consume 'fps'
      } else if (p.type === 'number' && this.peek(1).type === 'ident' && this.peek(1).value === 'bpm') {
        stmt.bpm = Math.max(30, Math.min(300, parseFloat(this.advance().value)));
        this.advance(); // consume 'bpm'
      } else if (p.type === 'ident' && p.value === 'loop') {
        stmt.loop = true;
        this.advance();
      } else if (p.type === 'ident' && p.value === 'noloop') {
        stmt.loop = false;
        this.advance();
      } else if (p.type === 'ident' && (p.value === 'size' || p.value === 'duration' || p.value === 'fps' || p.value === 'bpm')) {
        const key = this.advance().value;
        this.match('punct', ':');
        this.match('op', '=');
        const val = this.peek();
        if (key === 'size' && val.unit === 'dim') {
          const [wStr, hStr] = this.advance().value.split(/x/i);
          stmt.width = parseInt(wStr, 10);
          stmt.height = parseInt(hStr, 10);
        } else if (key === 'duration' && val.type === 'number') {
          stmt.duration = Math.max(0.2, this.parseDurationNumber(this.advance()));
        } else if (key === 'fps' && val.type === 'number') {
          stmt.fps = Math.max(1, Math.min(60, parseInt(this.advance().value, 10)));
        } else if (key === 'bpm' && val.type === 'number') {
          stmt.bpm = Math.max(30, Math.min(300, parseFloat(this.advance().value)));
        }
      } else {
        this.advance();
      }
    }

    return stmt;
  }

  private parseLet(): LetStmt {
    const kw = this.advance();
    const nameTok = this.peek();
    if (nameTok.type !== 'ident') {
      this.error(nameTok, 'Expected variable name after let.', 'Example: let gold = #ffd166');
      this.syncToNextStatement();
      return {
        kind: 'let',
        name: '_invalid',
        value: { kind: 'number', value: 0, line: kw.line, col: kw.column },
        line: kw.line,
        col: kw.column,
      };
    }
    this.advance();
    if (!this.match('op', '=')) {
      this.match('punct', ':');
    }
    const value = this.parseExpr();
    return { kind: 'let', name: nameTok.value, value, line: kw.line, col: kw.column };
  }

  private parseBackground(): BackgroundStmt {
    const kw = this.advance();
    this.match('punct', ':');
    const value = this.parseExpr();
    return { kind: 'background', value, line: kw.line, col: kw.column };
  }

  private parseCamera(): CameraStmt {
    const kw = this.advance();
    const props: Record<string, Expr> = {};
    const anims: AnimDirective[] = [];
    this.parsePropsAndAnims(props, anims);
    return { kind: 'camera', props, anims, line: kw.line, col: kw.column };
  }

  private parseDef(): DefStmt {
    const kw = this.advance();
    const nameTok = this.peek();
    if (nameTok.type !== 'ident') {
      this.error(nameTok, 'Expected component name after def.', 'Example: def Card(x, y, w) { ... }');
      this.syncToNextStatement();
      return { kind: 'def', name: '_invalid', params: [], body: [], line: kw.line, col: kw.column };
    }
    this.advance();
    const params: string[] = [];
    if (this.match('punct', '(')) {
      while (!this.check('eof') && !this.check('punct', ')')) {
        const p = this.peek();
        if (p.type === 'ident') {
          params.push(this.advance().value);
        } else {
          this.advance();
        }
        this.match('punct', ',');
      }
      this.match('punct', ')');
    }
    this.skipNewlines();
    const body = this.parseBlock();
    return { kind: 'def', name: nameTok.value, params, body, line: kw.line, col: kw.column };
  }

  private parseRepeat(): RepeatStmt {
    const kw = this.advance();
    const count = this.parseExpr();
    let asVar: string | undefined;
    if (this.match('ident', 'as')) {
      if (this.peek().type === 'ident') {
        asVar = this.advance().value;
      } else {
        this.error(this.peek(), "Expected loop variable name after 'as'.", 'Example: repeat 10 as i { ... }');
      }
    }
    this.skipNewlines();
    const body = this.parseBlock();
    return { kind: 'repeat', count, asVar, body, line: kw.line, col: kw.column };
  }

  private parseFor(): ForStmt {
    const kw = this.advance();
    const varTok = this.peek();
    const varName = varTok.type === 'ident' ? this.advance().value : 'i';
    this.match('ident', 'in');
    const startExpr = this.parseExpr();
    let start: Expr = startExpr;
    let end: Expr = startExpr;
    if (startExpr.kind === 'range') {
      start = startExpr.start;
      end = startExpr.end;
    } else if (this.match('dotdot')) {
      end = this.parseExpr();
    }
    let step: Expr | undefined;
    if (this.match('ident', 'step')) {
      step = this.parseExpr();
    }
    this.skipNewlines();
    const body = this.parseBlock();
    return { kind: 'for', varName, start, end, step, body, line: kw.line, col: kw.column };
  }

  private parseIf(): IfStmt {
    const kw = this.advance();
    const cond = this.parseExpr();
    this.skipNewlines();
    const thenBody = this.parseBlock();
    let elseBody: Statement[] | undefined;
    this.skipNewlines();
    if (this.match('ident', 'else')) {
      this.skipNewlines();
      if (this.check('ident', 'if')) {
        elseBody = [this.parseIf()];
      } else {
        elseBody = this.parseBlock();
      }
    }
    return { kind: 'if', cond, thenBody, elseBody, line: kw.line, col: kw.column };
  }

  private parseScene(): SceneStmt {
    const kw = this.advance();
    let name = 'Scene';
    if (this.peek().type === 'string') {
      name = this.advance().value;
    } else if (this.peek().type === 'ident') {
      name = this.advance().value;
    }

    let start = 0;
    let end = 4;
    let transition: TransitionType = 'fade';
    let transitionDuration = 0.5;

    while (!this.check('punct', '{') && !this.isLineEnd()) {
      const p = this.peek();
      if (p.type === 'number') {
        const sVal = this.parseDurationNumber(this.advance());
        if (this.match('dotdot') || this.match('arrow')) {
          const eTok = this.peek();
          if (eTok.type === 'number') {
            start = sVal;
            end = this.parseDurationNumber(this.advance());
          }
        }
      } else if (p.type === 'ident' && p.value === 'transition') {
        this.advance();
        const tTok = this.peek();
        if (tTok.type === 'ident') {
          const tName = this.advance().value as TransitionType;
          transition = VALID_TRANSITIONS.has(tName) ? tName : 'fade';
        }
        if (this.peek().type === 'number') {
          transitionDuration = Math.max(0, this.parseDurationNumber(this.advance()));
        }
      } else {
        this.advance();
      }
    }

    this.skipNewlines();
    const body = this.parseBlock();
    return {
      kind: 'scene',
      name,
      start,
      end: Math.max(start + 0.1, end),
      transition,
      transitionDuration,
      body,
      line: kw.line,
      col: kw.column,
    };
  }

  private parseEffect(): EffectStmt {
    const kw = this.advance();
    const typeTok = this.peek();
    const effectType = typeTok.type === 'ident' ? this.advance().value : 'vignette';
    const props: Record<string, Expr> = {};
    const dummyAnims: AnimDirective[] = [];
    this.parsePropsAndAnims(props, dummyAnims);
    return { kind: 'effect', effectType, props, line: kw.line, col: kw.column };
  }

  private parseGroup(): GroupStmt {
    const kw = this.advance();
    const props: Record<string, Expr> = {};
    const anims: AnimDirective[] = [];

    // Inline properties before '{'
    while (!this.check('punct', '{') && !this.isLineEnd()) {
      this.parseSinglePropOrAnim(props, anims, true);
    }

    this.skipNewlines();
    const body = this.check('punct', '{') ? this.parseBlock() : [];
    return { kind: 'group', props, anims, body, line: kw.line, col: kw.column };
  }

  private parseLayer(): LayerStmt {
    const kw = this.advance();
    const layerType = kw.value;
    let primaryArg: Expr | undefined;
    const props: Record<string, Expr> = {};
    const anims: AnimDirective[] = [];

    // Optional primary argument (e.g. text "Hello", callout "BOOM", fighter "Gojo", particles rain, domain shrine)
    if (!this.isLineEnd() && !this.check('punct', '{')) {
      const p = this.peek();
      if (
        (
          layerType === 'text' ||
          layerType === 'callout' ||
          layerType === 'fighter' ||
          layerType === 'caption' ||
          layerType === 'subtitle' ||
          layerType === 'closeup' ||
          layerType === 'animeFace' ||
          layerType === 'face' ||
          layerType === 'photo' ||
          layerType === 'shot' ||
          layerType === 'portrait' ||
          layerType === 'clip' ||
          layerType === 'videoShot' ||
          layerType === 'videoshot'
        ) &&
        p.type === 'string'
      ) {
        primaryArg = this.parsePrimary();
      } else if (
        (layerType === 'particles' || layerType === 'domain' || layerType === 'closeup' || layerType === 'animeFace' || layerType === 'face' || layerType === 'city3d') &&
        p.type === 'ident' &&
        p.value !== 'at' &&
        this.peek(1).value !== ':'
      ) {
        primaryArg = { kind: 'string', value: this.advance().value, line: p.line, col: p.column };
      }
    }

    this.parsePropsAndAnims(props, anims);

    return {
      kind: 'layer',
      layerType,
      primaryArg,
      props,
      anims,
      line: kw.line,
      col: kw.column,
    };
  }

  private parseCallStmt(): CallStmt {
    const nameTok = this.advance();
    const args: Expr[] = [];
    this.match('punct', '(');
    while (!this.check('eof') && !this.check('punct', ')')) {
      args.push(this.parseExpr());
      this.match('punct', ',');
    }
    this.match('punct', ')');
    return { kind: 'call', name: nameTok.value, args, line: nameTok.line, col: nameTok.column };
  }

  private parsePropsAndAnims(props: Record<string, Expr>, anims: AnimDirective[]): void {
    // First, parse inline props until newline or '{'
    while (!this.isLineEnd() && !this.check('punct', '{')) {
      const prevPos = this.pos;
      this.parseSinglePropOrAnim(props, anims, true);
      if (this.pos === prevPos) this.advance();
    }

    // Optional trailing block { ... }
    if (this.check('punct', '{')) {
      this.advance();
      this.skipNewlinesAndCommas();
      while (!this.check('eof') && !this.check('punct', '}')) {
        const prevPos = this.pos;
        this.parseSinglePropOrAnim(props, anims, false);
        if (this.pos === prevPos) this.advance();
        this.skipNewlinesAndCommas();
      }
      if (!this.match('punct', '}')) {
        this.error(this.peek(), "Unclosed property block: expected '}'.");
      }
    }
  }

  private parseSinglePropOrAnim(
    props: Record<string, Expr>,
    anims: AnimDirective[],
    inline: boolean
  ): void {
    const tok = this.peek();
    if (tok.type !== 'ident') {
      if (inline) {
        this.advance();
      } else {
        this.error(tok, `Expected property name, got '${tok.raw}'.`);
        this.advance();
      }
      return;
    }

    // Named property `at: <value>` (e.g., `effect impactFlash at: 0.9s`, `effect invert at: 0.75s`)
    if (tok.value === 'at' && this.peek(1).type === 'punct' && this.peek(1).value === ':') {
      this.advance(); // 'at'
      this.advance(); // ':'
      if (this.check('ident', 'center')) {
        const c = this.advance();
        props.x = { kind: 'number', value: 50, unit: '%', line: c.line, col: c.column };
        props.y = { kind: 'number', value: 50, unit: '%', line: c.line, col: c.column };
      } else if (this.check('punct', '(')) {
        const tuple = this.parsePrimary();
        if (tuple.kind === 'tuple' && tuple.items.length >= 2) {
          props.x = tuple.items[0];
          props.y = tuple.items[1];
        } else {
          props.at = tuple;
        }
      } else {
        props.at = this.parseExpr();
      }
      this.match('punct', ',');
      return;
    }

    // Position shorthand: `at (x, y)` or `at center`
    if (tok.value === 'at') {
      this.advance();
      if (this.check('ident', 'center')) {
        const c = this.advance();
        props.x = { kind: 'number', value: 50, unit: '%', line: c.line, col: c.column };
        props.y = { kind: 'number', value: 50, unit: '%', line: c.line, col: c.column };
      } else if (this.check('punct', '(')) {
        const tuple = this.parsePrimary();
        if (tuple.kind === 'tuple' && tuple.items.length >= 2) {
          props.x = tuple.items[0];
          props.y = tuple.items[1];
        } else {
          props.at = tuple;
        }
      } else {
        const xExpr = this.parseExpr();
        props.x = xExpr;
        if (!this.isLineEnd() && !this.check('punct', '{') && !this.check('punct', ',')) {
          const next = this.peek();
          if (next.type === 'number' || next.type === 'punct') {
            props.y = this.parseExpr();
          }
        }
      }
      this.match('punct', ',');
      return;
    }

    // Animation shorthand: fade, move, moveX, moveY, scale, spin, rotate, pulse, bob, orbit, typewriter
    if (ANIM_KEYWORDS.has(tok.value)) {
      const next = this.peek(1);
      const isSimpleProp =
        tok.value === 'scale' &&
        next.type === 'punct' &&
        next.value === ':' &&
        !(this.hasArrowAhead());

      if (!isSimpleProp) {
        if (tok.value === 'rotate' && next.type === 'punct' && next.value === ':' && !this.hasArrowAhead()) {
          // Treat static `rotate: 45` as a normal property
        } else {
          const anim = this.parseAnimDirective(inline);
          if (anim) anims.push(anim);
          this.match('punct', ',');
          return;
        }
      }
    }

    // Key-value property: key: value  OR  key = value  OR  key value
    const key = this.advance().value;
    if (this.match('punct', ':') || this.match('op', '=')) {
      const val = this.parseExpr();
      props[key] = val;
    } else if (inline) {
      // Allow inline shorthand like `color #fff` only if followed by a clear value token
      const n = this.peek();
      if (n.type === 'number' || n.type === 'string' || n.type === 'color' || n.type === 'punct' && n.value === '(') {
        props[key] = this.parseExpr();
      } else if (n.type === 'ident' && (n.value === 'true' || n.value === 'false')) {
        props[key] = this.parseExpr();
      } else {
        props[key] = { kind: 'bool', value: true, line: tok.line, col: tok.column };
      }
    } else {
      const val = this.parseExpr();
      props[key] = val;
    }
    this.match('punct', ',');
  }

  private hasArrowAhead(): boolean {
    let j = this.pos;
    while (j < this.tokens.length) {
      const t = this.tokens[j];
      if (t.type === 'arrow') return true;
      if (t.type === 'newline' || t.type === 'eof' || t.value === '}' || t.value === ',') return false;
      j++;
    }
    return false;
  }

  private parseAnimDirective(inline: boolean): AnimDirective | null {
    const kw = this.advance();
    const kind = kw.value as AnimDirective['kind'];
    this.match('punct', ':');

    const directive: AnimDirective = {
      kind,
      props: {},
      line: kw.line,
      col: kw.column,
    };

    if (kind === 'fade') {
      const fade: FadeSpec = {};
      while (!this.isLineEnd() && !this.check('punct', '{') && !this.check('punct', '}')) {
        if (this.match('ident', 'in')) {
          const r = this.parseExpr();
          if (r.kind === 'range') {
            fade.inStart = r.start;
            fade.inEnd = r.end;
          } else {
            fade.inStart = { kind: 'number', value: 0, line: r.line, col: r.col };
            fade.inEnd = r;
          }
        } else if (this.match('ident', 'out')) {
          const r = this.parseExpr();
          if (r.kind === 'range') {
            fade.outStart = r.start;
            fade.outEnd = r.end;
          } else {
            fade.outStart = r;
          }
        } else if (this.match('ident', 'ease')) {
          if (this.peek().type === 'ident') fade.ease = this.advance().value;
        } else {
          break;
        }
        if (inline && this.peek().type === 'punct' && this.peek().value === ',') break;
      }
      directive.fade = fade;
      return directive;
    }

    if (kind === 'pulse' || kind === 'bob' || kind === 'typewriter') {
      const val = this.parseExpr();
      directive.props.value = val;
      if (this.match('ident', 'every')) {
        directive.props.every = this.parseExpr();
      }
      if (this.match('ident', 'ease') && this.peek().type === 'ident') {
        directive.ease = this.advance().value;
      }
      return directive;
    }

    if (kind === 'orbit') {
      if (this.check('punct', '(') || this.check('ident', 'center')) {
        if (this.match('ident', 'center')) {
          directive.props.cx = { kind: 'number', value: 50, unit: '%', line: kw.line, col: kw.column };
          directive.props.cy = { kind: 'number', value: 50, unit: '%', line: kw.line, col: kw.column };
        } else {
          directive.props.center = this.parsePrimary();
        }
      }
      while (!this.isLineEnd() && !this.check('punct', '{') && !this.check('punct', '}') && !this.check('punct', ',')) {
        const nextVal = this.peek().value;
        if (this.peek().type === 'ident' && ['r', 'radius', 'speed', 'offset'].includes(nextVal)) {
          const propKey = nextVal === 'r' ? 'radius' : nextVal;
          if (Object.prototype.hasOwnProperty.call(directive.props, propKey)) break;
          this.advance();
          this.match('punct', ':');
          directive.props[propKey] = this.parseExpr();
        } else {
          break;
        }
      }
      return directive;
    }

    // move, moveX, moveY, scale, spin, rotate
    const expr = this.parseExpr();
    directive.props.value = expr;
    if (this.match('ident', 'over')) {
      directive.props.over = this.parseExpr();
    }
    if (this.match('ident', 'ease') && this.peek().type === 'ident') {
      directive.ease = this.advance().value;
    }
    return directive;
  }

  private parseExpr(): Expr {
    return this.parseTween();
  }

  private parseTween(): Expr {
    const start = this.parseAlpha();
    if (this.match('arrow')) {
      const end = this.parseAlpha();
      let over: Expr | undefined;
      let ease: string | undefined;
      if (this.match('ident', 'over')) {
        over = this.parseRange();
      }
      if (this.match('ident', 'ease') && this.peek().type === 'ident') {
        ease = this.advance().value;
      }
      return { kind: 'tween', from: start, to: end, over, ease, line: start.line, col: start.col };
    }
    return start;
  }

  private parseAlpha(): Expr {
    const base = this.parseRange();
    if (this.match('punct', '@')) {
      const alpha = this.parseTernary();
      return { kind: 'alpha', color: base, alpha, line: base.line, col: base.col };
    }
    return base;
  }

  private parseRange(): Expr {
    const start = this.parseTernary();
    if (this.match('dotdot')) {
      const end = this.parseTernary();
      return { kind: 'range', start, end, line: start.line, col: start.col };
    }
    return start;
  }

  private parseTernary(): Expr {
    const cond = this.parseOr();
    if (this.match('punct', '?')) {
      const whenTrue = this.parseOr();
      this.match('punct', ':');
      const whenFalse = this.parseTernary();
      return { kind: 'ternary', cond, whenTrue, whenFalse, line: cond.line, col: cond.col };
    }
    return cond;
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.match('op', '||') || this.match('ident', 'or')) {
      const right = this.parseAnd();
      left = { kind: 'binary', op: '||', left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseCompare();
    while (this.match('op', '&&') || this.match('ident', 'and')) {
      const right = this.parseCompare();
      left = { kind: 'binary', op: '&&', left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parseCompare(): Expr {
    let left = this.parseAdd();
    while (
      this.check('op', '==') ||
      this.check('op', '!=') ||
      this.check('op', '<') ||
      this.check('op', '<=') ||
      this.check('op', '>') ||
      this.check('op', '>=')
    ) {
      const op = this.advance().value;
      const right = this.parseAdd();
      left = { kind: 'binary', op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parseAdd(): Expr {
    let left = this.parseMul();
    while (this.check('op', '+') || this.check('op', '-')) {
      const op = this.advance().value;
      const right = this.parseMul();
      left = { kind: 'binary', op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parseMul(): Expr {
    let left = this.parsePow();
    while (this.check('op', '*') || this.check('op', '/') || this.check('op', '%')) {
      const op = this.advance().value;
      const right = this.parsePow();
      left = { kind: 'binary', op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parsePow(): Expr {
    let left = this.parseUnary();
    if (this.match('op', '^')) {
      const right = this.parsePow();
      left = { kind: 'binary', op: '^', left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parseUnary(): Expr {
    if (this.check('op', '-') || this.check('op', '+') || this.check('op', '!') || this.check('ident', 'not')) {
      const tok = this.advance();
      const expr = this.parseUnary();
      return { kind: 'unary', op: tok.value === 'not' ? '!' : tok.value, expr, line: tok.line, col: tok.column };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (this.match('punct', '[')) {
      const idx = this.parseExpr();
      this.match('punct', ']');
      expr = { kind: 'index', target: expr, index: idx, line: expr.line, col: expr.col };
    }
    return expr;
  }

  private parseGradient(style: 'linear' | 'radial' | 'conic', line: number, col: number): Expr {
    this.match('punct', '(');
    let direction: string | undefined;
    let angle: Expr | undefined;
    const stops: Expr[] = [];

    // Check optional leading direction (e.g. `top -> bottom,` or `left -> right,` or `135deg,`)
    if (this.peek().type === 'ident' && ['top', 'bottom', 'left', 'right'].includes(this.peek().value) && this.peek(1).type === 'arrow') {
      const from = this.advance().value;
      this.advance(); // arrow
      const to = this.peek().type === 'ident' ? this.advance().value : 'bottom';
      direction = `${from}->${to}`;
      this.match('punct', ',');
    } else if (this.peek().type === 'number' && this.peek().unit === 'deg' && this.peek(1).value === ',') {
      angle = this.parsePrimary();
      this.match('punct', ',');
    }

    while (!this.check('eof') && !this.check('punct', ')')) {
      stops.push(this.parseAlpha());
      // Allow optional CSS-style stop position percentage (e.g. `#07111f 0%`)
      if (this.peek().type === 'number' && this.peek().unit === '%') {
        this.advance();
      }
      this.match('punct', ',');
    }
    this.match('punct', ')');

    return { kind: 'gradient', style, angle, direction, stops, line, col };
  }

  private parsePrimary(): Expr {
    const tok = this.peek();

    if (tok.type === 'number') {
      this.advance();
      const val = tok.unit === 'ms' ? parseFloat(tok.value) / 1000 : parseFloat(tok.value);
      return { kind: 'number', value: val, unit: tok.unit === 'ms' ? 's' : tok.unit, line: tok.line, col: tok.column };
    }

    if (tok.type === 'string') {
      this.advance();
      return { kind: 'string', value: tok.value, line: tok.line, col: tok.column };
    }

    if (tok.type === 'color') {
      this.advance();
      return { kind: 'color', value: tok.value, line: tok.line, col: tok.column };
    }

    if (tok.type === 'punct' && tok.value === '(') {
      this.advance();
      const first = this.parseExpr();
      if (this.match('punct', ',')) {
        const items: Expr[] = [first];
        while (!this.check('eof') && !this.check('punct', ')')) {
          items.push(this.parseExpr());
          this.match('punct', ',');
        }
        this.match('punct', ')');
        return { kind: 'tuple', items, line: tok.line, col: tok.column };
      }
      this.match('punct', ')');
      return first;
    }

    if (tok.type === 'punct' && tok.value === '[') {
      this.advance();
      const items: Expr[] = [];
      this.skipNewlines();
      while (!this.check('eof') && !this.check('punct', ']')) {
        items.push(this.parseExpr());
        this.match('punct', ',');
        this.skipNewlines();
      }
      this.match('punct', ']');
      return { kind: 'array', items, line: tok.line, col: tok.column };
    }

    if (tok.type === 'ident') {
      this.advance();
      if (tok.value === 'true') return { kind: 'bool', value: true, line: tok.line, col: tok.column };
      if (tok.value === 'false') return { kind: 'bool', value: false, line: tok.line, col: tok.column };

      // First-class gradients
      if ((tok.value === 'linear' || tok.value === 'radial' || tok.value === 'conic') && this.check('punct', '(')) {
        return this.parseGradient(tok.value, tok.line, tok.column);
      }

      // Function call
      if (this.match('punct', '(')) {
        const args: Expr[] = [];
        while (!this.check('eof') && !this.check('punct', ')')) {
          args.push(this.parseExpr());
          this.match('punct', ',');
        }
        this.match('punct', ')');
        return { kind: 'call', name: tok.value, args, line: tok.line, col: tok.column };
      }

      return { kind: 'ident', name: tok.value, line: tok.line, col: tok.column };
    }

    this.error(tok, `Expected expression, got '${tok.raw}'.`);
    if (tok.type !== 'eof' && tok.type !== 'newline') this.advance();
    return { kind: 'number', value: 0, line: tok.line, col: tok.column };
  }
}

function collectProgramMeta(statements: Statement[]): {
  mode: MediaMode;
  title: string;
  width: number;
  height: number;
  duration: number;
  fps: number;
  bpm: number;
  loop: boolean;
  scenes: SceneInfo[];
  layerCount: number;
  variableNames: string[];
  componentNames: string[];
} {
  let mode: MediaMode = 'image';
  let title = 'Untitled Prism';
  let width = 1280;
  let height = 720;
  let duration = 6;
  let fps = 30;
  let bpm = 120;
  let loop = true;
  let explicitMode = false;
  let hasTime = false;

  const scenes: SceneInfo[] = [];
  const variableNames: string[] = [];
  const componentNames: string[] = [];
  let layerCount = 0;

  const walk = (list: Statement[]) => {
    for (const stmt of list) {
      switch (stmt.kind) {
        case 'header':
          mode = stmt.mode;
          explicitMode = true;
          if (stmt.title) title = stmt.title;
          if (stmt.width) width = Math.max(64, Math.min(3840, stmt.width));
          if (stmt.height) height = Math.max(64, Math.min(2160, stmt.height));
          if (stmt.duration !== undefined) {
            duration = stmt.duration;
            hasTime = true;
          }
          if (stmt.fps !== undefined) fps = stmt.fps;
          if (stmt.bpm !== undefined) bpm = stmt.bpm;
          if (stmt.loop !== undefined) loop = stmt.loop;
          break;
        case 'let':
          if (!variableNames.includes(stmt.name)) variableNames.push(stmt.name);
          break;
        case 'def':
          if (!componentNames.includes(stmt.name)) componentNames.push(stmt.name);
          walk(stmt.body);
          break;
        case 'scene':
          hasTime = true;
          scenes.push({
            name: stmt.name,
            start: stmt.start,
            end: stmt.end,
            transition: stmt.transition,
            transitionDuration: stmt.transitionDuration,
          });
          walk(stmt.body);
          break;
        case 'repeat':
        case 'for':
        case 'group':
          walk(stmt.body);
          break;
        case 'if':
          walk(stmt.thenBody);
          if (stmt.elseBody) walk(stmt.elseBody);
          break;
        case 'layer':
          layerCount++;
          if (stmt.anims.length > 0) hasTime = true;
          break;
        case 'effect':
          layerCount++;
          break;
        default:
          break;
      }
    }
  };

  walk(statements);

  if (scenes.length > 0) {
    const maxEnd = Math.max(...scenes.map((s) => s.end));
    if (!explicitMode || maxEnd > duration) duration = maxEnd;
    if (!explicitMode && title === 'Untitled Prism') {
      title = scenes[0].name;
    }
  }

  if (!explicitMode && hasTime) {
    mode = 'video';
  }

  return { mode, title, width, height, duration, fps, bpm, loop, scenes, layerCount, variableNames, componentNames };
}

export function parsePrism(source: string): PrismProgram {
  const { tokens, diagnostics } = tokenize(source);
  const parser = new Parser(tokens, diagnostics);
  const statements = parser.parseProgram();
  const meta = collectProgramMeta(statements);

  return {
    ...meta,
    statements,
    diagnostics: parser.diagnostics,
  };
}
