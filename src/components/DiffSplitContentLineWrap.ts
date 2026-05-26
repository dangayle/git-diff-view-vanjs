import { checkDiffLineIncludeChange, DiffLineType, SplitSide } from "@git-diff-view/core";
import {
  borderColorName,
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

const { tr, td, span, div } = van.tags;

export const DiffSplitContentLine = (
  ctx: DiffContext,
  props: {
    index: number;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const enableAddWidget = () => ctx.config.store.enableAddWidget;
  const enableHighlight = () => ctx.config.store.enableHighlight;
  const onAddWidgetClick = ctx.config.refs.onAddWidgetClick;
  const setWidget = ctx.widget.setWidget;

  const currentOldLine = props.diffFile.getSplitLeftLine(props.index);
  const currentNewLine = props.diffFile.getSplitRightLine(props.index);

  const hasDiff = !!currentOldLine?.diff || !!currentNewLine?.diff;
  const hasChange = checkDiffLineIncludeChange(currentOldLine?.diff) || checkDiffLineIncludeChange(currentNewLine?.diff);
  const hasHidden = currentOldLine?.isHidden && currentNewLine?.isHidden;
  const oldLineIsDelete = currentOldLine?.diff?.type === DiffLineType.Delete;
  const newLineIsAdded = currentNewLine?.diff?.type === DiffLineType.Add;

  if (hasHidden) {
    return div({ style: "display: contents" });
  }

  // Syntax/plain line data (can update asynchronously via highlighter)
  const getOldSyntaxLine = () => props.diffFile.getOldSyntaxLine(currentOldLine?.lineNumber || 0);
  const getNewSyntaxLine = () => props.diffFile.getNewSyntaxLine(currentNewLine?.lineNumber || 0);
  const getOldPlainLine = () => props.diffFile.getOldPlainLine(currentOldLine?.lineNumber || 0);
  const getNewPlainLine = () => props.diffFile.getNewPlainLine(currentNewLine?.lineNumber || 0);

  const oldSyntaxLine = van.state(getOldSyntaxLine());
  const newSyntaxLine = van.state(getNewSyntaxLine());
  const oldPlainLine = van.state(getOldPlainLine());
  const newPlainLine = van.state(getNewPlainLine());

  const init = () => {
    oldSyntaxLine.val = getOldSyntaxLine();
    newSyntaxLine.val = getNewSyntaxLine();
    oldPlainLine.val = getOldPlainLine();
    newPlainLine.val = getNewPlainLine();
  };

  init();
  const unsub = props.diffFile.subscribe(init);
  void unsub;

  const onOpenAddWidget = (lineNumber: number, side: SplitSide) => setWidget({ side, lineNumber });

  // Build old side cells
  const oldCells: HTMLElement[] = [];
  if (currentOldLine?.lineNumber) {
    oldCells.push(
      td(
        {
          class: "diff-line-old-num group relative w-[1%] min-w-[40px] select-none pl-[10px] pr-[10px] text-right align-top",
          style: `background-color: ${getLineNumberBG(false, oldLineIsDelete, hasDiff)}; color: var(${hasDiff ? plainLineNumberColorName : expandLineNumberColorName})`,
          "data-side": SplitSide[SplitSide.old],
        },
        ...(hasDiff && enableAddWidget()
          ? [
              DiffSplitAddWidget({
                index: props.index,
                lineNumber: currentOldLine.lineNumber,
                side: SplitSide.old,
                diffFile: props.diffFile,
                onWidgetClick: { current: onAddWidgetClick },
                class: "absolute left-[100%] z-[1] translate-x-[-50%]",
                onOpenAddWidget,
              }),
            ]
          : []),
        span(
          {
            "data-line-num": String(currentOldLine.lineNumber),
            ...(hasChange ? {} : { style: "opacity: 0.5" }),
          },
          String(currentOldLine.lineNumber)
        )
      ),
      td(
        {
          class: "diff-line-old-content group relative pr-[10px] align-top",
          style: `background-color: ${getContentBG(false, oldLineIsDelete, hasDiff)}`,
          "data-side": SplitSide[SplitSide.old],
        },
        ...(hasDiff && enableAddWidget()
          ? [
              DiffSplitAddWidget({
                index: props.index,
                lineNumber: currentOldLine.lineNumber,
                side: SplitSide.old,
                diffFile: props.diffFile,
                onWidgetClick: { current: onAddWidgetClick },
                class: "absolute right-[100%] z-[1] translate-x-[50%]",
                onOpenAddWidget,
              }),
            ]
          : []),
        DiffContent({
          enableWrap: true,
          diffFile: props.diffFile,
          rawLine: currentOldLine.value || "",
          diffLine: currentOldLine.diff,
          plainLine: oldPlainLine.val,
          syntaxLine: oldSyntaxLine.val,
          enableHighlight: !!enableHighlight(),
        })
      )
    );
  } else {
    oldCells.push(
      td(
        {
          class: "diff-line-old-placeholder select-none",
          style: `background-color: var(${emptyBGName})`,
          colspan: "2",
        },
        span("\u2002")
      )
    );
  }

  // Build new side cells
  const newCells: HTMLElement[] = [];
  if (currentNewLine?.lineNumber) {
    newCells.push(
      td(
        {
          class: "diff-line-new-num group relative w-[1%] min-w-[40px] select-none border-l-[1px] pl-[10px] pr-[10px] text-right align-top",
          style: `background-color: ${getLineNumberBG(newLineIsAdded, false, hasDiff)}; color: var(${hasDiff ? plainLineNumberColorName : expandLineNumberColorName}); border-left-color: var(${borderColorName}); border-left-style: solid`,
          "data-side": SplitSide[SplitSide.new],
        },
        ...(hasDiff && enableAddWidget()
          ? [
              DiffSplitAddWidget({
                index: props.index,
                lineNumber: currentNewLine.lineNumber,
                side: SplitSide.new,
                diffFile: props.diffFile,
                onWidgetClick: { current: onAddWidgetClick },
                class: "absolute left-[100%] z-[1] translate-x-[-50%]",
                onOpenAddWidget,
              }),
            ]
          : []),
        span(
          {
            "data-line-num": String(currentNewLine.lineNumber),
            ...(hasChange ? {} : { style: "opacity: 0.5" }),
          },
          String(currentNewLine.lineNumber)
        )
      ),
      td(
        {
          class: "diff-line-new-content group relative pr-[10px] align-top",
          style: `background-color: ${getContentBG(newLineIsAdded, false, hasDiff)}`,
          "data-side": SplitSide[SplitSide.new],
        },
        ...(hasDiff && enableAddWidget()
          ? [
              DiffSplitAddWidget({
                index: props.index,
                lineNumber: currentNewLine.lineNumber,
                side: SplitSide.new,
                diffFile: props.diffFile,
                onWidgetClick: { current: onAddWidgetClick },
                class: "absolute right-[100%] z-[1] translate-x-[50%]",
                onOpenAddWidget,
              }),
            ]
          : []),
        DiffContent({
          enableWrap: true,
          diffFile: props.diffFile,
          rawLine: currentNewLine.value || "",
          diffLine: currentNewLine.diff,
          plainLine: newPlainLine.val,
          syntaxLine: newSyntaxLine.val,
          enableHighlight: !!enableHighlight(),
        })
      )
    );
  } else {
    newCells.push(
      td(
        {
          class: "diff-line-new-placeholder select-none border-l-[1px] p-0",
          style: `background-color: var(${emptyBGName}); border-left-color: var(${borderColorName}); border-left-style: solid`,
          colspan: "2",
        },
        span("\u2002")
      )
    );
  }

  return tr(
    {
      "data-line": String(props.lineNumber),
      "data-state": hasDiff ? "diff" : "plain",
      class: "diff-line",
    },
    ...oldCells,
    ...newCells
  );
};
