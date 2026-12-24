import { describe, expect, it } from "vitest";
import { givenName, shortName } from "./labels";
import { placeSchema } from "./validation";

describe("номи шахс барои салом", () => {
  it("номро аз насаб ҷудо мекунад, тартиб муҳим нест", () => {
    expect(givenName("Фаррух Раҳимов")).toBe("Фаррух");
    expect(givenName("Раҳимов Фаррух")).toBe("Фаррух");
    expect(givenName("Каримова Нигина")).toBe("Нигина");
    expect(givenName("Сино Назарзода")).toBe("Сино");
    expect(givenName("Алишер")).toBe("Алишер");
    // насаб маълум нест: майдон «Ном ва насаб» аст, пас калимаи аввал ном аст
    expect(givenName("Далер Саидӣ")).toBe("Далер");
    expect(givenName("  Сино   Раҳмон ")).toBe("Сино");
  });

  it("дар рейтинги гурӯҳ насаби пурра намоён нест", () => {
    expect(shortName("Фаррух Раҳимов")).toBe("Фаррух Р.");
    expect(shortName("Раҳимов Фаррух")).toBe("Фаррух Р.");
    expect(shortName("Далер Саидӣ")).toBe("Далер С.");
    expect(shortName("Алишер")).toBe("Алишер");
  });
});

describe("шаҳр", () => {
  it("агар интихоб нашуда бошад — «Шаҳрро интихоб кунед»", () => {
    const r = placeSchema.safeParse({ city_id: "", train_location: "home" });
    expect(r.success).toBe(false);
    expect(r.error!.issues.find((i) => i.path[0] === "city_id")?.message).toBe("Шаҳрро интихоб кунед");
    expect(placeSchema.safeParse({ city_id: "3", train_location: "home" }).success).toBe(true);
  });
});

describe("қад", () => {
  it("қадро бо метр ҳам қабул мекунад", async () => {
    const { bodySchema } = await import("./validation");
    const ok = (h: string) => bodySchema.safeParse({ sex: "male", age: "30", height_cm: h, start_weight: "100", goal_weight: "85" });
    expect(ok("1.75").data?.height_cm).toBe(175);
    expect(ok("1,82").data?.height_cm).toBe(182);
    expect(ok("175").data?.height_cm).toBe(175);
    expect(ok("17").success).toBe(false);
  });
});

describe("рақамҳо", () => {
  it("майдони холӣ ва ҳарф хатоҳои гуногун доранд", async () => {
    const { bodySchema } = await import("./validation");
    const msg = (age: string) => bodySchema.safeParse({ sex: "male", age, height_cm: "175", start_weight: "100", goal_weight: "85" })
      .error?.issues.find((i) => i.path[0] === "age")?.message;
    expect(msg("")).toBe("Синну сол: рақамро нависед");
    expect(msg("сӣ")).toBe("Синну сол: танҳо рақам нависед");
    expect(msg("30")).toBeUndefined();
  });
});
