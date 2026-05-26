import { checkDiffLineIncludeChange, SplitSide } from "@git-diff-view/core";
import {
  addContentBGName,
  addLineNumberBGName,
  delContentBGName,
  delLineNumberBGName,
  diffAsideWidthName,
  expandContentBGName,
  plainContentBGName,
  plainLineNumberBGName,
  plainLineNumberColorName,
} from "@git-diff-view/utils";
import { expandLineNumberColorName } from "../compat";
import van from "vanjs-core";

import { DiffUnifiedAddWidget } from "./DiffAddWidget";
import { DiffContent } from "./DiffContent";

import type { DiffFile, DiffLine, File } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, span, div } = van.tags;

const numCellWidth = `calc(calc(var(${diffAsideWidthName}) + 5px) * 2)`;

const DiffUnifiedOldLine = (props: {
  index: number;
  lineNumber: number;
  rawLine: string;
  diffFile: DiffFile;
  enableWrap: boolean;
  enableAddWidget: boolean;
  enableHighlight: boolean;
  plainLine?: File["plainFile"][number];
  syntaxLine?: File["syntaxFile"][number];
  diffLine?: DiffLine;
  onOpenAddWidget: (lineNumber: number, side: SplitSide) => void;
  onAddWidgetClick?: (lineNumber: number, side: SplitSide) => void;
}) => {
  return tr(
    { "data-line": String(props.index), "data-state": "diff", class: "diff-line group" },
    td(
      {
        class: "diff-line-num sticky left-0 z-[1] w-[1%] min-w-[100px] select-none whitespace-nowrap pl-[10px] pr-[10px] text-right align-top",
        style: `color: var(${plainLineNumberColorName}); background-color: var(${delLineNumberBGName}); width: ${numCellWidth}; max-width: ${numCellWidth}; min-width: ${numCellWidth}`,
      },
      ...(props.enableAddWidget
        ? [
            DiffUnifiedAddWidget({
              index: props.index - 1,
              lineNumber: props.lineNumber,
              diffFile: props.diffFile,
              side: SplitSide.old,
              onWidgetClick: { current: props.onAddWidgetClick },
              onOpenAddWidget: props.onOpenAddWidget,
            }),
          ]
        : []),
      div(
        { class: "flex" },
        span({ "data-line-old-num": String(props.lineNumber), class: "inline-block w-[50%]" }, String(props.lineNumber)),
        span({ class: "w-[10px] shrink-0" }),
        span({ class: "inline-block w-[50%]" })
      )
    ),
    td(
      {
        class: "diff-line-content pr-[10px] align-top",
        style: `background-color: var(${delContentBGName})`,
      },
      DiffContent({
        enableWrap: props.enableWrap,
        diffFile: props.diffFile,
        enableHighlight: props.enableHighlight,
        rawLine: props.rawLine,
        diffLine: props.diffLine,
        plainLine: props.plainLine,
        syntaxLine: props.syntaxLine,
      })
    )
  );
};

const DiffUnifiedNewLine = (props: {
  index: number;
  lineNumber: number;
  rawLine: string;
  diffFile: DiffFile;
  enableWrap: boolean;
  enableAddWidget: boolean;
  enableHighlight: boolean;
  plainLine?: File["plainFile"][number];
  syntaxLine?: File["syntaxFile"][number];
  diffLine?: DiffLine;
  onOpenAddWidget: (lineNumber: number, side: SplitSide) => void;
  onAddWidgetClick?: (lineNumber: number, side: SplitSide) => void;
}) => {
  return tr(
    { "data-line": String(props.index), "data-state": "diff", class: "diff-line group" },
    td(
      {
        class: "diff-line-num sticky left-0 z-[1] w-[1%] min-w-[100px] select-none whitespace-nowrap pl-[10px] pr-[10px] text-right align-top",
        style: `color: var(${plainLineNumberColorName}); background-color: var(${addLineNumberBGName}); width: ${numCellWidth}; max-width: ${numCellWidth}; min-width: ${numCellWidth}`,
      },
      ...(props.enableAddWidget
        ? [
            DiffUnifiedAddWidget({
              index: props.index - 1,
              lineNumber: props.lineNumber,
              diffFile: props.diffFile,
              side: SplitSide.new,
              onWidgetClick: { current: props.onAddWidgetClick },
              onOpenAddWidget: props.onOpenAddWidget,
            }),
          ]
        : []),
      div(
        { class: "flex" },
        span({ class: "inline-block w-[50%]" }),
        span({ class: "w-[10px] shrink-0" }),
        span({ "data-line-new-num": String(props.lineNumber), class: "inline-block w-[50%]" }, String(props.lineNumber))
      )
    ),
    td(
      {
        class: "diff-line-content pr-[10px] align-top",
        style: `background-color: var(${addContentBGName})`,
      },
      DiffContent({
        enableWrap: props.enableWrap,
        diffFile: props.diffFile,
        enableHighlight: props.enableHighlight,
        rawLine: props.rawLine,
        diffLine: props.diffLine,
        plainLine: props.plainLine,
        syntaxLine: props.syntaxLine,
      })
    )
  );
};

export const DiffUnifiedContentLine = (
  ctx: DiffContext,
  props: {
    index: number;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const enableWrap = () => ctx.config.store.enableWrap;
  const enableAddWidget = () => ctx.config.store.enableAddWidget;
  const enableHighlight = () => ctx.config.store.enableHighlight;
  const onAddWidgetClick = ctx.config.refs.onAddWidgetClick;
  const setWidget = ctx.widget.setWidget;

  const unifiedItem = props.diffFile.getUnifiedLine(props.index);

  if (!unifiedItem) {
    return div({ style: "display: contents" });
  }

  const hasHidden = unifiedItem.isHidden;
  if (hasHidden) {
    return div({ style: "display: contents" });
  }

  const hasChange = checkDiffLineIncludeChange(unifiedItem.diff);

  // Syntax/plain line data
  const getSyntaxLine = () => {
    return unifiedItem.oldLineNumber
      ? props.diffFile.getOldSyntaxLine(unifiedItem.oldLineNumber)
      : props.diffFile.getNewSyntaxLine(unifiedItem.newLineNumber || 0);
  };

  const getPlainLine = () => {
    return unifiedItem.oldLineNumber
      ? props.diffFile.getOldPlainLine(unifiedItem.oldLineNumber)
      : props.diffFile.getNewPlainLine(unifiedItem.newLineNumber || 0);
  };

  const currentSyntaxLine = van.state(getSyntaxLine());
  const currentPlainLine = van.state(getPlainLine());

  const init = () => {
    currentSyntaxLine.val = getSyntaxLine();
    currentPlainLine.val = getPlainLine();
  };

  init();
  const unsub = props.diffFile.subscribe(init);
  void unsub;

  const onClickAddWidget = (lineNumber: number, side: SplitSide) => setWidget({ side, lineNumber });

  if (hasChange) {
    // Line with changes (add or delete)
    if (unifiedItem.oldLineNumber) {
      // Old (deleted) line
      return DiffUnifiedOldLine({
        index: props.lineNumber,
        lineNumber: unifiedItem.oldLineNumber,
        rawLine: unifiedItem.value || "",
        diffFile: props.diffFile,
        diffLine: unifiedItem.diff,
        plainLine: currentPlainLine.val,
        syntaxLine: currentSyntaxLine.val,
        enableWrap: !!enableWrap(),
        enableAddWidget: !!enableAddWidget(),
        enableHighlight: !!enableHighlight(),
        onOpenAddWidget: onClickAddWidget,
        onAddWidgetClick,
      });
    } else {
      // New (added) line
      return DiffUnifiedNewLine({
        index: props.lineNumber,
        lineNumber: unifiedItem.newLineNumber || 0,
        rawLine: unifiedItem.value || "",
        diffFile: props.diffFile,
        diffLine: unifiedItem.diff,
        plainLine: currentPlainLine.val,
        syntaxLine: currentSyntaxLine.val,
        enableWrap: !!enableWrap(),
        enableAddWidget: !!enableAddWidget(),
        enableHighlight: !!enableHighlight(),
        onOpenAddWidget: onClickAddWidget,
        onAddWidgetClick,
      });
    }
  }

  // Plain/unchanged line — both old and new line numbers shown
  return tr(
    {
      "data-line": String(props.lineNumber),
      "data-state": unifiedItem.diff ? "diff" : "plain",
      class: "diff-line group",
    },
    td(
      {
        class: "diff-line-num sticky left-0 z-[1] w-[1%] min-w-[100px] select-none whitespace-nowrap pl-[10px] pr-[10px] text-right align-top",
        style: `color: var(${unifiedItem.diff ? plainLineNumberColorName : expandLineNumberColorName}); background-color: ${unifiedItem.diff ? `var(${plainLineNumberBGName})` : `var(${expandContentBGName})`}; width: ${numCellWidth}; max-width: ${numCellWidth}; min-width: ${numCellWidth}`,
      },
      ...(enableAddWidget() && unifiedItem.diff
        ? [
            DiffUnifiedAddWidget({
              index: props.lineNumber - 1,
              lineNumber: unifiedItem.newLineNumber || 0,
              diffFile: props.diffFile,
              side: SplitSide.new,
              onWidgetClick: { current: onAddWidgetClick },
              onOpenAddWidget: onClickAddWidget,
            }),
          ]
        : []),
      div(
        { class: "flex opacity-[0.5]" },
        span(
          { "data-line-old-num": String(unifiedItem.oldLineNumber || 0), class: "inline-block w-[50%]" },
          String(unifiedItem.oldLineNumber || 0)
        ),
        span({ class: "w-[10px] shrink-0" }),
        span(
          { "data-line-new-num": String(unifiedItem.newLineNumber || 0), class: "inline-block w-[50%]" },
          String(unifiedItem.newLineNumber || 0)
        )
      )
    ),
    td(
      {
        class: "diff-line-content pr-[10px] align-top",
        style: `background-color: ${unifiedItem.diff ? `var(${plainContentBGName})` : `var(${expandContentBGName})`}`,
      },
      DiffContent({
        enableWrap: !!enableWrap(),
        diffFile: props.diffFile,
        rawLine: unifiedItem.value || "",
        diffLine: unifiedItem.diff,
        plainLine: currentPlainLine.val,
        syntaxLine: currentSyntaxLine.val,
        enableHighlight: !!enableHighlight(),
      })
    )
  );
};
