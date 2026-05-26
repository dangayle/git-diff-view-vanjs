/* eslint-disable @typescript-eslint/no-unnecessary-type-constraint */
import { _cacheMap, DiffFile, SplitSide, highlighter as buildInHighlighter } from "@git-diff-view/core";
import { diffFontSizeName } from "@git-diff-view/utils";
import { DiffModeEnum } from "../compat";
import van from "vanjs-core";

import { DiffSplitView } from "./DiffSplitView";
import { DiffUnifiedView } from "./DiffUnifiedView";
import { createDiffConfigStore, createDiffWidgetStore } from "./tools";

import type { DiffViewProps, DiffViewProps_1, DiffViewProps_2, DiffContext } from "./types";

_cacheMap.name = "@git-diff-view/vanjs";

export { SplitSide, DiffModeEnum };

export const version = __VERSION__;

export function DiffView<T>(props: DiffViewProps_1<T>): { element: HTMLElement; getDiffFileInstance: () => DiffFile | null; destroy: () => void };
export function DiffView<T>(props: DiffViewProps_2<T>): { element: HTMLElement; getDiffFileInstance: () => DiffFile | null; destroy: () => void };
export function DiffView<T>(props: DiffViewProps<T>): { element: HTMLElement; getDiffFileInstance: () => DiffFile | null; destroy: () => void } {
  const { div } = van.tags;

  // --- Create DiffFile instance ---
  let currentDiffFile: DiffFile | null = null;

  if (props.diffFile) {
    currentDiffFile = DiffFile.createInstance({});
    currentDiffFile._mergeFullBundle(props.diffFile._getFullBundle());
  } else if (props.data) {
    currentDiffFile = new DiffFile(
      props.data.oldFile?.fileName || "",
      props.data.oldFile?.content || "",
      props.data.newFile?.fileName || "",
      props.data.newFile?.content || "",
      props.data.hunks || [],
      props.data.oldFile?.fileLang || "",
      props.data.newFile?.fileLang || ""
    );
  }

  if (!currentDiffFile) {
    // Return empty element when no data is provided
    const empty = div();
    return {
      element: empty,
      getDiffFileInstance: () => null,
      destroy: () => {},
    };
  }

  // --- Initialize DiffFile ---
  // If passed a diffFile prop, register as a cloned instance
  if (props.diffFile && currentDiffFile) {
    props.diffFile._addClonedInstance(currentDiffFile);
  }

  currentDiffFile.initTheme(props.diffViewTheme);
  currentDiffFile.initRaw();
  currentDiffFile.buildSplitDiffLines();
  currentDiffFile.buildUnifiedDiffLines();

  // --- Syntax highlighting ---
  if (props.diffViewHighlight) {
    const registerHighlighter = props.registerHighlighter;
    if (registerHighlighter) {
      if (
        registerHighlighter.name !== currentDiffFile._getHighlighterName() ||
        registerHighlighter.type !== currentDiffFile._getHighlighterType() ||
        registerHighlighter.type !== "class"
      ) {
        currentDiffFile.initSyntax({ registerHighlighter });
      }
    } else if (
      (!currentDiffFile._getIsCloned() && currentDiffFile._getHighlighterName() !== buildInHighlighter.name) ||
      currentDiffFile._getHighlighterType() !== "class"
    ) {
      currentDiffFile.initSyntax();
    }
  }

  currentDiffFile.notifyAll();

  // --- Create stores ---
  const config = createDiffConfigStore(props, currentDiffFile.getId() || "");
  const widget = createDiffWidgetStore(config.refs);

  // Set initial widget state
  if (props.initialWidgetState) {
    widget.setWidget({
      side: props.initialWidgetState.side,
      lineNumber: props.initialWidgetState.lineNumber,
    });
  }

  // Mark as mounted
  config.store.mounted = true;

  // Collect all cleanup functions
  const cleanups: (() => void)[] = [];

  // --- Build DOM ---
  const diffFile = currentDiffFile;

  const ctx: DiffContext<T> = {
    config,
    widget,
    diffFile,
  };

  // Mode check: split mode if no mode specified or mode has Split bit set
  const isSplitMode = !props.diffViewMode || !!(props.diffViewMode & DiffModeEnum.Split);

  const innerContent = isSplitMode ? DiffSplitView(ctx) : DiffUnifiedView(ctx);

  const viewWrapper = div(
    {
      id: `diff-root${diffFile.getId()}`,
      class: "diff-view-wrapper" + (props.class ? ` ${props.class}` : ""),
      style: props.style || "",
    },
    innerContent
  );

  const styleRoot = div(
    {
      class: "diff-style-root",
      style: `${diffFontSizeName}: ${props.diffViewFontSize || 14}px`,
    },
    viewWrapper
  );

  // Set dom ref for hooks like useDomWidth
  config.dom.val = viewWrapper;

  const wrapper = div(
    {
      class: "diff-tailwindcss-wrapper",
      "data-component": "git-diff-view",
      "data-theme": diffFile._getTheme?.() || "light",
      "data-version": __VERSION__,
      "data-highlighter": diffFile._getHighlighterName?.() || "",
    },
    styleRoot
  );

  // Subscribe to keep data attributes in sync
  const unsubAttrSync = diffFile.subscribe(() => {
    wrapper.setAttribute("data-theme", diffFile._getTheme?.() || "light");
    wrapper.setAttribute("data-highlighter", diffFile._getHighlighterName?.() || "");
  });
  cleanups.push(unsubAttrSync);

  return {
    element: wrapper,
    getDiffFileInstance: () => currentDiffFile,
    destroy: () => {
      cleanups.forEach((fn) => fn());
      cleanups.length = 0;
    },
  };
}
