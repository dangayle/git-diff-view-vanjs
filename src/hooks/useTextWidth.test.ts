import { describe, it, expect, vi } from "vitest";

import { useTextWidth } from "./useTextWidth";

describe("useTextWidth", () => {
  it("returns a van.state with a numeric value", () => {
    const width = useTextWidth({
      text: () => "12345",
      font: () => ({ fontSize: "14px", fontFamily: "monospace" }),
    });

    expect(typeof width.val).toBe("number");
  });

  it("returns zero when canvas context is unavailable", () => {
    // jsdom's canvas returns null for getContext by default
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = () => null as any;

    const width = useTextWidth({
      text: () => "test",
      font: () => ({ fontSize: "14px", fontFamily: "monospace" }),
    });

    expect(width.val).toBe(0);

    HTMLCanvasElement.prototype.getContext = origGetContext;
  });

  it("measures wider text as larger width", () => {
    // Mock canvas measureText to return predictable widths
    const mockMeasureText = vi.fn((text: string) => ({ width: text.length * 8 }));
    const mockGetContext = vi.fn(() => ({
      font: "",
      measureText: mockMeasureText,
    }));

    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = mockGetContext as any;

    const shortWidth = useTextWidth({
      text: () => "12",
      font: () => ({ fontSize: "14px", fontFamily: "monospace" }),
    });

    const longWidth = useTextWidth({
      text: () => "123456789",
      font: () => ({ fontSize: "14px", fontFamily: "monospace" }),
    });

    expect(longWidth.val).toBeGreaterThan(shortWidth.val);

    HTMLCanvasElement.prototype.getContext = origGetContext;
  });

  it("sets the correct font on the canvas context", () => {
    let capturedFont = "";
    const mockGetContext = vi.fn(() => ({
      set font(val: string) { capturedFont = val; },
      get font() { return capturedFont; },
      measureText: () => ({ width: 100 }),
    }));

    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = mockGetContext as any;

    useTextWidth({
      text: () => "test",
      font: () => ({ fontSize: "16px", fontFamily: "Menlo, Consolas, monospace" }),
    });

    expect(capturedFont).toBe("16px Menlo, Consolas, monospace");

    HTMLCanvasElement.prototype.getContext = origGetContext;
  });
});
