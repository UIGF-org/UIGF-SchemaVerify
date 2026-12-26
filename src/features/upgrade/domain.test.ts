import { describe, expect, it } from "vitest";
import { detectAndUpgrade, parseUpgradeJson } from "./domain";
import Ajv from "ajv";
import { schemaDefinitions } from "../../shared/schema";

const srgf = {
  info: {
    uid: "700000001",
    lang: "en-us",
    region_time_zone: 1,
    srgf_version: "v1.0",
  },
  list: [
    {
      gacha_id: "1",
      gacha_type: "1",
      item_id: "11101",
      time: "2024-01-01 00:00:00",
      id: "1",
    },
  ],
};

const uigf3 = {
  info: { uid: "800000001", uigf_version: "v3.0", region_time_zone: 8 },
  list: [
    {
      uigf_gacha_type: "301",
      gacha_type: "301",
      item_id: "1001",
      count: "2",
      name: "Dull Blade",
      item_type: "Weapon",
      rank_type: "1",
      time: "2024-01-01 00:00:00",
      id: "1",
    },
  ],
};

const uigf22 = {
  info: { uid: "800000001", lang: "en-us", uigf_version: "v2.2" },
  list: [
    {
      uigf_gacha_type: "301",
      gacha_type: "301",
      name: "Dull Blade",
      item_type: "Weapon",
      time: "2024-01-01 00:00:00",
      id: "1",
    },
  ],
};

describe("upgrade domain", () => {
  it("compiles every registered upgrade schema", () => {
    const ajv = new Ajv();
    for (const definition of Object.values(schemaDefinitions)) {
      expect(() => ajv.compile(definition.schema)).not.toThrow();
    }
  });

  it("detects supported input schemas", () => {
    expect(parseUpgradeJson(JSON.stringify(srgf))).toMatchObject({
      ok: true,
      source: "srgf-1.0",
    });
    expect(parseUpgradeJson(JSON.stringify(uigf3))).toMatchObject({
      ok: true,
      source: "uigf-3.0",
    });
  });

  it("converts SRGF to v4.2 HSR data", async () => {
    const result = await detectAndUpgrade(JSON.stringify(srgf));
    expect(result.output.info.version).toBe("v4.2");
    expect(result.output.hkrpg?.[0].list[0]).toMatchObject({
      gacha_id: "1",
      item_id: "11101",
    });
  });

  it("converts UIGF 3.0 to v4.2 Genshin data", async () => {
    const result = await detectAndUpgrade(JSON.stringify(uigf3));
    expect(result.output.info.version).toBe("v4.2");
    expect(result.output.hk4e?.[0].list[0]).toMatchObject({
      uigf_gacha_type: "301",
      item_id: "1001",
      count: "2",
      name: "Dull Blade",
      item_type: "Weapon",
      rank_type: "1",
    });
  });

  it("uses the bundled item dictionary for UIGF 2.2", async () => {
    const result = await detectAndUpgrade(JSON.stringify(uigf22));
    expect(result.output.hk4e?.[0].list[0].item_id).toBe("11101");
  });

  it("normalizes regional language codes for bundled dictionaries", async () => {
    const input = {
      ...uigf22,
      info: { ...uigf22.info, lang: "de-de" },
      list: [{ ...uigf22.list[0], name: "Stumpfes Schwert" }],
    };
    const result = await detectAndUpgrade(JSON.stringify(input));
    expect(result.output.hk4e?.[0].list[0].item_id).toBe("11101");
  });

  it("rejects inherited dictionary properties", async () => {
    const input = {
      ...uigf22,
      list: [{ ...uigf22.list[0], name: "constructor" }],
    };
    await expect(detectAndUpgrade(JSON.stringify(input))).rejects.toThrow(
      "Unable to map item ID",
    );
  });

  it("keeps numeric timestamps on existing v4 exports", async () => {
    const input = {
      info: {
        export_timestamp: 1700000000,
        export_app: "Test",
        export_app_version: "1.0",
        version: "v4.2",
      },
    };
    const result = await detectAndUpgrade(JSON.stringify(input));
    expect(result.output.info.export_timestamp).toBe(1700000000);
  });

  it("stops when a UIGF 2.2 item cannot be mapped", async () => {
    const input = {
      ...uigf22,
      list: [{ ...uigf22.list[0], name: "Missing item name" }],
    };
    await expect(detectAndUpgrade(JSON.stringify(input))).rejects.toThrow(
      "Unable to map item ID",
    );
  });

  it("reports malformed JSON without producing output", () => {
    expect(parseUpgradeJson("{")).toMatchObject({ ok: false, kind: "json" });
  });
});
