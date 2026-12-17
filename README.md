# dayfox-ds

A lightweight, high-performance personal design system and component library inspired by the **Dayfox Crisp** terminal theme and [calebtuttle.github.io](https://calebtuttle.github.io/).

## Core Principles

- **Universal consumption:** Zero-build plain HTML + CSS + vanilla JS **and** strict typed React + TypeScript wrappers.
- **CSS-first performance:** Core CSS bundle (`dist/ds.min.css`) is ~4 KB gzipped, wrapped in `@layer ds` with `:where()` selectors for effortless overrides.
- **Native HTML primitives first:** `<details>`, `<dialog>`, Popover API, and native form controls require **0 KB JS**.
- **CVD-safe, zero-orange palette:** Ordered chart series (`#162C4E` → `#2848A9` → `#287980` → `#BDAE9B`, alert `#A5222F`) verified across Deuteranopia, Protanopia, Tritanopia, and monotonic grayscale lightness.
- **Strict anti-pill & upright typography:** Zero `border-radius: 999px` capsules and zero italicized subheaders.

## Quick Start (Plain HTML)

```html
<link rel="stylesheet" href="./dist/ds.min.css" />
<script type="module">
  import { initWidgets } from './js/widgets.js';
  import { mountLineBandChart } from './charts/index.js';
  initWidgets();
</script>
```

Enable compact density on `<html>` or any container:

```html
<html data-density="compact">
```

## Quick Start (React + TypeScript)

```tsx
import 'dayfox-ds/css';
import { Container, PageHead, Grid, KpiCard, LineBandChart } from 'dayfox-ds/react';

export function Overview() {
  return (
    <Container>
      <PageHead title="Cash Flow" subtitle="2026 Personal Ledger" />
      <Grid variant="4">
        <KpiCard label="Monthly Burn" value="$3,418" delta="-3.2% YoY" deltaTone="teal" />
      </Grid>
    </Container>
  );
}
```

## Fonts (Zero CLS)

`css/tokens.css` includes metric-matched fallback `@font-face` descriptors (`Newsreader Fallback`, `Inter Fallback`, `JetBrains Mono Fallback`). For self-hosted Latin-subset WOFF2 files, place them in `fonts/` and import `dayfox-ds/fonts`.

## Scripts

- `npm run build` — Bundles and minifies `css/` into `dist/ds.min.css` and enforces the `<10 KB` gzipped budget.
- `npm run verify` — Audits anti-pill, anti-orange, anti-italic, JS syntax, and bundle size invariants.
# design-system-1
