import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Exercise } from '../components/Exercise';
import { Question, QuestionReview } from '../components/Question';
import { cardId, findLesson, isLessonUnlocked } from '../lib/progress';
import { addCards, addXp, update, useStore } from '../lib/store';

const PASS_MARK = 80;

type Phase = 'intro' | 'questions' | 'exercise' | 'result';

/** "I know this": a harder test. Pass (>= 80% of questions AND the coding exercise) to skip the lesson. */
export function TestOutView() {
  const { lessonId = '' } = useParams();
  const nav = useNavigate();
  const found = findLesson(lessonId);
  const s = useStore((st) => st);
  const [stage, setStage] = useState<Phase>('intro');
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [current, setCurrent] = useState<boolean | null>(null);
  const [codePassed, setCodePassed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  if (!found) return <div className="page"><p>Lesson not found.</p></div>;
  const { phase, lesson, index } = found;
  const { questions, exercise } = lesson.test;
  const prior = s.testOuts[lesson.id];
  const next = phase.lessons[index + 1];

  if (!isLessonUnlocked(s, phase, lesson)) {
    return (
      <div className="page">
        <Link to={`/learn/${phase.id}`} className="back">← {phase.title}</Link>
        <div className="card"><p>Finish or test out of the previous lesson first — lessons in a phase go in order.</p></div>
      </div>
    );
  }

  const correct = answers.filter(Boolean).length;
  const pct = Math.round((correct / questions.length) * 100);
  const passed = pct >= PASS_MARK && codePassed;

  function finish(exerciseOk: boolean) {
    const ok = pct >= PASS_MARK && exerciseOk;
    update((d) => {
      d.testOuts[lesson.id] = { passed: ok, score: pct, at: Date.now() };
      if (ok && !d.lessons[lesson.id]) {
        d.lessons[lesson.id] = { status: 'tested-out', at: Date.now(), score: [correct, questions.length] };
        addXp(d, 50);
        addCards(d, lesson.cards.map((_, i) => cardId(lesson.id, i)));
        delete d.lessonPos[lesson.id];
      }
    });
    setStage('result');
  }

  function restart() {
    setAnswers([]);
    setQi(0);
    setCurrent(null);
    setCodePassed(false);
    setAttempt((a) => a + 1);
    setStage('questions');
  }

  return (
    <div className="page lesson">
      <Link to={`/lesson/${lesson.id}`} className="back">← Back to lesson</Link>
      <header className="lesson-head">
        <div className="eyebrow">Prove it · Lesson {index + 1}</div>
        <h1>{lesson.title}</h1>
      </header>

      {stage === 'intro' && (
        <div className="card">
          <h2>Think you know this already?</h2>
          <p>This test is a step harder than the lesson. It has:</p>
          <ul>
            <li>{questions.length} questions (edge cases, tricky output, spotting bugs)</li>
            <li>1 coding challenge with no hints</li>
          </ul>
          <p>
            To pass you need <strong>{PASS_MARK}%</strong> on the questions <strong>and</strong> a working solution. Pass
            and the lesson counts as complete. Miss it and you'll take the lesson. You'll see exactly what you missed.
          </p>
          {prior && (
            <p className="muted">
              Last attempt: {prior.score}% {prior.passed ? '(passed)' : '(not passed)'}
            </p>
          )}
          <div className="row gap">
            <button className="btn primary" type="button" onClick={() => setStage('questions')}>
              Start test
            </button>
            <Link className="btn ghost" to={`/lesson/${lesson.id}`}>Take the lesson instead</Link>
          </div>
        </div>
      )}

      {stage === 'questions' && (
        <>
          <div className="eyebrow">Question {qi + 1} of {questions.length}</div>
          <div className="bar"><span style={{ width: `${(qi / (questions.length + 1)) * 100}%` }} /></div>
          <Question
            key={`${attempt}-${qi}`}
            block={questions[qi]}
            mode="test"
            shuffle
            onAnswer={(c) => setCurrent(c)}
          />
          <button
            className="btn primary block"
            type="button"
            disabled={current === null}
            onClick={() => {
              setAnswers((a) => [...a, current!]);
              setCurrent(null);
              if (qi + 1 < questions.length) setQi(qi + 1);
              else setStage('exercise');
            }}
          >
            {qi + 1 < questions.length ? 'Next question' : 'Go to coding challenge'}
          </button>
        </>
      )}

      {stage === 'exercise' && (
        <>
          <Exercise key={attempt} block={exercise} strict title="Coding challenge (no hints)" onPass={() => setCodePassed(true)} />
          <div className="row gap">
            <button className="btn primary" type="button" disabled={!codePassed} onClick={() => finish(true)}>
              Submit test
            </button>
            <button className="btn ghost" type="button" onClick={() => finish(false)}>
              I can't solve it — finish
            </button>
          </div>
        </>
      )}

      {stage === 'result' && (
        <>
          <div className={`card result ${passed ? 'is-right' : 'is-wrong'}`}>
            <h2>{passed ? 'Passed — lesson complete' : 'Not this time'}</h2>
            <p>
              Questions: <strong>{correct}/{questions.length}</strong> ({pct}%, need {PASS_MARK}%) · Coding challenge:{' '}
              <strong>{codePassed ? 'solved' : 'not solved'}</strong>
            </p>
            {passed ? (
              <p className="muted">The flashcards from this lesson were added to your review deck so it stays fresh.</p>
            ) : (
              <p className="muted">
                No problem — that tells you exactly where the gaps are. The lesson covers them, and you can retake this
                test any time.
              </p>
            )}
            <div className="row gap">
              {passed ? (
                <button className="btn primary" type="button" onClick={() => nav(next ? `/lesson/${next.id}` : `/learn/${phase.id}`)}>
                  {next ? `Next: ${next.title}` : 'Back to phase'}
                </button>
              ) : (
                <>
                  <Link className="btn primary" to={`/lesson/${lesson.id}`}>Take the lesson</Link>
                  <button className="btn ghost" type="button" onClick={restart}>Retake test</button>
                </>
              )}
            </div>
          </div>
          <h3>Review</h3>
          {questions.map((q, i) => (
            <QuestionReview key={i} block={q} correct={answers[i]} />
          ))}
        </>
      )}
    </div>
  );
}
