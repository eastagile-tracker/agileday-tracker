import { describe, it, expect } from "vitest";

import type { Project, TimeEntry } from "../../api/types";
import { recentProjects, RECENT_PROJECTS_LIMIT } from "../project-picker";

const TODAY = "2026-06-10";

function project(id: string, overrides: Partial<Project> = {}): Project {
  return { id, name: `Project ${id}`, color: "#000", ...overrides };
}

function entry(
  projectId: string,
  date: string,
  startTime = `${date}T08:00:00.000Z`
): Pick<TimeEntry, "projectId" | "date" | "startTime"> {
  return { projectId, date, startTime };
}

function ids(projects: Project[]): string[] {
  return projects.map((p) => p.id);
}

describe("recentProjects", () => {
  it("returns nothing when there are no entries", () => {
    const result = recentProjects({ projects: [project("a")], entries: [], today: TODAY });

    expect(result).toEqual([]);
  });

  it("lists tracked projects most recently tracked first, once each", () => {
    const result = recentProjects({
      projects: [project("a"), project("b"), project("c")],
      entries: [
        entry("a", "2026-06-01"),
        entry("b", "2026-06-09"),
        entry("a", "2026-06-05"),
        entry("c", "2026-06-03"),
        entry("b", "2026-06-02"),
      ],
      today: TODAY,
    });

    expect(ids(result)).toEqual(["b", "a", "c"]);
  });

  it("orders projects tracked on the same day by start time", () => {
    const result = recentProjects({
      projects: [project("a"), project("b")],
      entries: [
        entry("a", "2026-06-09", "2026-06-09T08:00:00.000Z"),
        entry("b", "2026-06-09", "2026-06-09T13:00:00.000Z"),
      ],
      today: TODAY,
    });

    expect(ids(result)).toEqual(["b", "a"]);
  });

  it("counts entries from today", () => {
    const result = recentProjects({
      projects: [project("a")],
      entries: [entry("a", TODAY)],
      today: TODAY,
    });

    expect(ids(result)).toEqual(["a"]);
  });

  it("ignores entries dated after today", () => {
    // The entry window reaches 30 days ahead; planned time isn't recent.
    const result = recentProjects({
      projects: [project("a"), project("planned")],
      entries: [entry("planned", "2026-06-20"), entry("a", "2026-06-01")],
      today: TODAY,
    });

    expect(ids(result)).toEqual(["a"]);
  });

  it("leaves out absence projects, which have their own section", () => {
    const result = recentProjects({
      projects: [project("vacation", { projectType: "ABSENCE" }), project("a")],
      entries: [entry("vacation", "2026-06-09"), entry("a", "2026-06-08")],
      today: TODAY,
    });

    expect(ids(result)).toEqual(["a"]);
  });

  it("leaves out projects that are no longer in the active list", () => {
    const result = recentProjects({
      projects: [project("a")],
      entries: [entry("closed", "2026-06-09"), entry("a", "2026-06-08")],
      today: TODAY,
    });

    expect(ids(result)).toEqual(["a"]);
  });

  it("leaves out projects the picker already lists", () => {
    const result = recentProjects({
      projects: [project("allocated"), project("internal")],
      entries: [entry("allocated", "2026-06-09"), entry("internal", "2026-06-08")],
      today: TODAY,
      excludeIds: new Set(["allocated"]),
    });

    expect(ids(result)).toEqual(["internal"]);
  });

  it("does not let excluded projects use up the limit", () => {
    const result = recentProjects({
      projects: [project("allocated"), project("a"), project("b")],
      entries: [
        entry("allocated", "2026-06-09"),
        entry("a", "2026-06-08"),
        entry("b", "2026-06-07"),
      ],
      today: TODAY,
      excludeIds: new Set(["allocated"]),
      limit: 2,
    });

    expect(ids(result)).toEqual(["a", "b"]);
  });

  it(`caps the list at ${RECENT_PROJECTS_LIMIT} by default`, () => {
    const projects = Array.from({ length: 8 }, (_, i) => project(`p${i}`));
    const entries = projects.map((p, i) => entry(p.id, `2026-06-0${i + 1}`));

    const result = recentProjects({ projects, entries, today: TODAY });

    expect(ids(result)).toEqual(["p7", "p6", "p5", "p4", "p3"]);
  });
});
