/* eslint-disable @typescript-eslint/no-unnecessary-type-constraint */
import { SplitSide, createDiffMultiSelectManager, multiSelectClassNames } from "@git-diff-view/core";
import { DiffModeEnum } from "../compat";
import van from "vanjs-core";

import { DiffView } from "./DiffView";

import type { DiffViewProps } from "./types";

import type {
  DiffFile,
  MultiSelectResult,
  LineRange,
  MultiSelectState,
  DiffMultiSelectManager,
  MultiSelectOptions,
  DiffHighlighter,
  DiffHighlighterLang,
  extendDataToPreselectedLines,
} from "@git-diff-view/core";

type MultiResult = ReturnType<typeof extendDataToPreselectedLines>;

export type DiffViewWithMultiSelectProps<T> = {
  data?: {
    oldFile?: { fileName?: string | null; fileLang?: DiffHighlighterLang | string | null; content?: string | null };
    newFile?: { fileName?: string | null; fileLang?: DiffHighlighterLang | string | null; content?: string | null };
    hunks: string[];
  };
  extendData?: { oldFile?: Record<string, { data: T }>; newFile?: Record<string, { data: T }> };
  initialWidgetState?: { side: SplitSide; lineNumber: number };
  diffFile?: DiffFile;
  class?: string;
  style?: string;
  registerHighlighter?: Omit<DiffHighlighter, "getHighlighterEngine">;
  diffViewMode?: DiffModeEnum;
  diffViewWrap?: boolean;
  diffViewTheme?: "light" | "dark";
  diffViewFontSize?: number;
  diffViewHighlight?: boolean;
  diffViewAddWidget?: boolean;
  /**
   * Enable multi-select feature
   * @default true
   */
  enableMultiSelect?: boolean;
  /**
   * Callback when multi-line selection is complete
   */
  onMultiSelectComplete?: (result: MultiSelectResult) => void;
  /**
   * Callback when selection changes (during drag)
   */
  onMultiSelectChange?: (range: LineRange | null, state: MultiSelectState) => void;
  /**
   * Custom function to scope selection to one hunk
   */
  scopeMultiSelectToHunk?: (range: LineRange) => LineRange | null;
  onAddWidgetClick?: (props: { lineNumber: number; fromLineNumber?: number; side: SplitSide }) => void;
  renderWidgetLine?: (args: {
    lineNumber: number;
    fromLineNumber: number;
    side: SplitSide;
    diffFile: DiffFile;
    onClose: () => void;
  }) => HTMLElement;
  renderExtendLine?: (args: {
    lineNumber: number;
    side: SplitSide;
    data: T;
    diffFile: DiffFile;
    onUpdate: () => void;
  }) => HTMLElement;
};

export interface DiffViewWithMultiSelectRef {
  getDiffFileInstance: () => DiffFile | null;
  getSelectionResult: () => MultiSelectResult | null;
  getSelectionState: () => MultiSelectState;
  clearSelection: () => void;
  setPreselectedLines: (lines: { old: number[]; new: number[] }) => void;
}

export function DiffViewWithMultiSelect<T>(props: DiffViewWithMultiSelectProps<T>): DiffViewWithMultiSelectRef & {
  element: HTMLElement;
} {
  const { div } = van.tags;

  let managerRef: DiffMultiSelectManager | null = null;
  let multiResultRef: MultiResult | undefined;

  const updateMultiResult = (result?: MultiResult) => {
    multiResultRef = result;
    managerRef?.setPreselectedLines(result || { old: [], new: [] });
  };

  const enableMultiSelect = props.enableMultiSelect ?? true;
  const isUnifiedMode = !((props.diffViewMode ?? DiffModeEnum.SplitGitHub) & DiffModeEnum.Split);

  // --- Build internal renderWidgetLine that injects fromLineNumber ---
  const getInternalRenderWidgetLine = (): ((args: {
    lineNumber: number;
    side: SplitSide;
    diffFile: DiffFile;
    onClose: () => void;
  }) => HTMLElement) | undefined => {
    const renderWidgetLine = props.renderWidgetLine;
    if (!renderWidgetLine) return undefined;

    return ({ lineNumber, side, diffFile, onClose }) => {
      const sideKey = side === SplitSide.old ? "old" : "new";
      const multiResultItem = multiResultRef?.[sideKey] as number[];
      const fromLineNumber = multiResultItem ? Math.min(...multiResultItem) : lineNumber;
      const toLineNumber = multiResultItem ? Math.max(...multiResultItem) : lineNumber;

      return renderWidgetLine({
        lineNumber: toLineNumber,
        fromLineNumber,
        side,
        diffFile,
        onClose,
      });
    };
  };

  // --- Handle add widget click with multi-select awareness ---
  const handleAddWidgetClick = (lineNum: number, side: SplitSide) => {
    managerRef?.clearSelection();
    const multiResult = multiResultRef;
    if (multiResult) {
      const currentSide = SplitSide[side] as unknown as "new" | "old";
      const otherSide = currentSide === "new" ? "old" : "new";
      const sideResult = multiResult[currentSide] as number[];
      const otherSideResult = multiResult[otherSide] as number[];
      if (sideResult?.length) {
        const max = Math.max(...sideResult);
        if (max === lineNum) {
          const finalResult = { [currentSide]: sideResult };
          updateMultiResult(finalResult as MultiResult);
          props.onAddWidgetClick?.({
            lineNumber: max,
            fromLineNumber: Math.min(...sideResult),
            side,
          });
          return;
        }
      }
      if (isUnifiedMode && otherSideResult?.length) {
        const max = Math.max(...otherSideResult);
        const innerDiffFile = innerResult.getDiffFileInstance();
        const index = innerDiffFile?.getUnifiedLineIndexByLineNumber(lineNum, side) ?? -1;
        const unifiedItem = innerDiffFile?.getUnifiedLine(index);
        const otherSideLineNum = side === SplitSide.old ? unifiedItem?.newLineNumber : unifiedItem?.oldLineNumber;
        if (max === otherSideLineNum) {
          const finalResult = { [otherSide]: otherSideResult };
          updateMultiResult(finalResult as MultiResult);
          props.onAddWidgetClick?.({
            lineNumber: max,
            fromLineNumber: Math.min(...otherSideResult),
            side: otherSide === "old" ? SplitSide.old : SplitSide.new,
          });
          return;
        }
      }
      updateMultiResult(undefined);
      props.onAddWidgetClick?.({ lineNumber: lineNum, fromLineNumber: lineNum, side });
    } else {
      updateMultiResult(undefined);
      props.onAddWidgetClick?.({ lineNumber: lineNum, fromLineNumber: lineNum, side });
    }
  };

  // --- Create inner DiffView ---
  const innerProps: DiffViewProps<T> = {
    data: props.data,
    diffFile: props.diffFile,
    class: props.class,
    style: props.style,
    registerHighlighter: props.registerHighlighter,
    diffViewMode: props.diffViewMode,
    diffViewWrap: props.diffViewWrap,
    diffViewTheme: props.diffViewTheme,
    diffViewFontSize: props.diffViewFontSize,
    diffViewHighlight: props.diffViewHighlight,
    diffViewAddWidget: props.diffViewAddWidget,
    initialWidgetState: props.initialWidgetState,
    extendData: props.extendData,
    onAddWidgetClick: handleAddWidgetClick,
    renderWidgetLine: getInternalRenderWidgetLine(),
    renderExtendLine: props.renderExtendLine,
  };
  const innerResult = DiffView(innerProps);

  // --- Create container element ---
  const container = div(
    { class: "diff-multiselect-wrapper" },
    innerResult.element
  );

  // --- Initialize multi-select manager ---
  const innerDiffFile = innerResult.getDiffFileInstance();

  if (enableMultiSelect && innerDiffFile && container) {
    const managerOptions: MultiSelectOptions = {
      enabled: enableMultiSelect,
      isUnifiedMode: isUnifiedMode,
      selectedClassName: multiSelectClassNames.selected,
      onSelectionChange: (range, state) => {
        if (state.isSelecting) {
          container.classList.add(multiSelectClassNames.selecting);
        } else {
          container.classList.remove(multiSelectClassNames.selecting);
        }
        if (state.isSelecting && multiResultRef) {
          updateMultiResult(undefined);
        }
        props.onMultiSelectChange?.(range, state);
      },
      onSelectionComplete: (result) => {
        container.classList.remove(multiSelectClassNames.selecting);
        if (result && result.lines.length > 0) {
          props.onMultiSelectComplete?.(result);
          const finalResult = {
            [result.range.side as "old" | "new"]: [result.range.startLineNumber, result.range.endLineNumber],
          } as MultiResult;
          updateMultiResult(finalResult);
        } else {
          updateMultiResult(undefined);
        }
      },
      scopeToHunk: props.scopeMultiSelectToHunk,
    };

    managerRef = createDiffMultiSelectManager(container, innerDiffFile, managerOptions);
  }

  // --- Imperative API ---
  const getSelectionResult = (): MultiSelectResult | null => {
    return managerRef?.getSelectionResult() ?? null;
  };

  const getSelectionState = (): MultiSelectState => {
    return (
      managerRef?.getState() ?? {
        isSelecting: false,
        startInfo: null,
        currentRange: null,
      }
    );
  };

  const clearSelection = () => {
    managerRef?.clearSelection();
  };

  const setPreselectedLines = updateMultiResult;

  return {
    element: container,
    getDiffFileInstance: () => innerResult.getDiffFileInstance(),
    getSelectionResult,
    getSelectionState,
    clearSelection,
    setPreselectedLines,
  };
}
