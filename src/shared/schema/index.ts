import srgf10Schema from "../../source/srgf-1.0-schema.json";
import uiaf11Schema from "../../source/uiaf-1.1-schema.json";
import uigf30Schema from "../../source/uigf-3.0-schema.json";
import uigf42Schema from "../../source/uigf-4.2-schema.json";
import uigf22Schema from "./assets/uigf-2.2-schema.json";
import uigf23Schema from "./assets/uigf-2.3-schema.json";
import uigf24Schema from "./assets/uigf-2.4-schema.json";
import uigf40Schema from "./assets/uigf-4.0-schema.json";
import uigf41Schema from "./assets/uigf-4.1-schema.json";
import type { SchemaSource, UpgradeSource } from "./types";

export type { UpgradeSource } from "./types";
export type { SchemaSource } from "./types";
export * from "./types";

export type JsonSchema = Record<string, unknown>;

export interface SchemaDefinition {
  source: SchemaSource;
  version: string;
  family: "uigf" | "uiaf" | "srgf";
  upgradeable: boolean;
  schema: JsonSchema;
}

const definitions: Record<SchemaSource, SchemaDefinition> = {
  "srgf-1.0": {
    source: "srgf-1.0",
    version: "1.0",
    family: "srgf",
    upgradeable: true,
    schema: srgf10Schema,
  },
  "uigf-2.2": {
    source: "uigf-2.2",
    version: "2.2",
    family: "uigf",
    upgradeable: true,
    schema: uigf22Schema,
  },
  "uigf-2.3": {
    source: "uigf-2.3",
    version: "2.3",
    family: "uigf",
    upgradeable: true,
    schema: uigf23Schema,
  },
  "uigf-2.4": {
    source: "uigf-2.4",
    version: "2.4",
    family: "uigf",
    upgradeable: true,
    schema: uigf24Schema,
  },
  "uigf-3.0": {
    source: "uigf-3.0",
    version: "3.0",
    family: "uigf",
    upgradeable: true,
    schema: uigf30Schema,
  },
  "uigf-4.0": {
    source: "uigf-4.0",
    version: "4.0",
    family: "uigf",
    upgradeable: false,
    schema: uigf40Schema,
  },
  "uigf-4.1": {
    source: "uigf-4.1",
    version: "4.1",
    family: "uigf",
    upgradeable: false,
    schema: uigf41Schema,
  },
  "uigf-4.2": {
    source: "uigf-4.2",
    version: "4.2",
    family: "uigf",
    upgradeable: false,
    schema: uigf42Schema,
  },
  "uiaf-1.1": {
    source: "uiaf-1.1",
    version: "1.1",
    family: "uiaf",
    upgradeable: false,
    schema: uiaf11Schema,
  },
};

export const schemaDefinitions: Readonly<
  Record<SchemaSource, SchemaDefinition>
> = definitions;

export function getSchema(source: SchemaSource): JsonSchema {
  return definitions[source].schema;
}

export function getSchemaDefinition(source: SchemaSource): SchemaDefinition {
  return definitions[source];
}

function normalizeVersion(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const match = /^v?(\d+\.\d+)$/.exec(value.trim());
  return match?.[1];
}

/** Detect a supported input family from its `info` block. */
export function detectSchemaSource(value: unknown): UpgradeSource | null {
  if (!value || typeof value !== "object") return null;
  const info = (value as { info?: unknown }).info;
  if (!info || typeof info !== "object") return null;

  const record = info as Record<string, unknown>;
  const srgfVersion = normalizeVersion(record.srgf_version);
  if (srgfVersion) {
    const source = `srgf-${srgfVersion}` as UpgradeSource;
    if (source in definitions) return source;
  }

  const uigfVersion = normalizeVersion(record.uigf_version);
  if (uigfVersion) {
    const source = `uigf-${uigfVersion}` as UpgradeSource;
    if (source in definitions) return source;
  }

  const version = normalizeVersion(record.version);
  if (version) {
    const source = `uigf-${version}` as UpgradeSource;
    if (source in definitions) return source;
  }

  return null;
}

export function isUpgradeableSource(source: UpgradeSource): boolean {
  return definitions[source].upgradeable;
}
