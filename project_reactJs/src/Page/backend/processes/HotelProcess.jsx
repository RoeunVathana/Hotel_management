import { ArrowRight, BedDouble, ClipboardCheck, FileText, LogIn, LogOut, ReceiptText, ShieldCheck, Sparkles, Users, Utensils } from "lucide-react";
import { Link } from "react-router-dom";
import LightMode from "../DartMode/LightMode";
import { useLanguage } from "../../i18n/LanguageContext";
import "./hotel-process.css";

const hotelStages = [
  { number: "01", title: "Reservation", owner: "Reservations / Front Desk", states: "Request → Confirmed → Cancelled", description: "Receive direct or walk-in bookings, assign a room, capture guest details, and confirm the stay.", path: "/reservations", icon: <ClipboardCheck /> },
  { number: "02", title: "Pre-arrival", owner: "Front Desk", states: "Confirmed → Ready", description: "Review arrival dates, guest notes, payment expectations, room readiness, and requested services.", path: "/daily_summary", icon: <ClipboardCheck /> },
  { number: "03", title: "Check-in", owner: "Front Desk", states: "Ready → Checked In", description: "Verify the guest, assign the room, record deposit, and move the room to Occupied.", path: "/check_in", icon: <LogIn /> },
  { number: "04", title: "In-house stay", owner: "Guest Services", states: "Checked In → In Service", description: "Post room services, restaurant orders, requests, and adjustments to the guest folio.", path: "/service-management", icon: <Utensils /> },
  { number: "05", title: "Housekeeping", owner: "Housekeeping", states: "Occupied → Cleaning → Available", description: "Track room condition, assign cleaning staff, and release the room after checkout and cleaning.", path: "/housekeeping_board", icon: <Sparkles /> },
  { number: "06", title: "Check-out", owner: "Front Desk / Cashier", states: "Checked In → Checked Out", description: "Review the folio, add damage or discount, collect the balance, and close the stay.", path: "/check_out", icon: <LogOut /> },
  { number: "07", title: "Payment & folio", owner: "Cashier / Admin", states: "Pending → Completed", description: "Record KHQR, card, cash, or other payments and keep the final guest balance traceable.", path: "/payment", icon: <ReceiptText /> },
  { number: "08", title: "Night audit & reports", owner: "Manager", states: "Open day → Closed day", description: "Reconcile rooms, arrivals, departures, services, payments, and revenue before the next shift.", path: "/night_audit", icon: <FileText /> },
];

const posStages = [
  { title: "Choose stay", description: "Select the reservation or in-house guest." },
  { title: "Select item", description: "Choose a restaurant item or hotel service." },
  { title: "Post to folio", description: "Quantity × price is calculated by the API." },
  { title: "Fulfill order", description: "Service team moves Requested to Completed." },
  { title: "Collect payment", description: "Payment and checkout close the balance." },
];

const HotelProcess = () => {
  const { t } = useLanguage();

  return (
    <div className="dashboard hotel-process-page">
    <LightMode title={t("Hotel Management Process")} />
    <section className="hotel-process-hero">
      <div><span className="hotel-process-eyebrow">{t("One guest journey · Every department connected")}</span><h1>{t("Hotel management and POS process map")}</h1><p>{t("Use this map to understand what happens from the first booking request until the guest folio is closed and the room is ready for the next stay.")}</p></div>
      <div className="hotel-process-hero-icon"><BedDouble size={42} /></div>
    </section>

    <section className="hotel-process-section">
      <div className="hotel-process-section-heading"><div><h2>{t("End-to-end hotel workflow")}</h2><p>{t("Each step has an owner, clear status movement, and a working screen in the sidebar.")}</p></div><Link className="hotel-process-link" to="/">{t("Open live dashboard")} <ArrowRight size={16} /></Link></div>
      <div className="hotel-stage-grid">{hotelStages.map((stage) => <article className="hotel-stage-card" key={stage.number}><div className="hotel-stage-top"><span className="hotel-stage-number">{stage.number}</span><span className="hotel-stage-icon">{stage.icon}</span></div><h3>{t(stage.title)}</h3><span className="hotel-stage-owner">{t(stage.owner)}</span><div className="hotel-stage-states">{t(stage.states)}</div><p>{t(stage.description)}</p><Link to={stage.path}>{t("Open process")} <ArrowRight size={14} /></Link></article>)}</div>
    </section>

    <section className="hotel-process-section">
      <div className="hotel-process-section-heading"><div><h2>{t("POS and guest folio flow")}</h2><p>{t("POS is not separate from the hotel stay. Every sale is attached to a reservation and becomes part of the final folio.")}</p></div><Link className="hotel-process-link" to="/pos_restaurant">{t("Open restaurant POS")} <ArrowRight size={16} /></Link></div>
      <div className="pos-stage-grid">{posStages.map((stage, index) => <div className="pos-stage" key={stage.title}><span>{index + 1}</span><strong>{t(stage.title)}</strong><p>{t(stage.description)}</p>{index < posStages.length - 1 && <ArrowRight className="pos-stage-arrow" size={18} />}</div>)}</div>
    </section>

    <section className="hotel-process-section hotel-responsibility-section"><h2>{t("Who owns the process?")}</h2><div className="responsibility-grid"><div><Users size={19} /><strong>{t("Front Desk")}</strong><span>{t("Reservations, check-in, check-out")}</span></div><div><Utensils size={19} /><strong>{t("Service / POS")}</strong><span>{t("Restaurant and guest service orders")}</span></div><div><Sparkles size={19} /><strong>{t("Housekeeping")}</strong><span>{t("Room condition and readiness")}</span></div><div><ShieldCheck size={19} /><strong>{t("Admin / Manager")}</strong><span>{t("Payments, permissions, audit, reports")}</span></div></div></section>
  </div>
  );
};

export default HotelProcess;
