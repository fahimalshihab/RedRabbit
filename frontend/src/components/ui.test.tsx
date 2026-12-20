import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Pill, formatBytes, statusTone, difficultyTone } from "./ui";

describe("ui helpers", () => {
  it("renders status pills with semantic tone", () => {
    render(<Pill tone={statusTone("running")}>running</Pill>);
    const pill = screen.getByText("running");
    expect(pill).toBeInTheDocument();
    expect(pill.className).toContain("pill-ok");
    expect(statusTone("failed")).toBe("red");
    expect(difficultyTone("Advanced")).toBe("red");
  });

  it("formats byte sizes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});
