export type MediaMode = 'image' | 'video';

export type TransitionType = 'fade' | 'slideLeft' | 'slideRight' | 'slideUp' | 'zoom' | 'wipe' | 'flash' | 'glitch' | 'slash' | 'cut' | 'none';

export interface Diagnostic {
  severity: 'error' | 'warning';
  message: string;
  line: number;
  column: number;
  hint?: string;
}

export type TokenType =
  | 'ident'
  | 'number'
  | 'string'
  | 'color'
  | 'punct'
  | 'op'
  | 'arrow'
  | 'dotdot'
  | 'newline'
  | 'eof';

export interface Token {
  type: TokenType;
  value: string;
  raw: string;
  unit?: string;
  line: number;
  column: number;
}

export type Expr =
  | { kind: 'number'; value: number; unit?: string; line: number; col: number }
  | { kind: 'string'; value: string; line: number; col: number }
  | { kind: 'bool'; value: boolean; line: number; col: number }
  | { kind: 'color'; value: string; line: number; col: number }
  | { kind: 'ident'; name: string; line: number; col: number }
  | { kind: 'tuple'; items: Expr[]; line: number; col: number }
  | { kind: 'array'; items: Expr[]; line: number; col: number }
  | { kind: 'range'; start: Expr; end: Expr; line: number; col: number }
  | { kind: 'tween'; from: Expr; to: Expr; over?: Expr; ease?: string; line: number; col: number }
  | { kind: 'alpha'; color: Expr; alpha: Expr; line: number; col: number }
  | { kind: 'gradient'; style: 'linear' | 'radial' | 'conic'; angle?: Expr; direction?: string; stops: Expr[]; line: number; col: number }
  | { kind: 'unary'; op: string; expr: Expr; line: number; col: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number; col: number }
  | { kind: 'ternary'; cond: Expr; whenTrue: Expr; whenFalse: Expr; line: number; col: number }
  | { kind: 'call'; name: string; args: Expr[]; line: number; col: number }
  | { kind: 'index'; target: Expr; index: Expr; line: number; col: number };

export interface FadeSpec {
  inStart?: Expr;
  inEnd?: Expr;
  outStart?: Expr;
  outEnd?: Expr;
  ease?: string;
}

export interface AnimDirective {
  kind: 'fade' | 'move' | 'moveX' | 'moveY' | 'scale' | 'spin' | 'pulse' | 'bob' | 'orbit' | 'typewriter' | 'rotate';
  props: Record<string, Expr>;
  fade?: FadeSpec;
  ease?: string;
  line: number;
  col: number;
}

export type Statement =
  | HeaderStmt
  | LetStmt
  | BackgroundStmt
  | CameraStmt
  | DefStmt
  | RepeatStmt
  | ForStmt
  | IfStmt
  | SceneStmt
  | EffectStmt
  | GroupStmt
  | LayerStmt
  | CallStmt;

export interface HeaderStmt {
  kind: 'header';
  mode: MediaMode;
  title?: string;
  width?: number;
  height?: number;
  duration?: number;
  fps?: number;
  bpm?: number;
  loop?: boolean;
  line: number;
  col: number;
}

export interface LetStmt {
  kind: 'let';
  name: string;
  value: Expr;
  line: number;
  col: number;
}

export interface BackgroundStmt {
  kind: 'background';
  value: Expr;
  line: number;
  col: number;
}

export interface CameraStmt {
  kind: 'camera';
  props: Record<string, Expr>;
  anims: AnimDirective[];
  line: number;
  col: number;
}

export interface DefStmt {
  kind: 'def';
  name: string;
  params: string[];
  body: Statement[];
  line: number;
  col: number;
}

export interface RepeatStmt {
  kind: 'repeat';
  count: Expr;
  asVar?: string;
  body: Statement[];
  line: number;
  col: number;
}

export interface ForStmt {
  kind: 'for';
  varName: string;
  start: Expr;
  end: Expr;
  step?: Expr;
  body: Statement[];
  line: number;
  col: number;
}

export interface IfStmt {
  kind: 'if';
  cond: Expr;
  thenBody: Statement[];
  elseBody?: Statement[];
  line: number;
  col: number;
}

export interface SceneStmt {
  kind: 'scene';
  name: string;
  start: number;
  end: number;
  transition: TransitionType;
  transitionDuration: number;
  body: Statement[];
  line: number;
  col: number;
}

export interface EffectStmt {
  kind: 'effect';
  effectType: string;
  props: Record<string, Expr>;
  line: number;
  col: number;
}

export interface GroupStmt {
  kind: 'group';
  props: Record<string, Expr>;
  anims: AnimDirective[];
  body: Statement[];
  line: number;
  col: number;
}

export interface LayerStmt {
  kind: 'layer';
  layerType: string;
  primaryArg?: Expr;
  props: Record<string, Expr>;
  anims: AnimDirective[];
  line: number;
  col: number;
}

export interface CallStmt {
  kind: 'call';
  name: string;
  args: Expr[];
  line: number;
  col: number;
}

export interface SceneInfo {
  name: string;
  start: number;
  end: number;
  transition: TransitionType;
  transitionDuration: number;
}

export interface PrismProgram {
  mode: MediaMode;
  title: string;
  width: number;
  height: number;
  duration: number;
  fps: number;
  bpm: number;
  loop: boolean;
  statements: Statement[];
  scenes: SceneInfo[];
  layerCount: number;
  variableNames: string[];
  componentNames: string[];
  diagnostics: Diagnostic[];
}

export interface GradientValue {
  __type: 'gradient';
  style: 'linear' | 'radial' | 'conic';
  angle?: number;
  direction?: string;
  stops: string[];
}

export type RuntimeValue =
  | number
  | string
  | boolean
  | null
  | GradientValue
  | RuntimeValue[];

export interface RenderContextState {
  t: number;
  progress: number;
  frame: number;
  w: number;
  h: number;
  fps: number;
  bpm: number;
  beat: number;
  beatIndex: number;
  beatPhase: number;
  beatPulse: number;
  duration: number;
  sceneT: number;
  sceneProgress: number;
  sceneDuration: number;
}

export interface PrismExample {
  id: string;
  title: string;
  subtitle: string;
  mode: MediaMode;
  width: number;
  height: number;
  duration: number;
  fps: number;
  tags: string[];
  thumbnailTime: number;
  code: string;
}

export interface CompiledLayerSummary {
  id: string;
  type: string;
  label: string;
  scene?: string;
  line: number;
}
