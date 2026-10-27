import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Block, CodeBlock } from '../content/types';
import { Exercise } from '../components/Exercise';
import { Code, Markdown } from '../components/Markdown';
import { Question } from '../components/Question';
import { cardId, findLesson, isLessonUnlocked } from '../lib/progress';
import { isRunnable, run } from '../lib/runner';
import { addCards, addXp, update, useStore } from '../lib/store';

const isGate = (b: Block) => b.kind !== 'text' && b.kind !== 'code';

/** Split blocks into steps that each end at a question or exercise. */
function chunk(blocks: Block[]): Block[][] {
  const out: Block[][] = [];
  let cur: Block[] = [];
  for (const b of blocks) {
    cur.push(b);
    if (isGate(b)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

function RunnableCode({ block }: { block: CodeBlock }) {
  const [out, setOut] = useState<string | null>(null);
  const runnable = isRunnable(block.lang);
  return (
    <div className="code-example">
      <Code code={block.code} lang={block.lang} />
      {runnable && (
        <div className="run-check">
          <button
            type="button"
            className="btn ghost small"
            onClick={async () => {
              setOut('Running…');
              const r = await run(block.lang as 'python' | 'javascript', block.code);
              setOut(r.ok ? r.stdout || '(no output)' : `${r.stdout}\n${r.error}`.trim());
            }}
          >
            ▶ Run
          </button>
          {out !== null && <pre className="console">{out}</pre>}
        </div>
      )}
    </div>
  );
}

export function LessonView() {
  const { lessonId = '' } = useParams();
  const nav = useNavigate();
  const found = findLesson(lessonId);
  const s = useStore((st) => st);
  const pos = s.lessonPos[lessonId];
  const [step, setStep] = useState(pos?.step ?? 0);
  const [answered, setAnswered] = useState<Record<number, boolean>>({});
  const [exercisePassed, setExercisePassed] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const steps = useMemo(() => (found ? chunk(found.lesson.blocks) : []), [found]);

  useEffect(() => {
    if (found) update((d) => void (d.last = { lessonId, at: Date.now() }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  if (!found) return <div className="page"><p>Lesson not found.</p><Link to="/learn">Back to Learn</Link></div>;
  const { phase, lesson, index } = found;
  const unlocked = isLessonUnlocked(s, phase, lesson);
  const done = !!s.lessons[lesson.id];
  const next = phase.lessons[index + 1];

  if (!unlocked) {
    return (
      <div className="page">
        <Link to={`/learn/${phase.id}`} className="back">← {phase.title}</Link>
        <h1>{lesson.title}</h1>
        <div className="card">
          <p>Lessons in a phase go in order. Finish (or test out of) the previous lesson first.</p>
          <Link className="btn primary" to={`/lesson/${phase.lessons[index - 1]?.id ?? phase.lessons[0].id}`}>Go to previous lesson</Link>
        </div>
      </div>
    );
  }

  function savePos(nextStep: number, correctDelta: number, askedDelta: number) {
    update((d) => {
      const p = d.lessonPos[lesson.id] ?? { step: 0, correct: 0, asked: 0, at: 0 };
      d.lessonPos[lesson.id] = { step: nextStep, correct: p.correct + correctDelta, asked: p.asked + askedDelta, at: Date.now() };
    });
  }

  function onAnswer(stepIdx: number, correct: boolean) {
    setAnswered((a) => ({ ...a, [stepIdx]: correct }));
    savePos(step, correct ? 1 : 0, 1);
    if (correct && !done) update((d) => addXp(d, 5));
  }

  function advance() {
    const n = step + 1;
    setStep(n);
    savePos(n, 0, 0);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  function complete() {
    const p = s.lessonPos[lesson.id];
    update((d) => {
      if (!d.lessons[lesson.id]) {
        d.lessons[lesson.id] = { status: 'done', at: Date.now(), score: [p?.correct ?? 0, p?.asked ?? 0] };
        addXp(d, 20);
        addCards(d, lesson.cards.map((_, i) => cardId(lesson.id, i)));
      }
      delete d.lessonPos[lesson.id];
    });
    nav(next ? `/lesson/${next.id}` : `/learn/${phase.id}`);
    window.scrollTo(0, 0);
  }

  const lastStep = steps.length - 1;
  const finalExercise = [...lesson.blocks].reverse().find((b) => b.kind === 'exercise') as { id: string } | undefined;
  const progress = Math.round(((Math.min(step, lastStep) + (exercisePassed || done ? 1 : 0)) / steps.length) * 100);

  return (
    <div className="page lesson">
      <Link to={`/learn/${phase.id}`} className="back">← Phase {phase.num}: {phase.title}</Link>
      <header className="lesson-head">
        <div className="eyebrow">Lesson {index + 1} of {phase.lessons.length} · ~{lesson.minutes} min</div>
        <h1>{lesson.title}</h1>
        <p className="muted">{lesson.summary}</p>
        <div className="bar"><span style={{ width: `${progress}%` }} /></div>
        {!done && (
          <Link className="btn ghost small know" to={`/lesson/${lesson.id}/test`}>
            I know this → take the test
          </Link>
        )}
        {done && <div className="pill ok">{s.lessons[lesson.id].status === 'tested-out' ? 'Tested out' : 'Completed'}</div>}
      </header>

      {steps.slice(0, step + 1).map((blocks, si) => (
        <div key={si} className="step" ref={si === step ? bottomRef : undefined}>
          {blocks.map((b, bi) => {
            const key = `${si}-${bi}`;
            if (b.kind === 'text') return <Markdown key={key} text={b.md} className="prose" />;
            if (b.kind === 'code') return <RunnableCode key={key} block={b} />;
            if (b.kind === 'exercise')
              return (
                <Exercise
                  key={key}
                  block={b}
                  onPass={(first) => {
                    setExercisePassed(true);
                    if (first && !done) update((d) => addXp(d, 30));
                  }}
                />
              );
            return <Question key={key} block={b} revealed={si < step} onAnswer={(c) => onAnswer(si, c)} />;
          })}
          {si === step && si < lastStep && (answered[si] !== undefined || !steps[si].some(isGate)) && (
            <button className="btn primary block" type="button" onClick={advance}>
              Continue
            </button>
          )}
        </div>
      ))}

      {step >= lastStep && (exercisePassed || done || (finalExercise && s.exercises[finalExercise.id]?.passed)) && (
        <div className="card finish">
          <h2>{done ? 'Lesson complete' : 'You did it'}</h2>
          <p className="muted">
            {done
              ? 'You can redo the questions any time.'
              : `${lesson.cards.length} flashcards will be added to your review deck.`}
          </p>
          <button className="btn primary block" type="button" onClick={complete}>
            {next ? `Complete & next: ${next.title}` : 'Complete phase lessons'}
          </button>
        </div>
      )}
    </div>
  );
}
