import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Building2, Check, Plus, RefreshCw, Save, Layers3 } from "lucide-react";
import Request from "../../util/Request";
import { alertError, alertSuccess } from "../../../swertalert/AlertSuccess";
import { useLanguage } from "../../i18n/LanguageContext";
import "./branch-management.css";

const emptyHotel = { name: "", default_currency: "USD", timezone: "Asia/Phnom_Penh" };
const emptyBranch = { hotel_id: "", name: "", code: "", address: "", phone: "", email: "", currency: "USD", timezone: "Asia/Phnom_Penh" };
const emptyFloor = { branch_id: "", name: "", floor_number: "" };

const BranchManagement = () => {
  const { t } = useLanguage();
  const [hotels, setHotels] = useState([]);
  const [branches, setBranches] = useState([]);
  const [hotelForm, setHotelForm] = useState(emptyHotel);
  const [branchForm, setBranchForm] = useState(emptyBranch);
  const [floorForm, setFloorForm] = useState(emptyFloor);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedBranch = useMemo(
    () => branches.find((branch) => String(branch.id) === String(floorForm.branch_id)) || null,
    [branches, floorForm.branch_id],
  );

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [hotelResponse, branchResponse] = await Promise.all([
        Request("/api/v1/hotels"),
        Request("/api/v1/branches"),
      ]);
      const nextHotels = hotelResponse?.data || [];
      const nextBranches = branchResponse?.data || [];
      setHotels(nextHotels);
      setBranches(nextBranches);
      setBranchForm((current) => ({ ...current, hotel_id: current.hotel_id || nextHotels[0]?.id || "" }));
      setFloorForm((current) => ({ ...current, branch_id: current.branch_id || nextBranches[0]?.id || "" }));
    } catch (loadError) {
      setError(loadError?.response?.data?.message || loadError?.message || "Unable to load property settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const updateForm = (setter, field) => (event) => setter((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (path, payload, reset, successMessage) => {
    setSaving(true);
    try {
      await Request(path, "POST", payload);
      reset();
      await loadData();
      await alertSuccess({ title: "Saved", text: successMessage });
    } catch (saveError) {
      await alertError({ title: "Could not save", text: saveError?.response?.data?.message || saveError?.message || "Please check the form and try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="branch-management-page">
      <div className="branch-management-hero">
        <div className="branch-management-hero-copy">
          <div className="branch-breadcrumb"><span>{t("Hotel management")}</span><ArrowUpRight size={13} /><span>{t("Property")}</span></div>
          <div className="branch-title-row">
            <span className="branch-title-icon"><Building2 size={23} /></span>
            <div>
              <span className="branch-management-eyebrow">{t("Property foundation")}</span>
              <h1>{t("Branches & Floors")}</h1>
            </div>
          </div>
          <p>{t("Create the property structure that rooms, availability, and future branch permissions use.")}</p>
        </div>
        <div className="branch-hero-actions">
          <span className="branch-live-status"><i />{t("Live configuration")}</span>
          <button type="button" className="branch-refresh-button" onClick={loadData} disabled={loading}>
            <RefreshCw size={16} /> {t("Refresh")}
          </button>
        </div>
      </div>

      {error && <div className="branch-error" role="alert">{error}</div>}

      <div className="branch-summary-grid">
        <div className="branch-summary-card"><span className="branch-summary-icon teal"><Building2 size={19} /></span><div><span>{t("Hotels")}</span><strong>{hotels.length}</strong><small>{t("Configured properties")}</small></div></div>
        <div className="branch-summary-card"><span className="branch-summary-icon blue"><Layers3 size={19} /></span><div><span>{t("Branches")}</span><strong>{branches.length}</strong><small>{t("Operating locations")}</small></div></div>
        <div className="branch-summary-card"><span className="branch-summary-icon green"><Check size={19} /></span><div><span>{t("Active branches")}</span><strong>{branches.filter((branch) => branch.is_active).length}</strong><small>{t("Ready for operations")}</small></div></div>
      </div>

      <div className="branch-form-grid">
        <form className="branch-panel" onSubmit={(event) => { event.preventDefault(); submit("/api/v1/hotels", hotelForm, () => setHotelForm(emptyHotel), "Hotel created successfully."); }}>
          <div className="branch-panel-title"><span className="branch-panel-icon"><Building2 size={18} /></span><div><span className="branch-panel-kicker">01 / {t("Property")}</span><h2>{t("Add hotel")}</h2><p>{t("Set the default currency and operating timezone.")}</p></div></div>
          <label>{t("Hotel name")}<input value={hotelForm.name} onChange={updateForm(setHotelForm, "name")} placeholder="Babel Hotel" required /></label>
          <label>{t("Currency")}<select value={hotelForm.default_currency} onChange={updateForm(setHotelForm, "default_currency")}><option value="USD">USD</option><option value="KHR">KHR</option></select></label>
          <label>{t("Timezone")}<input value={hotelForm.timezone} onChange={updateForm(setHotelForm, "timezone")} required /></label>
          <button className="branch-primary-button" disabled={saving}><Plus size={16} /> {t("Create hotel")}</button>
        </form>

        <form className="branch-panel" onSubmit={(event) => { event.preventDefault(); submit("/api/v1/branches", branchForm, () => setBranchForm({ ...emptyBranch, hotel_id: hotels[0]?.id || "" }), "Branch created successfully."); }}>
          <div className="branch-panel-title"><span className="branch-panel-icon"><Building2 size={18} /></span><div><span className="branch-panel-kicker">02 / {t("Operations")}</span><h2>{t("Add branch")}</h2><p>{t("Give each operating location a stable code.")}</p></div></div>
          <label>{t("Hotel")}<select value={branchForm.hotel_id} onChange={updateForm(setBranchForm, "hotel_id")} required><option value="">{t("Select hotel")}</option>{hotels.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name}</option>)}</select></label>
          <div className="branch-field-row"><label>{t("Branch name")}<input value={branchForm.name} onChange={updateForm(setBranchForm, "name")} placeholder="Phnom Penh" required /></label><label>{t("Code")}<input value={branchForm.code} onChange={updateForm(setBranchForm, "code")} placeholder="PP" required /></label></div>
          <div className="branch-field-row"><label>{t("Phone")}<input value={branchForm.phone} onChange={updateForm(setBranchForm, "phone")} /></label><label>{t("Email")}<input type="email" value={branchForm.email} onChange={updateForm(setBranchForm, "email")} /></label></div>
          <label>{t("Address")}<input value={branchForm.address} onChange={updateForm(setBranchForm, "address")} placeholder="Phnom Penh, Cambodia" /></label>
          <button className="branch-primary-button" disabled={saving || !hotels.length}><Plus size={16} /> {t("Create branch")}</button>
        </form>

        <form className="branch-panel branch-floor-panel" onSubmit={(event) => { event.preventDefault(); submit("/api/v1/floors", floorForm, () => setFloorForm({ ...emptyFloor, branch_id: branches[0]?.id || "" }), "Floor created successfully."); }}>
          <div className="branch-panel-title"><span className="branch-panel-icon"><Layers3 size={18} /></span><div><span className="branch-panel-kicker">03 / {t("Inventory")}</span><h2>{t("Add floor")}</h2><p>{t("Floors keep room inventory easy to scan.")}</p></div></div>
          <label>{t("Branch")}<select value={floorForm.branch_id} onChange={updateForm(setFloorForm, "branch_id")} required><option value="">{t("Select branch")}</option>{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name} ({branch.code})</option>)}</select></label>
          <div className="branch-field-row"><label>{t("Floor name")}<input value={floorForm.name} onChange={updateForm(setFloorForm, "name")} placeholder="Ground Floor" required /></label><label>{t("Number")}<input type="number" value={floorForm.floor_number} onChange={updateForm(setFloorForm, "floor_number")} min="0" required /></label></div>
          <div className="branch-context-note">{selectedBranch ? `${t("Adding to")} ${selectedBranch.name}` : t("Create a branch first")}</div>
          <button className="branch-primary-button" disabled={saving || !branches.length}><Plus size={16} /> {t("Create floor")}</button>
        </form>
      </div>

      <section className="branch-panel branch-list-panel">
        <div className="branch-panel-title"><span className="branch-panel-icon"><Save size={18} /></span><div><span className="branch-panel-kicker">{t("Your setup")}</span><h2>{t("Property structure")}</h2><p>{t("These records are persisted in the Phase 1 foundation tables.")}</p></div></div>
        {loading ? <div className="branch-empty-state">{t("Loading property structure...")}</div> : !branches.length ? <div className="branch-empty-state">{t("No branches yet. Create a hotel, then add its first branch.")}</div> : <div className="branch-list">{branches.map((branch) => <article className="branch-list-item" key={branch.id}><div className="branch-list-heading"><span className="branch-list-icon"><Building2 size={17} /></span><div><strong>{branch.name}</strong><span>{branch.code} · {branch.hotel?.name || t("Hotel")}</span></div></div><div className="branch-floor-area"><small>{t("Floors")}</small><div className="branch-floor-chips">{(branch.floors || []).length ? branch.floors.map((floor) => <span key={floor.id}>{floor.name} ({floor.floor_number})</span>) : <em>{t("No floors")}</em>}</div></div><span className={`branch-status ${branch.is_active ? "active" : "inactive"}`}><i />{branch.is_active ? t("Active") : t("Inactive")}</span></article>)}</div>}
      </section>
    </div>
  );
};

export default BranchManagement;
