import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Building2, Menu, X } from "lucide-react";
import "./navbar.css";
import LanguageSwitcher from "../../i18n/LanguageSwitcher";
import { useLanguage } from "../../i18n/LanguageContext";

const Navbar = () => {
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="public-navbar-shell">
      <nav className="public-navbar" aria-label="Main navigation">
        <div className="public-navbar-inner">
          <NavLink className="public-brand" to="/index" onClick={closeMenu}>
            <span className="public-brand-mark"><Building2 size={17} /></span>
            <span><strong>BABEL</strong><small>SIEM REAP</small></span>
          </NavLink>

          <div className={`public-nav-menu${menuOpen ? " is-open" : ""}`}>
            <ul className="public-nav-list">
              <li><NavLink className="public-nav-link" to="/rooms" onClick={closeMenu}>{t("Rooms")}</NavLink></li>
              <li><NavLink className="public-nav-link" to="/services" onClick={closeMenu}>{t("Services")}</NavLink></li>
              <li><NavLink className="public-nav-link" to="/about" onClick={closeMenu}>{t("About Us")}</NavLink></li>
            </ul>
            <NavLink className="public-book-button" to="/booking" onClick={closeMenu}>{t("Book Now")}</NavLink>
          </div>

          <div className="public-nav-tools">
            <div className="public-nav-language"><LanguageSwitcher /></div>
            <button
              className="public-nav-toggle"
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((current) => !current)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
