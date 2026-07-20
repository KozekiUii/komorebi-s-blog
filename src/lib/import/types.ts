export type ImportCategory = "linux" | "embedded" | "ai";

export interface ImportSource {
  directory: string;
  category: ImportCategory;
  absolutePath: string;
}

export interface ImportConfig {
  vaultRoot: string;
  sources: ImportSource[];
  excludedRelativePaths: Set<string>;
  excludedNames: Set<string>;
  minimumBytes: number;
}

export interface ImportCandidate {
  relativePath: string;
  absolutePath: string;
  content: string;
  modifiedAt: Date;
  category: ImportCategory;
}

export type Provenance =
  | { kind: "repost"; urls: string[] }
  | { kind: "unconfirmed-repost"; urls: [] };

export interface ImportManifestEntry {
  sourcePath: string;
  slug: string;
  published: string;
  title: string;
}

export interface ImportManifest {
  version: 1;
  entries: ImportManifestEntry[];
}

export interface ImportedArticleReport {
  sourcePath: string;
  slug: string;
  category: ImportCategory;
  provenance: Provenance;
  localAssets: number;
  remoteUrls: string[];
  diagnostics: ImportDiagnostic[];
}

export interface ImportReport {
  version: 1;
  generatedAt: string;
  articles: ImportedArticleReport[];
}

export interface ImportedMetadata {
  title: string;
  description: string;
  slug: string;
  published: Date;
  updated?: Date;
  category: ImportCategory;
  tags: string[];
  provenance: Provenance;
}

export interface ImportDiagnostic {
  code: string;
  sourcePath: string;
  reference?: string;
  message: string;
}
