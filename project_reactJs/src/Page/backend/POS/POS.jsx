import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList, Minus, Plus, ReceiptText, ShoppingBag, Trash2, Utensils } from "lucide-react";
import LightMode from "../DartMode/LightMode";
import Request from "../../util/Request";
import { alertError, alertSuccess, confirmDelete } from "../../../swertalert/AlertSuccess";
import { useLanguage } from "../../i18n/LanguageContext";
import "./pos.css";

const formatMoney = (value) => `$${Number(value || 0).toFixed(2)}`;
const statuses = ["Requested", "In Progress", "Completed", "Cancelled"];

const POS = ({ mode = "sale" }) => {
  const { t } = useLanguage();
  const isRestaurant = mode === "restaurant";
  const [services, setServices] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reservationId, setReservationId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPOS = useCallback(async () => {
    setLoading(true);
    try {
      const [servicesResponse, reservationsResponse, ordersResponse] = await Promise.all([
        Request("/api/service", "GET"),
        Request("/api/reservation", "GET"),
        Request("/api/serviceOrder", "GET"),
      ]);
      setServices(servicesResponse.data || []);
      setReservations(reservationsResponse.data || []);
      setOrders(ordersResponse.data || []);
    } catch (error) {
      alertError({ title: "POS unavailable", text: error?.response?.data?.message || error.message });
    } finally {
      setLoading(false);
    }
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    void loadPOS();
  }, [loadPOS]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const selectedService = services.find((service) => String(service.id) === String(serviceId));
  const selectedReservation = reservations.find((reservation) => String(reservation.id) === String(reservationId));
  const selectedTotal = Number(selectedService?.price || 0) * Number(quantity || 0);
  const openOrders = orders.filter((order) => ["Requested", "In Progress"].includes(order.status));
  const folioOrders = useMemo(() => (
    reservationId ? orders.filter((order) => String(order.reservation_id) === String(reservationId)) : []
  ), [orders, reservationId]);

  const submitOrder = async (event) => {
    event.preventDefault();
    if (!reservationId || !serviceId || Number(quantity) < 1) {
      alertError({ title: "Incomplete sale", text: "Choose a reservation, an item, and a valid quantity." });
      return;
    }

    setSaving(true);
    try {
      await Request("/api/serviceOrder", "POST", {
        reservation_id: Number(reservationId),
        service_id: Number(serviceId),
        quantity: Number(quantity),
        status: "Requested",
        order_date: new Date().toISOString(),
      });
      alertSuccess({ title: "Order posted", text: "The item was added to the guest folio." });
      setQuantity(1);
      await loadPOS();
    } catch (error) {
      alertError({ title: "Could not post order", text: error?.response?.data?.message || error.message });
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (order, status) => {
    try {
      await Request(`/api/serviceOrder/${order.id}`, "PUT", { status });
      await loadPOS();
    } catch (error) {
      alertError({ title: "Could not update order", text: error?.response?.data?.message || error.message });
    }
  };

  const removeOrder = async (orderId) => {
    try {
      const confirmed = await confirmDelete(async () => {
        await Request(`/api/serviceOrder/${orderId}`, "DELETE");
      });
      if (confirmed) await loadPOS();
    } catch (error) {
      alertError({ title: "Could not remove order", text: error?.response?.data?.message || error.message });
    }
  };

  const orderTotal = useMemo(() => folioOrders.reduce((sum, order) => sum + Number(order.total || 0), 0), [folioOrders]);

  return (
    <div className="dashboard pos-page">
      <LightMode title={t(isRestaurant ? "Restaurant POS" : "POS Sale")} />
      <div className="pos-header"><div><span className="pos-eyebrow">{t("Guest folio posting")}</span><h1>{t(isRestaurant ? "Restaurant point of sale" : "Hotel point of sale")}</h1><p>{t("Post a service or restaurant item directly to a reservation, then move the order through fulfillment and payment.")}</p></div><div className="pos-header-icon">{isRestaurant ? <Utensils /> : <ShoppingBag />}</div></div>

      <div className="pos-metrics"><div><span>{t("Open orders")}</span><strong>{openOrders.length}</strong></div><div><span>{t("Total orders")}</span><strong>{orders.length}</strong></div><div><span>{t("Selected folio")}</span><strong>{reservationId ? `#${reservationId}` : "—"}</strong></div><div><span>{t("Folio value")}</span><strong>{formatMoney(orderTotal)}</strong></div></div>

      <div className="pos-grid">
        <section className="pos-card pos-create-card"><div className="pos-card-title"><div><h2>{t("New POS order")}</h2><p>{t("Choose where the sale should be posted.")}</p></div><ShoppingBag size={20} /></div><form onSubmit={submitOrder}><label>{t("Guest reservation")}<select required value={reservationId} onChange={(event) => setReservationId(event.target.value)}><option value="">{t("Select reservation")}</option>{reservations.map((reservation) => <option key={reservation.id} value={reservation.id}>#{reservation.id} · {reservation.guest_name || reservation.email || t("Guest")}</option>)}</select></label><label>{t(isRestaurant ? "Restaurant / service item" : "Hotel service")}<select required value={serviceId} onChange={(event) => setServiceId(event.target.value)}><option value="">{t("Select item")}</option>{services.map((service) => <option key={service.id} value={service.id}>{service.service_name} · {formatMoney(service.price)}</option>)}</select></label><div className="pos-quantity-row"><span>{t("Quantity")}</span><div><button type="button" onClick={() => setQuantity((value) => Math.max(1, Number(value) - 1))} aria-label={t("Decrease quantity")}><Minus size={15} /></button><strong>{quantity}</strong><button type="button" onClick={() => setQuantity((value) => Number(value) + 1)} aria-label={t("Increase quantity")}><Plus size={15} /></button></div></div><div className="pos-line-total"><span>{t("Line total")}</span><strong>{formatMoney(selectedTotal)}</strong></div><button type="submit" className="pos-submit" disabled={saving || loading}>{saving ? t("Posting...") : t("Post to guest folio")}</button></form></section>

        <section className="pos-card pos-folio-card"><div className="pos-card-title"><div><h2>{t("Selected guest folio")}</h2><p>{selectedReservation ? `${selectedReservation.guest_name || selectedReservation.email || t("Guest")} · ${t("Reservation")} #${selectedReservation.id}` : t("Select a reservation to see its orders.")}</p></div><ReceiptText size={20} /></div>{selectedReservation ? <><div className="pos-folio-info"><span>{t("Stay status")}<strong>{t(selectedReservation.status || "Pending")}</strong></span><span>{t("Check-in")}<strong>{selectedReservation.check_in_date ? new Date(selectedReservation.check_in_date).toLocaleDateString() : "—"}</strong></span><span>{t("Check-out")}<strong>{selectedReservation.check_out_date ? new Date(selectedReservation.check_out_date).toLocaleDateString() : "—"}</strong></span></div><div className="pos-folio-list">{folioOrders.length ? folioOrders.map((order) => <div className="pos-folio-line" key={order.id}><span>{order.service?.service_name || t("Service")} × {order.quantity}</span><strong>{formatMoney(order.total)}</strong></div>) : <div className="pos-empty">{t("No POS items on this folio.")}</div>}</div><div className="pos-folio-total"><span>{t("Folio POS total")}</span><strong>{formatMoney(orderTotal)}</strong></div></> : <div className="pos-empty pos-empty-large"><ReceiptText size={28} />{t("Select a guest to begin.")}</div>}</section>
      </div>

      <section className="pos-card pos-orders-card"><div className="pos-card-title"><div><h2>{t("Order queue")}</h2><p>{t("Service staff can update the fulfillment status here.")}</p></div><ClipboardList size={20} /></div>{loading ? <div className="pos-empty">{t("Loading POS orders...")}</div> : orders.length ? <div className="pos-orders-table-wrap"><table className="pos-orders-table"><thead><tr><th>{t("Guest")}</th><th>{t("Item")}</th><th>{t("Qty")}</th><th>{t("Total")}</th><th>{t("Status")}</th><th>{t("Action")}</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><strong>{order.reservation?.guest_name || t("Guest")}</strong><small>#{order.reservation_id}</small></td><td>{order.service?.service_name || "—"}</td><td>{order.quantity}</td><td>{formatMoney(order.total)}</td><td><select value={order.status || "Requested"} onChange={(event) => changeStatus(order, event.target.value)}>{statuses.map((status) => <option key={status}>{t(status)}</option>)}</select></td><td><button type="button" className="pos-delete" onClick={() => removeOrder(order.id)} aria-label={`${t("Delete order")} ${order.id}`}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div> : <div className="pos-empty">{t("No POS orders yet. Add a service to a guest folio to start the workflow.")}</div>}</section>
    </div>
  );
};

export default POS;
