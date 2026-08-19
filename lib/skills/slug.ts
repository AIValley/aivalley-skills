export function normalizeSkillName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildSlug(owner: string, name: string): string {
  return `${owner}/${normalizeSkillName(name)}`;
}

export function splitSlug(slug: string): { owner: string; name: string } | null {
  const idx = slug.indexOf("/");
  if (idx <= 0 || idx === slug.length - 1) return null;
  return { owner: slug.slice(0, idx), name: slug.slice(idx + 1) };
}

export function isSemver(version: string): boolean {
  return /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/.test(version);
}
