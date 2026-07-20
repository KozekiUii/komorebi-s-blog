import path from "node:path";

export interface AttachmentTarget {
  relativePath: string;
  publicUrl: string;
}

export function resolveAttachmentTarget(target: string): AttachmentTarget {
  const trimmed = target.trim();
  if (!trimmed || /^[a-zA-Z]:[\\/]/.test(trimmed) || path.isAbsolute(trimmed)) {
    throw new Error(`Unsafe attachment path: ${target}`);
  }

  const normalized = trimmed.replaceAll("\\", "/");
  const segments = normalized.split("/");
  if (segments.some((segment) => !segment || segment === ".." || segment === ".")) {
    throw new Error(`Unsafe attachment path: ${target}`);
  }

  return {
    relativePath: normalized,
    publicUrl: `/attachments/${segments.map(encodeURIComponent).join("/")}`,
  };
}
