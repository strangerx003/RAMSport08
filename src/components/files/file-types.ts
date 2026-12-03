export type FileEntry = {
  name: string;
  path: string;
  type: "project" | "folder" | "rbd" | "fta" | "data" | "weibull" | "mil217f" | "fmeca" | "lccpm" | "lcccm" | "spares";
  modified: string;
  created?: string;
  size?: number;
  children?: FileEntry[];
};

export const TYPE_LABELS: Record<FileEntry["type"], string> = {
  project: "Project",
  folder: "Folder",
  rbd: "Reliability Block Diagram",
  fta: "Fault Tree Analysis",
  data: "Data Register",
  weibull: "Weibull Analysis",
  mil217f: "MIL-HDBK-217F Prediction",
  fmeca: "FMEA / FMECA Worksheet",
  lccpm: "Life Cycle Cost — Preventive Maintenance",
  lcccm: "Life Cycle Cost — Corrective Maintenance",
  spares: "Spare Parts Analysis",
};

/** Compact type names for the browser's Type column. */
export const TYPE_SHORT_LABELS: Record<FileEntry["type"], string> = {
  project: "Project",
  folder: "Folder",
  rbd: "RBD",
  fta: "FTA",
  data: "Data",
  weibull: "Weibull",
  mil217f: "217F",
  fmeca: "FMECA",
  lccpm: "LCC-PM",
  lcccm: "LCC-CM",
  spares: "Spares",
};

export function isFolderEntry(entry: FileEntry) {
  return entry.type === "project" || entry.type === "folder";
}

/** Explorer-style size label. Folders report no size. */
export function formatFileSize(entry: FileEntry) {
  if (isFolderEntry(entry) || typeof entry.size !== "number") return "";
  if (entry.size < 1024) return `${entry.size} B`;
  const units = ["KB", "MB", "GB"];
  let value = entry.size / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

export function formatBytes(bytes: number) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Depth-first list of every entry, used by search results. */
export function flattenEntries(entries: FileEntry[]): FileEntry[] {
  return entries.flatMap(entry => [entry, ...(entry.children ? flattenEntries(entry.children) : [])]);
}

export function parentPath(value: string) {
  const segments = value.split("/").filter(Boolean);
  return segments.slice(0, -1).join("/");
}

export function findEntry(entries: FileEntry[], path: string): FileEntry | null {
  const segments = path.split("/").filter(Boolean);
  let current: FileEntry[] = entries;
  let match: FileEntry | null = null;
  for (const segment of segments) {
    match = current.find(entry => entry.name === segment) ?? null;
    if (!match) return null;
    current = match.children ?? [];
  }
  return match;
}

export function remapPath(value: string, previousPath: string, nextPath: string) {
  if (value === previousPath) return nextPath;
  if (value.startsWith(`${previousPath}/`)) return `${nextPath}${value.slice(previousPath.length)}`;
  return value;
}
