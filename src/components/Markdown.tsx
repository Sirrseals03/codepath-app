import { useMemo } from 'react';
import { codeBlock, inline, renderMarkdown } from '../lib/markdown';

export function Markdown({ text, className = '' }: { text: string; className?: string }) {
  const html = useMemo(() => renderMarkdown(text), [text]);
  return <div className={`md ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** One line of inline markdown (code spans, bold) without paragraph wrapping. */
export function Inline({ text }: { text: string }) {
  const html = useMemo(() => inline(text), [text]);
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Code({ code, lang }: { code: string; lang?: string }) {
  const html = useMemo(() => codeBlock(code, lang), [code, lang]);
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
