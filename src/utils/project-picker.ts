import type { Project, TimeEntry } from "../api/types";

/**
 * The project picker's default view lists only allocated projects (plus the
 * active day's), so a project the user tracks regularly without being
 * allocated to it — internal work, a colleague's project — had to be searched
 * for every time. Projects tracked recently are offered alongside instead.
 */

export const RECENT_PROJECTS_LIMIT = 5;

/**
 * Projects tracked on or before `today`, most recently tracked first.
 *
 * Entries dated after `today` are ignored: the entry window reaches 30 days
 * ahead, and planned time is not "recent". Absence projects have their own
 * section in the picker, and projects no longer in the active list can't be
 * picked, so neither is returned. `excludeIds` drops projects the picker
 * already shows elsewhere.
 */
export function recentProjects(input: {
  projects: readonly Project[];
  entries: readonly Pick<TimeEntry, "projectId" | "date" | "startTime">[];
  today: string;
  excludeIds?: ReadonlySet<string>;
  limit?: number;
}): Project[] {
  const { projects, entries, today, excludeIds, limit = RECENT_PROJECTS_LIMIT } = input;

  const byId = new Map(projects.map((p) => [p.id, p]));
  const sorted = entries
    .filter((e) => e.date <= today)
    .sort((a, b) =>
      a.date === b.date ? b.startTime.localeCompare(a.startTime) : b.date.localeCompare(a.date)
    );

  const result: Project[] = [];
  const seen = new Set<string>();
  for (const entry of sorted) {
    if (result.length >= limit) break;
    if (seen.has(entry.projectId)) continue;
    seen.add(entry.projectId);
    if (excludeIds?.has(entry.projectId)) continue;
    const project = byId.get(entry.projectId);
    if (!project || project.projectType === "ABSENCE") continue;
    result.push(project);
  }
  return result;
}
