import type { Phase } from '../types';
import l1 from './01-coding-interview-method';
import l2 from './02-pattern-recognition';
import l3 from './03-system-design-basics';
import l4 from './04-system-design-building-blocks';
import l5 from './05-behavioral-star';
import l6 from './06-resume-job-search';
import project from './project';

export const phase7: Phase = {
  id: 'p7',
  num: 7,
  title: 'Interview Ready',
  goal: 'Pass coding, system design and behavioral interviews — and land the offer.',
  lessons: [l1, l2, l3, l4, l5, l6],
  project,
};
