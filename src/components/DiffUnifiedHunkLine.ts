import { composeLen } from "@git-diff-view/core";
import {
  diffAsideWidthName,
  hunkContentBGName,
  hunkContentColorName,
  hunkLineNumberBGName,
  plainLineNumberColorName,
} from "@git-diff-view/utils";
import van from "vanjs-core";

import { ExpandAll, ExpandDown, ExpandUp } from "./DiffExpand";

import type { DiffFile } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, div, button } = van.tags;

const numCellWidth = `calc(calc(var(${diffAsideWidthName}) + 5px) * 2)`;

// Helper to build expand buttons for a hunk line
const buildExpandButtons = (
  diffFile: DiffFile,
  index: number,
  couldExpand: boolean,
  isFirst: boolean,
  isLast: boolean,
  showExpandAll: boolean
) => {
  if (!couldExpand) {
    return div({ class: "min-h-[28px]" }, "\u2002");
  }
  if (isFirst) {
    return button(
      {
        class: "diff-widget-tooltip flex w-full cursor-pointer items-center justify-center rounded-[2px] py-[6px]",
        title: "Expand Up",
        "data-title": "Expand Up",
        onclick: () => diffFile.onUnifiedHunkExpand("up", index),
      },
      ExpandUp("fill-current")
    );
  }
  if (isLast) {
    return button(
      {
        class: "diff-widget-tooltip flex w-full cursor-pointer items-center justify-center rounded-[2px] py-[6px]",
        title: "Expand Down",
        "data-title": "Expand Down",
        onclick: () => diffFile.onUnifiedHunkExpand("down", index),
      },
      ExpandDown("fill-current")
    );
  }
  if (showExpandAll) {
    return button(
      {
        class: "diff-widget-tooltip flex w-full cursor-pointer items-center justify-center rounded-[2px] py-[6px]",
        title: "Expand All",
        "data-title": "Expand All",
        onclick: () => diffFile.onUnifiedHunkExpand("all", index),
      },
      ExpandAll("fill-current")
    );
  }
  // Up + Down buttons
  return div(
    button(
      {
        class: "diff-widget-tooltip flex w-full cursor-pointer items-center justify-center rounded-[2px] py-[2px]",
        title: "Expand Down",
        "data-title": "Expand Down",
        onclick: () => diffFile.onUnifiedHunkExpand("down", index),
      },
      ExpandDown("fill-current")
    ),
    button(
      {
        class: "diff-widget-tooltip flex w-full cursor-pointer items-center justify-center rounded-[2px] py-[2px]",
        title: "Expand Up",
        "data-title": "Expand Up",
        onclick: () => diffFile.onUnifiedHunkExpand("up", index),
      },
      ExpandUp("fill-current")
    )
  );
};

export const DiffUnifiedHunkLine = (
  ctx: DiffContext,
  props: {
    index: number;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const enableWrap = () => ctx.config.store.enableWrap;

  const currentHunk = () => props.diffFile.getUnifiedHunkLine(props.index);

  const enableExpand = () => props.diffFile.getExpandEnabled();
  const couldExpand = () => !!(enableExpand() && currentHunk()?.unifiedInfo);

  const checkIsShow = () => {
    const hunk = currentHunk();
    return !!(hunk && hunk.unifiedInfo && hunk.unifiedInfo.startHiddenIndex < hunk.unifiedInfo.endHiddenIndex);
  };

  const checkIsEnableAll = () => {
    const hunk = currentHunk();
    return !!(
      hunk &&
      hunk.unifiedInfo &&
      hunk.unifiedInfo.endHiddenIndex - hunk.unifiedInfo.startHiddenIndex < composeLen
    );
  };

  const currentIsFirstLine = () => !!currentHunk()?.isFirst;
  const currentIsLastLine = () => !!currentHunk()?.isLast;

  const currentIsPureHunk = () => {
    const hunk = currentHunk();
    return !!(hunk && props.diffFile._getIsPureDiffRender() && !hunk.unifiedInfo);
  };

  const currentIsShow = van.state(checkIsShow());
  const currentIsEnableAll = van.state(checkIsEnableAll());

  const init = () => {
    currentIsShow.val = checkIsShow();
    currentIsEnableAll.val = checkIsEnableAll();
  };

  init();
  const unsub = props.diffFile.subscribe(init);
  void unsub;

  const container = div({ style: "display: contents" });

  van.derive(() => {
    const isShow = currentIsShow.val;
    const isPure = currentIsPureHunk();

    container.innerHTML = "";

    if (!isShow && !isPure) return;

    const hunk = currentHunk();

    const row = tr(
      {
        "data-line": `${props.lineNumber}-hunk`,
        "data-state": "hunk",
        class: "diff-line diff-line-hunk",
      },
      td(
        {
          class: "diff-line-hunk-action sticky left-0 z-[1] w-[1%] min-w-[100px] select-none p-[1px]",
          style: `background-color: var(${hunkLineNumberBGName}); color: var(${plainLineNumberColorName}); width: ${numCellWidth}; max-width: ${numCellWidth}; min-width: ${numCellWidth}`,
        },
        buildExpandButtons(
          props.diffFile,
          props.index,
          couldExpand(),
          currentIsFirstLine(),
          currentIsLastLine(),
          currentIsEnableAll.val
        )
      ),
      td(
        {
          class: "diff-line-hunk-content pr-[10px] align-middle",
          style: `background-color: var(${hunkContentBGName})`,
        },
        div(
          {
            class: "pl-[1.5em]",
            style: `color: var(${hunkContentColorName})`,
          },
          hunk?.unifiedInfo?.plainText || hunk?.text || ""
        )
      )
    );
    container.appendChild(row);
  });

  return container;
};
