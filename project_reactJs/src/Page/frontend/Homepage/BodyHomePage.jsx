import "./bodyHome.css";
import { useLanguage } from "../../i18n/LanguageContext";

const reasons = [
  ["Free cancellation until 2 days of arrival.", "Life happens. Cancel up until two days before your arrival at no charge. Any cancellation after this - Full charge - full stay."],
  ["No deposit required.", "We trust you. Book your room without paying anything upfront."],
  ["A real person to talk to.", "Have a question? Email us!"],
  ["You support us directly.", "Every booking through a third-party platform costs us a significant commission fee. When you book direct, more of your money stays with our team, our drivers, and our community."],
  ["The best price.", "If you ever find us cheaper somewhere else, just contact us and we will match it."],
];

const BodyHomePage = () => {
  const { t } = useLanguage();

  return (
    <section className="home-direct-section">
      <div className="home-section-shell home-direct-layout">
        <div className="home-direct-copy">
          <span className="home-eyebrow">{t("Why Book Direct?")}</span>
          <h2>{t("When you book directly with Babel, you get the best of everything — and none of the hassle.")}</h2>
          <div className="home-reasons">
            {reasons.map(([title, description]) => (
              <article className="home-reason" key={title}>
                <strong>{t(title)}</strong>
                <p>{t(description)}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="home-direct-media">
          <img src="/imageCover/cover.webp" alt="Babel hotel room" />
          <div className="home-media-caption">
            <span>01</span>
            <p>{t("A calm stay, booked directly with the people who care for it.")}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BodyHomePage;
