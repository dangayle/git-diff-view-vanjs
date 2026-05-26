# @dangayle/git-diff-view-vanjs

[![CI](https://github.com/dangayle/git-diff-view-vanjs/actions/workflows/ci.yml/badge.svg)](https://github.com/dangayle/git-diff-view-vanjs/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@dangayle/git-diff-view-vanjs)](https://www.npmjs.com/package/@dangayle/git-diff-view-vanjs)
[![npm downloads](https://img.shields.io/npm/dm/@dangayle/git-diff-view-vanjs)](https://www.npmjs.com/package/@dangayle/git-diff-view-vanjs)
[![license](https://img.shields.io/npm/l/@dangayle/git-diff-view-vanjs)](./LICENSE)

VanJS rendering layer for [@git-diff-view/core](https://github.com/MrWangJustToDo/git-diff-view). Provides a high-performance git diff view component using [VanJS](https://vanjs.org) for reactive DOM rendering — no virtual DOM, no framework overhead.

## Install

```bash
pnpm add @dangayle/git-diff-view-vanjs vanjs-core vanjs-ext
```

### Peer dependencies

| Package | Version |
|---------|---------|
| [`vanjs-core`](https://www.npmjs.com/package/vanjs-core) | `^1.5.0` |
| [`vanjs-ext`](https://www.npmjs.com/package/vanjs-ext) | `^0.6.0` |

These are required and must be installed alongside this package.

## Usage

```typescript
import { DiffView, DiffModeEnum, SplitSide } from "@dangayle/git-diff-view-vanjs";
import "@dangayle/git-diff-view-vanjs/styles/diff-view.css";
import van from "vanjs-core";

const { element, getDiffFileInstance, destroy } = DiffView({
  data: {
    oldFile: { fileName: "app.ts", fileLang: "typescript", content: oldContent },
    newFile: { fileName: "app.ts", fileLang: "typescript", content: newContent },
    hunks: diffHunks, // unified diff strings from @git-diff-view/file or git
  },
  diffViewMode: DiffModeEnum.SplitGitHub,
  diffViewWrap: false,
  diffViewHighlight: true,
  diffViewFontSize: 14,
  diffViewTheme: "light",
  diffViewAddWidget: true,
  onAddWidgetClick: (lineNumber, side) => {
    console.log(`Line ${lineNumber}, side ${SplitSide[side]}`);
  },
});

van.add(document.getElementById("app")!, element);

// Clean up when done
destroy();
```

### Generating hunks from file content

If you have old and new file content but no diff hunks, use `@git-diff-view/file`:

```bash
pnpm add @git-diff-view/file
```

```typescript
import { generateDiffFile } from "@git-diff-view/file";

const diffFile = generateDiffFile(
  "old.ts", oldContent,
  "new.ts", newContent,
  "typescript", "typescript",
);

// Pass the generated hunks to DiffView
const { element } = DiffView({
  data: {
    oldFile: { fileName: "old.ts", fileLang: "typescript", content: oldContent },
    newFile: { fileName: "new.ts", fileLang: "typescript", content: newContent },
    hunks: diffFile._diffList,
  },
});
```

## Features

- **Split view** — side-by-side diff (GitHub and GitLab modes)
- **Unified view** — single-column diff
- **Line wrapping** — toggle via `diffViewWrap`
- **Syntax highlighting** — via lowlight (highlight.js)
- **Hunk expand/collapse** — expand hidden context lines
- **Add widget** — "+" button for inline comments or custom UI
- **Multi-line selection** — via `DiffViewWithMultiSelect`
- **Light and dark themes** — via `diffViewTheme`
- **Imperative API** — returns `{ element, getDiffFileInstance, destroy }`

## API

### `DiffView(props)`

Creates a diff view and returns `{ element, getDiffFileInstance, destroy }`.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `{ oldFile, newFile, hunks }` | — | Diff data (provide this or `diffFile`) |
| `diffFile` | `DiffFile` | — | Pre-built DiffFile instance |
| `diffViewMode` | `DiffModeEnum` | `SplitGitHub` | `SplitGitHub`, `SplitGitLab`, or `Unified` |
| `diffViewWrap` | `boolean` | `false` | Enable line wrapping |
| `diffViewHighlight` | `boolean` | `true` | Enable syntax highlighting |
| `diffViewFontSize` | `number` | `14` | Font size in pixels |
| `diffViewTheme` | `"light" \| "dark"` | `"light"` | Color theme |
| `diffViewAddWidget` | `boolean` | `false` | Show "+" button on hover |
| `renderWidgetLine` | `(args) => HTMLElement` | — | Custom widget renderer |
| `renderExtendLine` | `(args) => HTMLElement` | — | Custom extend line renderer |
| `onAddWidgetClick` | `(lineNumber, side) => void` | — | Widget button click handler |
| `class` | `string` | — | Additional CSS class |
| `style` | `string` | — | Inline styles |

### `DiffViewWithMultiSelect(props)`

Wraps `DiffView` with multi-line selection support. Returns `{ element, getDiffFileInstance, getSelectionResult, getSelectionState, clearSelection, setPreselectedLines, destroy }`.

Additional props: `enableMultiSelect`, `onMultiSelectComplete`, `onMultiSelectChange`, `scopeMultiSelectToHunk`.

### Re-exports

This package re-exports everything from `@git-diff-view/core`, so you can import `DiffFile`, `SplitSide`, etc. directly:

```typescript
import { DiffFile, SplitSide, DiffModeEnum } from "@dangayle/git-diff-view-vanjs";
```

## Development

```bash
pnpm install
pnpm build        # Vite lib build (ESM + CJS)
pnpm test         # Vitest (49 tests)
pnpm typecheck    # tsc --noEmit
```

## License

MIT — based on [git-diff-view](https://github.com/MrWangJustToDo/git-diff-view) by MrWangJustToDo.
