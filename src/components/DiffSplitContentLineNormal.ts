import { checkDiffLineIncludeChange, DiffLineType, SplitSide } from "@git-diff-view/core";
import {
  diffAsideWidthName,
  emptyBGName,
  getContentBG,
  getLineNumberBG,
  plainLineNumberColorName,
} from "@git-diff-view/utils";
import { expandLineNumberColorName } from "../compat";
import van from "vanjs-core";

import { DiffSplitAddWidget } from "./DiffAddWidget";
import { DiffContent } from "./DiffContent";

import type { DiffFile } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, span } = van.tags;

export const DiffSplitContentLine = (
  ctx: DiffContext,
  props: {
    index: number;
    side: SplitSide;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const enableAddWidget = () => ctx.config.store.enableAddWidget;
  const enableHighlight = () => ctx.config.store.enableHighlight;
  const onAddWidgetClick = ctx.config.refs.onAddWidgetClick;

  const getCurrentLine = () =>
    props.side === SplitSide.old
      ? props.diffFile.getSplitLeftLine(props.index)
      : props.diffFile.getSplitRightLine(props.index);

  const getCurrentSyntaxLine = () => {
    const line = getCurrentLine();
    return props.side === SplitSide.old
      ? props.diffFile.getOldSyntaxLine(line?.lineNumber || 0)
      : props.diffFile.getNewSyntaxLine(line?.lineNumber || 0);
  };

  const getCurrentPlainLine = () => {
    const line = getCurrentLine();
    return props.side === SplitSide.old
      ? props.diffFile.getOldPlainLine(line?.lineNumber || 0)
      : props.diffFile.getNewPlainLine(line?.lineNumber || 0);
  };

  // Reactive state for syntax/plain lines that can update when diffFile changes
  const currentSyntaxLine = van.state(getCurrentSyntaxLine());
  const currentPlainLine = van.state(getCurrentPlainLine());

  const init = () => {
    currentSyntaxLine.val = getCurrentSyntaxLine();
    currentPlainLine.val = getCurrentPlainLine();
  };

  // Subscribe to diffFile changes for syntax highlighting updates
  init();
  const unsub = props.diffFile.subscribe(init);

  // Store unsub for potential future cleanup
  void unsub;

  const onOpenAddWidget = (lineNumber: number, side: SplitSide) => {
    ctx.widget.setWidget({ side, lineNumber });
  };

  // Static computation at render time — these don't change after initial render
  const currentLine = getCurrentLine();

  if (currentLine?.isHidden) {
    // Hidden lines return nothing
    return document.createComment("hidden");
  }

  const currentLineHasContent = !!currentLine?.lineNumber;
  const currentLineHasDiff = !!currentLine?.diff;
  const currentLineHasChange = checkDiffLineIncludeChange(currentLine?.diff);
  const isAdded = currentLine?.diff?.type === DiffLineType.Add;
  const isDelete = currentLine?.diff?.type === DiffLineType.Delete;

  const dataState = currentLineHasDiff || !currentLineHasContent ? "diff" : "plain";

  if (currentLineHasContent) {
    const lineNumTd = td(
      {
        class: `diff-line-${SplitSide[props.side]}-num sticky left-0 z-[1] w-[1%] min-w-[40px] select-none pl-[10px] pr-[10px] text-right align-top`,
        style: `background-color: ${getLineNumberBG(isAdded, isDelete, currentLineHasDiff)}; color: var(${currentLineHasDiff ? plainLineNumberColorName : expandLineNumberColorName}); width: var(${diffAsideWidthName}); min-width: var(${diffAsideWidthName}); max-width: var(${diffAsideWidthName})`,
      },
      ...(currentLineHasDiff && enableAddWidget()
        ? [
            DiffSplitAddWidget({
              index: props.index,
              lineNumber: currentLine?.lineNumber || 0,
              side: props.side,
              diffFile: props.diffFile,
              onOpenAddWidget,
              onWidgetClick: { current: onAddWidgetClick },
              class: "absolute left-[100%] z-[1] translate-x-[-50%]",
            }),
          ]
        : []),
      span(
        {
          "data-line-num": String(currentLine?.lineNumber),
          ...(currentLineHasChange ? {} : { style: "opacity: 0.5" }),
        },
        String(currentLine?.lineNumber)
      )
    );

    const contentTd = td(
      {
        class: `diff-line-${SplitSide[props.side]}-content pr-[10px] align-top`,
        style: `background-color: ${getContentBG(isAdded, isDelete, currentLineHasDiff)}`,
      },
      DiffContent({
        enableWrap: false,
        diffFile: props.diffFile,
        rawLine: currentLine?.value || "",
        diffLine: currentLine?.diff,
        plainLine: currentPlainLine.val,
        syntaxLine: currentSyntaxLine.val,
        enableHighlight: !!enableHighlight(),
      })
    );

    return tr(
      {
        "data-line": String(props.lineNumber),
        "data-state": dataState,
        "data-side": SplitSide[props.side],
        class: "diff-line group",
      },
      lineNumTd,
      contentTd
    );
  } else {
    // Empty placeholder (no content on this side)
    return tr(
      {
        "data-line": String(props.lineNumber),
        "data-state": dataState,
        "data-side": SplitSide[props.side],
        class: "diff-line",
      },
      td(
        {
          class: `diff-line-${SplitSide[props.side]}-placeholder select-none`,
          style: `background-color: var(${emptyBGName})`,
          colspan: "2",
        },
        span("\u2002") // &ensp;
      )
    );
  }
};
