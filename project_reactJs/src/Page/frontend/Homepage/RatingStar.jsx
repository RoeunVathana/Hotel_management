import "./RatingStar.css";
import hotelImage from "../../../.././public/imageCover/cover.webp"; // change to your image
import { useLanguage } from "../../i18n/LanguageContext";

const RatingStars = () => {
  return (
    <div className="stars-container">
      {[...Array(5)].map((_, i) => (
        <span key={i} className="star-icon">
          ★
        </span>
      ))}
    </div>
  );
};

const TestimonialPage = () => {
  const { t } = useLanguage();
  return (
    <>
      <div className="testimonial-shell">
        <section className="testimonial-section">
          <div className="testimonial-image">
            <img src={hotelImage} alt="Hotel" />
          </div>

          <div className="testimonial-content">
            <h2>{t("Don't just take our word for it")}</h2>

            <div className="review">
              <p>
                {t(
                  "Brilliant as our first place to stay in Cambodia with the family. Really relaxing, staff very friendly and helpful, and their tuk tuk drivers were also brilliant."
                )}
                <span> — {t("TripAdvisor")}</span>
              </p>

              <RatingStars />
            </div>

            <div className="review">
              <p>
                {t(
                  "Whenever the family visits Siem Reap, Babel Guesthouse is where we stay. The staff are very friendly, the rooms clean, and the pool is a great way to cool off after a day out exploring."
                )}
                <span> — {t("Booking.com Guest")}</span>
              </p>

              <RatingStars />
            </div>

            <div className="review">
              <p>
                {t(
                  "A funky little hotel geared for eco, vegan and family travellers. For the price it's extremely good value in a nice walkable location."
                )}
                <span> — {t("Family Hotel Guide")}</span>
              </p>

              <RatingStars />
            </div>

            <div className="review">
              <p>
                {t(
                  "Not only a great place to stay, but a fantastic place to book your activities sustainably and ethically. They offered a unique opportunity to visit the tuk-tuk drivers at home in their village and share a meal with them."
                )}
                <span> — {t("TripAdvisor")}</span>
              </p>

              <RatingStars />
            </div>
          </div>
        </section>
      </div>

      <section className="faq-section">
        <div className="faq-container">
          <div className="faq-left">
            <h2>{t("Got Questions?")}</h2>

            <p>
              {t(
                "From family facilities and eco credentials to temple tours and local tips — everything you need to plan your stay is in our FAQ."
              )}
            </p>
          </div>

          <div className="faq-right">
            <button>{t("Visit our FAQ page!")}</button>
          </div>
        </div>
      </section>
    </>
  );
};

export default TestimonialPage;
