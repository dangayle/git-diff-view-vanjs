import { SplitSide } from "@git-diff-view/core";
import van from "vanjs-core";

import { useDomWidth } from "../hooks";

import type { DiffFile } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, div } = van.tags;

export const DiffUnifiedExtendLine = (
  ctx: DiffContext,
  props: {
    index: number;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const renderExtend = ctx.config.refs.renderExtendLine;
  const extendData = () => ctx.config.store.extendData;
  const enableWrap = () => ctx.config.store.enableWrap;

  const unifiedItem = props.diffFile.getUnifiedLine(props.index);

  const oldExtend = () => extendData()?.oldFile?.[unifiedItem?.oldLineNumber || 0];
  const newExtend = () => extendData()?.newFile?.[unifiedItem?.newLineNumber || 0];

  const currentIsHidden = () => unifiedItem?.isHidden;

  const currentIsShow = () => !!((oldExtend() || newExtend()) && !currentIsHidden() && renderExtend);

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

    const oldExtendData = oldExtend();
    const newExtendData = newExtend();

    const children: HTMLElement[] = [];

    if ((enableWrap() ? true : width.val > 0) && oldExtendData && renderExtend) {
      children.push(
        renderExtend({
          diffFile: props.diffFile,
          side: SplitSide.old,
          lineNumber: unifiedItem?.oldLineNumber || 0,
          data: oldExtendData.data,
          onUpdate: props.diffFile.notifyAll,
        })
      );
    }

    if ((enableWrap() ? true : width.val > 0) && newExtendData && renderExtend) {
      children.push(
        renderExtend({
          diffFile: props.diffFile,
          side: SplitSide.new,
          lineNumber: unifiedItem?.newLineNumber || 0,
          data: newExtendData.data,
          onUpdate: props.diffFile.notifyAll,
        })
      );
    }

    const row = tr(
      {
        "data-line": `${props.lineNumber}-extend`,
        "data-state": "extend",
        class: "diff-line diff-line-extend",
      },
      td(
        { class: "diff-line-extend-content p-0 align-top", colspan: "2" },
        div(
          {
            class: "diff-line-extend-wrapper sticky left-0 z-[1]",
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
