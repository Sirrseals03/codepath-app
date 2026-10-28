import type { Phase } from '../types';
import l1 from './01-iterators-generators';
import l2 from './02-closures-decorators';
import l3 from './03-context-managers';
import l4 from './04-type-hints';
import l5 from './05-oop-design';
import l6 from './06-solid-patterns';
import l7 from './07-functional-tools';
import project from './project';

export const phase3: Phase = {
  id: 'p3',
  num: 3,
  title: 'Python Deep Dive & OOP Design',
  goal: 'Write Python like a senior engineer: generators, decorators, types, clean OOP and design principles.',
  lessons: [l1, l2, l3, l4, l5, l6, l7],
  project,
};
