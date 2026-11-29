import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageContext";
import "../Guest/guest.css";

const AboutPage = () => {
  const { t } = useLanguage();

  const values = [
    { title: "Warm local hospitality", detail: "A small team that knows the area and helps every guest feel at home." },
    { title: "Comfort with purpose", detail: "Clean rooms, thoughtful services, and practical comforts for families and travellers." },
    { title: "Responsible travel", detail: "We support local people, reduce waste, and help guests explore Cambodia respectfully." },
  ];

  return (
    <main className="guest-page">
      <div className="guest-shell">
        <div className="guest-heading">
          <span className="guest-eyebrow">{t("About Babel Siem Reap")}</span>
          <h1>{t("A calm base for discovering Siem Reap.")}</h1>
          <p>{t("Babel is a family-friendly hotel where comfortable rooms, local knowledge, good food, and responsible travel come together.")}</p>
        </div>
        <div className="guest-grid">
          {values.map((value) => <article className="guest-card" key={value.title}><div className="guest-card-body"><h2>{t(value.title)}</h2><p>{t(value.detail)}</p></div></article>)}
        </div>
        <section className="booking-success" style={{ marginTop: "22px", textAlign: "left" }}>
          <span className="guest-eyebrow">{t("Plan your stay")}</span>
          <h2>{t("Rooms, services, and a helpful front desk in one place.")}</h2>
          <p>{t("Start with your dates, choose a room, and add the services that make your stay easier. Our hotel team will review the request and take care of the next steps.")}</p>
          <Link className="guest-button" to="/booking">{t("Book Now")}</Link>
        </section>
      </div>
    </main>
  );
};

export default AboutPage;
