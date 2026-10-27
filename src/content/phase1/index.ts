import type { Phase } from '../types';
import l1 from './01-variables';
import l2 from './02-numbers';
import l3 from './03-strings';
import l4 from './04-conditionals';
import l5 from './05-loops';
import l6 from './06-lists';
import l7 from './07-dicts-sets';
import l8 from './08-functions';
import l9 from './09-idiomatic';
import l10 from './10-exceptions';
import l11 from './11-files-json';
import l12 from './12-classes';
import l13 from './13-testing';
import l14 from './14-modules-stdlib';
import project from './project';

export const phase1: Phase = {
  id: 'p1',
  num: 1,
  title: 'Python, Solid',
  goal: 'Go from "I know some basics" to writing clean, tested, idiomatic Python.',
  lessons: [l1, l2, l3, l4, l5, l6, l7, l8, l9, l10, l11, l12, l13, l14],
  project,
};
