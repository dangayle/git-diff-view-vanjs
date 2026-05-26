import { SplitSide } from "@git-diff-view/core";
import van from "vanjs-core";

import { useDomWidth } from "../hooks";

import type { DiffFile } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, div } = van.tags;

export const DiffUnifiedWidgetLine = (
  ctx: DiffContext,
  props: {
    index: number;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const renderWidget = ctx.config.refs.renderWidgetLine;
  const setWidget = ctx.widget.setWidget;
  const enableWrap = () => ctx.config.store.enableWrap;

  const unifiedItem = props.diffFile.getUnifiedLine(props.index);

  const oldWidget = () =>
    unifiedItem?.oldLineNumber &&
    ctx.widget.store.side === SplitSide.old &&
    ctx.widget.store.lineNumber === unifiedItem.oldLineNumber;

  const newWidget = () =>
    unifiedItem?.newLineNumber &&
    ctx.widget.store.side === SplitSide.new &&
    ctx.widget.store.lineNumber === unifiedItem.newLineNumber;

  const currentIsHidden = () => unifiedItem?.isHidden;

  const currentIsShow = () => !!(oldWidget() || newWidget()) && !currentIsHidden() && !!renderWidget;

  const onCloseWidget = () => setWidget({});

  const width = useDomWidth({
    id: () => ctx.config.store.id,
    dom: () => ctx.config.dom.val,
    mounted: () => ctx.config.store.mounted,
    selector: () => `.unified-diff-table-wrapper`,
    enable: currentIsShow,
  });

  const container = div({ style: "display: contents" });

  van.derive(() => {
    const isShow = currentIsShow();

    container.innerHTML = "";

    if (!isShow) return;

    const children: HTMLElement[] = [];

    if ((enableWrap() ? true : width.val > 0) && oldWidget() && renderWidget) {
      children.push(
        renderWidget({
          diffFile: props.diffFile,
          side: SplitSide.old,
          lineNumber: unifiedItem?.oldLineNumber || 0,
          onClose: onCloseWidget,
        })
      );
    }

    if ((enableWrap() ? true : width.val > 0) && newWidget() && renderWidget) {
      children.push(
        renderWidget({
          diffFile: props.diffFile,
          side: SplitSide.new,
          lineNumber: unifiedItem?.newLineNumber || 0,
          onClose: onCloseWidget,
        })
      );
    }

    const row = tr(
      {
        "data-line": `${props.lineNumber}-widget`,
        "data-state": "widget",
        class: "diff-line diff-line-widget",
      },
      td(
        { class: "diff-line-widget-content p-0", colspan: "2" },
        div(
          {
            class: "diff-line-widget-wrapper sticky left-0 z-[1]",
            style: `width: ${width.val}px`,
          },
          ...children
        )
      )
    );
    container.appendChild(row);
  });

  return container;
};
