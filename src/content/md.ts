/**
 * Template tag for lesson content.
 *
 * - Keeps backslashes as written (String.raw), so "\n" inside example code stays "\n".
 * - Un-escapes \` and \${ (needed to write backticks / ${ inside a template literal).
 * - Strips the first newline and the common indentation, so content can be indented in source.
 */
export function md(strings: TemplateStringsArray, ...values: unknown[]): string {
  const raw = String.raw({ raw: strings.raw }, ...values)
    .replace(/\\`/g, '`')
    .replace(/\\\$\{/g, '${');
  return dedent(raw);
}

export function dedent(s: string): string {
  const lines = s.replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, '').split('\n');
  const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^[ \t]*/)![0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min)).join('\n');
}
