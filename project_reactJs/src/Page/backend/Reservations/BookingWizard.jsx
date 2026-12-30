import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  CalendarDays,
  Check,
  CreditCard,
  Mail,
  Phone,
  ReceiptText,
  ShieldCheck,
  UserRound,
  WalletCards,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Request from "../../util/Request";
import { alertError, alertSuccess } from "../../../swertalert/AlertSuccess";
import "./style/booking-wizard.css";

const toDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const addDays = (date, days) => {
  const value = new Date(`${date}T00:00:00`);
  value.setDate(value.getDate() + days);
  return toDateInput(value);
};

const formatMoney = (value) => `$${Number(value || 0).toFixed(2)}`;

const steps = [
  { id: 1, label: "Stay", caption: "Dates & guests" },
  { id: 2, label: "Guest", caption: "Contact details" },
  { id: 3, label: "Room", caption: "Room & payment" },
];

const BookingWizard = ({ onClose, onCreated }) => {
  const navigate = useNavigate();
  const today = useMemo(() => toDateInput(new Date()), []);
  const [step, setStep] = useState(1);
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [saving, setSaving] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [form, setForm] = useState(() => ({
    check_in_date: today,
    check_out_date: addDays(today, 1),
    total_guest: "1",
    guest_name: "",
    email: "",
    phone: "",
    note: "",
    room_id: "",
    payment_mode: "front_desk",
  }));

  const nights = useMemo(() => {
    if (!form.check_in_date || !form.check_out_date) return 0;
    return Math.ceil(
      (new Date(`${form.check_out_date}T00:00:00`) - new Date(`${form.check_in_date}T00:00:00`)) / 86400000,
    );
  }, [form.check_in_date, form.check_out_date]);

  const selectedRoom = rooms.find((room) => String(room.id) === String(form.room_id));
  const roomPrice = Number(selectedRoom?.room_type?.price_per_night || 0);
  const total = roomPrice * Math.max(nights, 0);

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (name === "check_in_date" || name === "check_out_date") {
      setAvailabilityMessage("");
      setForm((current) => ({
        ...current,
        [name]: value,
        ...(name === "check_in_date" && current.check_out_date <= value
          ? { check_out_date: addDays(value, 1) }
          : {}),
        room_id: "",
      }));
      setRooms([]);
    }
  };

  const loadAvailability = async () => {
    if (nights <= 0) {
      setAvailabilityMessage("Check-out must be after check-in.");
      return false;
    }

    setLoadingRooms(true);
    setAvailabilityMessage("");
    try {
      const response = await Request(
        `/api/v1/rooms/availability?check_in=${encodeURIComponent(form.check_in_date)}&check_out=${encodeURIComponent(form.check_out_date)}`,
        "GET",
      );
      const availableRooms = (response.data || []).filter((room) => room.available);
      setRooms(availableRooms);
      setForm((current) => ({
        ...current,
        room_id: availableRooms.some((room) => String(room.id) === String(current.room_id))
          ? current.room_id
          : String(availableRooms[0]?.id || ""),
      }));
      if (!availableRooms.length) {
        setAvailabilityMessage("No rooms are available for these dates. Try another stay window.");
        return false;
      }
      return true;
    } catch (error) {
      const message = error?.response?.data?.message || "Could not check room availability.";
      setAvailabilityMessage(message);
      alertError({ title: "Availability unavailable", text: message });
      return false;
    } finally {
      setLoadingRooms(false);
    }
  };

  const handleNext = async (event) => {
    event?.preventDefault();
    event?.stopPropagation();

    if (step === 1) {
      if (Number(form.total_guest) < 1 || nights <= 0) {
        setAvailabilityMessage("Choose valid dates and at least one guest.");
        return;
      }
      if (await loadAvailability()) setStep(2);
      return;
    }

    if (step === 2) {
      if (!form.guest_name.trim()) {
        setAvailabilityMessage("Guest full name is required.");
        return;
      }
      if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        setAvailabilityMessage("Enter a valid email address or leave it blank.");
        return;
      }
      setAvailabilityMessage("");
      setStep(3);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step !== 3) return;
    if (!selectedRoom) {
      setAvailabilityMessage("Select a room before confirming the booking.");
      return;
    }

    const reservationDraft = {
      customer_id: null,
      reservation_date: new Date().toISOString(),
      check_in_date: form.check_in_date,
      check_out_date: form.check_out_date,
      total_guest: Number(form.total_guest),
      status: "Confirmed",
      guest_name: form.guest_name.trim(),
      email: form.email.trim() || null,
      phone_guest: form.phone.trim() || null,
      note: form.note.trim() || null,
      reservation_details: [{
        room_id: selectedRoom.id,
        price: roomPrice,
        nights,
        subtotal: total,
        room_number: selectedRoom.room_number,
      }],
    };

    if (form.payment_mode === "pay_now") {
      onClose?.();
      navigate("/payment", {
        state: {
          reservationDraft,
          room: selectedRoom,
          amount: total,
        },
      });
      return;
    }

    setSaving(true);
    try {
      const response = await Request("/api/reservation", "POST", reservationDraft);
      const createdReservation = response.data?.reservation || response.data;
      alertSuccess({
        title: "Booking confirmed",
        text: `${reservationDraft.guest_name} is booked in room ${selectedRoom.room_number}. Payment is due at the front desk.`,
      });
      onCreated?.(createdReservation);
      onClose?.();
    } catch (error) {
      const message = error?.response?.data?.message || "Could not create the reservation.";
      setAvailabilityMessage(message);
      alertError({ title: "Booking failed", text: message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="booking-wizard-overlay" onClick={onClose} role="presentation">
      <section className="booking-wizard-modal" role="dialog" aria-modal="true" aria-labelledby="booking-wizard-title" onClick={(event) => event.stopPropagation()}>
        <header className="booking-wizard-header">
          <div className="booking-wizard-heading">
            <span className="booking-wizard-heading-icon"><CalendarDays size={20} /></span>
            <div>
              <span className="booking-wizard-eyebrow">Front desk workspace</span>
              <h2 id="booking-wizard-title">Create a new booking</h2>
              <p>Build the reservation once, then hand it cleanly to payment and check-in.</p>
            </div>
          </div>
          <button type="button" className="booking-wizard-close" onClick={onClose} aria-label="Close booking wizard"><X size={20} /></button>
        </header>

        <div className="booking-wizard-progress" aria-label="Booking steps">
          {steps.map((item) => (
            <div className={`booking-wizard-step ${step >= item.id ? "active" : ""} ${step === item.id ? "current" : ""}`} key={item.id}>
              <span className="booking-wizard-step-number">{step > item.id ? <Check size={14} /> : item.id}</span>
              <span><strong>{item.label}</strong><small>{item.caption}</small></span>
            </div>
          ))}
        </div>

        <form className="booking-wizard-body" onSubmit={handleSubmit}>
          <div className="booking-wizard-main">
            {step === 1 && (
              <section className="booking-wizard-panel">
                <div className="booking-wizard-panel-heading"><div><span className="booking-wizard-kicker">Step 1</span><h3>When is the guest staying?</h3><p>Availability is checked against existing reservations before any room can be selected.</p></div><CalendarDays size={22} /></div>
                <div className="booking-wizard-fields booking-wizard-fields-three">
                  <label>Check-in<input type="date" name="check_in_date" min={today} value={form.check_in_date} onChange={updateForm} required /></label>
                  <label>Check-out<input type="date" name="check_out_date" min={addDays(form.check_in_date, 1)} value={form.check_out_date} onChange={updateForm} required /></label>
                  <label>Guests<input type="number" name="total_guest" min="1" max="20" value={form.total_guest} onChange={updateForm} required /></label>
                </div>
                <div className="booking-wizard-info-strip"><ShieldCheck size={17} /><span><strong>Protected availability</strong> The selected room is checked again when the booking is saved.</span></div>
              </section>
            )}

            {step === 2 && (
              <section className="booking-wizard-panel">
                <div className="booking-wizard-panel-heading"><div><span className="booking-wizard-kicker">Step 2</span><h3>Who is staying?</h3><p>Keep the guest profile ready for confirmation, arrival, and future CRM activity.</p></div><UserRound size={22} /></div>
                <div className="booking-wizard-fields booking-wizard-fields-two">
                  <label>Guest full name *<span className="booking-wizard-input-icon"><UserRound size={16} /><input name="guest_name" value={form.guest_name} onChange={updateForm} placeholder="e.g. Dara Sok" autoComplete="name" required /></span></label>
                  <label>Email address<span className="booking-wizard-input-icon"><Mail size={16} /><input name="email" type="email" value={form.email} onChange={updateForm} placeholder="guest@example.com" autoComplete="email" /></span></label>
                  <label>Phone number<span className="booking-wizard-input-icon"><Phone size={16} /><input name="phone" value={form.phone} onChange={updateForm} placeholder="+855 ..." autoComplete="tel" /></span></label>
                  <label>Guest note<textarea name="note" value={form.note} onChange={updateForm} placeholder="Arrival preference, special request, or internal note..." rows="3" /></label>
                </div>
                <div className="booking-wizard-guest-card"><span className="booking-wizard-avatar">{form.guest_name.trim().slice(0, 2).toUpperCase() || "GU"}</span><div><strong>{form.guest_name.trim() || "New guest"}</strong><span>{form.email || "Guest profile will be created from this reservation"}</span></div></div>
              </section>
            )}

            {step === 3 && (
              <section className="booking-wizard-panel">
                <div className="booking-wizard-panel-heading"><div><span className="booking-wizard-kicker">Step 3</span><h3>Choose the room and payment path</h3><p>{rooms.length} room{rooms.length === 1 ? "" : "s"} available for {nights} night{nights === 1 ? "" : "s"}.</p></div><BedDouble size={22} /></div>
                {loadingRooms ? <div className="booking-wizard-loading"><span className="booking-wizard-spinner" /> Checking live availability...</div> : rooms.length ? <div className="booking-wizard-room-grid">{rooms.map((room) => { const type = room.room_type || {}; const selected = String(room.id) === String(form.room_id); return <button type="button" className={`booking-wizard-room-card ${selected ? "selected" : ""}`} key={room.id} onClick={() => setForm((current) => ({ ...current, room_id: String(room.id) }))}><span className="booking-wizard-room-check">{selected ? <Check size={14} /> : null}</span><div className="booking-wizard-room-top"><span className="booking-wizard-room-number">Room {room.room_number}</span><span className="booking-wizard-room-status">Available</span></div><strong>{type.name || "Guest room"}</strong><span className="booking-wizard-room-meta">Up to {type.max_guest || "—"} guests · {type.description || "Ready for arrival"}</span><div className="booking-wizard-room-price"><strong>{formatMoney(type.price_per_night)}<small>/night</small></strong><span>{formatMoney(Number(type.price_per_night || 0) * nights)} stay total</span></div></button>; })}</div> : <div className="booking-wizard-empty"><BedDouble size={26} /><strong>No rooms available</strong><span>Return to stay details and try different dates.</span></div>}
                <div className="booking-wizard-payment-choice"><span className="booking-wizard-kicker">Payment handoff</span><div className="booking-wizard-payment-options"><label className={form.payment_mode === "front_desk" ? "selected" : ""}><input type="radio" name="payment_mode" value="front_desk" checked={form.payment_mode === "front_desk"} onChange={updateForm} /><WalletCards size={18} /><span><strong>Pay at front desk</strong><small>Confirm the room now and collect payment later.</small></span></label><label className={form.payment_mode === "pay_now" ? "selected" : ""}><input type="radio" name="payment_mode" value="pay_now" checked={form.payment_mode === "pay_now"} onChange={updateForm} /><CreditCard size={18} /><span><strong>Pay now</strong><small>Continue to KHQR, card, or cash payment.</small></span></label></div></div>
              </section>
            )}
            {availabilityMessage && <div className="booking-wizard-error" role="alert">{availabilityMessage}</div>}
          </div>

          <aside className="booking-wizard-summary">
            <div className="booking-wizard-summary-label"><ReceiptText size={16} /> Booking summary</div>
            <div className="booking-wizard-summary-guest"><span className="booking-wizard-avatar small">{form.guest_name.trim().slice(0, 2).toUpperCase() || "GU"}</span><div><strong>{form.guest_name.trim() || "Guest name pending"}</strong><span>{form.total_guest} guest{Number(form.total_guest) === 1 ? "" : "s"}</span></div></div>
            <div className="booking-wizard-summary-row"><span>Dates</span><strong>{form.check_in_date} → {form.check_out_date}</strong></div>
            <div className="booking-wizard-summary-row"><span>Nights</span><strong>{Math.max(nights, 0)}</strong></div>
            <div className="booking-wizard-summary-row"><span>Room</span><strong>{selectedRoom ? `#${selectedRoom.room_number} · ${selectedRoom.room_type?.name || "Room"}` : "Choose a room"}</strong></div>
            <div className="booking-wizard-summary-total"><span>Estimated total</span><strong>{formatMoney(total)}</strong></div>
            <p className="booking-wizard-summary-note"><ShieldCheck size={14} /> Double-booking protection is active.</p>
          </aside>

          <div className="booking-wizard-actions">
            <button type="button" className="booking-wizard-secondary" onClick={step === 1 ? onClose : () => setStep((current) => current - 1)}><ArrowLeft size={16} /> {step === 1 ? "Cancel" : "Back"}</button>
            {step < 3 ? <button type="button" className="booking-wizard-primary" onClick={(event) => void handleNext(event)} disabled={loadingRooms}>{step === 1 ? "Check availability" : "Continue to room"}<ArrowRight size={16} /></button> : <button type="submit" className="booking-wizard-primary" disabled={saving || !selectedRoom}>{saving ? "Saving booking..." : form.payment_mode === "pay_now" ? "Continue to payment" : "Confirm booking"}<ArrowRight size={16} /></button>}
          </div>
        </form>
      </section>
    </div>
  );
};

export default BookingWizard;
