import type { Phase } from '../types';
import l1 from './01-http-rest';
import l2 from './02-validation';
import l3 from './03-routing-middleware';
import l4 from './04-fastapi';
import l5 from './05-auth';
import l6 from './06-testing-apis';
import l7 from './07-calling-apis';
import project from './project';

export const phase4: Phase = {
  id: 'p4',
  num: 4,
  title: 'Python Backend & APIs',
  goal: 'Design, build, secure and test real web APIs in Python.',
  lessons: [l1, l2, l3, l4, l5, l6, l7],
  project,
};
