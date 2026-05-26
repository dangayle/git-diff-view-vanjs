import van from "vanjs-core";
import * as vanX from "vanjs-ext";

import { SplitSide } from "@git-diff-view/core";

import type { DiffViewProps } from "./types";

export const createDiffConfigStore = (props: DiffViewProps<any>, diffFileId: string) => {
  const store = vanX.reactive({
    id: diffFileId,
    mode: props.diffViewMode,
    mounted: false,
    enableWrap: props.diffViewWrap ?? false,
    enableAddWidget: props.diffViewAddWidget ?? false,
    enableHighlight: props.diffViewHighlight ?? false,
    fontSize: props.diffViewFontSize ?? 14,
    extendData: {
      oldFile: { ...props.extendData?.oldFile },
      newFile: { ...props.extendData?.newFile },
    },
  });

  // DOM ref tracked as van.state so hooks (useDomWidth) can react to it
  const dom = van.state<HTMLElement | undefined>(undefined);

  // Non-reactive refs (callbacks don't need reactive tracking)
  const refs = {
    renderWidgetLine: props.renderWidgetLine,
    renderExtendLine: props.renderExtendLine,
    onAddWidgetClick: props.onAddWidgetClick,
  };

  return { store, dom, refs };
};

export const createDiffWidgetStore = (configRefs: { renderWidgetLine?: DiffViewProps<any>["renderWidgetLine"] }) => {
  const store = vanX.reactive({
    side: undefined as SplitSide | undefined,
    lineNumber: undefined as number | undefined,
  });

  const setWidget = ({ side, lineNumber }: { side?: SplitSide; lineNumber?: number }) => {
    // Guard: don't set widget state if no renderWidgetLine callback is configured
    if (typeof configRefs.renderWidgetLine !== "function") return;
    store.side = side;
    store.lineNumber = lineNumber;
  };

  return { store, setWidget };
};
