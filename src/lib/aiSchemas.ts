// Shapes of the structured answers Claude returns (structured outputs validate against these).
import { z } from 'zod';

export const LcReviewSchema = z.object({
  verdict: z.enum(['correct', 'likely-correct', 'incorrect', 'incomplete']),
  summary: z.string().describe('2-3 sentences: does it solve the problem, and the single most important takeaway.'),
  approach: z.string().describe("Plain-English description of the learner's approach."),
  timeComplexity: z.string().describe('Big-O time of the submitted code, e.g. "O(n log n)".'),
  spaceComplexity: z.string().describe('Big-O extra space of the submitted code.'),
  optimalComplexity: z.string().describe('Best known time/space for this problem, e.g. "O(n) time, O(1) space".'),
  isOptimal: z.boolean(),
  pattern: z.string().describe('The core pattern, e.g. "two pointers", "hash map lookup", "BFS".'),
  issues: z.array(
    z.object({
      severity: z.enum(['bug', 'inefficiency', 'style']),
      title: z.string(),
      detail: z.string().describe('What and why, with the input that breaks it for bugs. Do not paste a full corrected solution.'),
    }),
  ),
  edgeCases: z.array(z.string()).describe('Specific inputs worth testing, e.g. "empty array", "k larger than n".'),
  interviewTip: z.string().describe('One tip for explaining this solution out loud in an interview.'),
  nextStep: z.string().describe('What to do next: re-solve tomorrow, try the optimal approach, or a related problem.'),
});
export type LcReview = z.infer<typeof LcReviewSchema>;

export const REVIEW_CATEGORIES = [
  'Correctness',
  'Tests',
  'Readability',
  'Design',
  'Error handling',
  'Security',
  'Performance',
  'Repo hygiene',
] as const;

export const ProjectReviewSchema = z.object({
  verdict: z.enum(['pass', 'needs-work']),
  score: z.number().describe('Overall score 0-100.'),
  summary: z.string().describe('3-4 sentences, like the top of a senior engineer\'s review.'),
  categories: z.array(
    z.object({
      name: z.enum(REVIEW_CATEGORIES),
      score: z.number().describe('0-10'),
      notes: z.string(),
    }),
  ),
  acceptance: z.array(
    z.object({
      criterion: z.string(),
      status: z.enum(['met', 'partial', 'not-met']),
      evidence: z.string().describe('File names / what you saw, or what is missing.'),
    }),
  ),
  findings: z.array(
    z.object({
      severity: z.enum(['blocker', 'major', 'minor', 'nit']),
      category: z.enum(REVIEW_CATEGORIES),
      file: z.string().describe('Path (and line if known), or "" if repo-wide.'),
      title: z.string(),
      detail: z.string().describe('What is wrong and how to approach the fix. Short snippets are fine; no full rewrites.'),
      why: z.string().describe('Why it matters in a professional codebase.'),
    }),
  ),
  strengths: z.array(z.string()),
  nextSteps: z.array(z.string()).describe('Ordered list: what to fix first.'),
  portfolio: z.object({
    headline: z.string().describe('One line for a portfolio card, e.g. "CLI expense tracker with JSON storage and 24 tests".'),
    description: z.string().describe('2-3 sentence, recruiter-friendly description of what was built and how.'),
    highlights: z.array(z.string()).describe('3-5 concrete, true highlights (tests, design choices, features).'),
  }),
});
export type ProjectReview = z.infer<typeof ProjectReviewSchema>;

export const CoachPlanSchema = z.object({
  headline: z.string().describe('One encouraging but honest line about where the learner is.'),
  strengths: z.array(z.string()),
  focusAreas: z.array(
    z.object({
      topic: z.string(),
      why: z.string().describe('Evidence from their data.'),
      action: z.string(),
    }),
  ),
  items: z
    .array(
      z.object({
        kind: z.enum(['lesson', 'redo-lesson', 'flashcards', 'leetcode', 'project']),
        ref: z.string().describe('lesson id, LeetCode slug, or project id from the lists given; "" for flashcards.'),
        title: z.string(),
        why: z.string(),
        minutes: z.number(),
      }),
    )
    .describe('The plan for the next 7 days, in order. 6-12 items.'),
  leetcodePicks: z.array(z.string()).describe('3-6 LeetCode slugs (from the list given) to prioritise as daily problems.'),
  message: z.string().describe('A short note from the coach (2-4 sentences).'),
});
export type CoachPlan = z.infer<typeof CoachPlanSchema>;
