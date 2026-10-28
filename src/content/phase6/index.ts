import type { Phase } from '../types';
import l1 from './01-packaging';
import l2 from './02-pytest-pro';
import l3 from './03-code-quality';
import l4 from './04-logging-config';
import l5 from './05-docker';
import l6 from './06-ci-cd';
import l7 from './07-deploy-operate';
import project from './project';

export const phase6: Phase = {
  id: 'p6',
  num: 6,
  title: 'Shipping Python',
  goal: 'Package, test, containerize, deploy and operate Python apps like a professional team.',
  lessons: [l1, l2, l3, l4, l5, l6, l7],
  project,
};
