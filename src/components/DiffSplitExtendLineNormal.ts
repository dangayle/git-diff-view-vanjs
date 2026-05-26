import { SplitSide } from "@git-diff-view/core";
import { emptyBGName } from "@git-diff-view/utils";
import van from "vanjs-core";

import { useDomWidth, useSyncHeight } from "../hooks";

import type { DiffFile } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, div } = van.tags;

export const DiffSplitExtendLine = (
  ctx: DiffContext,
  props: {
    index: number;
    side: SplitSide;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const extendData = () => ctx.config.store.extendData;
  const renderExtend = ctx.config.refs.renderExtendLine;

  const lineSelector = () => `div[data-line="${props.lineNumber}-extend-content"]`;
  const lineWrapperSelector = () => `tr[data-line="${props.lineNumber}-extend"]`;
  const wrapperSelector = () =>
    props.side === SplitSide.old ? ".old-diff-table-wrapper" : ".new-diff-table-wrapper";

  const oldLine = () => props.diffFile.getSplitLeftLine(props.index);
  const newLine = () => props.diffFile.getSplitRightLine(props.index);

  const enableExpand = () => props.diffFile.getExpandEnabled();

  const oldLineExtend = () => extendData()?.oldFile?.[oldLine()?.lineNumber || ""];
  const newLineExtend = () => extendData()?.newFile?.[newLine()?.lineNumber || ""];

  const currentItem = () => (props.side === SplitSide.old ? oldLine() : newLine());
  const currentIsHidden = () => currentItem()?.isHidden;

  const currentExtend = () => (props.side === SplitSide.old ? oldLineExtend() : newLineExtend());

  const currentLineNumber = () =>
    props.side === SplitSide.old ? oldLine()?.lineNumber : newLine()?.lineNumber;

  const currentIsShow = () =>
    Boolean((oldLineExtend() || newLineExtend()) && (!currentIsHidden() || enableExpand()) && renderExtend);

  const currentEnable = () =>
    (props.side === SplitSide.old ? !!oldLineExtend() : !!newLineExtend()) && currentIsShow();

  const extendSide = () =>
    SplitSide[currentExtend() ? props.side : props.side === SplitSide.new ? SplitSide.old : SplitSide.new];

  useSyncHeight({
    id: () => ctx.config.store.id,
    dom: () => ctx.config.dom.val,
    mounted: () => ctx.config.store.mounted,
    selector: lineSelector,
    wrapper: lineWrapperSelector,
    side: extendSide,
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

    const ext = currentExtend();
    const w = width.val;

    if (renderExtend && ext) {
      const extendContent = div(
        {
          "data-line": `${props.lineNumber}-extend-content`,
          "data-side": SplitSide[props.side],
          class: "diff-line-extend-wrapper sticky left-0 z-[1]",
          style: `width: ${w}px`,
        },
        ...(w > 0
          ? [
              renderExtend({
                diffFile: props.diffFile,
                side: props.side,
                lineNumber: currentLineNumber() || 0,
                data: ext.data,
                onUpdate: props.diffFile.notifyAll,
              }),
            ]
          : [])
      );

      const row = tr(
        {
          "data-line": `${props.lineNumber}-extend`,
          "data-state": "extend",
          "data-side": SplitSide[props.side],
          class: "diff-line diff-line-extend",
        },
        td(
          {
            class: `diff-line-extend-${SplitSide[props.side]}-content p-0`,
            colspan: "2",
          },
          extendContent
        )
      );
      container.appendChild(row);
    } else {
      // Placeholder side
      const row = tr(
        {
          "data-line": `${props.lineNumber}-extend`,
          "data-state": "extend",
          "data-side": SplitSide[props.side],
          class: "diff-line diff-line-extend",
        },
        td(
          {
            class: `diff-line-extend-${SplitSide[props.side]}-placeholder select-none p-0`,
            style: `background-color: var(${emptyBGName})`,
            colspan: "2",
          },
          div({
            "data-line": `${props.lineNumber}-extend-content`,
            "data-side": SplitSide[props.side],
          })
        )
      );
      container.appendChild(row);
    }
  });

  return container;
};
