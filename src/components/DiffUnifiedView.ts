import { getUnifiedContentLine } from "@git-diff-view/core";
import { diffAsideWidthName, diffFontSizeName, removeAllSelection } from "@git-diff-view/utils";
import { getDiffIdFromElement } from "../compat";
import van from "vanjs-core";

import { useTextWidth } from "../hooks";

import { DiffUnifiedContentLine } from "./DiffUnifiedContentLine";
import { DiffUnifiedExtendLine } from "./DiffUnifiedExtendLine";
import { DiffUnifiedHunkLine } from "./DiffUnifiedHunkLine";
import { DiffUnifiedWidgetLine } from "./DiffUnifiedWidgetLine";

import type { DiffContext } from "./types";

const { div, table, colgroup, col, thead, tbody, tr, th, style: styleTag } = van.tags;

export const DiffUnifiedView = (ctx: DiffContext) => {
  const diffFile = ctx.diffFile;

  const maxText = () => Math.max(diffFile.unifiedLineLength, diffFile.fileLineLength).toString();

  const fontSize = () => ctx.config.store.fontSize || 14;
  const font = () => ({ fontSize: `${fontSize()}px`, fontFamily: "Menlo, Consolas, monospace" });

  const enableWrap = () => ctx.config.store.enableWrap;

  const width = useTextWidth({ text: maxText, font });

  const computedWidth = () => Math.max(40, (width.val || 0) + 10);

  const selectState = { current: undefined as boolean | undefined };

  const selectStyleEl = styleTag({ "data-select-style": "" });

  const getId = () => `diff-root${diffFile.getId()}`;

  const onSelect = (s: boolean) => {
    if (s) {
      selectStyleEl.textContent =
        `#${getId()} [data-state="extend"] {user-select: none} \n` +
        `#${getId()} [data-state="hunk"] {user-select: none} \n` +
        `#${getId()} [data-state="widget"] {user-select: none}`;
    } else {
      selectStyleEl.textContent = "";
    }
  };

  const onMouseDown = (e: MouseEvent) => {
    let ele = e.target as HTMLElement | null;

    if (ele && ele.nodeName === "BUTTON") {
      removeAllSelection();
      return;
    }

    const id = getDiffIdFromElement(ele as HTMLElement);
    if (id && id !== getId()) return;

    while (ele && ele instanceof HTMLElement) {
      const state = ele.getAttribute("data-state");
      if (state) {
        if (state === "extend" || state === "hunk" || state === "widget") {
          if (selectState.current !== false) {
            selectState.current = false;
            onSelect(false);
            removeAllSelection();
          }
        } else {
          if (selectState.current !== true) {
            selectState.current = true;
            onSelect(true);
            removeAllSelection();
          }
        }
        return;
      }
      ele = ele.parentElement;
    }
  };

  const tbodyEl = tbody({ class: "diff-table-body leading-[1.6]", onmousedown: onMouseDown });

  // Build line elements
  const buildLines = () => {
    tbodyEl.innerHTML = "";
    const lines = getUnifiedContentLine(diffFile);
    for (const item of lines) {
      tbodyEl.appendChild(DiffUnifiedHunkLine(ctx, { index: item.index, lineNumber: item.lineNumber, diffFile }));
      tbodyEl.appendChild(DiffUnifiedContentLine(ctx, { index: item.index, lineNumber: item.lineNumber, diffFile }));
      tbodyEl.appendChild(DiffUnifiedWidgetLine(ctx, { index: item.index, lineNumber: item.lineNumber, diffFile }));
      tbodyEl.appendChild(DiffUnifiedExtendLine(ctx, { index: item.index, lineNumber: item.lineNumber, diffFile }));
    }
    // Final hunk line
    tbodyEl.appendChild(
      DiffUnifiedHunkLine(ctx, { index: diffFile.unifiedLineLength, lineNumber: diffFile.unifiedLineLength, diffFile })
    );
  };

  buildLines();
  const unsub = diffFile.subscribe(buildLines);
  void unsub;

  const tableWrapper = div({
    class: "unified-diff-table-wrapper diff-table-scroll-container w-full overflow-x-auto overflow-y-hidden",
  });

  // Apply reactive styles on wrapper
  van.derive(() => {
    tableWrapper.style.setProperty(diffAsideWidthName, `${Math.round(computedWidth())}px`);
    tableWrapper.style.fontFamily = "Menlo, Consolas, monospace";
    tableWrapper.style.fontSize = `var(${diffFontSizeName})`;
  });

  tableWrapper.appendChild(
    table(
      {
        class: () =>
          `unified-diff-table w-full border-collapse border-spacing-0${enableWrap() ? " table-fixed" : ""}`,
      },
      colgroup(col({ class: "unified-diff-table-num-col" }), col({ class: "unified-diff-table-content-col" })),
      thead({ class: "hidden" }, tr(th({ scope: "col" }, "line number"), th({ scope: "col" }, "line content"))),
      tbodyEl
    )
  );

  return div(
    {
      class: () => `unified-diff-view ${enableWrap() ? "unified-diff-view-wrap" : "unified-diff-view-normal"} w-full`,
    },
    selectStyleEl,
    tableWrapper
  );
};
