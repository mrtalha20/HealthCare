import { describe, it, expect } from "vitest";
import { interpretMetric } from "../../src/lib/health/plainLanguage";

// These are the most safety-relevant tests in the project. The plain
// language interpretations are what patients actually act on — a wrong
// "normal" reading for a critically high value is a real harm scenario.
describe("interpretMetric", () => {
  describe("BLOOD_PRESSURE", () => {
    it("marks normal systolic as green", () => {
      const r = interpretMetric("BLOOD_PRESSURE", 115, 75);
      expect(r.severity).toBe("normal");
      expect(r.colorToken).toBe("green");
    });

    it("marks 130 as elevated (not normal, not critical)", () => {
      const r = interpretMetric("BLOOD_PRESSURE", 130, 85);
      expect(r.severity).toBe("elevated");
      expect(r.colorToken).toBe("orange");
    });

    it("marks 145 as high with red color token", () => {
      const r = interpretMetric("BLOOD_PRESSURE", 145, 95);
      expect(r.severity).toBe("high");
      expect(r.colorToken).toBe("red");
    });

    it("mentions top number in explanation for BP", () => {
      const r = interpretMetric("BLOOD_PRESSURE", 115, 75);
      expect(r.explanation).toMatch(/top number/i);
    });
  });

  describe("BLOOD_SUGAR", () => {
    it("marks 65 as low", () => {
      const r = interpretMetric("BLOOD_SUGAR", 65);
      expect(r.severity).toBe("low");
      expect(r.colorToken).toBe("yellow");
    });

    it("marks 85 as normal", () => {
      const r = interpretMetric("BLOOD_SUGAR", 85);
      expect(r.severity).toBe("normal");
    });

    it("marks 115 as elevated", () => {
      const r = interpretMetric("BLOOD_SUGAR", 115);
      expect(r.severity).toBe("elevated");
    });

    it("marks 130 as high", () => {
      const r = interpretMetric("BLOOD_SUGAR", 130);
      expect(r.severity).toBe("high");
    });
  });

  describe("OXYGEN_SATURATION", () => {
    it("marks 97% as normal", () => {
      const r = interpretMetric("OXYGEN_SATURATION", 97);
      expect(r.severity).toBe("normal");
    });

    it("marks 88% as low — dangerously low O2 must never show green", () => {
      const r = interpretMetric("OXYGEN_SATURATION", 88);
      expect(r.severity).toBe("low");
      expect(r.colorToken).not.toBe("green");
    });
  });

  describe("MEDICATION_TAKEN", () => {
    it("shows taken for value 1", () => {
      const r = interpretMetric("MEDICATION_TAKEN", 1);
      expect(r.headline).toMatch(/taken/i);
      expect(r.colorToken).toBe("green");
    });

    it("shows not marked for value 0", () => {
      const r = interpretMetric("MEDICATION_TAKEN", 0);
      expect(r.colorToken).toBe("gray");
    });
  });

  describe("MOOD", () => {
    it("marks score 1 as low", () => {
      const r = interpretMetric("MOOD", 1);
      expect(r.severity).toBe("low");
    });

    it("marks score 5 as normal/positive", () => {
      const r = interpretMetric("MOOD", 5);
      expect(r.severity).toBe("normal");
    });
  });

  describe("plain language quality", () => {
    it("never returns a blank headline", () => {
      const types = ["BLOOD_PRESSURE", "BLOOD_SUGAR", "HEART_RATE", "WEIGHT", "TEMPERATURE", "OXYGEN_SATURATION", "MOOD", "MEDICATION_TAKEN"] as const;
      types.forEach((type) => {
        const r = interpretMetric(type, 100);
        expect(r.headline.length).toBeGreaterThan(0);
        expect(r.explanation.length).toBeGreaterThan(0);
      });
    });

    it("never uses medical jargon words in explanation", () => {
      const jargonWords = ["hypertension", "tachycardia", "bradycardia", "hyperglycemia"];
      const types = ["BLOOD_PRESSURE", "BLOOD_SUGAR", "HEART_RATE"] as const;
      types.forEach((type) => {
        const r = interpretMetric(type, 150);
        jargonWords.forEach((word) => {
          expect(r.explanation.toLowerCase()).not.toContain(word);
        });
      });
    });
  });
});
