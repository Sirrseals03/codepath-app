// Small, dependency-free syntax highlighter. Good enough for lesson snippets.
const KEYWORDS: Record<string, string> = {
  python:
    'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self print len range int str float list dict set tuple bool',
  java:
    'abstract boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch this throw throws true false try var void while String System record',
  javascript:
    'async await break case catch class const continue default delete do else export extends false finally for function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield console',
  sql:
    'select from where and or not in is null as join inner left right full outer on group by order having limit offset insert into values update set delete create table primary key foreign references index distinct count sum avg min max case when then else end union all with over partition rank row_number dense_rank asc desc between like exists coalesce integer text real alter drop',
  bash: 'git cd ls mkdir rm cp mv cat echo pwd touch grep npm pip python sudo chmod',
};
KEYWORDS.js = KEYWORDS.javascript;
KEYWORDS.py = KEYWORDS.python;
KEYWORDS.sh = KEYWORDS.bash;
KEYWORDS.shell = KEYWORDS.bash;

const sets: Record<string, Set<string>> = {};
function kwSet(lang: string) {
  if (!sets[lang]) sets[lang] = new Set((KEYWORDS[lang] || '').split(' '));
  return sets[lang];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function highlight(code: string, lang?: string): string {
  lang = (lang || '').toLowerCase();
  if (!KEYWORDS[lang]) return esc(code);
  const kws = kwSet(lang);
  const caseless = lang === 'sql';
  const lineComment = ({ python: '#', py: '#', sql: '--', bash: '#', sh: '#', shell: '#' } as Record<string, string>)[lang] || '//';
  const out: string[] = [];
  let i = 0;
  const n = code.length;
  while (i < n) {
    const ch = code[i];
    const rest = code.startsWith(lineComment, i);
    if (rest) {
      let j = code.indexOf('\n', i);
      if (j < 0) j = n;
      out.push(`<span class="t-com">${esc(code.slice(i, j))}</span>`);
      i = j;
      continue;
    }
    if (lineComment === '//' && code.startsWith('/*', i)) {
      let j = code.indexOf('*/', i + 2);
      j = j < 0 ? n : j + 2;
      out.push(`<span class="t-com">${esc(code.slice(i, j))}</span>`);
      i = j;
      continue;
    }
    if (ch === '"' || ch === "'" || (ch === '`' && lang.startsWith('j'))) {
      const triple = (lang === 'python' || lang === 'py') && code.startsWith(ch.repeat(3), i);
      const end = triple ? ch.repeat(3) : ch;
      let j = i + end.length;
      while (j < n && !code.startsWith(end, j)) {
        if (code[j] === '\\') j++;
        else if (!triple && ch !== '`' && code[j] === '\n') break;
        j++;
      }
      j = Math.min(n, j + end.length);
      out.push(`<span class="t-str">${esc(code.slice(i, j))}</span>`);
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch) && !/[\w$]/.test(code[i - 1] || '')) {
      const m = code.slice(i).match(/^(0x[0-9a-f]+|\d[\d_]*(\.\d+)?(e[+-]?\d+)?[lLfFdD]?)/i)!;
      out.push(`<span class="t-num">${esc(m[0])}</span>`);
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_$@]/.test(ch)) {
      const m = code.slice(i).match(/^[@A-Za-z_$][\w$]*/)!;
      const w = m[0];
      const isKw = kws.has(caseless ? w.toLowerCase() : w);
      const isCall = !isKw && code[i + w.length] === '(';
      if (isKw) out.push(`<span class="t-kw">${w}</span>`);
      else if (w.startsWith('@')) out.push(`<span class="t-dec">${w}</span>`);
      else if (isCall) out.push(`<span class="t-fn">${w}</span>`);
      else if (/^[A-Z]/.test(w) && lang !== 'sql') out.push(`<span class="t-type">${w}</span>`);
      else out.push(esc(w));
      i += w.length;
      continue;
    }
    out.push(esc(ch));
    i++;
  }
  return out.join('');
}
