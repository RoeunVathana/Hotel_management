const setStoreUser = (user, rememberMe = true) => {
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem("userToken", JSON.stringify(user));
  (rememberMe ? sessionStorage : localStorage).removeItem("userToken");
};

const getStoreUser = () => {
  const data = localStorage.getItem("userToken") || sessionStorage.getItem("userToken");
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    removeStoreUser();
    return null;
  }
};

const removeStoreUser = () => {
  localStorage.removeItem("userToken");
  sessionStorage.removeItem("userToken");
};

const getTokenPayload = (token = getStoreUser()) => {
  if (typeof token !== "string") return null;
  try {
    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) return null;
    const normalizedPayload = encodedPayload.replaceAll("-", "+").replaceAll("_", "/");
    return JSON.parse(window.atob(normalizedPayload.padEnd(Math.ceil(normalizedPayload.length / 4) * 4, "=")));
  } catch {
    return null;
  }
};

const isTokenExpired = (token = getStoreUser()) => {
  const payload = getTokenPayload(token);
  return !payload?.exp || payload.exp * 1000 <= Date.now();
};

const getCurrentUser = (token = getStoreUser()) => getTokenPayload(token)?.data || null;

const hasRole = (roleNames, user = getCurrentUser()) => {
  const expected = (Array.isArray(roleNames) ? roleNames : [roleNames]).map((role) => String(role).toLowerCase());
  return (user?.roles || []).some((role) => expected.includes(String(role.role_name || role.name || "").toLowerCase()));
};

export { setStoreUser, getStoreUser, removeStoreUser, getTokenPayload, isTokenExpired, getCurrentUser, hasRole };
