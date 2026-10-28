import type { Phase } from '../types';
import l1 from './01-linked-lists';
import l2 from './02-trees';
import l3 from './03-graphs-bfs-dfs';
import l4 from './04-heaps';
import l5 from './05-backtracking';
import l6 from './06-dp-1d';
import l7 from './07-dp-2d';
import l8 from './08-tries-union-find';
import project from './project';

export const phase5: Phase = {
  id: 'p5',
  num: 5,
  title: 'Problem Solving II',
  goal: 'Linked lists, trees, graphs, heaps, backtracking and dynamic programming — the harder half of interviews.',
  lessons: [l1, l2, l3, l4, l5, l6, l7, l8],
  project,
};
