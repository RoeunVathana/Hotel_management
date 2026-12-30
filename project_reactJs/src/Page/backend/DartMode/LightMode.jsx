import { useState, useEffect } from "react";
import "./style.css";
import { NavLink } from "react-router-dom";
import { LogOut, Moon, Sun } from "lucide-react";
import { removeStoreUser } from "../../localStorage/userStore";
import LanguageSwitcher from "../../i18n/LanguageSwitcher";
import { useLanguage } from "../../i18n/LanguageContext";

const LightMode = (props) => {
  const { title } = props;
  const { t } = useLanguage();
  const [darkMode, setDarkMode] = useState(() => window.localStorage.getItem("babel-theme") === "dark");

  useEffect(() => {
    document.body.classList.toggle("dark-mode", darkMode);
    document.body.classList.toggle("light-mode", !darkMode);
    window.localStorage.setItem("babel-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  return (
    <div className="dashboard-header">
      <div className="dashboard-title-block">
        <span className="dashboard-kicker">{t("Babel operations")}</span>
        <h2>{t(title)}</h2>
        <p>{t("A clear view of today's hotel operations")}</p>
      </div>

      <div className="dashboard-actions">
        <LanguageSwitcher />
        <button
          className="live-btn"
          onClick={() => setDarkMode(!darkMode)}
          aria-pressed={darkMode}
        >
          {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          {t(darkMode ? "Light Mode" : "Dark Mode")}
        </button>

        <NavLink
          className="live-btn logout-btn"
          to="/login"
          onClick={removeStoreUser}
        >
          <LogOut size={15} />
          {t("LogOut")}
        </NavLink>
      </div>
    </div>
  );
};

export default LightMode;
