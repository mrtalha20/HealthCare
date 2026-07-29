import { describe, it, expect } from "vitest";
import { parseVoiceIntent } from "../../src/lib/voice/intentParser";

describe("parseVoiceIntent", () => {
  // Blood pressure
  describe("blood pressure", () => {
    it("parses numeric 'X over Y' format", () => {
      const r = parseVoiceIntent("my blood pressure is 130 over 85");
      expect(r.type).toBe("BLOOD_PRESSURE");
      expect(r.valuePrimary).toBe(130);
      expect(r.valueSecondary).toBe(85);
      expect(r.confidence).toBe("high");
    });

    it("parses slash format", () => {
      const r = parseVoiceIntent("BP 118/76");
      expect(r.type).toBe("BLOOD_PRESSURE");
      expect(r.valuePrimary).toBe(118);
      expect(r.valueSecondary).toBe(76);
    });

    it("returns low confidence when only one number given", () => {
      const r = parseVoiceIntent("blood pressure 130");
      expect(r.type).toBe("BLOOD_PRESSURE");
      expect(r.confidence).toBe("low");
    });
  });

  // Blood sugar
  describe("blood sugar", () => {
    it("parses glucose reading", () => {
      const r = parseVoiceIntent("my glucose is 105");
      expect(r.type).toBe("BLOOD_SUGAR");
      expect(r.valuePrimary).toBe(105);
      expect(r.confidence).toBe("high");
    });

    it("matches 'sugar level' phrasing", () => {
      const r = parseVoiceIntent("sugar level 98");
      expect(r.type).toBe("BLOOD_SUGAR");
    });
  });

  // Medication
  describe("medication", () => {
    it("marks as taken for 'took'", () => {
      const r = parseVoiceIntent("I took my medication");
      expect(r.type).toBe("MEDICATION_TAKEN");
      expect(r.valuePrimary).toBe(1);
      expect(r.confidence).toBe("high");
    });

    it("marks as taken for 'done'", () => {
      const r = parseVoiceIntent("medication done");
      expect(r.valuePrimary).toBe(1);
    });

    it("marks as not taken for 'not yet'", () => {
      const r = parseVoiceIntent("medication not yet");
      expect(r.valuePrimary).toBe(0);
    });
  });

  // Mood
  describe("mood", () => {
    it("maps 'good' to 4", () => {
      const r = parseVoiceIntent("feeling good today");
      expect(r.type).toBe("MOOD");
      expect(r.valuePrimary).toBe(4);
    });

    it("maps 'terrible' to 2", () => {
      const r = parseVoiceIntent("I feel terrible");
      expect(r.valuePrimary).toBe(2);
    });

    it("maps 'okay' to 3", () => {
      const r = parseVoiceIntent("mood is okay");
      expect(r.valuePrimary).toBe(3);
    });
  });

  // Unrecognized
  describe("unrecognized input", () => {
    it("returns null type for unrecognized speech", () => {
      const r = parseVoiceIntent("what is the weather today");
      expect(r.type).toBeNull();
      expect(r.confidence).toBe("low");
    });

    it("preserves raw transcript regardless", () => {
      const r = parseVoiceIntent("blood pressure 130 over 85");
      expect(r.rawTranscript).toBe("blood pressure 130 over 85");
    });
  });
});
