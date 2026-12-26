import { detectAndUpgrade as domainDetectAndUpgrade } from "./domain";

export type UpgradeUiResult = {
  ok: boolean;
  data?: unknown;
  error?: string;
  warnings: string[];
  sourceVersion?: string;
  outputVersion: string;
};

export async function detectAndUpgrade(
  jsonText: string,
): Promise<UpgradeUiResult> {
  try {
    const result = await domainDetectAndUpgrade(jsonText);
    const value = result as unknown as Record<string, unknown>;
    const output = "output" in value ? value.output : value.data;
    const warnings = Array.isArray(value.warnings)
      ? value.warnings.map((warning) => {
          if (typeof warning === "string") return warning;
          if (warning && typeof warning === "object" && "message" in warning) {
            return String((warning as { message: unknown }).message);
          }
          return String(warning);
        })
      : [];
    return {
      ok: true,
      data: output,
      warnings,
      sourceVersion:
        typeof value.sourceVersion === "string"
          ? value.sourceVersion
          : undefined,
      outputVersion: "v4.2",
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
      warnings: [],
      outputVersion: "v4.2",
    };
  }
}
