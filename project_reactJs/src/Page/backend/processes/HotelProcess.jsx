import { useEffect, useState } from "react";
import { ArrowRight, BedDouble, CalendarCheck, ClipboardCheck, FileText, LogIn, LogOut, Pause, Play, ReceiptText, Search, ShieldCheck, Sparkles, Users, Utensils } from "lucide-react";
import { Link } from "react-router-dom";
import LightMode from "../DartMode/LightMode";
import { useLanguage } from "../../i18n/LanguageContext";
import "./hotel-process.css";

const hotelStages = [
  { number: "01", title: "Booking request", owner: "Guest / Front Desk", states: "Request → Captured", description: "Receive direct, online, or walk-in requests and capture the guest, dates, room, and special notes.", path: "/reservations", icon: <ClipboardCheck /> },
  { number: "02", title: "Availability check", owner: "Front Desk / Revenue", states: "Requested → Available → Held", description: "Check the date range, prevent duplicate room bookings, and hold only a room that is truly available.", path: "/reservations", icon: <Search /> },
  { number: "03", title: "Confirmation & payment", owner: "Front Desk / Cashier", states: "Held → Confirmed → Paid", description: "Choose KHQR, card, or cash, create one traceable payment, and confirm the reservation without double charging.", path: "/payment", icon: <ReceiptText /> },
  { number: "04", title: "Pre-arrival", owner: "Front Desk", states: "Confirmed → Ready", description: "Review arrival dates, guest notes, payment expectations, room readiness, and requested services before arrival.", path: "/daily_summary", icon: <CalendarCheck /> },
  { number: "05", title: "Check-in", owner: "Front Desk", states: "Ready → Checked In", description: "Verify the guest, record the deposit, assign the ready room, and move the room to Occupied.", path: "/check_in", icon: <LogIn /> },
  { number: "06", title: "In-house stay", owner: "Guest Services", states: "Checked In → In Service", description: "Keep the guest profile, requests, room services, and folio charges connected throughout the stay.", path: "/service-management", icon: <Users /> },
  { number: "07", title: "POS & guest services", owner: "Restaurant / Service", states: "Requested → Preparing → Completed", description: "Attach restaurant and hotel services to the correct reservation, fulfill the request, and post the charge to the folio.", path: "/pos_restaurant", icon: <Utensils /> },
  { number: "08", title: "Housekeeping control", owner: "Housekeeping", states: "Occupied → Cleaning → Inspected", description: "Assign cleaners, track room condition, inspect the result, and release the room only when it is ready.", path: "/housekeeping_board", icon: <Sparkles /> },
  { number: "09", title: "Check-out & folio", owner: "Front Desk / Cashier", states: "Checked In → Checked Out", description: "Review every room and POS charge, apply approved adjustments, collect the balance, and close the stay.", path: "/check_out", icon: <LogOut /> },
  { number: "10", title: "Audit & guest follow-up", owner: "Manager / Admin", states: "Open day → Reconciled", description: "Reconcile rooms, payments, services, revenue, and guest history before the next shift starts.", path: "/night_audit", icon: <FileText /> },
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
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [journeyPlaying, setJourneyPlaying] = useState(true);
  const activeStage = hotelStages[activeStageIndex];

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !journeyPlaying) return undefined;

    const timer = window.setInterval(() => {
      setActiveStageIndex((current) => (current + 1) % hotelStages.length);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [journeyPlaying]);

  return (
    <div className="dashboard hotel-process-page">
    <LightMode title={t("Hotel Management Process")} />
    <section className="hotel-process-hero">
      <div><span className="hotel-process-eyebrow">{t("One guest journey · Every department connected")}</span><h1>{t("Hotel management and POS process map")}</h1><p>{t("Use this map to understand what happens from the first booking request until the guest folio is closed and the room is ready for the next stay.")}</p></div>
      <div className="hotel-process-hero-icon hotel-process-hero-orbit" aria-hidden="true"><span className="hero-orbit-ring hero-orbit-ring-one" /><span className="hero-orbit-ring hero-orbit-ring-two" /><span className="hero-orbit-dot hero-orbit-dot-one" /><span className="hero-orbit-dot hero-orbit-dot-two" /><BedDouble size={40} /></div>
    </section>

    <section className={`hotel-journey-360 ${journeyPlaying ? "is-playing" : "is-paused"}`} aria-label={t("Interactive guest journey") }>
      <div className="journey-360-visual" aria-hidden="true">
        <div className="journey-orbit journey-orbit-one"><span /><span /><span /></div>
        <div className="journey-orbit journey-orbit-two"><span /><span /><span /></div>
        <div className="journey-orbit journey-orbit-three"><span /><span /><span /></div>
        <div className="journey-core"><BedDouble size={30} /><strong>{activeStage.number}</strong><small>{t("LIVE")}</small></div>
        <span className="journey-depth-shadow" />
      </div>
      <div className="journey-360-copy">
        <span className="hotel-process-eyebrow">{t("Interactive guest journey")}</span>
        <div className="journey-360-heading"><span>{activeStage.number}</span><h2>{t(activeStage.title)}</h2></div>
        <p className="journey-360-owner">{t(activeStage.owner)} <b>·</b> {t(activeStage.states)}</p>
        <p className="journey-360-description">{t(activeStage.description)}</p>
        <div className="journey-progress" aria-label={`${activeStageIndex + 1} of ${hotelStages.length}`}><span style={{ width: `${((activeStageIndex + 1) / hotelStages.length) * 100}%` }} /></div>
        <div className="journey-360-actions">
          <button type="button" className="journey-play-button" onClick={() => setJourneyPlaying((playing) => !playing)} aria-pressed={!journeyPlaying}>{journeyPlaying ? <Pause size={15} /> : <Play size={15} />}{t(journeyPlaying ? "Pause journey" : "Play journey")}</button>
          <Link className="hotel-process-link" to={activeStage.path}>{t("Open current process")} <ArrowRight size={16} /></Link>
        </div>
        <div className="journey-steps" aria-label={t("Choose process stage")}>{hotelStages.map((stage, index) => <button type="button" key={stage.number} className={index === activeStageIndex ? "active" : ""} onClick={() => { setActiveStageIndex(index); setJourneyPlaying(false); }} aria-label={`${stage.number} ${t(stage.title)}`} aria-pressed={index === activeStageIndex}><span>{stage.number}</span><i /></button>)}</div>
      </div>
    </section>

    <section className="hotel-process-section">
      <div className="hotel-process-section-heading"><div><h2>{t("End-to-end hotel workflow")}</h2><p>{t("Each step has an owner, clear status movement, and a working screen in the sidebar.")}</p></div><Link className="hotel-process-link" to="/">{t("Open live dashboard")} <ArrowRight size={16} /></Link></div>
      <div className="hotel-stage-grid">{hotelStages.map((stage, index) => <article className={`hotel-stage-card ${index === activeStageIndex ? "is-active" : ""}`} key={stage.number}><div className="hotel-stage-top"><button type="button" className="hotel-stage-number" onClick={() => { setActiveStageIndex(index); setJourneyPlaying(false); }} aria-label={`${t("Focus")}: ${t(stage.title)}`} aria-pressed={index === activeStageIndex}>{stage.number}</button><span className="hotel-stage-icon">{stage.icon}</span></div><h3>{t(stage.title)}</h3><span className="hotel-stage-owner">{t(stage.owner)}</span><div className="hotel-stage-states">{t(stage.states)}</div><p>{t(stage.description)}</p><Link to={stage.path}>{t("Open process")} <ArrowRight size={14} /></Link></article>)}</div>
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
