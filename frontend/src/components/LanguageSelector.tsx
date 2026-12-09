import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export const LANGUAGE_STORAGE_KEY = "depradar.language";

const LANGUAGE_LABELS: Record<string, string> = {
  en: "EN",
  es: "ES",
  fr: "FR",
  de: "DE",
  pt: "PT",
};

export function readSavedLanguage(): string | null {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveLanguage(lang: string): boolean {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    return true;
  } catch {
    return false;
  }
}

export function LanguageSelector() {
  const { i18n } = useTranslation();
  const available = Object.keys(i18n.options.resources ?? { en: {} });
  const current = i18n.resolvedLanguage || i18n.language || available[0] || "en";

  useEffect(() => {
    const saved = readSavedLanguage();
    if (saved && available.includes(saved) && saved !== current) {
      void i18n.changeLanguage(saved);
    }
  }, [i18n, available, current]);

  const onChange = (nextLang: string) => {
    saveLanguage(nextLang);
    void i18n.changeLanguage(nextLang);
  };

  return (
    <div className="lang-selector" style={{ display: "inline-flex", alignItems: "center" }}>
      <select
        value={current}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Select language"
        className="btn btn-ghost mono"
        style={{ padding: "0.25rem 0.5rem", fontSize: "0.85rem", cursor: "pointer" }}
      >
        {available.map((code) => (
          <option key={code} value={code}>
            {LANGUAGE_LABELS[code] ?? code.toUpperCase()}
          </option>
        ))}
      </select>
    </div>
  );
}

export default LanguageSelector;
