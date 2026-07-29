import { describe, it, expect } from "vitest";
import { getTranslator } from "../../src/lib/i18n/i18n";

describe("i18n", () => {
  describe("English translations", () => {
    const t = getTranslator("en");

    it("resolves a simple key", () => {
      expect(t("nav.dashboard")).toBe("Dashboard");
    });

    it("interpolates variables", () => {
      expect(t("dashboard.greeting", { name: "Margaret" })).toBe("Hi Margaret 👋");
    });

    it("returns the key itself when not found", () => {
      expect(t("does.not.exist")).toBe("does.not.exist");
    });
  });

  describe("Spanish translations", () => {
    const t = getTranslator("es");

    it("resolves a key in Spanish", () => {
      expect(t("nav.dashboard")).toBe("Inicio");
    });

    it("interpolates variables in Spanish", () => {
      expect(t("dashboard.greeting", { name: "María" })).toBe("Hola María 👋");
    });
  });

  describe("Fallback to English", () => {
    const t = getTranslator("fr"); // French not implemented

    it("falls back to English for unsupported locale", () => {
      expect(t("nav.dashboard")).toBe("Dashboard");
    });
  });
});
