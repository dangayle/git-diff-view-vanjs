import { SplitSide } from "@git-diff-view/core";
import { borderColorName, emptyBGName } from "@git-diff-view/utils";
import van from "vanjs-core";

import type { DiffFile } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, div } = van.tags;

export const DiffSplitWidgetLine = (
  ctx: DiffContext,
  props: {
    index: number;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const renderWidget = ctx.config.refs.renderWidgetLine;
  const setWidget = ctx.widget.setWidget;

  const oldLine = () => props.diffFile.getSplitLeftLine(props.index);
  const newLine = () => props.diffFile.getSplitRightLine(props.index);

  const oldLineWidget = () =>
    oldLine()?.lineNumber &&
    ctx.widget.store.side === SplitSide.old &&
    ctx.widget.store.lineNumber === oldLine()?.lineNumber;

  const newLineWidget = () =>
    newLine()?.lineNumber &&
    ctx.widget.store.side === SplitSide.new &&
    ctx.widget.store.lineNumber === newLine()?.lineNumber;

  const currentIsShow = () =>
    (!!oldLineWidget() || !!newLineWidget()) && !oldLine()?.isHidden && !newLine()?.isHidden && !!renderWidget;

  const onCloseWidget = () => setWidget({});

  const container = div({ style: "display: contents" });

  van.derive(() => {
    const isShow = currentIsShow();

    container.innerHTML = "";

    if (!isShow) return;

    // Build old side cell
    let oldCell: HTMLElement;
    if (oldLineWidget() && renderWidget) {
      const content = renderWidget({
        diffFile: props.diffFile,
        side: SplitSide.old,
        lineNumber: oldLine()?.lineNumber || 0,
        onClose: onCloseWidget,
      });
      oldCell = td(
        { class: "diff-line-widget-old-content p-0", colspan: "2" },
        div({ class: "diff-line-widget-wrapper" }, content)
      );
    } else {
      oldCell = td({
        class: "diff-line-widget-old-placeholder select-none p-0",
        style: `background-color: var(${emptyBGName})`,
        colspan: "2",
      });
    }

    // Build new side cell
    let newCell: HTMLElement;
    if (newLineWidget() && renderWidget) {
      const content = renderWidget({
        diffFile: props.diffFile,
        side: SplitSide.new,
        lineNumber: newLine()?.lineNumber || 0,
        onClose: onCloseWidget,
      });
      newCell = td(
        {
          class: "diff-line-widget-new-content border-l-[1px] p-0",
          colspan: "2",
          style: `border-left-color: var(${borderColorName}); border-left-style: solid`,
        },
        div({ class: "diff-line-widget-wrapper" }, content)
      );
    } else {
      newCell = td({
        class: "diff-line-widget-new-placeholder select-none border-l-[1px] p-0",
        style: `background-color: var(${emptyBGName}); border-left-color: var(${borderColorName}); border-left-style: solid`,
        colspan: "2",
      });
    }

    const row = tr(
      {
        "data-line": `${props.lineNumber}-widget`,
        "data-state": "widget",
        class: "diff-line diff-line-widget",
      },
      oldCell,
      newCell
    );
    container.appendChild(row);
  });

  return container;
};
