import { composeLen, SplitSide } from "@git-diff-view/core";
import {
  diffAsideWidthName,
  hunkContentBGName,
  hunkContentColorName,
  hunkLineNumberBGName,
  plainLineNumberColorName,
} from "@git-diff-view/utils";
import { DiffModeEnum } from "../compat";
import van from "vanjs-core";

import { ExpandAll, ExpandDown, ExpandUp } from "./DiffExpand";
import { useSyncHeight } from "../hooks";

import type { DiffFile } from "@git-diff-view/core";
import type { DiffContext } from "./types";

const { tr, td, div, button } = van.tags;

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
        onclick: () => diffFile.onSplitHunkExpand("up", index),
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
        onclick: () => diffFile.onSplitHunkExpand("down", index),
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
        onclick: () => diffFile.onSplitHunkExpand("all", index),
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
        onclick: () => diffFile.onSplitHunkExpand("down", index),
      },
      ExpandDown("fill-current")
    ),
    button(
      {
        class: "diff-widget-tooltip flex w-full cursor-pointer items-center justify-center rounded-[2px] py-[2px]",
        title: "Expand Up",
        "data-title": "Expand Up",
        onclick: () => diffFile.onSplitHunkExpand("up", index),
      },
      ExpandUp("fill-current")
    )
  );
};

const DiffSplitHunkLineGitHub = (
  ctx: DiffContext,
  props: { index: number; side: SplitSide; diffFile: DiffFile; lineNumber: number }
) => {
  const currentHunk = () => props.diffFile.getSplitHunkLine(props.index);

  const enableExpand = () => props.diffFile.getExpandEnabled();
  const couldExpand = () => !!(enableExpand() && currentHunk()?.splitInfo);

  const lineSelector = () => `tr[data-line="${props.lineNumber}-hunk"]`;

  const currentShowExpand = () => props.side === SplitSide.old;

  const checkShowExpandAll = () => {
    const hunk = currentHunk();
    return !!(hunk && hunk.splitInfo && hunk.splitInfo.endHiddenIndex - hunk.splitInfo.startHiddenIndex < composeLen);
  };

  const checkIsShow = () => {
    const hunk = currentHunk();
    return !!(hunk && hunk.splitInfo && hunk.splitInfo.startHiddenIndex < hunk.splitInfo.endHiddenIndex);
  };

  const currentIsFirstLine = () => {
    const hunk = currentHunk();
    return !!(hunk && hunk.isFirst);
  };

  const currentIsPureHunk = () => {
    const hunk = currentHunk();
    return !!(hunk && props.diffFile._getIsPureDiffRender() && !hunk.splitInfo);
  };

  const currentIsLastLine = () => {
    const hunk = currentHunk();
    return !!(hunk && hunk.isLast);
  };

  // Reactive state for values that change when hunks expand/collapse
  const currentIsShow = van.state(checkIsShow());
  const currentShowExpandAll = van.state(checkShowExpandAll());

  const init = () => {
    currentIsShow.val = checkIsShow();
    currentShowExpandAll.val = checkShowExpandAll();
  };

  init();
  const unsub = props.diffFile.subscribe(init);
  void unsub;

  // Sync height between old/new sides
  useSyncHeight({
    id: () => ctx.config.store.id,
    dom: () => ctx.config.dom.val,
    mounted: () => ctx.config.store.mounted,
    selector: lineSelector,
    wrapper: lineSelector,
    side: () => SplitSide[SplitSide.old],
    enable: () => props.side === SplitSide.new && (!!currentIsShow.val || currentIsPureHunk()),
  });

  // Use a reactive binding to show/hide the row
  const container = div({ style: "display: contents" });

  van.derive(() => {
    const isShow = currentIsShow.val;
    const isPure = currentIsPureHunk();

    // Clear previous content
    container.innerHTML = "";

    if (!isShow && !isPure) return;

    const hunk = currentHunk();

    if (currentShowExpand()) {
      // Old side: show expand buttons + hunk text
      const row = tr(
        {
          "data-line": `${props.lineNumber}-hunk`,
          "data-state": "hunk",
          "data-side": SplitSide[props.side],
          style: `background-color: var(${hunkContentBGName})`,
          class: "diff-line diff-line-hunk",
        },
        td(
          {
            class: "diff-line-hunk-action sticky left-0 w-[1%] min-w-[40px] select-none p-[1px]",
            style: `background-color: var(${hunkLineNumberBGName}); color: var(${plainLineNumberColorName}); width: var(${diffAsideWidthName}); min-width: var(${diffAsideWidthName}); max-width: var(${diffAsideWidthName})`,
          },
          buildExpandButtons(
            props.diffFile,
            props.index,
            couldExpand(),
            currentIsFirstLine(),
            currentIsLastLine(),
            currentShowExpandAll.val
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
            hunk?.splitInfo?.plainText || hunk?.text || ""
          )
        )
      );
      container.appendChild(row);
    } else {
      // New side: empty hunk row (no expand buttons)
      const row = tr(
        {
          "data-line": `${props.lineNumber}-hunk`,
          "data-state": "hunk",
          "data-side": SplitSide[props.side],
          style: `background-color: var(${hunkContentBGName})`,
          class: "diff-line diff-line-hunk",
        },
        td(
          {
            class: "diff-line-hunk-action sticky left-0 w-[1%] min-w-[40px] select-none p-[1px]",
            style: `background-color: var(${hunkLineNumberBGName}); color: var(${plainLineNumberColorName}); width: var(${diffAsideWidthName}); min-width: var(${diffAsideWidthName}); max-width: var(${diffAsideWidthName})`,
          },
          div({ class: "min-h-[28px]" }, "\u2002")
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
            hunk?.splitInfo?.plainText || hunk?.text || ""
          )
        )
      );
      container.appendChild(row);
    }
  });

  return container;
};

const DiffSplitHunkLineGitLab = (
  ctx: DiffContext,
  props: { index: number; side: SplitSide; diffFile: DiffFile; lineNumber: number }
) => {
  const currentHunk = () => props.diffFile.getSplitHunkLine(props.index);

  const enableExpand = () => props.diffFile.getExpandEnabled();
  const couldExpand = () => !!(enableExpand() && currentHunk()?.splitInfo);

  const lineSelector = () => `tr[data-line="${props.lineNumber}-hunk"]`;

  const checkShowExpandAll = () => {
    const hunk = currentHunk();
    return !!(hunk && hunk.splitInfo && hunk.splitInfo.endHiddenIndex - hunk.splitInfo.startHiddenIndex < composeLen);
  };

  const checkIsShow = () => {
    const hunk = currentHunk();
    return !!(hunk && hunk.splitInfo && hunk.splitInfo.startHiddenIndex < hunk.splitInfo.endHiddenIndex);
  };

  const currentIsFirstLine = () => {
    const hunk = currentHunk();
    return !!(hunk && hunk.isFirst);
  };

  const currentIsPureHunk = () => {
    const hunk = currentHunk();
    return !!(hunk && props.diffFile._getIsPureDiffRender() && !hunk.splitInfo);
  };

  const currentIsLastLine = () => {
    const hunk = currentHunk();
    return !!(hunk && hunk.isLast);
  };

  const currentIsShow = van.state(checkIsShow());
  const currentShowExpandAll = van.state(checkShowExpandAll());

  const init = () => {
    currentIsShow.val = checkIsShow();
    currentShowExpandAll.val = checkShowExpandAll();
  };

  init();
  const unsub = props.diffFile.subscribe(init);
  void unsub;

  useSyncHeight({
    id: () => ctx.config.store.id,
    dom: () => ctx.config.dom.val,
    mounted: () => ctx.config.store.mounted,
    selector: lineSelector,
    wrapper: lineSelector,
    side: () => SplitSide[SplitSide.old],
    enable: () => props.side === SplitSide.new && (!!currentIsShow.val || currentIsPureHunk()),
  });

  const container = div({ style: "display: contents" });

  van.derive(() => {
    const isShow = currentIsShow.val;
    const isPure = currentIsPureHunk();

    container.innerHTML = "";

    if (!isShow && !isPure) return;

    const hunk = currentHunk();

    // GitLab mode: both sides show expand buttons + hunk content
    const row = tr(
      {
        "data-line": `${props.lineNumber}-hunk`,
        "data-state": "hunk",
        "data-side": SplitSide[props.side],
        style: `background-color: var(${hunkContentBGName})`,
        class: "diff-line diff-line-hunk",
      },
      td(
        {
          class: "diff-line-hunk-action sticky left-0 w-[1%] min-w-[40px] select-none p-[1px]",
          style: `background-color: var(${hunkLineNumberBGName}); color: var(${plainLineNumberColorName}); width: var(${diffAsideWidthName}); min-width: var(${diffAsideWidthName}); max-width: var(${diffAsideWidthName})`,
        },
        buildExpandButtons(
          props.diffFile,
          props.index,
          couldExpand(),
          currentIsFirstLine(),
          currentIsLastLine(),
          currentShowExpandAll.val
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
          hunk?.splitInfo?.plainText || hunk?.text || ""
        )
      )
    );
    container.appendChild(row);
  });

  return container;
};

export const DiffSplitHunkLine = (
  ctx: DiffContext,
  props: {
    index: number;
    side: SplitSide;
    diffFile: DiffFile;
    lineNumber: number;
  }
) => {
  const mode = ctx.config.store.mode;

  if (!mode || mode === DiffModeEnum.SplitGitHub || mode === DiffModeEnum.Split) {
    return DiffSplitHunkLineGitHub(ctx, props);
  }
  return DiffSplitHunkLineGitLab(ctx, props);
};
