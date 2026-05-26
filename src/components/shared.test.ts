import { describe, it, expect } from "vitest";
import { SplitSide } from "@git-diff-view/core";

import { DiffNoNewLine } from "./DiffNoNewLine";
import { ExpandDown, ExpandUp, ExpandAll } from "./DiffExpand";
import { DiffSplitAddWidget, DiffUnifiedAddWidget } from "./DiffAddWidget";

import type { DiffFile } from "@git-diff-view/core";

describe("DiffNoNewLine", () => {
  it("returns an SVG element", () => {
    const el = DiffNoNewLine();
    expect(el.tagName.toLowerCase()).toBe("svg");
  });

  it("has correct accessibility attributes", () => {
    const el = DiffNoNewLine();
    expect(el.getAttribute("aria-label")).toBe("No newline at end of file");
    expect(el.getAttribute("role")).toBe("img");
  });

  it("has correct viewBox", () => {
    const el = DiffNoNewLine();
    expect(el.getAttribute("viewBox")).toBe("0 0 16 16");
  });

  it("contains path children", () => {
    const el = DiffNoNewLine();
    const paths = el.querySelectorAll("path");
    expect(paths.length).toBe(2);
  });
});

describe("DiffExpand", () => {
  describe("ExpandDown", () => {
    it("returns an SVG element", () => {
      const el = ExpandDown("fill-current");
      expect(el.tagName.toLowerCase()).toBe("svg");
    });

    it("applies class name", () => {
      const el = ExpandDown("my-class");
      expect(el.getAttribute("class")).toBe("my-class");
    });

    it("sets aria-hidden", () => {
      const el = ExpandDown();
      expect(el.getAttribute("aria-hidden")).toBe("true");
    });
  });

  describe("ExpandUp", () => {
    it("returns an SVG element", () => {
      const el = ExpandUp("fill-current");
      expect(el.tagName.toLowerCase()).toBe("svg");
    });
  });

  describe("ExpandAll", () => {
    it("returns an SVG element", () => {
      const el = ExpandAll("fill-current");
      expect(el.tagName.toLowerCase()).toBe("svg");
    });
  });
});

describe("DiffSplitAddWidget", () => {
  it("returns a div element", () => {
    const el = DiffSplitAddWidget({
      index: 0,
      lineNumber: 1,
      diffFile: {} as DiffFile,
      side: SplitSide.old,
      onOpenAddWidget: () => {},
    });

    expect(el.tagName.toLowerCase()).toBe("div");
  });

  it("has correct data-add-widget attribute", () => {
    const el = DiffSplitAddWidget({
      index: 0,
      lineNumber: 5,
      diffFile: {} as DiffFile,
      side: SplitSide.new,
      onOpenAddWidget: () => {},
    });

    expect(el.getAttribute("data-add-widget")).toBe("new");
  });

  it("contains a button with + text", () => {
    const el = DiffSplitAddWidget({
      index: 0,
      lineNumber: 1,
      diffFile: {} as DiffFile,
      side: SplitSide.old,
      onOpenAddWidget: () => {},
    });

    const button = el.querySelector("button");
    expect(button).not.toBeNull();
    expect(button?.textContent).toBe("+");
  });

  it("calls onOpenAddWidget on button mousedown", () => {
    let calledWith: { lineNumber: number; side: SplitSide } | null = null;

    const el = DiffSplitAddWidget({
      index: 0,
      lineNumber: 42,
      diffFile: {} as DiffFile,
      side: SplitSide.old,
      onOpenAddWidget: (ln, s) => {
        calledWith = { lineNumber: ln, side: s };
      },
    });

    const button = el.querySelector("button")!;
    button.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));

    expect(calledWith).toEqual({ lineNumber: 42, side: SplitSide.old });
  });

  it("calls onWidgetClick.current on button mousedown", () => {
    let widgetClickCalled = false;

    const el = DiffSplitAddWidget({
      index: 0,
      lineNumber: 10,
      diffFile: {} as DiffFile,
      side: SplitSide.new,
      onOpenAddWidget: () => {},
      onWidgetClick: { current: () => { widgetClickCalled = true; } },
    });

    const button = el.querySelector("button")!;
    button.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));

    expect(widgetClickCalled).toBe(true);
  });

  it("applies optional class", () => {
    const el = DiffSplitAddWidget({
      index: 0,
      lineNumber: 1,
      diffFile: {} as DiffFile,
      side: SplitSide.old,
      onOpenAddWidget: () => {},
      class: "extra-class",
    });

    expect(el.className).toContain("extra-class");
  });
});

describe("DiffUnifiedAddWidget", () => {
  it("returns a div element with correct data attribute", () => {
    const el = DiffUnifiedAddWidget({
      index: 0,
      lineNumber: 1,
      diffFile: {} as DiffFile,
      side: SplitSide.old,
      onOpenAddWidget: () => {},
    });

    expect(el.tagName.toLowerCase()).toBe("div");
    expect(el.getAttribute("data-add-widget")).toBe("old");
  });

  it("has absolute positioning class", () => {
    const el = DiffUnifiedAddWidget({
      index: 0,
      lineNumber: 1,
      diffFile: {} as DiffFile,
      side: SplitSide.old,
      onOpenAddWidget: () => {},
    });

    expect(el.className).toContain("absolute");
  });
});
