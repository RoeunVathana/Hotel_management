import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Request from "../../util/Request";
import { BaseUrl } from "../../util/BaseUrl";
import { useLanguage } from "../../i18n/LanguageContext";
import RoomPreview from "./RoomPreview";
import "./guest.css";

const Rooms = () => {
  const { t } = useLanguage();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadRooms = async () => {
      try {
        const response = await Request("/api/public/rooms", "GET");
        if (active) setRooms(response.data || []);
      } catch (error) {
        console.error("Could not load public rooms:", error);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadRooms();
    return () => { active = false; };
  }, []);

  return (
    <main className="guest-page">
      <div className="guest-shell">
        <div className="guest-heading">
          <span className="guest-eyebrow">{t("Stay at Babel Siem Reap")}</span>
          <h1>{t("Rooms made for slow mornings and big adventures.")}</h1>
          <p>{t("Choose a room, select your dates, and build your stay with the services you need.")}</p>
        </div>

        {loading ? <div className="guest-loading">{t("Loading available rooms...")}</div> : rooms.length === 0 ? <div className="guest-empty"><strong>{t("No rooms are available right now.")}</strong><span>{t("Please contact our front desk and we will help you plan your stay.")}</span><Link className="guest-button secondary" to="/about">{t("Contact the front desk")}</Link></div> : (
          <div className="guest-grid">
            {rooms.map((room) => {
              const roomType = room.room_type || {};
              return (
                <article className="guest-card" key={room.id}>
                  <RoomPreview image={roomType.image ? BaseUrl + roomType.image : "/imageCover/cover.webp"} alt={roomType.name || `Room ${room.room_number}`} name={roomType.name || t("Room")} />
                  <div className="guest-card-body">
                    <h2>{roomType.name || "Comfort room"}</h2>
                    <p>{roomType.description || room.description || "A comfortable room for your Siem Reap stay."}</p>
                    <div className="guest-card-meta"><span>{t("Room")} {room.room_number}</span><span>{t("Floor")} {room.floor}</span><span>{t("Up to")} {roomType.max_guest || "—"} {t("guests")}</span></div>
                    <div className="guest-card-meta"><strong>${Number(roomType.price_per_night || 0).toFixed(2)} / {t("night")}</strong></div>
                    <Link className="guest-button" to="/booking" state={{ roomId: room.id }}>{t("Book this room")}</Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};

export default Rooms;
