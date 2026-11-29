import { Languages } from "lucide-react";
import { useLanguage } from "./LanguageContext";
import "./language.css";

const LanguageSwitcher = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="language-switcher" aria-label="Language switcher">
      <Languages size={15} aria-hidden="true" />
      <button type="button" className={language === "en" ? "active" : ""} onClick={() => setLanguage("en")} aria-pressed={language === "en"}>EN</button>
      <span>/</span>
      <button type="button" className={language === "km" ? "active" : ""} onClick={() => setLanguage("km")} aria-pressed={language === "km"}>ខ្មែរ</button>
    </div>
  );
};

export default LanguageSwitcher;
