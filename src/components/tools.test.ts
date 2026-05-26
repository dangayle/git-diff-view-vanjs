import { describe, it, expect } from "vitest";
import { SplitSide } from "@git-diff-view/core";

import { createDiffConfigStore, createDiffWidgetStore } from "./tools";

import type { DiffViewProps } from "./types";

const makeProps = (overrides: Partial<DiffViewProps<unknown>> = {}): DiffViewProps<unknown> => ({
  diffViewMode: undefined,
  diffViewWrap: false,
  diffViewAddWidget: true,
  diffViewHighlight: true,
  diffViewFontSize: 14,
  extendData: undefined,
  renderWidgetLine: undefined,
  renderExtendLine: undefined,
  onAddWidgetClick: undefined,
  ...overrides,
});

describe("createDiffConfigStore", () => {
  it("initializes store with props defaults", () => {
    const config = createDiffConfigStore(makeProps(), "test-id-1");

    expect(config.store.id).toBe("test-id-1");
    expect(config.store.mounted).toBe(false);
    expect(config.store.enableWrap).toBe(false);
    expect(config.store.enableAddWidget).toBe(true);
    expect(config.store.enableHighlight).toBe(true);
    expect(config.store.fontSize).toBe(14);
  });

  it("uses prop values when provided", () => {
    const config = createDiffConfigStore(
      makeProps({ diffViewWrap: true, diffViewFontSize: 18, diffViewAddWidget: false }),
      "test-id-2",
    );

    expect(config.store.enableWrap).toBe(true);
    expect(config.store.fontSize).toBe(18);
    expect(config.store.enableAddWidget).toBe(false);
  });

  it("defaults fontSize to 14 when not provided", () => {
    const config = createDiffConfigStore(makeProps({ diffViewFontSize: undefined }), "test-id-3");
    expect(config.store.fontSize).toBe(14);
  });

  it("stores dom as van.state (initially undefined)", () => {
    const config = createDiffConfigStore(makeProps(), "test-id-4");
    expect(config.dom.val).toBeUndefined();
  });

  it("stores callback refs as plain properties", () => {
    const widgetCb = () => document.createElement("div");
    const extendCb = () => document.createElement("div");
    const clickCb = () => {};

    const config = createDiffConfigStore(
      makeProps({
        renderWidgetLine: widgetCb as any,
        renderExtendLine: extendCb as any,
        onAddWidgetClick: clickCb,
      }),
      "test-id-5",
    );

    expect(config.refs.renderWidgetLine).toBe(widgetCb);
    expect(config.refs.renderExtendLine).toBe(extendCb);
    expect(config.refs.onAddWidgetClick).toBe(clickCb);
  });

  it("initializes extendData from props", () => {
    const config = createDiffConfigStore(
      makeProps({
        extendData: {
          oldFile: { "1": { data: "old-data" } },
          newFile: { "2": { data: "new-data" } },
        },
      }),
      "test-id-6",
    );

    // vanX.reactive adds internal Symbol properties — check data values directly
    expect(config.store.extendData.oldFile["1"].data).toBe("old-data");
    expect(config.store.extendData.newFile["2"].data).toBe("new-data");
  });

  it("handles missing extendData gracefully", () => {
    const config = createDiffConfigStore(makeProps({ extendData: undefined }), "test-id-7");

    // vanX.reactive objects have internal Symbol properties, so check own string keys
    expect(Object.keys(config.store.extendData.oldFile)).toEqual([]);
    expect(Object.keys(config.store.extendData.newFile)).toEqual([]);
  });

  it("allows direct mutation of reactive store fields", () => {
    const config = createDiffConfigStore(makeProps(), "test-id-8");

    config.store.enableWrap = true;
    expect(config.store.enableWrap).toBe(true);

    config.store.fontSize = 20;
    expect(config.store.fontSize).toBe(20);

    config.store.mounted = true;
    expect(config.store.mounted).toBe(true);
  });
});

describe("createDiffWidgetStore", () => {
  it("initializes with undefined side and lineNumber", () => {
    const widget = createDiffWidgetStore({ renderWidgetLine: () => document.createElement("div") } as any);

    expect(widget.store.side).toBeUndefined();
    expect(widget.store.lineNumber).toBeUndefined();
  });

  it("setWidget updates store when renderWidgetLine is a function", () => {
    const widget = createDiffWidgetStore({ renderWidgetLine: () => document.createElement("div") } as any);

    widget.setWidget({ side: SplitSide.old, lineNumber: 42 });

    expect(widget.store.side).toBe(SplitSide.old);
    expect(widget.store.lineNumber).toBe(42);
  });

  it("setWidget guards against missing renderWidgetLine", () => {
    const widget = createDiffWidgetStore({ renderWidgetLine: undefined });

    widget.setWidget({ side: SplitSide.new, lineNumber: 10 });

    // Should NOT update — guard prevents it
    expect(widget.store.side).toBeUndefined();
    expect(widget.store.lineNumber).toBeUndefined();
  });

  it("setWidget allows clearing widget state", () => {
    const widget = createDiffWidgetStore({ renderWidgetLine: () => document.createElement("div") } as any);

    widget.setWidget({ side: SplitSide.old, lineNumber: 5 });
    expect(widget.store.lineNumber).toBe(5);

    widget.setWidget({ side: undefined, lineNumber: undefined });
    expect(widget.store.side).toBeUndefined();
    expect(widget.store.lineNumber).toBeUndefined();
  });
});
