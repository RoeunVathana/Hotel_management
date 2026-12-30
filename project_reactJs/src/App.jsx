import { Routes, Route } from "react-router-dom";

import Layout from "./Page/components/Layout";
import Login from "./Page/backend/user_account/Login";
import Register from "./Page/backend/user_account/Register";
import Dashboard from "./Page/backend/dashboard/Dashboard";
import RoomType from "./Page/backend/roomType/RoomType";
import Room from "./Page/backend/Room/Room";
import Branches from "./Page/backend/branches/Branches";
import Protect from "./Page/backend/Protect/Protect";
import ResetPassword from './Page/backend/user_account/resetPassword';
import Staff from "./Page/backend/Staff/Staff";
import Walk_inAndReg from "./Page/backend/Guest/Walk_inAndReg";
import Reservation from "./Page/backend/Reservations/Reservation";
import Employees from "./Page/backend/Employees/Employees";
import CheckIn from "./Page/backend/checkIn/CheckIn";
import CheckOut from "./Page/backend/checkOut/CheckOut";
import Payment from "./Page/backend/Payment/Payment";
import Service from "./Page/backend/Service/Service";

import LayoutPage from "./Page/frontend/layout/LayoutPage";
import Homepage from "./Page/frontend/Homepage/Homepage";
import AboutPage from "./Page/frontend/AboutPage/AboutPage";
import Rooms from "./Page/frontend/Guest/Rooms";
import Services from "./Page/frontend/Guest/Services";
import Booking from "./Page/frontend/Guest/Booking";
import ProcessCenter from "./Page/backend/processes/ProcessCenter";
import HotelProcess from "./Page/backend/processes/HotelProcess";
import POS from "./Page/backend/POS/POS";
import BranchManagement from "./Page/backend/Branch/BranchManagement";
import UserSecurity from "./Page/backend/user_account/UserSecurity";
import OAuthCallback from "./Page/backend/user_account/OAuthCallback";


const App = () => {
  return (
    <Routes>
      <Route element={<Protect />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/room" element={<Room />} />
          <Route path="/room_type" element={<RoomType />} />
          <Route path="/branches" element={<BranchManagement />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/staff" element={<Staff />} />
          <Route path="/walk_in_and_reg" element={<Walk_inAndReg />} />
          <Route path="/reservations" element={<Reservation />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/check_in" element={<CheckIn />} />
          <Route path="/check_out" element={<CheckOut />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/service-management" element={<Service />} />
          <Route path="/hotel-process" element={<HotelProcess />} />
          <Route path="/property" element={<ProcessCenter section="property" />} />
          <Route path="/guests" element={<ProcessCenter section="guests" />} />
          <Route path="/position" element={<ProcessCenter section="position" />} />
          <Route path="/front_office" element={<ProcessCenter section="front_office" />} />
          <Route path="/reports" element={<ProcessCenter section="reports" />} />
          <Route path="/checkin_checkout" element={<ProcessCenter section="checkin_checkout" />} />
          <Route path="/operations" element={<ProcessCenter section="operations" />} />
          <Route path="/housekeeping_board" element={<Branches />} />
          <Route path="/complaints" element={<ProcessCenter section="complaints" />} />
          <Route path="/night_audit" element={<ProcessCenter section="night_audit" />} />
          <Route path="/daily_summary" element={<ProcessCenter section="daily_summary" />} />
          <Route path="/sales" element={<ProcessCenter section="sales" />} />
          <Route path="/customerReport" element={<ProcessCenter section="customerReport" />} />
          <Route path="/pos_sale" element={<POS mode="sale" />} />
          <Route path="/pos_restaurant" element={<POS mode="restaurant" />} />
          <Route path="/settings" element={<ProcessCenter section="settings" />} />
          <Route path="/role" element={<ProcessCenter section="role" />} />
          <Route path="/manageuser" element={<UserSecurity />} />
          <Route path="/permission" element={<ProcessCenter section="permission" />} />
          <Route path="/lowstockalert" element={<ProcessCenter section="lowstockalert" />} />
          <Route path="/inventory" element={<ProcessCenter section="inventory" />} />
        </Route>
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/oauth-callback" element={<OAuthCallback />} />

      <Route element={<LayoutPage />}>
        <Route path="/index" element={<Homepage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/rooms" element={<Rooms />} />
        <Route path="/services" element={<Services />} />
        <Route path="/booking" element={<Booking />} />
      </Route>
    </Routes>
  );
};

export default App;
