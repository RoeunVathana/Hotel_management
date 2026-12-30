import "./nextBodyHome.css"
import { useLanguage } from "../../i18n/LanguageContext";
const NextBodyHome = () => {
  const { t } = useLanguage();
  const images = [
    { id: 1, src: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?q=80&w=900", alt: "Babel guest room" },
    { id: 2, src: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?q=80&w=900", alt: "Fresh pizza" },
    { id: 3, src: "https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=900", alt: "Restaurant dish" },
    { id: 4, src: "https://images.unsplash.com/photo-1608897013039-887f21d8c804?q=80&w=900", alt: "Pasta dish" },
    { id: 5, src: "https://images.unsplash.com/photo-1590490360182-c33d57733427?q=80&w=900", alt: "Hotel lounge" },
    { id: 6, src: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?q=80&w=900", alt: "Tropical pool" },
  ];

  return (
    <section className="home-sustainability-section">
      <div className="home-section-shell">
        <div className="home-sustainability-intro">
          <span className="home-eyebrow">{t("Babel Siem Reap")}</span>
          <h2>
          {t("Your sustainable choice")}
          </h2>
          <p>{t("Babel Guesthouse has been welcoming families and conscious travellers to Siem Reap since 2008.")}</p>
          <p>{t("Set around a tropical garden and pool, our 22 rooms give you a peaceful base after a day exploring the temples — with a restaurant serving everything from local Khmer dishes to kid-friendly favourites, all vegan-friendly options included.")}</p>
          <p>{t("We're also home to Cambodia's first Eco-Shop and Refill Station, so you can travel well and tread lightly at the same time.")}</p>
        </div>

        <div id="gallery" className="image-controller" aria-label={t("Hotel gallery")}>
          {images.map((image, index) => (
            <figure className={`home-gallery-item home-gallery-item-${index + 1}`} key={image.id}>
              <img src={image.src} alt={image.alt} />
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
};

export default NextBodyHome;
