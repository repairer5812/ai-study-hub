// stdin: JSON [{tex, display}] -> stdout: JSON [{html, error}]
const katex = require(process.env.KATEX_PATH || 'katex');
let buf = '';
process.stdin.on('data', d => buf += d);
process.stdin.on('end', () => {
  const items = JSON.parse(buf);
  const out = items.map(({tex, display}) => {
    try {
      return {html: katex.renderToString(tex, {displayMode: display, output: 'html', throwOnError: true, strict: 'ignore', trust: false})};
    } catch (e) {
      return {html: katex.renderToString(tex, {displayMode: display, output: 'html', throwOnError: false, strict: 'ignore'}), error: String(e.message || e)};
    }
  });
  process.stdout.write(JSON.stringify(out));
});
