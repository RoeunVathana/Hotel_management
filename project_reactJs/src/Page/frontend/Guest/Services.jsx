import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Request from "../../util/Request";
import { useLanguage } from "../../i18n/LanguageContext";
import "./guest.css";

const Services = () => {
  const { t } = useLanguage();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadServices = async () => {
      try {
        const response = await Request("/api/public/services", "GET");
        if (active) setServices(response.data || []);
      } catch (error) {
        console.error("Could not load public services:", error);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadServices();
    return () => { active = false; };
  }, []);

  return (
    <main className="guest-page">
      <div className="guest-shell">
        <div className="guest-heading">
          <span className="guest-eyebrow">{t("Make your stay yours")}</span>
          <h1>{t("Helpful extras, ready when you are.")}</h1>
          <p>{t("Add airport pickup, breakfast, tours, and other hotel services while you book.")}</p>
        </div>

        {loading ? <div className="guest-loading">{t("Loading hotel services...")}</div> : services.length === 0 ? <div className="guest-empty"><strong>{t("Services will be available soon.")}</strong><span>{t("Our front desk can help arrange extras for your stay.")}</span><Link className="guest-button secondary" to="/booking">{t("Start a booking")}</Link></div> : (
          <div className="guest-grid services-grid">
            {services.map((service) => (
              <article className="guest-card service-card" key={service.id}>
                <div className="guest-card-body">
                  <div className="service-card-content">
                    <span className="guest-eyebrow">{t("Babel service")}</span>
                    <h2>{service.service_name}</h2>
                    <p>{service.description || t("A convenient add-on for a more comfortable stay.")}</p>
                    <div className="guest-card-meta"><strong>${Number(service.price || 0).toFixed(2)}</strong><span>{t("Per request")}</span></div>
                    <Link className="guest-button" to="/booking">{t("Add to a booking")}</Link>
                  </div>
                  <aside className="service-card-aside">
                    <span>{t("Stay extras")}</span>
                    <strong>{t("Thoughtful details for an easier stay.")}</strong>
                    <small>{t("Available when you book")}</small>
                  </aside>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};

export default Services;
