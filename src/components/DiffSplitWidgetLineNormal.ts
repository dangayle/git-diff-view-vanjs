import { SplitSide } from "@git-diff-view/core";
import { emptyBGName } from "@git-diff-view/utils";
import van from "vanjs-core";

import { useDomWidth, useSyncHeight } from "../hooks";

import type { DiffFile } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, div } = van.tags;

export const DiffSplitWidgetLine = (
  ctx: DiffContext,
  props: {
    index: number;
    side: SplitSide;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const renderWidget = ctx.config.refs.renderWidgetLine;
  const setWidget = ctx.widget.setWidget;

  const oldLine = () => props.diffFile.getSplitLeftLine(props.index);
  const newLine = () => props.diffFile.getSplitRightLine(props.index);

  const oldLineWidget = () =>
    !!oldLine()?.lineNumber &&
    ctx.widget.store.side === SplitSide.old &&
    ctx.widget.store.lineNumber === oldLine()?.lineNumber;

  const newLineWidget = () =>
    !!newLine()?.lineNumber &&
    ctx.widget.store.side === SplitSide.new &&
    ctx.widget.store.lineNumber === newLine()?.lineNumber;

  const currentLine = () => (props.side === SplitSide.old ? oldLine() : newLine());
  const currentIsHidden = () => currentLine()?.isHidden;

  const lineSelector = () => `div[data-line="${props.lineNumber}-widget-content"]`;
  const lineWrapperSelector = () => `tr[data-line="${props.lineNumber}-widget"]`;
  const wrapperSelector = () =>
    props.side === SplitSide.old ? ".old-diff-table-wrapper" : ".new-diff-table-wrapper";

  const currentWidget = () => (props.side === SplitSide.old ? oldLineWidget() : newLineWidget());

  const observeSide = () =>
    SplitSide[currentWidget() ? props.side : props.side === SplitSide.old ? SplitSide.new : SplitSide.old];

  const currentIsShow = () =>
    (!!oldLineWidget() || !!newLineWidget()) && !currentIsHidden() && !!renderWidget;

  const currentEnable = () => currentWidget() && !!currentIsShow();

  const onCloseWidget = () => setWidget({});

  useSyncHeight({
    id: () => ctx.config.store.id,
    dom: () => ctx.config.dom.val,
    mounted: () => ctx.config.store.mounted,
    selector: lineSelector,
    wrapper: lineWrapperSelector,
    side: observeSide,
    enable: currentIsShow,
  });

  const width = useDomWidth({
    id: () => ctx.config.store.id,
    dom: () => ctx.config.dom.val,
    mounted: () => ctx.config.store.mounted,
    selector: wrapperSelector,
    enable: currentEnable,
  });

  const container = div({ style: "display: contents" });

  van.derive(() => {
    const isShow = currentIsShow();

    container.innerHTML = "";

    if (!isShow) return;

    const isCurrentWidget = currentWidget();
    const w = width.val;

    if (isCurrentWidget) {
      const widgetContent = div(
        {
          "data-line": `${props.lineNumber}-widget-content`,
          "data-side": SplitSide[props.side],
          class: "diff-line-widget-wrapper sticky left-0 z-[1]",
          style: `width: ${w}px`,
        },
        ...(w > 0 && renderWidget
          ? [
              renderWidget({
                diffFile: props.diffFile,
                side: props.side,
                lineNumber: currentLine()?.lineNumber || 0,
                onClose: onCloseWidget,
              }),
            ]
          : [])
      );

      const row = tr(
        {
          "data-line": `${props.lineNumber}-widget`,
          "data-state": "widget",
          "data-side": SplitSide[props.side],
          class: "diff-line diff-line-widget",
        },
        td(
          {
            class: `diff-line-widget-${SplitSide[props.side]}-content p-0`,
            colspan: "2",
          },
          widgetContent
        )
      );
      container.appendChild(row);
    } else {
      // Placeholder side (the other side has the widget)
      const row = tr(
        {
          "data-line": `${props.lineNumber}-widget`,
          "data-state": "widget",
          "data-side": SplitSide[props.side],
          class: "diff-line diff-line-widget",
        },
        td(
          {
            class: `diff-line-widget-${SplitSide[props.side]}-placeholder select-none p-0`,
            style: `background-color: var(${emptyBGName})`,
            colspan: "2",
          },
          div({
            "data-line": `${props.lineNumber}-widget-content`,
            "data-side": SplitSide[props.side],
          })
        )
      );
      container.appendChild(row);
    }
  });

  return container;
};
