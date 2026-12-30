import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, KeyRound, RefreshCw, ShieldCheck, UserCheck, UserX } from "lucide-react";
import LightMode from "../DartMode/LightMode";
import Request from "../../util/Request";
import { alertError, alertSuccess } from "../../../swertalert/AlertSuccess";
import { useLanguage } from "../../i18n/LanguageContext";
import "./user-security.css";

const ADMIN_ROLES = new Set(["super admin", "admin", "hotel admin"]);

const UserSecurity = () => {
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedRoleIds, setSelectedRoleIds] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedUser = users.find((user) => String(user.id) === String(selectedId)) || null;
  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return users;
    return users.filter((user) => {
      const roleText = (user.roles || []).map((role) => role.role_name).join(" ");
      return `${user.username} ${roleText}`.toLowerCase().includes(normalizedSearch);
    });
  }, [search, users]);

  const loadSecurityData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [userResponse, roleResponse] = await Promise.all([
        Request("/api/user", "GET"),
        Request("/api/role", "GET"),
      ]);
      const nextUsers = userResponse.data || [];
      const nextRoles = roleResponse.data || [];
      setUsers(nextUsers);
      setRoles(nextRoles);
      const nextSelectedId = selectedId || String(nextUsers[0]?.id || "");
      const nextSelectedUser = nextUsers.find((user) => String(user.id) === String(nextSelectedId));
      setSelectedId(nextSelectedId);
      setSelectedRoleIds((nextSelectedUser?.roles || []).map((role) => role.id));
    } catch (requestError) {
      setError(requestError?.response?.data?.message || requestError?.message || "Unable to load user security data.");
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadSecurityData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadSecurityData]);

  const selectUser = (user) => {
    setSelectedId(String(user.id));
    setSelectedRoleIds((user.roles || []).map((role) => role.id));
  };

  const toggleRole = (roleId) => {
    setSelectedRoleIds((current) => current.includes(roleId) ? current.filter((id) => id !== roleId) : [...current, roleId]);
  };

  const saveRoles = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      await Request(`/api/user/${selectedUser.id}/roles`, "PUT", { role_ids: selectedRoleIds });
      alertSuccess({ title: t("Saved"), text: t("User roles updated successfully") });
      await loadSecurityData();
    } catch (requestError) {
      alertError({ title: t("Unable to save"), text: requestError?.response?.data?.message || requestError?.message || t("Please try again") });
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async () => {
    if (!selectedUser) return;
    const nextStatus = String(selectedUser.status || "ACTIVE").toUpperCase() === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setSaving(true);
    try {
      await Request(`/api/user/${selectedUser.id}/status`, "PATCH", { status: nextStatus });
      alertSuccess({ title: t("Saved"), text: t("User status updated successfully") });
      await loadSecurityData();
    } catch (requestError) {
      alertError({ title: t("Unable to save"), text: requestError?.response?.data?.message || requestError?.message || t("Please try again") });
    } finally {
      setSaving(false);
    }
  };

  const activeUsers = users.filter((user) => String(user.status || "ACTIVE").toUpperCase() === "ACTIVE").length;
  const adminUsers = users.filter((user) => (user.roles || []).some((role) => ADMIN_ROLES.has(String(role.role_name || "").toLowerCase()))).length;

  return (
    <div className="dashboard user-security-page">
      <LightMode title={t("User security")} />
      <section className="security-hero">
        <div>
          <span className="security-eyebrow">{t("ACCESS CONTROL")}</span>
          <h1>{t("User security")}</h1>
          <p>{t("Protect staff accounts, assign least-privilege roles, and disable access immediately when responsibilities change.")}</p>
        </div>
        <div className="security-hero-icon"><ShieldCheck size={34} /></div>
      </section>

      <div className="security-summary">
        <div><span>{t("Total users")}</span><strong>{users.length}</strong><small>{t("Staff accounts in the system")}</small></div>
        <div><span>{t("Active users")}</span><strong>{activeUsers}</strong><small>{t("Allowed to sign in")}</small></div>
        <div><span>{t("Administrators")}</span><strong>{adminUsers}</strong><small>{t("Can manage security settings")}</small></div>
      </div>

      {error && <div className="security-error"><KeyRound size={18} /><span>{error}</span><button type="button" onClick={() => void loadSecurityData()}><RefreshCw size={15} />{t("Retry")}</button></div>}

      <div className="security-layout">
        <section className="security-card security-user-list">
          <div className="security-card-heading"><div><span className="security-card-kicker">{t("STAFF ACCOUNTS")}</span><h2>{t("Choose a user")}</h2></div><button type="button" className="icon-button" onClick={() => void loadSecurityData()} aria-label={t("Refresh users")}><RefreshCw size={16} /></button></div>
          <input className="security-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("Search username or role...")} />
          <div className="security-list" aria-live="polite">
            {loading ? <div className="security-empty">{t("Loading user accounts...")}</div> : filteredUsers.length ? filteredUsers.map((user) => {
              const status = String(user.status || "ACTIVE").toUpperCase();
              return <button type="button" key={user.id} className={`security-user-row ${String(user.id) === String(selectedId) ? "selected" : ""}`} onClick={() => selectUser(user)}><span className="security-avatar">{String(user.username || "U").slice(0, 1).toUpperCase()}</span><span className="security-user-copy"><strong>{user.username}</strong><small>{(user.roles || []).map((role) => role.role_name).join(" · ") || t("No role assigned")}</small></span><span className={`security-status ${status.toLowerCase()}`}>{status === "ACTIVE" ? <UserCheck size={13} /> : <UserX size={13} />}{t(status === "ACTIVE" ? "Active" : "Inactive")}</span></button>;
            }) : <div className="security-empty">{t("No users found.")}</div>}
          </div>
        </section>

        <section className="security-card security-detail-card">
          {selectedUser ? <>
            <div className="security-detail-heading"><div><span className="security-card-kicker">{t("ACCOUNT ACCESS")}</span><h2>{selectedUser.username}</h2><p>{t("Assign roles and control sign-in access for this staff account.")}</p></div><span className={`security-status large ${String(selectedUser.status || "ACTIVE").toLowerCase()}`}>{String(selectedUser.status || "ACTIVE").toUpperCase() === "ACTIVE" ? <UserCheck size={15} /> : <UserX size={15} />}{String(selectedUser.status || "ACTIVE").toUpperCase() === "ACTIVE" ? t("Active") : t("Inactive")}</span></div>
            <div className="security-role-panel"><div className="security-panel-title"><div><h3>{t("Roles")}</h3><p>{t("Only grant the access this person needs for their job.")}</p></div><ShieldCheck size={20} /></div><div className="security-role-grid">{roles.filter((role) => role.status !== false).map((role) => <label className={`security-role-option ${selectedRoleIds.includes(role.id) ? "checked" : ""}`} key={role.id}><input type="checkbox" checked={selectedRoleIds.includes(role.id)} onChange={() => toggleRole(role.id)} /><span className="security-role-check">{selectedRoleIds.includes(role.id) && <Check size={13} />}</span><span><strong>{role.role_name}</strong><small>{role.permissions?.length || 0} {t("permissions")}</small></span></label>)}</div>{!roles.length && <div className="security-empty">{t("Create a role before assigning access.")}</div>}</div>
            <div className="security-actions"><button type="button" className="security-primary" disabled={saving} onClick={() => void saveRoles()}>{saving ? t("Saving...") : t("Save role access")}</button><button type="button" className="security-secondary" disabled={saving} onClick={() => void toggleStatus()}>{String(selectedUser.status || "ACTIVE").toUpperCase() === "ACTIVE" ? <><UserX size={16} />{t("Disable account")}</> : <><UserCheck size={16} />{t("Activate account")}</>}</button></div>
            <div className="security-note"><KeyRound size={16} /><span>{t("Changing roles or status revokes the user's current access token, so the next request must authenticate again.")}</span></div>
          </> : <div className="security-empty large">{t("Select a user to manage security.")}</div>}
        </section>
      </div>
    </div>
  );
};

export default UserSecurity;
