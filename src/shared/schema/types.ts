/**
 * Shared data contracts for schema detection and UIGF upgrades.
 *
 * These types intentionally have no UI dependencies so they can be used from
 * the verification worker, the upgrade worker, or a future package entrypoint.
 */

export type JsonObject = Record<string, unknown>;

export type UpgradeSource =
  | "srgf-1.0"
  | "uigf-2.2"
  | "uigf-2.3"
  | "uigf-2.4"
  | "uigf-3.0"
  | "uigf-4.0"
  | "uigf-4.1"
  | "uigf-4.2";

export type SchemaSource = UpgradeSource | "uiaf-1.1";

export type UpgradeableSource = Exclude<
  UpgradeSource,
  "uigf-4.0" | "uigf-4.1" | "uigf-4.2"
>;

export interface SrgfInfo {
  uid: string;
  lang?: string;
  region_time_zone?: number;
  export_timestamp?: number | string;
  export_app?: string;
  export_app_version?: string;
  srgf_version: string;
}

export interface SrgfItem {
  gacha_id: string;
  gacha_type: string;
  item_id: string;
  count?: string;
  time: string;
  name?: string;
  item_type?: string;
  rank_type?: string;
  id: string;
}

export interface SrgfDocument {
  info: SrgfInfo;
  list: SrgfItem[];
}

export interface UigfV2Info {
  uid: string;
  lang?: string;
  export_timestamp?: number | string;
  export_time?: string;
  export_app?: string;
  export_app_version?: string;
  uigf_version: string;
  region_time_zone?: number;
}

export interface UigfV2Item {
  uigf_gacha_type: string;
  gacha_type: string;
  item_id?: string;
  count?: string;
  time: string;
  name?: string;
  item_type?: string;
  rank_type?: string;
  id: string;
}

export interface UigfV2Document {
  info: UigfV2Info;
  list: UigfV2Item[];
}

export interface UigfV3Item extends UigfV2Item {
  item_id: string;
}

export interface UigfV3Document {
  info: UigfV2Info;
  list: UigfV3Item[];
}

export interface UigfV4Info {
  export_timestamp: string | number;
  export_app: string;
  export_app_version: string;
  version: string;
  lang?: string;
}

export interface UigfHk4eItem {
  uigf_gacha_type: string;
  gacha_type: string;
  item_id: string;
  count?: string;
  time: string;
  name?: string;
  item_type?: string;
  rank_type?: string;
  id: string;
}

export interface UigfHkrpgItem {
  gacha_id: string;
  gacha_type: string;
  item_id: string;
  count?: string;
  time: string;
  name?: string;
  item_type?: string;
  rank_type?: string;
  id: string;
}

export interface UigfNapItem {
  gacha_id?: string;
  gacha_type: string;
  item_id: string;
  count?: string;
  time: string;
  name?: string;
  item_type?: string;
  rank_type?: string;
  id: string;
}

export interface UigfHk4eUgcItem {
  id: string;
  schedule_id: string;
  item_type: string;
  item_id: string;
  item_name: string;
  rank_type: string;
  time: string;
  op_gacha_type: string;
}

export type UigfV4Record =
  UigfHk4eItem | UigfHkrpgItem | UigfNapItem | UigfHk4eUgcItem;

export interface UigfV4UserData<T extends UigfV4Record = UigfV4Record> {
  uid: string | number;
  timezone: number;
  lang?: string;
  list: T[];
}

export interface UigfV4Document {
  info: UigfV4Info;
  hk4e?: UigfV4UserData<UigfHk4eItem>[];
  hkrpg?: UigfV4UserData<UigfHkrpgItem>[];
  nap?: UigfV4UserData<UigfNapItem>[];
  hk4e_ugc?: UigfV4UserData<UigfHk4eUgcItem>[];
}

export type UpgradeInput =
  | { source: "srgf-1.0"; data: SrgfDocument }
  | { source: "uigf-2.2" | "uigf-2.3" | "uigf-2.4"; data: UigfV2Document }
  | { source: "uigf-3.0"; data: UigfV3Document }
  | { source: "uigf-4.0" | "uigf-4.1" | "uigf-4.2"; data: UigfV4Document };

export interface UpgradeOptions {
  /** Application metadata written to the target UIGF info block. */
  exportApp?: string;
  exportAppVersion?: string;
  /** Unix timestamp in seconds. Defaults to the current time. */
  exportTimestamp?: number;
  /** Name-to-ID map required by UIGF 2.2 files without item_id values. */
  itemIdByName?: Readonly<Record<string, string | number>>;
}

export type UpgradeWarningCode = "missing-item-id" | "skipped-item";

export interface UpgradeWarning {
  code: UpgradeWarningCode;
  message: string;
  index: number;
  itemName?: string;
}

export interface UpgradeResult {
  source: UpgradeSource;
  sourceVersion: string;
  output: UigfV4Document;
  warnings: UpgradeWarning[];
}

export interface UpgradeParseSuccess {
  ok: true;
  source: UpgradeSource;
  sourceVersion: string;
  data: UpgradeInput["data"];
}

export type UpgradeParseFailureKind = "json" | "unknown" | "invalid";

export interface UpgradeParseFailure {
  ok: false;
  kind: UpgradeParseFailureKind;
  message: string;
  errors?: unknown[];
}

export type UpgradeParseResult = UpgradeParseSuccess | UpgradeParseFailure;
