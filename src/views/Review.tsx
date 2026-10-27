import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Markdown } from '../components/Markdown';
import { cardById } from '../lib/progress';
import { addXp, dueCards, getState, gradeCard, update } from '../lib/store';

/** Flashcard review: recall first, then reveal and grade yourself honestly. */
export function Review() {
  // Snapshot the queue when the session starts so cards don't jump around while grading.
  const [queue, setQueue] = useState(() => dueCards(getState()).filter((id) => cardById(id)));
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  const id = queue[0];
  const card = id ? cardById(id) : null;

  function grade(g: 0 | 1 | 2) {
    update((d) => {
      gradeCard(d, id, g);
      addXp(d, 2);
    });
    setReviewed((n) => n + 1);
    setFlipped(false);
    // "Again" puts the card at the back of today's queue.
    setQueue((q) => (g === 0 ? [...q.slice(1), q[0]] : q.slice(1)));
  }

  return (
    <div className="page">
      <Link to="/" className="back">← Today</Link>
      <h1>Review</h1>
      {!card ? (
        <div className="card">
          <h3>{reviewed ? `Done — ${reviewed} cards reviewed` : 'Nothing due right now'}</h3>
          <p className="muted">Cards come back on a schedule: right before you'd forget them. Finish lessons to add more.</p>
          <Link className="btn primary" to="/">Back to Today</Link>
        </div>
      ) : (
        <>
          <div className="small muted">{queue.length} left · from “{card.lesson.title}”</div>
          <div className={`card flashcard ${flipped ? 'flipped' : ''}`}>
            <Markdown text={card.front} className="front" />
            {flipped && (
              <>
                <hr />
                <Markdown text={card.back} className="back-side" />
              </>
            )}
          </div>
          {!flipped ? (
            <button className="btn primary block" type="button" onClick={() => setFlipped(true)}>
              Show answer
            </button>
          ) : (
            <div className="grade-row">
              <button className="btn danger" type="button" onClick={() => grade(0)}>Again</button>
              <button className="btn" type="button" onClick={() => grade(1)}>Good</button>
              <button className="btn ok" type="button" onClick={() => grade(2)}>Easy</button>
            </div>
          )}
          <p className="small muted center">Say the answer in your head before revealing. Recall is what makes it stick.</p>
        </>
      )}
    </div>
  );
}
