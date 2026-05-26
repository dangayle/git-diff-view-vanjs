import { SplitSide } from "@git-diff-view/core";
import { borderColorName, emptyBGName } from "@git-diff-view/utils";
import van from "vanjs-core";

import type { DiffFile } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, div } = van.tags;

export const DiffSplitExtendLine = (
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

  const oldLine = () => props.diffFile.getSplitLeftLine(props.index);
  const newLine = () => props.diffFile.getSplitRightLine(props.index);

  const oldLineExtend = () => extendData()?.oldFile?.[oldLine()?.lineNumber || 0];
  const newLineExtend = () => extendData()?.newFile?.[newLine()?.lineNumber || 0];

  const currentIsHidden = () => oldLine()?.isHidden && newLine()?.isHidden;

  const checkIsShow = () => {
    const oldExtend = oldLineExtend();
    const newExtend = newLineExtend();
    const enableExpandValue = props.diffFile.getExpandEnabled();
    const renderExtendValue = renderExtend;

    return (
      (oldExtend || newExtend) &&
      ((!oldLine()?.isHidden && !newLine()?.isHidden) || enableExpandValue) &&
      renderExtendValue
    );
  };

  const currentIsShow = () => !!checkIsShow() && !currentIsHidden();

  const container = div({ style: "display: contents" });

  van.derive(() => {
    const isShow = currentIsShow();

    container.innerHTML = "";

    if (!isShow) return;

    const oldExtendData = oldLineExtend();
    const newExtendData = newLineExtend();

    // Build old side cell(s)
    let oldCell: HTMLElement;
    if (renderExtend && oldExtendData) {
      const content = renderExtend({
        diffFile: props.diffFile,
        side: SplitSide.old,
        lineNumber: oldLine()?.lineNumber || 0,
        data: oldExtendData.data,
        onUpdate: props.diffFile.notifyAll,
      });
      oldCell = td(
        { class: "diff-line-extend-old-content p-0", colspan: "2" },
        div({ class: "diff-line-extend-wrapper" }, content)
      );
    } else {
      oldCell = td({
        class: "diff-line-extend-old-placeholder select-none p-0",
        style: `background-color: var(${emptyBGName})`,
        colspan: "2",
      });
    }

    // Build new side cell(s)
    let newCell: HTMLElement;
    if (renderExtend && newExtendData) {
      const content = renderExtend({
        diffFile: props.diffFile,
        side: SplitSide.new,
        lineNumber: newLine()?.lineNumber || 0,
        data: newExtendData.data,
        onUpdate: props.diffFile.notifyAll,
      });
      newCell = td(
        {
          class: "diff-line-extend-new-content border-l-[1px] p-0",
          colspan: "2",
          style: `border-left-color: var(${borderColorName}); border-left-style: solid`,
        },
        div({ class: "diff-line-extend-wrapper" }, content)
      );
    } else {
      newCell = td({
        class: "diff-line-extend-new-placeholder select-none border-l-[1px] p-0",
        style: `background-color: var(${emptyBGName}); border-left-color: var(${borderColorName}); border-left-style: solid`,
        colspan: "2",
      });
    }

    const row = tr(
      {
        "data-line": `${props.lineNumber}-extend`,
        "data-state": "extend",
        class: "diff-line diff-line-extend",
      },
      oldCell,
      newCell
    );
    container.appendChild(row);
  });

  return container;
};
