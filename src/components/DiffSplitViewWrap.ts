import { getSplitContentLines, SplitSide } from "@git-diff-view/core";
import { diffAsideWidthName, diffFontSizeName, removeAllSelection } from "@git-diff-view/utils";
import { getDiffIdFromElement } from "../compat";
import van from "vanjs-core";

import { useTextWidth } from "../hooks";

import { DiffSplitContentLine } from "./DiffSplitContentLineWrap";
import { DiffSplitExtendLine } from "./DiffSplitExtendLineWrap";
import { DiffSplitHunkLine } from "./DiffSplitHunkLineWrap";
import { DiffSplitWidgetLine } from "./DiffSplitWidgetLineWrap";

import type { DiffContext } from "./types";

const { div, table, colgroup, col, thead, tbody, tr, th, style: styleTag } = van.tags;

export const DiffSplitViewWrap = (ctx: DiffContext) => {
  const diffFile = ctx.diffFile;

  const maxText = () => Math.max(diffFile.fileLineLength, diffFile.splitLineLength).toString();

  const fontSize = () => ctx.config.store.fontSize || 14;
  const font = () => ({ fontSize: `${fontSize()}px`, fontFamily: "Menlo, Consolas, monospace" });

  const width = useTextWidth({ text: maxText, font });

  const computedWidth = () => Math.max(40, (width.val || 0) + 25);
  const memoWidth = () => Math.round(computedWidth());

  const selectState = { current: undefined as SplitSide | undefined };

  const selectStyleEl = styleTag({ "data-select-style": "" });

  const onSelect = (side?: SplitSide) => {
    if (side === undefined) {
      selectStyleEl.textContent = "";
    } else {
      const targetSide = side === SplitSide.old ? SplitSide.new : SplitSide.old;
      const id = ctx.config.store.id;
      selectStyleEl.textContent =
        `#diff-root${id} [data-side="${SplitSide[targetSide]}"] {user-select: none} \n` +
        `#diff-root${id} [data-state="extend"] {user-select: none} \n` +
        `#diff-root${id} [data-state="hunk"] {user-select: none} \n` +
        `#diff-root${id} [data-state="widget"] {user-select: none}`;
    }
  };

  const onMouseDown = (e: MouseEvent) => {
    let ele = e.target as HTMLElement | null;

    if (ele && ele.nodeName === "BUTTON") {
      removeAllSelection();
      return;
    }

    const id = getDiffIdFromElement(ele as HTMLElement);
    if (id && id !== `diff-root${diffFile.getId()}`) return;

    while (ele && ele instanceof HTMLElement) {
      const side = ele.getAttribute("data-side");
      const state = ele.getAttribute("data-state");
      if (side) {
        const sideValue = side === "old" ? SplitSide.old : SplitSide.new;
        if (selectState.current !== sideValue) {
          selectState.current = sideValue;
          onSelect(sideValue);
          removeAllSelection();
        }
      }
      if (state) {
        if (state === "extend" || state === "hunk" || state === "widget") {
          if (selectState.current !== undefined) {
            selectState.current = undefined;
            onSelect(undefined);
            removeAllSelection();
          }
          return;
        } else {
          return;
        }
      }
      ele = ele.parentElement;
    }
  };

  const tbodyEl = tbody({ class: "diff-table-body leading-[1.6]", onmousedown: onMouseDown });

  // Build line elements
  const buildLines = () => {
    tbodyEl.innerHTML = "";
    const lines = getSplitContentLines(diffFile);
    for (const item of lines) {
      tbodyEl.appendChild(DiffSplitHunkLine(ctx, { index: item.index, lineNumber: item.lineNumber, diffFile }));
      tbodyEl.appendChild(DiffSplitContentLine(ctx, { index: item.index, lineNumber: item.lineNumber, diffFile }));
      tbodyEl.appendChild(DiffSplitWidgetLine(ctx, { index: item.index, lineNumber: item.lineNumber, diffFile }));
      tbodyEl.appendChild(DiffSplitExtendLine(ctx, { index: item.index, lineNumber: item.lineNumber, diffFile }));
    }
    // Final hunk line
    tbodyEl.appendChild(
      DiffSplitHunkLine(ctx, { index: diffFile.splitLineLength, lineNumber: diffFile.splitLineLength, diffFile })
    );
  };

  buildLines();
  const unsub = diffFile.subscribe(buildLines);
  void unsub;

  // Create column elements that can be updated
  const oldNumCol = col({ class: "diff-table-old-num-col" });
  const newNumCol = col({ class: "diff-table-new-num-col" });

  // Update column widths reactively
  van.derive(() => {
    const w = memoWidth();
    oldNumCol.setAttribute("width", String(w));
    newNumCol.setAttribute("width", String(w));
  });

  const tableWrapper = div({ class: "diff-table-wrapper w-full" });

  // Apply reactive styles on wrapper
  van.derive(() => {
    tableWrapper.style.setProperty(diffAsideWidthName, `${memoWidth()}px`);
    tableWrapper.style.fontFamily = "Menlo, Consolas, monospace";
    tableWrapper.style.fontSize = `var(${diffFontSizeName})`;
  });

  tableWrapper.appendChild(selectStyleEl);
  tableWrapper.appendChild(
    table(
      { class: "diff-table w-full table-fixed border-collapse border-spacing-0" },
      colgroup(
        oldNumCol,
        col({ class: "diff-table-old-content-col" }),
        newNumCol,
        col({ class: "diff-table-new-content-col" })
      ),
      thead(
        { class: "hidden" },
        tr(
          th({ scope: "col" }, "old line number"),
          th({ scope: "col" }, "old line content"),
          th({ scope: "col" }, "new line number"),
          th({ scope: "col" }, "new line content")
        )
      ),
      tbodyEl
    )
  );

  return div({ class: "split-diff-view split-diff-view-warp w-full" }, tableWrapper);
};
