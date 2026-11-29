import { NavLink } from "react-router-dom";
import { Building2 } from "lucide-react";
import "./navbar.css";
import LanguageSwitcher from "../../i18n/LanguageSwitcher";
import { useLanguage } from "../../i18n/LanguageContext";

const Navbar = () => {
  const { t } = useLanguage();

  return (
    <div className="fixed-container">
      <nav className="navbar navbar-expand-xl navbar-light bg-white shadow-sm fixed-top">
        <div className="container">

          {/* Logo */}
          <NavLink className="navbar-brand logo" to="/index">
            <span className="public-brand-mark"><Building2 size={17} /></span>
            <span><strong>BABEL</strong><small>SIEM REAP</small></span>
          </NavLink>

          <div className="navbar-language">
            <LanguageSwitcher />
          </div>

          {/* Toggle */}
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarNav"
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          {/* Menu */}
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav mx-auto text-center">

              <li className="nav-item">
                <NavLink className="nav-link" to="/rooms">
                  {t("Rooms")}
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink className="nav-link" to="/services">
                  {t("Services")}
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink className="nav-link" to="/about">
                  {t("About Us")}
                </NavLink>
              </li>

            </ul>

            <div className="d-flex align-items-center justify-content-center gap-2 mt-3 mt-xl-0">
              <NavLink className="btn book-btn" to="/booking">
                {t("Book Now")}
              </NavLink>
            </div>
          </div>
        </div>
      </nav>
    </div>
  );
};

export default Navbar;
