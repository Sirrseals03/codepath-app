import type { Phase } from '../types';
import l1 from './01-big-o';
import l2 from './02-arrays-hashing';
import l3 from './03-two-pointers';
import l4 from './04-sliding-window';
import l5 from './05-stacks-queues';
import l6 from './06-binary-search';
import l7 from './07-recursion';
import project from './project';

export const phase2: Phase = {
  id: 'p2',
  num: 2,
  title: 'Problem Solving I',
  goal: 'Think in algorithms: measure cost with Big-O and master the core patterns interviews test.',
  lessons: [l1, l2, l3, l4, l5, l6, l7],
  project,
};
