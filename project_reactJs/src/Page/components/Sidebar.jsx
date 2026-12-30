import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  Compass,
  Globe2,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  UserRound,
  Users,
  Utensils,
  Wifi,
  X,
} from "lucide-react";
import "../style/Sidebar.css";
import LanguageSwitcher from "../i18n/LanguageSwitcher";
import { useLanguage } from "../i18n/LanguageContext";

const menuItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { id: "hotel_process", label: "Hotel Process Map", icon: Compass, path: "/hotel-process" },
  {
    id: "property",
    label: "Property",
    icon: Building2,
    path: "/property",
    submenu: [
      { id: "branches", label: "Branches & Floors", path: "/branches" },
      { id: "room_board", label: "Room & Guest Board", path: "/housekeeping_board" },
      { id: "room", label: "Room", path: "/room" },
      { id: "room_type", label: "Room Type", path: "/room_type" },
    ],
  },
  {
    id: "guests",
    label: "Guests & CRM",
    icon: Users,
    path: "/guests",
    submenu: [
      { id: "walk_in_reg", label: "Walk-in & Reg", path: "/walk_in_and_reg" },
      { id: "customer_report", label: "Customer Report", path: "/customerReport" },
    ],
  },
  {
    id: "position",
    label: "Staff & Team",
    icon: UserRound,
    path: "/position",
    submenu: [
      { id: "staff", label: "Staff", path: "/staff" },
      { id: "employees", label: "Employees", path: "/employees" },
    ],
  },
  {
    id: "front_office",
    label: "Front Desk",
    icon: Bell,
    path: "/front_office",
    submenu: [
      { id: "reservations_front", label: "Reservations", path: "/reservations" },
      { id: "check_in", label: "Check-in", path: "/check_in" },
      { id: "check_out", label: "Check-out", path: "/check_out" },
      { id: "payments", label: "Payments", path: "/payment" },
      { id: "complaints", label: "Complaints", path: "/complaints" },
      { id: "night_audit", label: "Night Audit", path: "/night_audit" },
      { id: "daily_summary", label: "Daily Summary", path: "/daily_summary" },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: BarChart3,
    path: "/reports",
    submenu: [
      { id: "sales_report", label: "Sales Report", path: "/sales" },
      { id: "customer_report_main", label: "Customer Report", path: "/customerReport" },
      { id: "daily_summary_report", label: "Daily Summary", path: "/daily_summary" },
    ],
  },
  {
    id: "checkin_checkout",
    label: "Guest Check-in / Check-out",
    icon: CheckSquare,
    path: "/checkin_checkout",
    submenu: [
      { id: "checkin", label: "Check-in", path: "/check_in" },
      { id: "checkout", label: "Check-out", path: "/check_out" },
    ],
  },
  {
    id: "housekeeping",
    label: "Housekeeping",
    icon: Sparkles,
    path: "/operations",
    submenu: [
      { id: "housekeeping_board", label: "Housekeeping Board", path: "/housekeeping_board" },
      { id: "cleaning_staff", label: "Cleaning Staff", path: "/staff" },
    ],
  },
  { id: "reservations", label: "Reservations", icon: CalendarDays, path: "/reservations" },
  { id: "services", label: "Services & Orders", icon: Bell, path: "/service-management" },
  { id: "pos_sale", label: "POS Sales", icon: ShoppingCart, path: "/pos_sale" },
  { id: "pos_restaurant", label: "Restaurant POS", icon: Utensils, path: "/pos_restaurant" },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    path: "/settings",
    submenu: [
      { id: "roles", label: "Roles", path: "/role" },
      { id: "user_management", label: "User security", path: "/manageuser" },
      { id: "permissions", label: "Permissions", path: "/permission" },
      { id: "low_stock", label: "Low Stock Alerts", path: "/lowstockalert" },
    ],
  },
  { id: "inventory", label: "Inventory & Guest Folios", icon: Boxes, path: "/inventory" },
  { id: "website", label: "View Website", icon: Globe2, path: "/index" },
];

const Sidebar = ({ isOpen = false, onClose = () => {} }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const activeParent = menuItems.find((item) => item.submenu?.some((subitem) => location.pathname === subitem.path))?.id;
  const [expandedMenu, setExpandedMenu] = useState(activeParent || null);

  const isActive = (item) => location.pathname === item.path || item.submenu?.some((subitem) => location.pathname === subitem.path);

  const navigateTo = (path) => {
    navigate(path);
    onClose();
  };

  const toggleSubmenu = (menuId) => {
    setExpandedMenu((current) => current === menuId ? null : menuId);
  };

  return (
    <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <span className="sidebar-brand-mark"><Building2 size={20} /></span>
          <span className="sidebar-brand-copy">
            <strong>Babel</strong>
            <small>{t("Hotel operations")}</small>
          </span>
        </div>
        <div className="sidebar-header-actions">
          <LanguageSwitcher />
          <button type="button" className="sidebar-close" aria-label="Close navigation" onClick={onClose}><X size={17} /></button>
        </div>
      </div>
      <div className="sidebar-section-label">{t("HOTEL MANAGEMENT")}</div>
      <nav className="sidebar-nav" aria-label="Hotel management navigation">
        {menuItems.map((item) => (
          <div key={item.id} className="nav-item-wrapper">
            <button
              type="button"
              className={`nav-item ${isActive(item) ? "active" : ""}`}
              onClick={() => item.submenu ? toggleSubmenu(item.id) : navigateTo(item.path)}
              aria-expanded={item.submenu ? expandedMenu === item.id : undefined}
              aria-current={location.pathname === item.path ? "page" : undefined}
            >
              <span className="nav-item-main"><item.icon size={17} strokeWidth={1.9} /><span>{t(item.label)}</span></span>
              {item.submenu && <ChevronDown size={15} className={`submenu-toggle ${expandedMenu === item.id ? "open" : ""}`} />}
            </button>
            {item.submenu && expandedMenu === item.id && (
              <div className="submenu">
                {item.submenu.map((subitem) => <button type="button" key={subitem.id} className={`submenu-item ${location.pathname === subitem.path ? "active" : ""}`} onClick={() => navigateTo(subitem.path)}>{t(subitem.label)}</button>)}
              </div>
            )}
          </div>
        ))}
      </nav>
      <div className="sidebar-status-card">
        <div className="sidebar-status-icon"><ShieldCheck size={17} /></div>
        <div className="sidebar-status-copy">
          <strong>{t("All systems operational")}</strong>
          <span><i />{t("Live hotel workspace")}</span>
        </div>
        <Wifi className="sidebar-status-signal" size={15} />
      </div>
    </aside>
  );
};

export default Sidebar;
