// Shape of all learning content. Content files live in src/content/phaseN/.

export type RunLang = 'python' | 'javascript';
export type Lang = RunLang | 'java' | 'bash' | 'sql' | 'text' | 'toml' | 'yaml' | 'dockerfile' | 'json' | 'html' | 'ini';

/** Markdown paragraph(s): headings (##), lists, `code`, **bold**, > tip, fenced code. */
export interface TextBlock {
  kind: 'text';
  md: string;
}

/** A code example. Python/JS examples get a Run button unless `run` is false (e.g. code needing a web framework). */
export interface CodeBlock {
  kind: 'code';
  lang: Lang;
  code: string;
  run?: boolean;
}

/** "What does this print?" — answered by choosing an option, then the learner can run it. */
export interface PredictBlock {
  kind: 'predict';
  lang: RunLang;
  code: string;
  /** Each option is the exact full stdout (lines joined with \n). */
  options: string[];
  answer: number;
  explain: string;
}

/** Multiple choice. Optional code snippet shown above the options. */
export interface McqBlock {
  kind: 'mcq';
  q: string;
  code?: string;
  lang?: Lang;
  options: string[];
  answer: number;
  explain: string;
}

/** Type a short answer (e.g. a git command). Compared case-sensitively after collapsing whitespace. */
export interface FillBlock {
  kind: 'fill';
  q: string;
  accept: string[];
  explain: string;
  placeholder?: string;
}

export interface ExerciseTest {
  /** Shown to the learner, e.g. "add(2, 3) returns 5". */
  name: string;
  /** Runs after the learner's code in the same namespace. Python: use assert. JS: use assert(cond, msg). */
  code: string;
}

/** Write code that must pass tests. */
export interface ExerciseBlock {
  kind: 'exercise';
  id: string;
  lang: RunLang;
  prompt: string; // markdown
  starter: string;
  solution: string;
  tests: ExerciseTest[];
  /** Progressive hints: strategy first, then closer to the code. Never the full answer. */
  hints: string[];
}

export type QuestionBlock = PredictBlock | McqBlock | FillBlock;
export type Block = TextBlock | CodeBlock | QuestionBlock | ExerciseBlock;

export interface Flashcard {
  front: string;
  back: string;
}

/** Harder test for the "I know this" button. Pass mark is 80%. */
export interface TestOut {
  questions: QuestionBlock[];
  exercise: ExerciseBlock;
}

export interface Lesson {
  id: string;
  title: string;
  minutes: number; // 5-20
  summary: string;
  blocks: Block[];
  cards: Flashcard[];
  test: TestOut;
}

export interface Milestone {
  id: string;
  title: string;
  detail: string; // markdown
}

export interface ProjectBrief {
  id: string;
  title: string;
  tagline: string;
  description: string; // markdown
  stack: string[];
  skills: string[];
  milestones: Milestone[];
  acceptance: string[];
  stretch: string[];
}

export interface Phase {
  id: string;
  num: number;
  title: string;
  goal: string;
  lessons: Lesson[];
  /** Topics listed while a phase's lessons are still being written. */
  outline?: string[];
  project?: ProjectBrief;
}
