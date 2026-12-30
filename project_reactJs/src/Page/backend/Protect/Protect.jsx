import { Navigate, Outlet } from "react-router-dom";
import { getStoreUser, isTokenExpired, removeStoreUser } from "../../localStorage/userStore";

const Protect = () => {
  const token = getStoreUser();
  if (!token || isTokenExpired(token)) {
    removeStoreUser();
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default Protect;
