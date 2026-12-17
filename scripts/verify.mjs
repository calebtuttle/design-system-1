import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const APPROVED_HEX = new Set([
  '#F8F6F3', '#FFFFFF', '#FCFBF9', '#F1ECE6', '#E4DDD4', '#CFC7BD', '#EFEAE3',
  '#1C1A24', '#686272',
  '#162C4E', '#1E3B68', '#2848A9', '#287980', '#BDAE9B', '#9E8F7C',
  '#A5222F', '#3D2B5A', '#643F61', '#485E7D'
]);

const SCAN_DIRS = ['css', 'dist', 'js', 'charts', 'react', 'docs'];
const SCAN_EXTS = new Set(['.css', '.js', '.ts', '.tsx', '.html']);

function walk(dir, acc = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (SCAN_EXTS.has(extname(full))) acc.push(full);
  }
  return acc;
}

const files = SCAN_DIRS.flatMap((d) => walk(resolve(root, d)));
const failures = [];

function fail(msg) {
  failures.push(msg);
}

// 1. Static policy scans (anti-pill, anti-orange, anti-italic, anti-backdrop-filter)
for (const file of files) {
  const rel = relative(root, file);
  const text = readFileSync(file, 'utf8');

  // Strip JS/CSS comments before checking rule assertions
  const stripped = text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  // Zero pill border-radius
  if (/border-radius\s*:\s*(999|9999|50%)/i.test(stripped)) {
    fail(`[anti-pill] Found forbidden pill border-radius in ${rel}`);
  }

  // Zero backdrop-filter
  if (/backdrop-filter\s*:/i.test(stripped)) {
    fail(`[perf] Found forbidden backdrop-filter in ${rel}`);
  }

  // Zero italicized styles
  if (/font-style\s*:\s*italic/i.test(stripped)) {
    fail(`[anti-italic] Found font-style: italic in ${rel}`);
  }

  // Zero unapproved / orange / ochre / amber hex colors
  const hexes = stripped.match(/#[0-9a-fA-F]{6}\b/g) || [];
  for (const h of hexes) {
    const upper = h.toUpperCase();
    if (!APPROVED_HEX.has(upper)) {
      fail(`[palette] Unapproved hex color ${upper} in ${rel}`);
    }
  }
}

// 2. Verify stacked bar 1px white separator stroke
const stackedSrc = readFileSync(resolve(root, 'charts/stacked-bar.js'), 'utf8');
if (!stackedSrc.includes('stroke="#FFFFFF" stroke-width="1"')) {
  fail('[charts] charts/stacked-bar.js missing mandatory 1px #FFFFFF segment separator stroke');
}

// 3. Verify JS syntax on all .js/.mjs files using node --check
const jsFiles = [
  ...walk(resolve(root, 'js')),
  ...walk(resolve(root, 'charts')),
  resolve(root, 'scripts/build.mjs'),
  resolve(root, 'scripts/verify.mjs')
].filter((f) => f.endsWith('.js') || f.endsWith('.mjs'));

for (const f of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  } catch (err) {
    fail(`[js-syntax] ${relative(root, f)}: ${err.stderr?.toString() || err.message}`);
  }
}

// 4. Runtime smoke test of charts/ ESM exports
const chartsMod = await import('../charts/index.js');
const expectedSeries = ['#162C4E', '#2848A9', '#287980', '#BDAE9B'];
if (JSON.stringify(chartsMod.DS_CHART_SERIES) !== JSON.stringify(expectedSeries)) {
  fail(`[charts] DS_CHART_SERIES mismatch: got ${JSON.stringify(chartsMod.DS_CHART_SERIES)}`);
}
const sparkSvg = chartsMod.renderSparkline([10, 20, 15, 30]);
if (!sparkSvg.startsWith('<svg') || !sparkSvg.includes('<path')) {
  fail('[charts] renderSparkline did not return valid SVG markup');
}
const smooth = chartsMod.smoothPath([[0, 0], [10, 10], [20, 5]]);
if (!smooth.startsWith('M 0.0 0.0 C ')) {
  fail(`[charts] smoothPath returned unexpected path: ${smooth}`);
}

// 5. Verify React TypeScript files compile strictly with tsc --noEmit
let tsCheckMethod = 'none';
const localTsc = resolve(root, 'node_modules/.bin/tsc');
try {
  execFileSync(localTsc, ['--noEmit', '-p', resolve(root, 'tsconfig.json')], { stdio: 'pipe' });
  tsCheckMethod = 'tsc --noEmit (strict)';
} catch (err) {
  if (err.code === 'ENOENT') {
    try {
      execFileSync('tsc', ['--noEmit', '-p', resolve(root, 'tsconfig.json')], { stdio: 'pipe' });
      tsCheckMethod = 'tsc --noEmit (strict)';
    } catch (err2) {
      fail(`[tsc] TypeScript check failed: ${err2.stdout?.toString() || err2.stderr?.toString() || err2.message}`);
      tsCheckMethod = 'tsc --noEmit (FAILED)';
    }
  } else {
    fail(`[tsc] TypeScript errors:\n${err.stdout?.toString() || err.stderr?.toString() || err.message}`);
    tsCheckMethod = 'tsc --noEmit (FAILED)';
  }
}

// 6. Bundle size report
function sizeReport(relPath) {
  const buf = readFileSync(resolve(root, relPath));
  const gz = gzipSync(buf, { level: 9 }).length;
  return { relPath, raw: buf.length, gz };
}

const cssDist = sizeReport('dist/ds.min.css');
const widgetsJs = sizeReport('js/widgets.js');
const chartFiles = ['charts/tokens.js', 'charts/line-band.js', 'charts/stacked-bar.js', 'charts/waterfall.js', 'charts/sparkline.js'].map(sizeReport);

if (cssDist.gz >= 10 * 1024) {
  fail(`[budget] dist/ds.min.css gzipped ${cssDist.gz} B exceeds 10 KB budget`);
}
if (widgetsJs.gz >= 2 * 1024) {
  fail(`[budget] js/widgets.js gzipped ${widgetsJs.gz} B exceeds 2 KB budget`);
}

console.log('dayfox-ds verification summary:');
console.log(`  Files audited:        ${files.length}`);
console.log(`  Anti-pill (no 999px): ${failures.some((f) => f.startsWith('[anti-pill]')) ? 'FAIL' : 'PASS'}`);
console.log(`  Anti-orange palette:  ${failures.some((f) => f.startsWith('[palette]')) ? 'FAIL' : 'PASS'}`);
console.log(`  Anti-italic headers:  ${failures.some((f) => f.startsWith('[anti-italic]')) ? 'FAIL' : 'PASS'}`);
console.log(`  Zero backdrop-filter: ${failures.some((f) => f.startsWith('[perf]')) ? 'FAIL' : 'PASS'}`);
console.log(`  TypeScript check:     ${tsCheckMethod}`);
console.log('\nBundle sizes:');
const fmt = (r) => `  ${r.relPath.padEnd(24)} ${String(r.raw).padStart(6)} B raw   ${String(r.gz).padStart(5)} B gzip (${(r.gz / 1024).toFixed(2)} KB)`;
console.log(fmt(cssDist));
console.log(fmt(widgetsJs));
for (const c of chartFiles) console.log(fmt(c));

if (failures.length > 0) {
  console.error('\nVerification FAILED:');
  for (const f of failures) console.error('  -', f);
  process.exit(1);
}

console.log('\nAll checks PASSED.');
