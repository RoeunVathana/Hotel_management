import "./slider.css";
import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageContext";
const Slider = () => {
  const { t } = useLanguage();
  return (
    <section className="hero">
      <div className="overlay"></div>

      <div className="hero-content">
        <span className="hero-kicker">{t("Babel Siem Reap · Sustainable stays")}</span>
        <h1>BABEL SIEM REAP</h1>

        <p>
          {t("Siem Reap's favourite family-friendly, eco-friendly budget hotel — sustainable practices since 2008.")}
        </p>

        <h5>
          {t("Explore Angkor as a family, travel as a responsible one.")}
        </h5>

        <Link className="book-btn" to="/booking">
          {t("Book Now")}
        </Link>
      </div>
    </section>
  );
};

export default Slider;
