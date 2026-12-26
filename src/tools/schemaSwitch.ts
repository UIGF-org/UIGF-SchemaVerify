import uiaf11Schema from "../source/uiaf-1.1-schema.json";
import {
  getSchema as getSharedSchema,
  type SchemaSource,
} from "../shared/schema";

/**
 * @description schema类型
 */
export enum SchemaType {
  UIAF = "uiaf",
  UIGF = "uigf",
  SRGF = "srgf",
}

/**
 * @description schema列表
 */
type SchemaList = {
  [key in SchemaType]: string[];
};

/**
 * @description schema列表
 */
export const schemaList: SchemaList = {
  [SchemaType.UIAF]: ["1.1"],
  [SchemaType.UIGF]: ["4.2", "3.0"],
  [SchemaType.SRGF]: ["1.0"],
};

/**
 * @description 获取schema
 * @param schemaType schema类型
 * @param version schema版本
 * @returns schema
 */

export function getSchema(schemaType: SchemaType, version: string): any {
  if (schemaType === SchemaType.UIAF) {
    if (version !== "1.1")
      throw new Error(`Schema not found: ${schemaType} ${version}`);
    return uiaf11Schema;
  }
  const source = `${schemaType}-${version}` as SchemaSource;
  try {
    return getSharedSchema(source);
  } catch {
    throw new Error(`Schema not found: ${schemaType} ${version}`);
  }
}
