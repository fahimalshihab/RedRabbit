import { describe, expect, it } from "vitest";
import type { LessonSection } from "../api/types";
import { resolveLessonPlaceholders, substituteText } from "./Lesson";

const values = {
  "{host}": "192.168.31.130",
  "{target_ip}": "192.168.170.20",
  "{port_21}": "22000",
};

describe("lesson placeholder substitution", () => {
  it("substitutes command placeholders with live session values", () => {
    expect(substituteText("nmap -sV -p {port_21} {host}", values)).toBe(
      "nmap -sV -p 22000 192.168.31.130",
    );
    expect(substituteText("direct scan {target_ip}", values)).toBe(
      "direct scan 192.168.170.20",
    );
  });

  it("deep-substitutes lesson blocks without mutating the source", () => {
    const sections: LessonSection[] = [
      {
        id: "recon",
        title: "Recon",
        summary: "Find {target_ip}",
        blocks: [
          { type: "text", content: "Connect to {host} and port {port_21}." },
          {
            type: "command",
            label: "Scan",
            command: "nmap -p {port_21} {host}",
            description: "Target {target_ip}",
            expected_output: "{port_21}/tcp open ftp",
            note: null,
          },
          {
            type: "table",
            title: "Values",
            headers: ["Target", "Port"],
            rows: [["{target_ip}", "{port_21}"]],
          },
        ],
      },
    ];
    const resolved = resolveLessonPlaceholders(sections, values);
    expect(resolved[0].summary).toBe("Find 192.168.170.20");
    expect(resolved[0].blocks[0]).toMatchObject({
      content: "Connect to 192.168.31.130 and port 22000.",
    });
    expect(resolved[0].blocks[1]).toMatchObject({
      command: "nmap -p 22000 192.168.31.130",
      expected_output: "22000/tcp open ftp",
    });
    expect(resolved[0].blocks[2]).toMatchObject({
      rows: [["192.168.170.20", "22000"]],
    });
    expect(sections[0].summary).toBe("Find {target_ip}");
  });

  it("leaves placeholders unchanged when no session values exist", () => {
    expect(substituteText("nmap -p {port_21} {host}", {})).toBe(
      "nmap -p {port_21} {host}",
    );
  });
});
