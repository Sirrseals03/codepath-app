import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AiError, estimateCost, formatCost, useHasKey, structured } from '../lib/ai';
import type { LcReview } from '../lib/aiSchemas';
import { problemContext } from '../lib/lcContext';
import { LC_REVIEW_SYSTEM } from '../lib/prompts';
import { update, useStore } from '../lib/store';
import { Markdown } from './Markdown';

const VERDICT: Record<LcReview['verdict'], { label: string; cls: string }> = {
  correct: { label: 'Correct', cls: 'ok' },
  'likely-correct': { label: 'Likely correct', cls: 'ok' },
  incorrect: { label: 'Has a bug', cls: 'bad' },
  incomplete: { label: 'Incomplete', cls: 'warn' },
};

export function LcReviewView({ review }: { review: LcReview }) {
  const v = VERDICT[review.verdict];
  return (
    <div className="ai-review">
      <div className="row gap center-y wrap">
        <span className={`pill ${v.cls}`}>{v.label}</span>
        <span className="small muted">Pattern: {review.pattern}</span>
      </div>
      <Markdown text={review.summary} />
      <div className="complexity">
        <div><span className="small muted">Your time</span><b>{review.timeComplexity}</b></div>
        <div><span className="small muted">Your space</span><b>{review.spaceComplexity}</b></div>
        <div><span className="small muted">Best known</span><b>{review.optimalComplexity}</b></div>
      </div>
      {!review.isOptimal && <p className="small warn-text">Not optimal yet — worth another pass.</p>}
      <details>
        <summary className="small">Your approach</summary>
        <Markdown text={review.approach} className="small" />
      </details>
      {review.issues.length > 0 && (
        <>
          <div className="eyebrow">Issues</div>
          <ul className="findings">
            {review.issues.map((i, k) => (
              <li key={k} className={`sev-${i.severity}`}>
                <span className="sev">{i.severity}</span> <strong>{i.title}</strong>
                <Markdown text={i.detail} className="small" />
              </li>
            ))}
          </ul>
        </>
      )}
      {review.edgeCases.length > 0 && (
        <>
          <div className="eyebrow">Edge cases to test</div>
          <ul className="small">{review.edgeCases.map((e) => <li key={e}>{e}</li>)}</ul>
        </>
      )}
      <p className="small"><strong>Interview tip:</strong> {review.interviewTip}</p>
      <p className="small"><strong>Next:</strong> {review.nextStep}</p>
    </div>
  );
}

/** "Get AI review" for a LeetCode attempt. The review is saved on the problem (and synced). */
export function LcAiReview({ slug }: { slug: string }) {
  const keyReady = useHasKey();
  const rec = useStore((s) => s.lc[slug]);
  const model = useStore((s) => s.settings.model);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const codeLen = rec?.code?.trim().length ?? 0;

  async function go() {
    setBusy(true);
    setError('');
    try {
      const { data } = await structured({
        system: LC_REVIEW_SYSTEM,
        prompt: `Review my solution.\n\n${problemContext(slug)}`,
        kind: 'lc',
        maxTokens: 16000,
      });
      update((d) => {
        const r = d.lc[slug];
        if (r) {
          r.review = { data, at: Date.now(), model };
          r.at = Date.now();
        }
      });
    } catch (e) {
      setError(e instanceof AiError ? e.message : String(e));
    }
    setBusy(false);
  }

  return (
    <section className="card ai-card">
      <div className="row between center-y">
        <div className="eyebrow">✦ AI review</div>
        {rec?.review && <span className="small muted">{new Date(rec.review.at).toLocaleDateString()}</span>}
      </div>
      {rec?.review && <LcReviewView review={rec.review.data} />}
      {!keyReady ? (
        <p className="small muted">
          <Link to="/profile">Add your Claude API key</Link> to get feedback on correctness, Big-O and edge cases.
        </p>
      ) : (
        <div className="row gap center-y wrap">
          <button type="button" className="btn" disabled={busy || codeLen < 20} onClick={go}>
            {busy ? 'Reviewing…' : rec?.review ? 'Review again' : 'Review my solution'}
          </button>
          <span className="small muted">≈ {formatCost(estimateCost(problemContext(slug).length + 2500, 1500, model))}</span>
          {codeLen < 20 && <span className="small muted">Write some code first.</span>}
        </div>
      )}
      {error && <p className="small warn-text">{error}</p>}
    </section>
  );
}
