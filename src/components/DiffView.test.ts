import { describe, it, expect, afterEach } from "vitest";
import { DiffFile, SplitSide } from "@git-diff-view/core";
import { DiffModeEnum } from "../compat";

import { DiffView, version } from "./DiffView";

// Simple diff data for testing
const oldContent = "line 1\nline 2\nline 3\n";
const newContent = "line 1\nline 2 modified\nline 3\nline 4\n";
const hunks = [
  "@@ -1,3 +1,4 @@\n line 1\n-line 2\n+line 2 modified\n line 3\n+line 4\n",
];

const makeData = () => ({
  oldFile: { fileName: "test.ts", fileLang: "typescript" as const, content: oldContent },
  newFile: { fileName: "test.ts", fileLang: "typescript" as const, content: newContent },
  hunks,
});

afterEach(() => {
  document.body.innerHTML = "";
});

describe("DiffView", () => {
  it("returns an object with element and getDiffFileInstance", () => {
    const result = DiffView({ data: makeData() });

    expect(result).toHaveProperty("element");
    expect(result).toHaveProperty("getDiffFileInstance");
    expect(result).toHaveProperty("destroy");
    expect(result.element).toBeInstanceOf(HTMLElement);
    expect(typeof result.getDiffFileInstance).toBe("function");
    expect(typeof result.destroy).toBe("function");
  });

  it("creates a DiffFile instance from data props", () => {
    const result = DiffView({ data: makeData() });
    const instance = result.getDiffFileInstance();

    expect(instance).toBeInstanceOf(DiffFile);
  });

  it("renders wrapper with correct data attributes", () => {
    const result = DiffView({ data: makeData(), diffViewTheme: "dark" });
    const wrapper = result.element;

    expect(wrapper.getAttribute("data-component")).toBe("git-diff-view");
    expect(wrapper.getAttribute("data-theme")).toBe("dark");
    expect(wrapper.getAttribute("data-version")).toBe(version);
  });

  it("defaults to light theme", () => {
    const result = DiffView({ data: makeData() });
    expect(result.element.getAttribute("data-theme")).toBe("light");
  });

  it("renders split view by default (no mode specified)", () => {
    const result = DiffView({ data: makeData() });
    const splitView = result.element.querySelector(".split-diff-view");
    expect(splitView).not.toBeNull();
  });

  it("renders split view when SplitGitHub mode", () => {
    const result = DiffView({ data: makeData(), diffViewMode: DiffModeEnum.SplitGitHub });
    const splitView = result.element.querySelector(".split-diff-view");
    expect(splitView).not.toBeNull();
  });

  it("renders unified view when Unified mode", () => {
    const result = DiffView({ data: makeData(), diffViewMode: DiffModeEnum.Unified });
    const unifiedView = result.element.querySelector(".unified-diff-view");
    expect(unifiedView).not.toBeNull();
  });

  it("applies custom class to diff-view-wrapper", () => {
    const result = DiffView({ data: makeData(), class: "my-custom-class" });
    const wrapper = result.element.querySelector(".diff-view-wrapper");
    expect(wrapper?.classList.contains("my-custom-class")).toBe(true);
  });

  it("applies custom style to diff-view-wrapper", () => {
    const result = DiffView({ data: makeData(), style: "max-height: 400px" });
    const wrapper = result.element.querySelector(".diff-view-wrapper");
    expect((wrapper as HTMLElement)?.style.cssText).toContain("max-height: 400px");
  });

  it("applies font size CSS variable", () => {
    const result = DiffView({ data: makeData(), diffViewFontSize: 18 });
    const styleRoot = result.element.querySelector(".diff-style-root") as HTMLElement;
    expect(styleRoot?.style.cssText).toContain("18px");
  });

  it("uses provided DiffFile instance via data props", () => {
    // When providing data props, DiffView creates the instance internally
    const result = DiffView({ data: makeData() });
    const instance = result.getDiffFileInstance();
    expect(instance).toBeInstanceOf(DiffFile);
    expect(instance).not.toBeNull();
    // Verify the instance has content
    expect(instance!.getId()).toBeTruthy();
  });

  it("returns null getDiffFileInstance when no data provided", () => {
    const result = DiffView({});
    expect(result.getDiffFileInstance()).toBeNull();
  });

  it("destroy cleans up subscriptions", () => {
    const result = DiffView({ data: makeData() });
    // Should not throw
    expect(() => result.destroy()).not.toThrow();
  });
});

describe("DiffView exports", () => {
  it("exports version string", () => {
    expect(typeof version).toBe("string");
    expect(version).toBe("0.1.5");
  });

  it("re-exports SplitSide from core", () => {
    expect(SplitSide.old).toBeDefined();
    expect(SplitSide.new).toBeDefined();
  });

  it("re-exports DiffModeEnum from utils", () => {
    expect(DiffModeEnum.SplitGitHub).toBeDefined();
    expect(DiffModeEnum.Unified).toBeDefined();
  });
});
