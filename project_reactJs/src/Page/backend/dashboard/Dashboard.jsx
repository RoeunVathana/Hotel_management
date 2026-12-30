import { useEffect, useState } from "react";
import {
  BedDouble,
  Bell,
  Building2,
  ArrowUpRight,
  CalendarCheck,
  CalendarPlus,
  Clock3,
  DollarSign,
  DoorOpen,
  FileText,
  Hourglass,
  LogIn,
  LogOut,
  MessageSquare,
  SprayCan,
  Users,
  Wrench,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Request from "../../util/Request";
import LightMode from "../DartMode/LightMode";
import { useLanguage } from "../../i18n/LanguageContext";
import "./dashboard.css";

const emptySummary = {
  rooms: { total: 0, available: 0, occupied: 0, reserved: 0, cleaning: 0, maintenance: 0, blocked: 0 },
  reservations: { todayCheckIns: 0, todayCheckOuts: 0, pending: 0, confirmed: 0, checkedIn: 0 },
  revenue: { today: 0, month: 0 },
  guests: 0,
  serviceOrders: { open: 0, total: 0 },
};

const formatMoney = (value) => `$${Number(value || 0).toFixed(2)}`;

const Dashboard = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [summary, setSummary] = useState(emptySummary);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadSummary = async () => {
      try {
        const response = await Request("/api/dashboard/summary", "GET");
        if (active) setSummary(response.data || emptySummary);
      } catch (error) {
        console.error("Dashboard summary could not be loaded:", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSummary();
    return () => {
      active = false;
    };
  }, []);

  const { rooms, reservations, revenue, guests, serviceOrders } = summary;
  const occupancy = rooms.total ? Math.round((rooms.occupied / rooms.total) * 100) : 0;

  const stats = [
    { title: "Occupancy", value: `${occupancy}%`, footer: `${rooms.occupied}/${rooms.total} ${t("rooms")}`, icon: <BedDouble />, color: "cyan" },
    { title: "Check-Ins Today", value: reservations.todayCheckIns, footer: `${reservations.confirmed} ${t("confirmed")}`, icon: <LogIn />, color: "green" },
    { title: "Check-Outs Today", value: reservations.todayCheckOuts, footer: `${reservations.checkedIn} ${t("currently staying")}`, icon: <LogOut />, color: "red" },
    { title: "Revenue Today", value: formatMoney(revenue.today), footer: `${t("Month")}: ${formatMoney(revenue.month)}`, icon: <DollarSign />, color: "yellow" },
    { title: "Pending Reservations", value: reservations.pending, footer: `${reservations.confirmed} ${t("confirmed")}`, icon: <Hourglass />, color: "gray" },
    { title: "Available Rooms", value: rooms.available, footer: `${rooms.cleaning} ${t("cleaning")}`, icon: <DoorOpen />, color: "blue" },
  ];

  const alerts = [
    { title: "Pending Check-Ins", value: reservations.todayCheckIns, icon: <CalendarCheck />, color: "yellow" },
    { title: "Maintenance", value: rooms.maintenance, icon: <Wrench />, color: "cyan" },
    { title: "Dirty / Cleaning Rooms", value: rooms.cleaning, icon: <SprayCan />, color: "yellow" },
    { title: "Open Service Orders", value: serviceOrders.open, icon: <Bell />, color: "red" },
    { title: "Blocked Rooms", value: rooms.blocked, icon: <MessageSquare />, color: "gray" },
    { title: "Total Guests", value: guests, icon: <Users />, color: "blue" },
  ];

  const quickAccess = [
    { title: "New Reservation", subtitle: "Create booking", icon: <CalendarPlus />, color: "cyan", path: "/reservations" },
    { title: "All Reservations", subtitle: "View & manage", icon: <CalendarCheck />, color: "blue", path: "/reservations" },
    { title: "Guest Directory", subtitle: `${guests} ${t("guests")}`, icon: <Users />, color: "green", path: "/walk_in_and_reg" },
    { title: "Room Management", subtitle: `${rooms.available} ${t("available")}`, icon: <Building2 />, color: "yellow", path: "/room" },
    { title: "Payments", subtitle: "Billing & payments", icon: <FileText />, color: "red", path: "/payment" },
    { title: "Services & Orders", subtitle: `${serviceOrders.open} ${t("open orders")}`, icon: <Bell />, color: "cyan", path: "/service-management" },
  ];

  const workflow = [
    { label: "Pending requests", value: reservations.pending, detail: "Review and confirm", path: "/reservations", color: "pending" },
    { label: "Today check-ins", value: reservations.todayCheckIns, detail: "Prepare arrivals", path: "/check_in", color: "arrivals" },
    { label: "Guests staying", value: reservations.checkedIn, detail: "Currently in-house", path: "/reservations", color: "staying" },
    { label: "Today check-outs", value: reservations.todayCheckOuts, detail: "Prepare folios", path: "/check_out", color: "departures" },
    { label: "Open service orders", value: serviceOrders.open, detail: "Fulfill guest requests", path: "/service-management", color: "services" },
    { label: "Payments", value: formatMoney(revenue.today), detail: "Review today’s revenue", path: "/payment", color: "payments" },
  ];

  return (
    <div className="dashboard">
      <LightMode title={t("DASHBOARD OVERVIEW")} />
      {loading && <div className="dashboard-loading">{t("Loading live hotel operations...")}</div>}

      <section className="dashboard-pulse" aria-label={t("Live operations summary")}>
        <div className="dashboard-pulse-status">
          <span className="dashboard-pulse-dot" />
          <span>{t("Live operations")}</span>
        </div>
        <div className="dashboard-pulse-message">
          <strong>{t("Keep today's arrivals moving")}</strong>
          <span>{t("Review arrivals, rooms, and guest requests from one place.")}</span>
        </div>
        <div className="dashboard-pulse-meta"><Clock3 size={15} />{t("Updated just now")}</div>
        <button type="button" onClick={() => navigate("/hotel-process")}>
          {t("View process map")} <ArrowUpRight size={16} />
        </button>
      </section>

      <div className="stats-grid">
        {stats.map((item) => (
          <div className={`stat-card ${item.color}`} key={item.title}>
            <div className="stat-content"><div className="stat-value">{item.value}</div><div className="stat-title">{t(item.title)}</div></div>
            <div className="stat-icon">{item.icon}</div>
            <div className="stat-footer">{item.footer}</div>
          </div>
        ))}
      </div>

      <section className="dashboard-section">
        <h3 className="section-title"><Bell size={18} />{t("System Alerts")}</h3>
        <div className="alert-grid">
          {alerts.map((item) => <div className="alert-card" key={item.title}><div className={`alert-icon ${item.color}`}>{item.icon}</div><div><div className="alert-title">{t(item.title)}</div><div className="alert-value">{item.value}</div></div></div>)}
        </div>
      </section>

      <section className="dashboard-section">
        <h3 className="section-title"><Building2 size={18} />{t("Quick Access")}</h3>
        <div className="quick-grid">
          {quickAccess.map((item) => <button type="button" className="quick-card" key={item.title} onClick={() => navigate(item.path)}><div className={`quick-icon ${item.color}`}>{item.icon}</div><div><div className="quick-title">{t(item.title)}</div><div className="quick-subtitle">{item.subtitle.includes(" ") ? t(item.subtitle) : item.subtitle}</div></div></button>)}
        </div>
      </section>

      <section className="dashboard-section">
        <h3 className="section-title"><CalendarCheck size={18} />{t("Today’s hotel workflow")}</h3>
        <div className="workflow-grid">
          {workflow.map((item) => (
            <button type="button" className={`workflow-card ${item.color}`} key={item.label} onClick={() => navigate(item.path)}>
              <span className="workflow-card-value">{item.value}</span>
              <span className="workflow-card-label">{t(item.label)}</span>
              <span className="workflow-card-detail">{t(item.detail)} →</span>
            </button>
          ))}
        </div>
      </section>

      <div className="bottom-grid">
        <div className="room-status-card">
          <div className="bottom-header"><strong>▦ {t("Room Status Board")}</strong><span>{rooms.total} {t("rooms")}</span></div>
          <div className="room-status">
            <span className="available">● Available {rooms.available}</span>
            <span className="occupied">● Occupied {rooms.occupied}</span>
            <span className="reserved">● Reserved {rooms.reserved}</span>
            <span className="cleaning">● Cleaning {rooms.cleaning}</span>
            <span className="maint">● Maint {rooms.maintenance}</span>
            <span className="blocked">● Blocked {rooms.blocked}</span>
          </div>
        </div>
        <div className="revenue-card"><strong>{t("Service operations")}</strong><div className="empty-chart">{serviceOrders.total} {t("total orders")}<br /><small>{serviceOrders.open} {t("currently open")}</small></div></div>
      </div>
    </div>
  );
};

export default Dashboard;
