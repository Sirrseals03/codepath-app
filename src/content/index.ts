import type { Phase } from './types';
import { phase0 } from './phase0';
import { phase1 } from './phase1';
import { phase2 } from './phase2';
import { phase3 } from './phase3';
import { phase4 } from './phase4';
import { phase5 } from './phase5';
import { phase6 } from './phase6';
import { phase7 } from './phase7';

export const phases: Phase[] = [phase0, phase1, phase2, phase3, phase4, phase5, phase6, phase7];

export const allLessons = phases.flatMap((p) => p.lessons.map((l) => ({ phase: p, lesson: l })));
