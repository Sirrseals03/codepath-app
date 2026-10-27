import type { Phase } from './types';
import { phase0 } from './phase0';
import { phase1 } from './phase1';

const upcoming: Phase[] = [
  {
    id: 'p2',
    num: 2,
    title: 'Problem Solving I',
    goal: 'Think in algorithms: measure cost with Big-O and use the core patterns interviews test.',
    lessons: [],
    outline: ['Big-O in practice', 'Arrays & hashing', 'Two pointers', 'Sliding window', 'Stacks & queues', 'Binary search', 'Recursion'],
  },
  {
    id: 'p3',
    num: 3,
    title: 'Java & OOP',
    goal: 'Write clean, typed, object-oriented Java the way enterprise teams do.',
    lessons: [],
    outline: ['Program structure & types', 'Strings & StringBuilder', 'Classes & encapsulation', 'Inheritance & interfaces', 'Collections', 'Exceptions', 'Generics', 'JUnit & Maven'],
  },
  {
    id: 'p4',
    num: 4,
    title: 'JavaScript & the Web',
    goal: 'Build interactive web pages and talk to real APIs.',
    lessons: [],
    outline: ['Values, let/const & equality', 'Functions & closures', 'Arrays & objects', 'The DOM & events', 'Promises & async/await', 'fetch & JSON APIs', 'Modules & tooling'],
  },
  {
    id: 'p5',
    num: 5,
    title: 'Backend & Data',
    goal: 'Design databases and build tested REST APIs.',
    lessons: [],
    outline: ['SQL fundamentals', 'Joins & aggregation', 'Database design', 'HTTP & REST', 'Building an API', 'Auth basics', 'Testing APIs'],
  },
  {
    id: 'p6',
    num: 6,
    title: 'Full-stack & Shipping',
    goal: 'Connect front end to back end and ship it like a professional team.',
    lessons: [],
    outline: ['Front end meets API', 'Environment config & secrets', 'Docker', 'CI with GitHub Actions', 'Deploying to the cloud', 'Logging & monitoring'],
  },
  {
    id: 'p7',
    num: 7,
    title: 'Interview Ready',
    goal: 'Pass technical and behavioral interviews with confidence.',
    lessons: [],
    outline: ['Trees & graphs', 'Dynamic programming', 'System design basics', 'Talking through a problem', 'Behavioral interviews (STAR)', 'Resume & portfolio polish'],
  },
];

export const phases: Phase[] = [phase0, phase1, ...upcoming];

export const allLessons = phases.flatMap((p) => p.lessons.map((l) => ({ phase: p, lesson: l })));
