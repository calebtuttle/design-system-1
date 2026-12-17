import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const cssOrder = [
  'css/tokens.css',
  'css/base.css',
  'css/components.css'
];

function minifyCss(css) {
  let out = '';
  let inString = null;
  let depth = 0;
  let i = 0;

  // Strip comments while respecting quoted strings
  let noComments = '';
  while (i < css.length) {
    const ch = css[i];
    if (inString) {
      noComments += ch;
      if (ch === '\\' && i + 1 < css.length) {
        noComments += css[++i];
      } else if (ch === inString) {
        inString = null;
      }
      i++;
    } else if (ch === '"' || ch === "'") {
      inString = ch;
      noComments += ch;
      i++;
    } else if (ch === '/' && css[i + 1] === '*') {
      i += 2;
      while (i < css.length && !(css[i] === '*' && css[i + 1] === '/')) i++;
      i += 2;
    } else {
      noComments += ch;
      i++;
    }
  }

  // Collapse whitespace safely outside strings without breaking descendant ` :pseudo` selectors
  inString = null;
  let prevSpace = false;
  for (i = 0; i < noComments.length; i++) {
    const ch = noComments[i];
    if (inString) {
      out += ch;
      if (ch === '\\' && i + 1 < noComments.length) {
        out += noComments[++i];
      } else if (ch === inString) {
        inString = null;
      }
      prevSpace = false;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      out += ch;
      prevSpace = false;
      continue;
    }
    if (/\s/.test(ch)) {
      prevSpace = true;
      continue;
    }
    if (ch === '{') {
      depth++;
      out += '{';
      prevSpace = false;
      continue;
    }
    if (ch === '}') {
      depth = Math.max(0, depth - 1);
      if (out.endsWith(';')) out = out.slice(0, -1);
      out += '}';
      prevSpace = false;
      continue;
    }
    if (ch === ';' || ch === ',' || ch === '>' || ch === '~') {
      out += ch;
      prevSpace = false;
      continue;
    }
    if (ch === ':' && depth > 0 && !prevSpace) {
      out += ':';
      prevSpace = false;
      continue;
    }
    if (prevSpace && out.length > 0 && !/[{}:;,>~(\[]$/.test(out)) {
      out += ' ';
    } else if (prevSpace && out.endsWith(':') && depth === 0) {
      out += ' ';
    }
    out += ch;
    prevSpace = false;
  }

  return out.trim();
}

function formatBytes(bytes) {
  return `${bytes.toLocaleString()} B (${(bytes / 1024).toFixed(2)} KB)`;
}

const rawCss = cssOrder
  .map(rel => readFileSync(resolve(root, rel), 'utf8'))
  .join('\n');

const minCss = minifyCss(rawCss);
const distDir = resolve(root, 'dist');
mkdirSync(distDir, { recursive: true });

const outPath = resolve(distDir, 'ds.min.css');
writeFileSync(outPath, `${minCss}\n`, 'utf8');

const rawBytes = Buffer.byteLength(rawCss, 'utf8');
const minBytes = Buffer.byteLength(minCss, 'utf8');
const gzBytes = gzipSync(minCss, { level: 9 }).length;

console.log('dayfox-ds build complete:');
console.log(`  Source CSS:   ${formatBytes(rawBytes)}`);
console.log(`  Minified CSS: ${formatBytes(minBytes)} -> dist/ds.min.css`);
console.log(`  Gzipped CSS:  ${formatBytes(gzBytes)} (budget: < 10.00 KB)`);

if (gzBytes >= 10 * 1024) {
  console.error('ERROR: dist/ds.min.css exceeded 10 KB gzipped budget.');
  process.exit(1);
}
