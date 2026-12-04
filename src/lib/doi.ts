export function paperDoi(value?: string | null) {
  const identifier = value?.trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "");
  if (!identifier || !/^10\.\d{4,9}\/[^\s]+$/.test(identifier)) return null;
  const segments = identifier.split("/");
  if (segments.some((segment) => segment === "." || segment === "..")) return null;

  try {
    const path = segments.map((segment) => encodeURIComponent(segment)).join("/");
    return { identifier, href: `https://doi.org/${path}` };
  } catch {
    return null;
  }
}
