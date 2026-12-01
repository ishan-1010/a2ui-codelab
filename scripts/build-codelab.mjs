// Builds codelab/codelab.md into dist/codelab/index.html.
//
// The markdown follows the claat (googlecodelabs/tools) format, and the output follows claat's
// own HTML template, so the page runs on Google's open-source codelab elements: step list,
// time remaining, Back/Next, info boxes, checklists and code highlighting. claat itself is
// archived and ships no Apple Silicon binary, so this small script does its job. The same
// markdown still works with `claat export codelab.md` if you have claat.
import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';

const root = path.join(import.meta.dirname, '..');
const src = fs.readFileSync(path.join(root, 'codelab/codelab.md'), 'utf8');
const outDir = path.join(root, 'dist/codelab');
const ELEMENTS = 'https://storage.googleapis.com/claat-public';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 1. Metadata header, title, steps.
const [head, ...rest] = src.split(/\n# /);
const meta = Object.fromEntries(head.trim().split('\n').map(l => l.split(/:\s(.*)/s).slice(0, 2).map(x => x.trim())));
const body = rest.join('\n# ');
const title = body.split('\n')[0].trim();
const steps = body.split(/\n## /).slice(1).map(chunk => {
  const [label, ...lines] = chunk.split('\n');
  let text = lines.join('\n');
  let minutes = 1;
  text = text.replace(/^Duration:\s*(\d+):(\d+)\s*$/m, (_, m, s) => {
    minutes = Math.round(Number(m) + Number(s) / 60);
    return '';
  });
  return {label: label.trim(), minutes, text};
});

// 2. Markdown to claat-style HTML.
const md = new MarkdownIt({html: true, linkify: false, typographer: false});
md.renderer.rules.fence = (tokens, i) => {
  const t = tokens[i];
  const lang = t.info.trim();
  const attrs = lang ? ` language="${esc(lang)}" class="${esc(lang)}"` : '';
  return `<pre><code${attrs}>${esc(t.content)}</code></pre>\n`;
};
const defaultLink = md.renderer.rules.link_open ?? ((t, i, o, e, self) => self.renderToken(t, i, o));
md.renderer.rules.link_open = (tokens, i, opts, env, self) => {
  const href = tokens[i].attrGet('href') ?? '';
  if (/^https?:/.test(href)) {
    tokens[i].attrSet('target', '_blank');
    tokens[i].attrSet('rel', 'noopener');
  }
  return defaultLink(tokens, i, opts, env, self);
};

function renderStep(text) {
  // Info boxes: "Positive\n: text" and "Negative\n: text", as in claat markdown.
  text = text.replace(/^(Positive|Negative)\n: ([^\n]+(?:\n(?!\n)[^\n]+)*)/gm, (_, kind, inner) =>
    `<aside class="${kind === 'Positive' ? 'special' : 'warning'}"><p>${md.renderInline(inner)}</p></aside>`);
  // Buttons: <button>[label](url)</button>
  text = text.replace(/<button>\[([^\]]+)\]\(([^)]+)\)<\/button>/g, (_, label, href) =>
    `<p><a href="${esc(href)}" target="_blank" rel="noopener"><paper-button class="colored" raised>${esc(label)}</paper-button></a></p>`);
  let html = md.render(text);
  // "What you'll learn" and "What we've covered" lists become checklists, as in claat.
  html = html.replace(/(<h[23]>What (?:you&#39;ll|you'll|we&#39;ve|we've) (?:learn|covered)<\/h[23]>\s*)<ul>/g, '$1<ul class="checklist">');
  // Images on their own line.
  html = html.replace(/<p>(<img [^>]+>)<\/p>/g, '<p class="image-container">$1</p>');
  return html;
}

// 3. Page, from claat's render/template.html (analytics left out).
const page = `<!doctype html>
<html lang="en">
<head>
  <meta name="viewport" content="width=device-width, minimum-scale=1.0, initial-scale=1.0, user-scalable=yes">
  <meta name="theme-color" content="#4F7DC9">
  <meta charset="UTF-8">
  <meta name="description" content="${esc(meta.summary ?? '')}">
  <title>${esc(title)}</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Source+Code+Pro:400|Roboto:400,300,400italic,500,700|Roboto+Mono">
  <link rel="stylesheet" href="https://fonts.googleapis.com/icon?family=Material+Icons">
  <link rel="stylesheet" href="${ELEMENTS}/codelab-elements.css">
  <style>
    google-codelab-step .instructions img { max-width: 100%; border: 1px solid #dadce0; border-radius: 4px; }
    google-codelab-step .instructions table { border-collapse: collapse; margin: 16px 0; }
    google-codelab-step .instructions th, google-codelab-step .instructions td { border: 1px solid #dadce0; padding: 6px 12px; text-align: left; vertical-align: top; }
    google-codelab-step .instructions th { background: #f1f3f4; }
  </style>
</head>
<body>
  <google-codelab id="${esc(meta.id)}" title="${esc(title)}" environment="web" category="${esc((meta.categories ?? '').split(',')[0].trim())}"${meta['feedback link'] ? ` feedback-link="${esc(meta['feedback link'])}"` : ''} last-updated="${new Date().toISOString().slice(0, 10)}">
${steps.map(s => `    <google-codelab-step label="${esc(s.label)}" duration="${s.minutes}">
${renderStep(s.text)}
    </google-codelab-step>`).join('\n')}
  </google-codelab>

  <script src="${ELEMENTS}/native-shim.js"></script>
  <script src="${ELEMENTS}/custom-elements.min.js"></script>
  <script src="${ELEMENTS}/prettify.js"></script>
  <script src="${ELEMENTS}/codelab-elements.js"></script>
</body>
</html>
`;

fs.rmSync(outDir, {recursive: true, force: true});
fs.mkdirSync(outDir, {recursive: true});
fs.writeFileSync(path.join(outDir, 'index.html'), page);
const imgDir = path.join(root, 'codelab/img');
if (fs.existsSync(imgDir)) fs.cpSync(imgDir, path.join(outDir, 'img'), {recursive: true});
fs.copyFileSync(path.join(root, 'site/index.html'), path.join(root, 'dist/index.html'));
fs.writeFileSync(path.join(root, 'dist/.nojekyll'), '');
const total = steps.reduce((n, s) => n + s.minutes, 0);
console.log(`codelab: ${steps.length} steps, ${total} min -> dist/codelab/index.html`);
