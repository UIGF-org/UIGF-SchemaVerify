import Ajv, { type ErrorObject } from "ajv";
import {
  detectSchemaSource,
  getSchema,
  type UpgradeInput,
  type UpgradeOptions,
  type UpgradeParseResult,
  type UpgradeResult,
  type UpgradeSource,
  type UigfHk4eItem,
  type UigfHkrpgItem,
  type UigfV4Document,
} from "../../shared/schema";
import itemIdDictionary from "./assets/item-id-dict.json";

const OUTPUT_VERSION = "v4.2";
const ajv = new Ajv();
const validators = new Map<UpgradeSource, ReturnType<typeof ajv.compile>>();
type DictionaryBundle = Record<string, Record<string, string | number>>;
const dictionaries = itemIdDictionary as DictionaryBundle;

export class UpgradeDomainError extends Error {
  constructor(
    readonly kind:
      "json" | "unknown" | "invalid" | "conversion" | "unsupported",
    message: string,
    readonly errors?: ErrorObject[],
  ) {
    super(message);
    this.name = "UpgradeDomainError";
  }
}

function getValidator(source: UpgradeSource) {
  let validate = validators.get(source);
  if (!validate) {
    validate = ajv.compile(getSchema(source));
    validators.set(source, validate);
  }
  return validate;
}

function validationMessage(errors: ErrorObject[]): string {
  const error = errors[0];
  return error
    ? `Schema validation failed at ${error.instancePath || error.schemaPath}: ${error.message ?? "invalid value"}`
    : "The JSON export does not match a supported schema.";
}

export function parseUpgradeJson(jsonText: string): UpgradeParseResult {
  let value: unknown;
  try {
    value = JSON.parse(jsonText);
  } catch (error) {
    return {
      ok: false,
      kind: "json",
      message: `Invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  const source = detectSchemaSource(value);
  if (!source)
    return {
      ok: false,
      kind: "unknown",
      message: "Unknown UIGF or SRGF schema.",
    };
  const validate = getValidator(source);
  if (!validate(value)) {
    const errors = validate.errors ?? [];
    return {
      ok: false,
      kind: "invalid",
      message: validationMessage(errors),
      errors,
    };
  }
  return {
    ok: true,
    source,
    sourceVersion: source.slice(source.indexOf("-") + 1),
    data: value as UpgradeInput["data"],
  };
}

function exportInfo(options: UpgradeOptions): UigfV4Document["info"] {
  return {
    export_app: options.exportApp ?? "UIGF Upgrader",
    export_app_version: options.exportAppVersion ?? "2.0.0",
    export_timestamp: String(
      options.exportTimestamp ?? Math.floor(Date.now() / 1000),
    ),
    version: OUTPUT_VERSION,
  };
}

function timezone(uid: string): number {
  if (uid.startsWith("6")) return -5;
  if (uid.startsWith("7")) return 1;
  return 8;
}

function dictionaryKeys(language: unknown): string[] {
  const value = typeof language === "string" ? language.toLowerCase() : "";
  const aliases: Record<string, string> = {
    "zh-cn": "chs",
    "zh-tw": "chs",
    zh: "chs",
    "de-de": "de",
    "en-us": "en",
    "es-es": "es",
    "fr-fr": "fr",
    "id-id": "id",
    "ja-jp": "jp",
    ja: "jp",
    "ko-kr": "kr",
    ko: "kr",
    "pt-pt": "pt",
    "ru-ru": "ru",
    "th-th": "th",
    "vi-vn": "vi",
  };
  const primary = aliases[value] ?? value.split("-")[0];
  return [primary, "chs", "en"].filter(
    (key, index, keys) => key && keys.indexOf(key) === index,
  );
}

function itemId(
  name: string,
  language: unknown,
  options: UpgradeOptions,
): string | undefined {
  if (
    options.itemIdByName &&
    Object.prototype.hasOwnProperty.call(options.itemIdByName, name)
  ) {
    return String(options.itemIdByName[name]);
  }
  for (const key of dictionaryKeys(language)) {
    const dictionary = dictionaries[key];
    if (dictionary && Object.prototype.hasOwnProperty.call(dictionary, name)) {
      return String(dictionary[name]);
    }
  }
  return undefined;
}

type OptionalRecordFields = Pick<
  UigfHk4eItem,
  "count" | "name" | "item_type" | "rank_type"
>;

function preserveOptionalFields(
  item: OptionalRecordFields,
): OptionalRecordFields {
  return {
    count: item.count,
    name: item.name,
    item_type: item.item_type,
    rank_type: item.rank_type,
  };
}

function convertSrgf(
  data: Extract<UpgradeInput, { source: "srgf-1.0" }>["data"],
  options: UpgradeOptions,
): UigfV4Document {
  const list: UigfHkrpgItem[] = data.list.map((item) => ({
    gacha_id: item.gacha_id,
    gacha_type: item.gacha_type,
    item_id: item.item_id,
    time: item.time,
    id: item.id,
    ...preserveOptionalFields(item),
  }));
  return {
    info: exportInfo(options),
    hkrpg: [
      {
        uid: data.info.uid,
        timezone: data.info.region_time_zone ?? timezone(data.info.uid),
        list,
      },
    ],
  };
}

function convertUigf3(
  data: Extract<UpgradeInput, { source: "uigf-3.0" }>["data"],
  options: UpgradeOptions,
): UigfV4Document {
  const list: UigfHk4eItem[] = data.list.map((item) => ({
    uigf_gacha_type: item.uigf_gacha_type,
    gacha_type: item.gacha_type,
    id: item.id,
    item_id: item.item_id,
    time: item.time,
    ...preserveOptionalFields(item),
  }));
  return {
    info: exportInfo(options),
    hk4e: [
      {
        uid: data.info.uid,
        timezone: data.info.region_time_zone ?? timezone(data.info.uid),
        list,
      },
    ],
  };
}

function convertUigf2(
  data: Extract<
    UpgradeInput,
    { source: "uigf-2.2" | "uigf-2.3" | "uigf-2.4" }
  >["data"],
  source: UpgradeSource,
  options: UpgradeOptions,
): UigfV4Document {
  const list: UigfHk4eItem[] = [];
  for (const [index, item] of data.list.entries()) {
    const mappedId =
      item.item_id ?? itemId(item.name ?? "", data.info.lang, options);
    if (!mappedId) {
      throw new UpgradeDomainError(
        "conversion",
        `Unable to map item ID for ${source} record ${index}${item.name ? ` (${item.name})` : ""}.`,
      );
    }
    list.push({
      uigf_gacha_type: item.uigf_gacha_type,
      gacha_type: item.gacha_type,
      id: item.id,
      item_id: mappedId,
      time: item.time,
      ...preserveOptionalFields(item),
    });
  }
  const regionTimeZone =
    "region_time_zone" in data.info ? data.info.region_time_zone : undefined;
  return {
    info: exportInfo(options),
    hk4e: [
      {
        uid: data.info.uid,
        timezone: regionTimeZone ?? timezone(data.info.uid),
        list,
      },
    ],
  };
}

function convertUigf4(
  data: Extract<
    UpgradeInput,
    { source: "uigf-4.0" | "uigf-4.1" | "uigf-4.2" }
  >["data"],
): UigfV4Document {
  return {
    ...(structuredClone(data) as UigfV4Document),
    info: { ...data.info, version: OUTPUT_VERSION },
  };
}

export function upgradeParsedInput(
  source: UpgradeSource,
  data: UpgradeInput["data"],
  options: UpgradeOptions = {},
): UpgradeResult {
  let output: UigfV4Document;
  switch (source) {
    case "srgf-1.0":
      output = convertSrgf(
        data as Extract<UpgradeInput, { source: "srgf-1.0" }>["data"],
        options,
      );
      break;
    case "uigf-2.2":
    case "uigf-2.3":
    case "uigf-2.4":
      output = convertUigf2(
        data as Extract<
          UpgradeInput,
          { source: "uigf-2.2" | "uigf-2.3" | "uigf-2.4" }
        >["data"],
        source,
        options,
      );
      break;
    case "uigf-3.0":
      output = convertUigf3(
        data as Extract<UpgradeInput, { source: "uigf-3.0" }>["data"],
        options,
      );
      break;
    case "uigf-4.0":
    case "uigf-4.1":
    case "uigf-4.2":
      output = convertUigf4(
        data as Extract<
          UpgradeInput,
          { source: "uigf-4.0" | "uigf-4.1" | "uigf-4.2" }
        >["data"],
      );
      break;
    default:
      throw new UpgradeDomainError(
        "unsupported",
        `Unsupported source schema: ${source}`,
      );
  }
  const validateOutput = getValidator("uigf-4.2");
  if (!validateOutput(output)) {
    const errors = validateOutput.errors ?? [];
    throw new UpgradeDomainError(
      "conversion",
      `Generated UIGF v4.2 output is invalid. ${validationMessage(errors)}`,
      errors,
    );
  }
  return {
    source,
    sourceVersion: source.slice(source.indexOf("-") + 1),
    output,
    warnings: [],
  };
}

export async function detectAndUpgrade(
  jsonText: string,
  options: UpgradeOptions = {},
): Promise<UpgradeResult> {
  const parsed = parseUpgradeJson(jsonText);
  if (!parsed.ok)
    throw new UpgradeDomainError(
      parsed.kind,
      parsed.message,
      parsed.errors as ErrorObject[] | undefined,
    );
  return upgradeParsedInput(parsed.source, parsed.data, options);
}
