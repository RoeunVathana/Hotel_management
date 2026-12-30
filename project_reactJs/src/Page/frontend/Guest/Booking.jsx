import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Request from "../../util/Request";
import { BaseUrl } from "../../util/BaseUrl";
import { alertError } from "../../../swertalert/AlertSuccess";
import { useLanguage } from "../../i18n/LanguageContext";
import RoomPreview from "./RoomPreview";
import "./guest.css";

const getLocalDate = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const initialBooking = {
  guest_name: "",
  email: "",
  phone: "",
  check_in_date: getLocalDate(1),
  check_out_date: getLocalDate(2),
  total_guest: 1,
  room_id: "",
  note: "",
};

const formatMoney = (value) => `$${Number(value || 0).toFixed(2)}`;

const formatDate = (value) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
};

const Booking = () => {
  const location = useLocation();
  const { t } = useLanguage();
  const [booking, setBooking] = useState({ ...initialBooking, room_id: location.state?.roomId || "" });
  const [rooms, setRooms] = useState([]);
  const [services, setServices] = useState([]);
  const [serviceQuantities, setServiceQuantities] = useState({});
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [result, setResult] = useState(null);

  const loadRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const params = new URLSearchParams({
        check_in_date: booking.check_in_date,
        check_out_date: booking.check_out_date,
      });
      const response = await Request(`/api/public/rooms?${params.toString()}`, "GET");
      setRooms(response.data || []);
    } catch (error) {
      alertError({ title: t("Rooms unavailable"), text: t(error?.response?.data?.message || "Could not load available rooms.") });
    } finally {
      setLoadingRooms(false);
    }
  }, [booking.check_in_date, booking.check_out_date, t]);

  useEffect(() => {
    let active = true;
    const loadServices = async () => {
      try {
        const response = await Request("/api/public/services", "GET");
        if (active) setServices(response.data || []);
      } catch (error) {
        console.error("Could not load services:", error);
      }
    };
    void loadServices();
    return () => { active = false; };
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const selectedRoom = rooms.find((room) => String(room.id) === String(booking.room_id));
  const nights = useMemo(() => {
    const start = new Date(`${booking.check_in_date}T00:00:00`);
    const end = new Date(`${booking.check_out_date}T00:00:00`);
    return Math.max(1, Math.ceil((end - start) / 86400000));
  }, [booking.check_in_date, booking.check_out_date]);

  const selectedServiceRows = services
    .map((service) => ({ ...service, quantity: Number(serviceQuantities[service.id] || 0) }))
    .filter((service) => service.quantity > 0);
  const roomTotal = Number(selectedRoom?.room_type?.price_per_night || 0) * nights;
  const serviceTotal = selectedServiceRows.reduce((sum, service) => sum + Number(service.price || 0) * service.quantity, 0);

  const updateBooking = (field, value) => setBooking((current) => ({ ...current, [field]: value }));

  const submitBooking = async (event) => {
    event.preventDefault();
    if (!selectedRoom) {
      alertError({ title: t("Choose a room"), text: t("Please select an available room before submitting.") });
      return;
    }

    setSubmitting(true);
    setAvailabilityMessage("");
    try {
      const response = await Request("/api/public/booking", "POST", {
        ...booking,
        room_id: Number(booking.room_id),
        total_guest: Number(booking.total_guest),
        services: selectedServiceRows.map((service) => ({ service_id: service.id, quantity: service.quantity })),
      });
      setResult(response.data);
    } catch (error) {
      const message = t(error?.response?.data?.message || error.message);
      if (error?.response?.status === 409) setAvailabilityMessage(message);
      alertError({ title: t("Booking could not be submitted"), text: message });
      await loadRooms();
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <main className="guest-page booking-page"><div className="guest-shell"><div className="booking-success">
        <div className="booking-success-icon">✓</div>
        <span className="guest-eyebrow">{t("Booking request received")}</span>
        <h2>{t("We are looking forward to welcoming you.")}</h2>
        <p>{t("Your request") || "Your request"} <strong>BK-{String(result.reservation?.id || "").padStart(4, "0")}</strong> {t("is now with the Babel front desk. The hotel team can confirm the reservation and fulfill your service requests from the admin dashboard.")}</p>
        <div className="booking-success-total">{formatMoney(result.total)}</div>
        <div className="booking-success-actions"><Link className="guest-button" to="/rooms">{t("Browse rooms")}</Link><Link className="guest-button secondary" to="/index">{t("Return home")}</Link></div>
      </div></div></main>
    );
  }

  return (
    <main className="guest-page booking-page">
      <div className="guest-shell">
        <div className="guest-heading booking-page-heading"><span className="guest-eyebrow">{t("Direct booking")}</span><h1>{t("Plan your stay in a few simple steps.")}</h1><p>{t("Select your dates and room, add any services, then send your booking request to our front desk.")}</p></div>
        <div className="booking-layout">
          <form className="booking-form" onSubmit={submitBooking}>
            <div className="booking-section">
              <h2>1. {t("Your stay")}</h2>
              <div className="booking-fields">
                <label>{t("Check-in")}<input required type="date" min={getLocalDate()} value={booking.check_in_date} onChange={(event) => updateBooking("check_in_date", event.target.value)} /></label>
                <label>{t("Check-out")}<input required type="date" min={booking.check_in_date || getLocalDate(1)} value={booking.check_out_date} onChange={(event) => updateBooking("check_out_date", event.target.value)} /></label>
                <label>{t("Guests")}<input required min="1" type="number" value={booking.total_guest} onChange={(event) => updateBooking("total_guest", event.target.value)} /></label>
              </div>
            </div>

            <div className="booking-section"><h2>2. {t("Choose a room")}</h2>{availabilityMessage && <div className="guest-error booking-availability-message">{availabilityMessage}</div>}{!loadingRooms && booking.room_id && !selectedRoom && !availabilityMessage && <div className="guest-error booking-availability-message">{t("The selected room is no longer available for these dates. Please choose another room.")}</div>}{loadingRooms ? <div className="guest-loading">{t("Checking room availability...")}</div> : rooms.length === 0 ? <div className="guest-empty">{t("No rooms are available for these dates. Try different dates.")}</div> : <div className="booking-room-list">{rooms.map((room) => { const type = room.room_type || {}; return <label className={`booking-room-option ${String(booking.room_id) === String(room.id) ? "selected" : ""}`} key={room.id}><input type="radio" name="room_id" value={room.id} checked={String(booking.room_id) === String(room.id)} onChange={(event) => { setAvailabilityMessage(""); updateBooking("room_id", event.target.value); }} /><RoomPreview className="booking-room-preview" image={type.image ? BaseUrl + type.image : "/imageCover/cover.webp"} alt={type.name || t("Room")} name={type.name || t("Room")} /><span><strong>{type.name || `${t("Room")} ${room.room_number}`}</strong><small>{t("Room")} {room.room_number} · {t("up to")} {type.max_guest || "—"} {t("guests")}</small></span><span className="booking-room-price">{formatMoney(type.price_per_night)}<small>/{t("night")}</small></span></label>; })}</div>}</div>

            <div className="booking-section"><h2>3. {t("Add services")}</h2><div className="booking-services">{services.map((service) => <label className="booking-service-option" key={service.id}><span><strong>{service.service_name}</strong><small>{formatMoney(service.price)} {t("per request")}</small></span><input min="0" type="number" value={serviceQuantities[service.id] || 0} onChange={(event) => setServiceQuantities((current) => ({ ...current, [service.id]: event.target.value }))} aria-label={`${t("Quantity for")} ${service.service_name}`} /></label>)}</div></div>

            <div className="booking-section"><h2>4. {t("Guest details")}</h2><div className="booking-fields"><label>{t("Full name")}<input required value={booking.guest_name} onChange={(event) => updateBooking("guest_name", event.target.value)} placeholder={t("Your name")} /></label><label>{t("Email")}<input required type="email" value={booking.email} onChange={(event) => updateBooking("email", event.target.value)} placeholder="you@example.com" /></label><label>{t("Phone")}<input value={booking.phone} onChange={(event) => updateBooking("phone", event.target.value)} placeholder="+855 ..." /></label><label className="wide">{t("Notes")}<textarea rows="3" value={booking.note} onChange={(event) => updateBooking("note", event.target.value)} placeholder={t("Arrival time, accessibility needs, or anything else...")} /></label></div></div>
            <button className="guest-button booking-submit" type="submit" disabled={submitting}>{submitting ? t("Submitting request...") : t("Submit booking request")}</button>
          </form>

          <aside className="booking-summary">
            <div className="booking-summary-head">
              <span className="guest-eyebrow">{t("Direct booking")}</span>
              <h2>{t("Your booking")}</h2>
              <span className="booking-summary-status">{selectedRoom ? t("Room selected") : t("Choose a room")}</span>
            </div>
            <div className="booking-summary-body">
              <div className="booking-summary-item"><span>{t("Room")}</span><strong>{selectedRoom ? `${selectedRoom.room_type?.name || t("Room")} #${selectedRoom.room_number}` : t("Choose a room")}</strong></div>
              <div className="booking-summary-item"><span>{t("Dates")}</span><strong>{formatDate(booking.check_in_date)} → {formatDate(booking.check_out_date)}</strong></div>
              <div className="booking-summary-item"><span>{t("Nights")}</span><strong>{nights}</strong></div>
              <div className="booking-summary-item"><span>{t("Room subtotal")}</span><strong>{formatMoney(roomTotal)}</strong></div>
              {selectedServiceRows.map((service) => <div className="booking-summary-item" key={service.id}><span>{service.service_name} × {service.quantity}</span><strong>{formatMoney(Number(service.price) * service.quantity)}</strong></div>)}
              <div className="booking-summary-total"><span>{t("Estimated total")}</span><strong>{formatMoney(roomTotal + serviceTotal)}</strong></div>
              <div className="booking-summary-note">{t("This sends a pending request to the hotel team. The front desk will review the dates, confirm availability, and manage the stay from the dashboard.")}</div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};

export default Booking;
