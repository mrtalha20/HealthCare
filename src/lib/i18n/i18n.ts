import en from "./locales/en.json";
import es from "./locales/es.json";

const LOCALES: Record<string, Record<string, any>> = { en, es };

// Simple dot-path accessor: t("nav.dashboard") → "Dashboard"
function getPath(obj: Record<string, any>, path: string): string | undefined {
  return path.split(".").reduce((cur, key) => (cur && typeof cur === "object" ? cur[key] : undefined), obj);
}

// {{key}} interpolation: t("offline.pendingPlural", { count: 3 })
function interpolate(str: string, vars?: Record<string, string | number>): string {
  if (!vars) return str;
  return str.replace(/{{(\w+)}}/g, (_, key) => String(vars[key] ?? `{{${key}}}`));
}

export function createTranslator(language: string) {
  const locale = LOCALES[language] ?? LOCALES["en"];
  return function t(key: string, vars?: Record<string, string | number>): string {
    const raw = getPath(locale, key) ?? getPath(LOCALES["en"], key) ?? key;
    return interpolate(raw, vars);
  };
}

// Server-side helper for pages/components that have the profile language
export function getTranslator(language: string = "en") {
  return createTranslator(language);
}
