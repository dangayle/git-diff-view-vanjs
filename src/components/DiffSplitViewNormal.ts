import { getSplitContentLines, SplitSide } from "@git-diff-view/core";
import {
  borderColorName,
  diffAsideWidthName,
  diffFontSizeName,
  removeAllSelection,
  syncScroll,
} from "@git-diff-view/utils";
import { getDiffIdFromElement } from "../compat";
import van from "vanjs-core";

import { useTextWidth } from "../hooks";

import { DiffSplitContentLine } from "./DiffSplitContentLineNormal";
import { DiffSplitExtendLine } from "./DiffSplitExtendLineNormal";
import { DiffSplitHunkLine } from "./DiffSplitHunkLineNormal";
import { DiffSplitWidgetLine } from "./DiffSplitWidgetLineNormal";

import type { DiffContext } from "./types";

const { div, table, colgroup, col, thead, tbody, tr, th, style: styleTag } = van.tags;

const DiffSplitViewTable = (
  ctx: DiffContext,
  props: {
    side: SplitSide;
    onSelect?: (side?: SplitSide) => void;
    selectState: { current?: SplitSide };
  }
) => {
  const diffFile = ctx.diffFile;
  const className = props.side === SplitSide.new ? "new-diff-table" : "old-diff-table";
  const selectState = props.selectState;

  const onMouseDown = (e: MouseEvent) => {
    let ele = e.target as HTMLElement | null;

    if (ele && ele?.nodeName === "BUTTON") {
      removeAllSelection();
      return;
    }

    const id = getDiffIdFromElement(ele as HTMLElement);

    if (id && id !== `diff-root${diffFile.getId()}`) {
      return;
    }

    while (ele && ele instanceof HTMLElement) {
      const state = ele.getAttribute("data-state");
      if (state) {
        if (state === "extend" || state === "hunk" || state === "widget") {
          if (selectState.current !== undefined) {
            selectState.current = undefined;
            props.onSelect?.(undefined);
            removeAllSelection();
          }
        } else {
          if (selectState.current !== props.side) {
            selectState.current = props.side;
            props.onSelect?.(props.side);
            removeAllSelection();
          }
        }
        return;
      }
      ele = ele.parentElement;
    }
  };

  // Build table body with reactive line list
  const tbodyEl = tbody({ class: "diff-table-body leading-[1.6]", onmousedown: onMouseDown });

  const buildLines = () => {
    // Clear existing rows
    tbodyEl.innerHTML = "";

    const lines = getSplitContentLines(diffFile);

    for (const item of lines) {
      tbodyEl.appendChild(
        DiffSplitHunkLine(ctx, {
          index: item.index,
          side: props.side,
          lineNumber: item.lineNumber,
          diffFile,
        })
      );
      tbodyEl.appendChild(
        DiffSplitContentLine(ctx, {
          index: item.index,
          side: props.side,
          lineNumber: item.lineNumber,
          diffFile,
        })
      );
      tbodyEl.appendChild(
        DiffSplitWidgetLine(ctx, {
          index: item.index,
          side: props.side,
          lineNumber: item.lineNumber,
          diffFile,
        })
      );
      tbodyEl.appendChild(
        DiffSplitExtendLine(ctx, {
          index: item.index,
          side: props.side,
          lineNumber: item.lineNumber,
          diffFile,
        })
      );
    }

    // Final hunk line at end
    tbodyEl.appendChild(
      DiffSplitHunkLine(ctx, {
        side: props.side,
        index: diffFile.splitLineLength,
        lineNumber: diffFile.splitLineLength,
        diffFile,
      })
    );
  };

  // Initial build + subscribe to diffFile changes
  buildLines();
  const unsub = diffFile.subscribe(buildLines);
  void unsub;

  const sideName = SplitSide[props.side];

  return table(
    {
      class: `${className} w-full border-collapse border-spacing-0`,
      "data-mode": sideName,
    },
    colgroup(
      col({ class: `diff-table-${sideName}-num-col` }),
      col({ class: `diff-table-${sideName}-content-col` })
    ),
    thead(
      { class: "hidden" },
      tr(
        th({ scope: "col" }, `${sideName} line number`),
        th({ scope: "col" }, `${sideName} line content`)
      )
    ),
    tbodyEl
  );
};

export const DiffSplitViewNormal = (ctx: DiffContext) => {
  const diffFile = ctx.diffFile;

  const maxText = () => Math.max(diffFile.fileLineLength, diffFile.splitLineLength).toString();

  const fontSize = () => ctx.config.store.fontSize || 14;
  const font = () => ({ fontSize: `${fontSize()}px`, fontFamily: "Menlo, Consolas, monospace" });

  const width = useTextWidth({ text: maxText, font });

  const computedWidth = () => Math.max(40, (width.val || 0) + 25);

  const selectState = { current: undefined as SplitSide | undefined };

  const selectStyleEl = styleTag({ "data-select-style": "" });

  const onSelect = (side?: SplitSide) => {
    if (!side) {
      selectStyleEl.textContent = "";
    } else {
      const id = ctx.config.store.id;
      selectStyleEl.textContent =
        `#diff-root${id} [data-state="extend"] {user-select: none} \n` +
        `#diff-root${id} [data-state="hunk"] {user-select: none} \n` +
        `#diff-root${id} [data-state="widget"] {user-select: none}`;
    }
  };

  const ref1 = document.createElement("div");
  ref1.className = "old-diff-table-wrapper diff-table-scroll-container w-full overflow-x-auto overflow-y-hidden";
  ref1.style.overscrollBehaviorX = "none";
  ref1.style.fontFamily = "Menlo, Consolas, monospace";

  const ref2 = document.createElement("div");
  ref2.className = "new-diff-table-wrapper diff-table-scroll-container w-full overflow-x-auto overflow-y-hidden";
  ref2.style.overscrollBehaviorX = "none";
  ref2.style.fontFamily = "Menlo, Consolas, monospace";

  // Apply reactive styles
  van.derive(() => {
    const w = `${Math.round(computedWidth())}px`;
    ref1.style.setProperty(diffAsideWidthName, w);
    ref2.style.setProperty(diffAsideWidthName, w);
  });

  van.derive(() => {
    const fs = `var(${diffFontSizeName})`;
    ref1.style.fontSize = fs;
    ref2.style.fontSize = fs;
  });

  // Append tables
  ref1.appendChild(DiffSplitViewTable(ctx, { side: SplitSide.old, onSelect, selectState }));
  ref2.appendChild(DiffSplitViewTable(ctx, { side: SplitSide.new, onSelect, selectState }));

  // Sync horizontal scrolling between old and new panes
  van.derive(() => {
    if (!ctx.config.store.mounted) return;
    syncScroll(ref1, ref2);
  });

  return div(
    { class: "split-diff-view split-diff-view-normal flex w-full basis-[50%]" },
    selectStyleEl,
    ref1,
    div({
      class: "diff-split-line w-[1.5px]",
      style: `background-color: var(${borderColorName})`,
    }),
    ref2
  );
};
