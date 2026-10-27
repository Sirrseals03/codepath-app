import type { Phase } from '../types';
import l1 from './01-how-programs-run';
import l2 from './02-terminal';
import l3 from './03-git-basics';
import l4 from './04-branches-github';
import l5 from './05-project-setup';
import l6 from './06-debugging-method';
import project from './project';

export const phase0: Phase = {
  id: 'p0',
  num: 0,
  title: 'Developer Setup',
  goal: 'Work like a professional from day one: terminal, Git, GitHub, project setup and a real debugging method.',
  lessons: [l1, l2, l3, l4, l5, l6],
  project,
};
