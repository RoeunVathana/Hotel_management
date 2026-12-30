import { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  ListChecks,
  ReceiptText,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import LightMode from "../DartMode/LightMode";
import Request from "../../util/Request";
import { useLanguage } from "../../i18n/LanguageContext";
import "./processes.css";

const sectionConfig = {
  property: {
    eyebrow: "Property control",
    title: "Property operations",
    description: "Keep branches, floors, room types, rooms, and availability in one place.",
    icon: <BedDouble />,
    actions: [
      { label: "Manage branches", detail: "Branches, floors, and property setup", path: "/branches", icon: <BedDouble /> },
      { label: "Manage rooms", detail: "Room status and details", path: "/room", icon: <BedDouble /> },
      { label: "Manage room types", detail: "Rates and capacity", path: "/room_type", icon: <ListChecks /> },
    ],
  },
  guests: {
    eyebrow: "Guest relationship management",
    title: "Guests & CRM",
    description: "Register walk-ins and keep guest contact details ready for every stay.",
    icon: <Users />,
    actions: [{ label: "Guest directory", detail: "Register and search guests", path: "/walk_in_and_reg", icon: <Users /> }, { label: "Reservations", detail: "Review guest stays", path: "/reservations", icon: <CalendarCheck /> }],
  },
  position: {
    eyebrow: "People operations",
    title: "Staff & employees",
    description: "Manage your hotel team and assign the right people to daily work.",
    icon: <Users />,
    actions: [{ label: "Staff", detail: "Housekeeping assignments", path: "/staff", icon: <Sparkles /> }, { label: "Employees", detail: "Front desk and team records", path: "/employees", icon: <Users /> }],
  },
  front_office: {
    eyebrow: "Front office control",
    title: "Front office",
    description: "Move guests from booking request to arrival, stay, departure, and payment.",
    icon: <ClipboardCheck />,
    actions: [{ label: "Reservations", detail: "Confirm or cancel stays", path: "/reservations", icon: <CalendarCheck /> }, { label: "Check-in", detail: "Register arrivals", path: "/check_in", icon: <ClipboardCheck /> }, { label: "Check-out", detail: "Close the guest folio", path: "/check_out", icon: <ReceiptText /> }, { label: "Payments", detail: "Review collected revenue", path: "/payment", icon: <FileText /> }, { label: "Night audit", detail: "Review daily close", path: "/night_audit", icon: <Settings2 /> }, { label: "Daily summary", detail: "See today’s operations", path: "/daily_summary", icon: <BarChart3 /> }],
  },
  checkin_checkout: {
    eyebrow: "Guest movement",
    title: "Check-in & check-out",
    description: "Process arrivals and departures while keeping room status and employee ownership current.",
    icon: <ClipboardCheck />,
    actions: [{ label: "Check-in", detail: "Register arrivals", path: "/check_in", icon: <ClipboardCheck /> }, { label: "Check-out", detail: "Close guest folios", path: "/check_out", icon: <ReceiptText /> }, { label: "Reservations", detail: "Review stay status", path: "/reservations", icon: <CalendarCheck /> }, { label: "Housekeeping board", detail: "Release rooms for cleaning", path: "/housekeeping_board", icon: <Sparkles /> }],
  },
  complaints: {
    eyebrow: "Guest care",
    title: "Complaints & guest care",
    description: "Centralize follow-up work so every guest concern has an owner and next action.",
    icon: <ClipboardCheck />,
    actions: [{ label: "Guest directory", detail: "Find guest contact details", path: "/walk_in_and_reg", icon: <Users /> }, { label: "Reservations", detail: "Open the related stay", path: "/reservations", icon: <CalendarCheck /> }, { label: "Service orders", detail: "Resolve service requests", path: "/service-management", icon: <Wrench /> }],
  },
  night_audit: {
    eyebrow: "Front office control",
    title: "Night audit",
    description: "Review check-outs, payments, service orders, and room status before closing the day.",
    icon: <Settings2 />,
    actions: [{ label: "Payments", detail: "Check today’s transactions", path: "/payment", icon: <ReceiptText /> }, { label: "Check-out", detail: "Review departures", path: "/check_out", icon: <ClipboardCheck /> }, { label: "Room board", detail: "Verify room status", path: "/housekeeping_board", icon: <BedDouble /> }],
  },
  daily_summary: {
    eyebrow: "Daily operations",
    title: "Daily summary",
    description: "A quick operational hand-off for the next hotel shift.",
    icon: <BarChart3 />,
    actions: [{ label: "Dashboard", detail: "Live hotel overview", path: "/", icon: <BarChart3 /> }, { label: "Reservations", detail: "Today’s guest pipeline", path: "/reservations", icon: <CalendarCheck /> }, { label: "Services & orders", detail: "Open guest requests", path: "/service-management", icon: <Wrench /> }],
  },
  reports: {
    eyebrow: "Business intelligence",
    title: "Reports center",
    description: "Jump from live operational totals into sales and guest reporting.",
    icon: <BarChart3 />,
    actions: [{ label: "Sales report", detail: "Payments and revenue", path: "/sales", icon: <ReceiptText /> }, { label: "Customer report", detail: "Guest directory insights", path: "/customerReport", icon: <Users /> }, { label: "Daily summary", detail: "Shift hand-off view", path: "/daily_summary", icon: <FileText /> }],
  },
  sales: {
    eyebrow: "Revenue management",
    title: "Sales report",
    description: "Review payment activity and revenue indicators for the hotel.",
    icon: <ReceiptText />,
    actions: [{ label: "Payments", detail: "Open payment records", path: "/payment", icon: <ReceiptText /> }, { label: "Services & orders", detail: "Review additional revenue", path: "/service-management", icon: <ShoppingBag /> }, { label: "Dashboard", detail: "See revenue today", path: "/", icon: <BarChart3 /> }],
  },
  customerReport: {
    eyebrow: "Guest intelligence",
    title: "Customer report",
    description: "Review your guest base and connect profiles to reservations.",
    icon: <Users />,
    actions: [{ label: "Guest directory", detail: "Open all guest profiles", path: "/walk_in_and_reg", icon: <Users /> }, { label: "Reservations", detail: "Review stay history", path: "/reservations", icon: <CalendarCheck /> }],
  },
  operations: {
    eyebrow: "Room operations",
    title: "Housekeeping operations",
    description: "Keep room status, cleaning assignments, and guest movement visible to the team.",
    icon: <Sparkles />,
    actions: [{ label: "Housekeeping board", detail: "Update room status", path: "/housekeeping_board", icon: <Sparkles /> }, { label: "Staff", detail: "Assign cleaning staff", path: "/staff", icon: <Users /> }, { label: "Check-in / check-out", detail: "Coordinate room movement", path: "/check_in", icon: <ClipboardCheck /> }],
  },
  pos_sale: {
    eyebrow: "Point of sale",
    title: "POS sale",
    description: "Use the reservation, service, and payment workflow to record a sale against a guest stay.",
    icon: <ShoppingBag />,
    actions: [{ label: "Open POS sale", detail: "Post a service to a folio", path: "/pos_sale", icon: <ShoppingBag /> }, { label: "Services & orders", detail: "Manage the service catalog", path: "/service-management", icon: <Wrench /> }, { label: "Payments", detail: "Collect and review payment", path: "/payment", icon: <ReceiptText /> }, { label: "Reservations", detail: "Choose the guest stay", path: "/reservations", icon: <CalendarCheck /> }],
  },
  pos_restaurant: {
    eyebrow: "Food & beverage",
    title: "Restaurant POS",
    description: "Record restaurant and add-on services against the guest reservation folio.",
    icon: <ShoppingBag />,
    actions: [{ label: "Open restaurant POS", detail: "Capture food and beverage sales", path: "/pos_restaurant", icon: <ShoppingBag /> }, { label: "Service catalog", detail: "Manage restaurant items", path: "/service-management", icon: <Wrench /> }, { label: "Open orders", detail: "Fulfill guest requests", path: "/service-management", icon: <ClipboardCheck /> }, { label: "Payments", detail: "Close the folio", path: "/payment", icon: <ReceiptText /> }],
  },
  settings: {
    eyebrow: "Administration",
    title: "Settings center",
    description: "Keep access, users, roles, permissions, and operating alerts organized.",
    icon: <Settings2 />,
    actions: [{ label: "Roles", detail: "Define access roles", path: "/role", icon: <ShieldCheck /> }, { label: "Users", detail: "Manage user accounts", path: "/manageuser", icon: <Users /> }, { label: "Permissions", detail: "Control capabilities", path: "/permission", icon: <ShieldCheck /> }, { label: "Low stock alerts", detail: "Review supply warnings", path: "/lowstockalert", icon: <Wrench /> }],
  },
  role: {
    eyebrow: "Administration",
    title: "Roles",
    description: "Define the job roles that can access hotel processes.",
    icon: <ShieldCheck />,
    actions: [{ label: "Users", detail: "Assign accounts to roles", path: "/manageuser", icon: <Users /> }, { label: "Permissions", detail: "Control role capabilities", path: "/permission", icon: <ShieldCheck /> }],
  },
  manageuser: {
    eyebrow: "Administration",
    title: "User management",
    description: "Manage the staff accounts that operate the hotel dashboard.",
    icon: <Users />,
    actions: [{ label: "Roles", detail: "Review access roles", path: "/role", icon: <ShieldCheck /> }, { label: "Permissions", detail: "Review capabilities", path: "/permission", icon: <ShieldCheck /> }, { label: "Employees", detail: "Open employee records", path: "/employees", icon: <Users /> }],
  },
  permission: {
    eyebrow: "Administration",
    title: "Permission management",
    description: "Keep dashboard capabilities aligned with each staff role.",
    icon: <ShieldCheck />,
    actions: [{ label: "Roles", detail: "Choose a role to configure", path: "/role", icon: <ShieldCheck /> }, { label: "Users", detail: "Review user accounts", path: "/manageuser", icon: <Users /> }],
  },
  lowstockalert: {
    eyebrow: "Stock & folios",
    title: "Low stock alerts",
    description: "Review inventory warnings and keep the service operation supplied.",
    icon: <Wrench />,
    actions: [{ label: "Inventory", detail: "Open inventory workspace", path: "/inventory", icon: <FileText /> }, { label: "Services", detail: "Review service catalog", path: "/service-management", icon: <ShoppingBag /> }],
  },
  inventory: {
    eyebrow: "Stock & folios",
    title: "Inventory & folios",
    description: "Connect room, service, payment, and guest folio work from one operations page.",
    icon: <FileText />,
    actions: [{ label: "Room types", detail: "Review room inventory", path: "/room_type", icon: <BedDouble /> }, { label: "Service catalog", detail: "Review hotel services", path: "/service-management", icon: <ShoppingBag /> }, { label: "Payments", detail: "Review folio payments", path: "/payment", icon: <ReceiptText /> }, { label: "Low stock alerts", detail: "Review inventory warnings", path: "/lowstockalert", icon: <Wrench /> }],
  },
};

const sectionGuidance = {
  property: {
    purpose: "Control the physical hotel: branches, floors, room types, room inventory, and availability.",
    owner: "Property / Front Office manager",
    checklist: ["Confirm room types, capacity, and rates", "Review room status before selling inventory", "Keep branch and room records current"],
    handoff: "Front Office receives sellable room inventory",
    handoffLabel: "Open reservations",
    handoffPath: "/reservations",
  },
  guests: {
    purpose: "Create one reliable guest profile for every walk-in, booking, service request, and return stay.",
    owner: "Front Desk / CRM team",
    checklist: ["Verify guest name and contact details", "Search for duplicate profiles before registering", "Connect the guest to the correct reservation"],
    handoff: "Reservations uses the guest profile to prepare the stay",
    handoffLabel: "Review reservations",
    handoffPath: "/reservations",
  },
  position: {
    purpose: "Keep the hotel team organized so every department has the people needed for the shift.",
    owner: "HR / Operations manager",
    checklist: ["Maintain staff names, roles, and phone numbers", "Assign housekeeping coverage to rooms", "Review staffing gaps before the shift starts"],
    handoff: "Housekeeping receives the daily staffing plan",
    handoffLabel: "Open housekeeping",
    handoffPath: "/housekeeping_board",
  },
  front_office: {
    purpose: "Run the guest stay from reservation confirmation through arrival, in-house service, departure, and payment.",
    owner: "Front Desk supervisor",
    checklist: ["Review arrivals and departures", "Confirm rooms and guest documents", "Keep folios, payments, and requests current"],
    handoff: "The duty manager receives a complete shift summary",
    handoffLabel: "Open daily summary",
    handoffPath: "/daily_summary",
  },
  checkin_checkout: {
    purpose: "Control the two most important guest movements: assigning a ready room and closing a completed stay.",
    owner: "Front Desk / Cashier",
    checklist: ["Verify reservation and room readiness", "Record arrival and room status", "Review charges, collect balance, and close the folio"],
    handoff: "Housekeeping receives rooms that need cleaning after departure",
    handoffLabel: "Open room board",
    handoffPath: "/housekeeping_board",
  },
  complaints: {
    purpose: "Make every guest concern visible, owned, and resolved with a clear follow-up action.",
    owner: "Guest Relations / Duty manager",
    checklist: ["Record the guest and related stay", "Assign the responsible department", "Confirm the resolution and follow up with the guest"],
    handoff: "Service staff receives operational requests that need action",
    handoffLabel: "Open service orders",
    handoffPath: "/service-management",
  },
  night_audit: {
    purpose: "Close the operating day by reconciling guests, rooms, services, payments, and exceptions.",
    owner: "Night auditor / Manager",
    checklist: ["Check arrivals, departures, and in-house guests", "Reconcile payments and service orders", "Verify room status and unresolved issues"],
    handoff: "The morning team starts with a clean operating picture",
    handoffLabel: "Open daily summary",
    handoffPath: "/daily_summary",
  },
  daily_summary: {
    purpose: "Give the next shift a fast, accurate hand-off of occupancy, arrivals, departures, rooms, and guest requests.",
    owner: "Duty manager",
    checklist: ["Review occupancy and room readiness", "Prepare today’s arrivals and departures", "Highlight open services, complaints, and payments"],
    handoff: "Front Office uses the summary to run today’s guest journey",
    handoffLabel: "Open front office",
    handoffPath: "/front_office",
  },
  reports: {
    purpose: "Turn hotel activity into decisions about occupancy, revenue, guests, service quality, and staffing.",
    owner: "General manager / Department heads",
    checklist: ["Compare occupancy and room performance", "Review payment and service revenue", "Use trends to plan staffing and offers"],
    handoff: "Night audit validates the numbers before day close",
    handoffLabel: "Open night audit",
    handoffPath: "/night_audit",
  },
  sales: {
    purpose: "Measure room revenue, payments, and additional hotel services so managers can protect profitability.",
    owner: "Revenue manager / Finance",
    checklist: ["Review collected payments and balances", "Separate room revenue from service revenue", "Investigate missing or unusual transactions"],
    handoff: "Finance uses payment records to close guest folios",
    handoffLabel: "Open payments",
    handoffPath: "/payment",
  },
  customerReport: {
    purpose: "Understand the guest base, repeat stays, contact quality, and service history.",
    owner: "CRM / General manager",
    checklist: ["Review repeat and high-value guests", "Keep contact details complete", "Use stay history to personalize service"],
    handoff: "Front Desk uses guest insight during reservations and arrival",
    handoffLabel: "Open guest directory",
    handoffPath: "/walk_in_and_reg",
  },
  operations: {
    purpose: "Keep every room clean, correctly assigned, and ready for the next guest.",
    owner: "Executive housekeeper",
    checklist: ["Prioritize rooms after checkout and early arrivals", "Assign cleaners and track progress", "Release rooms only after inspection"],
    handoff: "Front Desk receives rooms that are ready to sell or assign",
    handoffLabel: "Open check-in",
    handoffPath: "/check_in",
  },
  pos_sale: {
    purpose: "Post hotel services such as breakfast, transfers, laundry, or room requests directly to a guest folio.",
    owner: "Front Desk / Guest Services",
    checklist: ["Choose the correct reservation", "Select the service and quantity", "Fulfill the request and keep the folio ready for payment"],
    handoff: "Cashier includes the service charge at checkout",
    handoffLabel: "Open checkout",
    handoffPath: "/check_out",
  },
  pos_restaurant: {
    purpose: "Run food and beverage sales as part of the hotel stay, from order capture to fulfillment and folio posting.",
    owner: "Restaurant / Service team",
    checklist: ["Maintain restaurant items in the service catalog", "Attach each order to the right guest reservation", "Move orders from requested to completed"],
    handoff: "Cashier collects restaurant charges with the guest folio",
    handoffLabel: "Open payments",
    handoffPath: "/payment",
  },
  settings: {
    purpose: "Protect the hotel operation by keeping users, roles, permissions, and alerts aligned with real responsibilities.",
    owner: "System administrator",
    checklist: ["Review department roles", "Remove unnecessary access", "Keep stock and operating alerts enabled"],
    handoff: "Department managers receive the access they need for daily work",
    handoffLabel: "Open user management",
    handoffPath: "/manageuser",
  },
  role: {
    purpose: "Define the responsibilities and access boundaries for front desk, housekeeping, service, finance, and management.",
    owner: "System administrator",
    checklist: ["Create roles that match hotel departments", "Apply the least access needed for each job", "Review roles when responsibilities change"],
    handoff: "User accounts are assigned to the correct operating role",
    handoffLabel: "Open users",
    handoffPath: "/manageuser",
  },
  manageuser: {
    purpose: "Create and maintain the staff accounts that operate the hotel dashboard and protect account ownership.",
    owner: "System administrator",
    checklist: ["Create accounts for active employees", "Assign the correct role", "Disable accounts when staff leave or change department"],
    handoff: "Permissions define what each account can do",
    handoffLabel: "Open permissions",
    handoffPath: "/permission",
  },
  permission: {
    purpose: "Translate hotel roles into safe dashboard capabilities, especially for money, guests, and room status.",
    owner: "System administrator / General manager",
    checklist: ["Protect payment and folio actions", "Allow departments to update only their work", "Review sensitive access regularly"],
    handoff: "Settings keeps the complete administration model organized",
    handoffLabel: "Open settings",
    handoffPath: "/settings",
  },
  lowstockalert: {
    purpose: "Prevent service interruptions by identifying supplies that need replenishment before guests are affected.",
    owner: "Inventory / Operations manager",
    checklist: ["Review low-stock warnings", "Replenish housekeeping and service supplies", "Update catalog quantities after receiving stock"],
    handoff: "Inventory records the updated supply position",
    handoffLabel: "Open inventory",
    handoffPath: "/inventory",
  },
  inventory: {
    purpose: "Track the resources and guest folio information that connect rooms, services, payments, and revenue.",
    owner: "Admin / Finance / Operations",
    checklist: ["Review room and service inventory", "Check open folio charges", "Reconcile payments before reporting"],
    handoff: "Reports uses clean inventory and folio data for management decisions",
    handoffLabel: "Open reports",
    handoffPath: "/reports",
  },
};

const ProcessCenter = ({ section = "front_office" }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const config = sectionConfig[section] || sectionConfig.front_office;
  const guidance = sectionGuidance[section] || sectionGuidance.front_office;
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let active = true;
    Request("/api/dashboard/summary", "GET")
      .then((response) => {
        if (active) setSummary(response.data);
      })
      .catch(() => {});

    return () => { active = false; };
  }, []);

  const rooms = summary?.rooms || {};
  const reservations = summary?.reservations || {};
  const serviceOrders = summary?.serviceOrders || {};
  const metrics = [
    { label: "Available rooms", value: rooms.available ?? "—", tone: "green" },
    { label: "Pending reservations", value: reservations.pending ?? "—", tone: "gold" },
    { label: "Today’s check-ins", value: reservations.todayCheckIns ?? "—", tone: "blue" },
    { label: "Open service orders", value: serviceOrders.open ?? "—", tone: "teal" },
  ];

  return (
    <div className="dashboard process-page">
      <LightMode title={t(config.title)} />
      <div className="process-hero">
        <div className="process-hero-icon">{config.icon}</div>
        <div><span className="process-eyebrow">{t(config.eyebrow)}</span><h1>{t(config.title)}</h1><p>{t(config.description)}</p></div>
      </div>

      <div className="process-metrics">{metrics.map((metric) => <div className={`process-metric ${metric.tone}`} key={metric.label}><span>{t(metric.label)}</span><strong>{metric.value}</strong></div>)}</div>

      <section className="process-section process-guidance-section">
        <div className="process-guidance-grid">
          <div className="process-guidance-purpose">
            <span className="process-card-kicker">{t("WHAT YOU DO HERE")}</span>
            <h2>{t(guidance.purpose)}</h2>
            <p className="process-owner"><Users size={16} /> {t("Process owner:")} <strong>{t(guidance.owner)}</strong></p>
          </div>
          <div className="process-checklist">
            <span className="process-card-kicker">{t("Shift checklist")}</span>
            <ul>{guidance.checklist.map((item) => <li key={item}><CheckCircle2 size={16} />{t(item)}</li>)}</ul>
          </div>
          <div className="process-handoff">
            <span className="process-card-kicker">{t("NEXT HAND-OFF")}</span>
            <p>{t(guidance.handoff)}</p>
            <button type="button" onClick={() => navigate(guidance.handoffPath)}>{t(guidance.handoffLabel)}<ArrowRight size={15} /></button>
          </div>
        </div>
      </section>

      <section className="process-section"><div className="process-section-heading"><div><h2>{t("Process workspace")}</h2><p>{t("Choose the next operation for this area of the hotel.")}</p></div><button type="button" onClick={() => navigate("/")}>{t("Back to dashboard")}</button></div><div className="process-action-grid">{config.actions.map((action) => <button type="button" className="process-action-card" key={`${action.label}-${action.path}`} onClick={() => navigate(action.path)}><span className="process-action-icon">{action.icon}</span><span><strong>{t(action.label)}</strong><small>{t(action.detail)}</small></span><span className="process-arrow">→</span></button>)}</div></section>

      <section className="process-section process-flow-section"><h2>{t("Hotel process flow")}</h2><div className="process-flow"><span>{t("Booking request")}</span><b>→</b><span>{t("Reservation")}</span><b>→</b><span>{t("Check-in")}</span><b>→</b><span>{t("Services & folio")}</span><b>→</b><span>{t("Check-out")}</span></div><p>{t("Every workspace in the sidebar leads back to the same guest journey, so staff can continue the process without losing context.")}</p></section>
    </div>
  );
};

export default ProcessCenter;
