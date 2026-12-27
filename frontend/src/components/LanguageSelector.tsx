import { useState } from "react";
import { useTranslation } from "react-i18next";

export function LanguageSelector() {
  const { i18n } = useTranslation();
  const [locale, setLocale] = useState(localStorage.getItem("locale") || i18n.resolvedLanguage || "en");

  return (
    <div className="lang-selector" style={{ display: "inline-flex", alignItems: "center" }}>
      <select
        value={locale}
        onChange={(e) => {
          setLocale(e.target.value);
          i18n.changeLanguage(e.target.value);
          localStorage.setItem("locale", e.target.value);
        }}
        aria-label="Select language"
        className="btn btn-ghost mono"
        style={{ padding: "0.25rem 0.5rem", fontSize: "0.85rem", cursor: "pointer" }}
      >
        <option value="en">EN</option>
        <option value="fr">FR</option>
        <option value="es">ES</option>
        <option value="de">DE</option>
      </select>
    </div>
  );
}

export default LanguageSelector;
