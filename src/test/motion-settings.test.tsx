import { act, render, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MotionSettings } from "@/components/MotionSettings";

afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe("optional vibrant motion", () => {
  it("persists the off preference across mounts", () => {
    localStorage.setItem("ui_highlight_settings_v1", JSON.stringify({ animationsEnabled: false }));
    const first = render(<MotionSettings />);
    expect(document.documentElement.classList.contains("motion-off")).toBe(true);
    first.unmount();
    render(<MotionSettings />);
    expect(document.documentElement.classList.contains("vibrant-motion")).toBe(false);
  });

  it("updates motion immediately when the saved switch changes", () => {
    render(<MotionSettings />);
    expect(document.documentElement.classList.contains("vibrant-motion")).toBe(true);
    act(() => {
      localStorage.setItem("ui_highlight_settings_v1", JSON.stringify({ animationsEnabled: false }));
      window.dispatchEvent(new Event("ui-settings-changed"));
    });
    expect(document.documentElement.classList.contains("motion-off")).toBe(true);
  });

  it("honors reduced motion even when animations are enabled", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as MediaQueryList);
    render(<MotionSettings />);
    expect(document.documentElement.classList.contains("motion-off")).toBe(true);
    expect(document.documentElement.classList.contains("vibrant-motion")).toBe(false);
  });
});