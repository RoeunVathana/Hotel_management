import "./Footer.css";
import {
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaYoutube,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaEnvelope,
  FaClock,
} from "react-icons/fa";
import "./footer.css"
import { useLanguage } from "../../i18n/LanguageContext";

const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer id="contact" className="hotel-footer">
      <div className="footer-container">

        {/* Hotel Info */}
        <div className="footer-column">
          <h2 className="footer-logo">
            BABEL <span>HOTEL</span>
          </h2>

          <p className="footer-description">{t("Experience luxury, comfort, and unforgettable memories. Stay with us and enjoy premium hospitality in the heart of the city.")}</p>

          <div className="social-icons">
            <a href="#">
              <FaFacebookF />
            </a>

            <a href="#">
              <FaInstagram />
            </a>

            <a href="#">
              <FaTwitter />
            </a>

            <a href="#">
              <FaYoutube />
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div className="footer-column">
          <h3>{t("Quick Links")}</h3>

          <ul>
            <li>
              <a href="/index">{t("Home")}</a>
            </li>

            <li>
              <a href="/rooms">{t("Rooms")}</a>
            </li>

            <li>
              <a href="/services">{t("Services")}</a>
            </li>

            <li>
              <a href="/index#gallery">{t("Gallery")}</a>
            </li>

            <li>
              <a href="/index#contact">{t("Contact")}</a>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div className="footer-column">
          <h3>{t("Contact Us")}</h3>

          <div className="contact-item">
            <FaMapMarkerAlt />
            <span>No. 123, Street 51, Phnom Penh, Cambodia</span>
          </div>

          <div className="contact-item">
            <FaPhoneAlt />
            <span>+855 12 345 678</span>
          </div>

          <div className="contact-item">
            <FaEnvelope />
            <span>info@babelhotel.com</span>
          </div>

          <div className="contact-item">
            <FaClock />
            <span>{t("24 Hours Service")}</span>
          </div>
        </div>

        {/* Newsletter */}
        <div className="footer-column">
          <h3>{t("Newsletter")}</h3>

          <p>{t("Subscribe to receive exclusive offers and latest hotel news.")}</p>

          <form className="newsletter">
            <input
              type="email"
              placeholder={t("Enter your email")}
            />

            <button type="submit">
              {t("Subscribe")}
            </button>
          </form>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} BABEL HOTEL. {t("All Rights Reserved.")}
      </div>
    </footer>
  );
};

export default Footer;
