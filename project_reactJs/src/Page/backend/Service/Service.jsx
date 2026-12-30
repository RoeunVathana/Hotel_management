import { useCallback, useEffect, useMemo, useState } from "react";
import LightMode from "../DartMode/LightMode";
import Request from "../../util/Request";
import { alertError, alertSuccess, confirmDelete } from "../../../swertalert/AlertSuccess";
import "./service.css";

const ORDER_STATUSES = ["Requested", "In Progress", "Completed", "Cancelled"];

const emptyService = { service_name: "", description: "", price: "" };
const emptyOrder = {
  reservation_id: "",
  service_id: "",
  quantity: 1,
  status: "Requested",
  order_date: "",
};

const formatCurrency = (value) => `$${Number(value || 0).toFixed(2)}`;

const Service = () => {
  const [activeView, setActiveView] = useState("catalog");
  const [services, setServices] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [serviceForm, setServiceForm] = useState(emptyService);
  const [orderForm, setOrderForm] = useState(emptyOrder);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [serviceResponse, orderResponse, reservationResponse] = await Promise.all([
        Request("/api/service", "GET"),
        Request("/api/serviceOrder", "GET"),
        Request("/api/reservation", "GET"),
      ]);

      setServices(serviceResponse.data || []);
      setOrders(orderResponse.data || []);
      setReservations(reservationResponse.data || []);
    } catch (error) {
      alertError({
        title: "Unable to load services",
        text: error?.response?.data?.message || error?.message || "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    void fetchData();
  }, [fetchData]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const filteredServices = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return services;
    return services.filter((service) =>
      `${service.service_name} ${service.description}`.toLowerCase().includes(query),
    );
  }, [search, services]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      `#${order.id} ${order.service?.service_name || ""} ${order.reservation?.guest_name || ""} ${order.status || ""}`
        .toLowerCase()
        .includes(query),
    );
  }, [orders, search]);

  const updateServiceField = (field, value) => {
    setServiceForm((current) => ({ ...current, [field]: value }));
  };

  const updateOrderField = (field, value) => {
    setOrderForm((current) => ({ ...current, [field]: value }));
  };

  const resetServiceForm = () => {
    setServiceForm(emptyService);
    setEditingServiceId(null);
  };

  const resetOrderForm = () => {
    setOrderForm(emptyOrder);
    setEditingOrderId(null);
  };

  const submitService = async (event) => {
    event.preventDefault();
    try {
      const endpoint = editingServiceId ? `/api/service/${editingServiceId}` : "/api/service";
      await Request(endpoint, editingServiceId ? "PUT" : "POST", {
        service_name: serviceForm.service_name,
        description: serviceForm.description,
        price: Number(serviceForm.price),
      });
      alertSuccess({ title: "Saved", text: editingServiceId ? "Service updated." : "Service added." });
      resetServiceForm();
      await fetchData();
    } catch (error) {
      alertError({ title: "Could not save service", text: error?.response?.data?.message || error.message });
    }
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    try {
      const endpoint = editingOrderId ? `/api/serviceOrder/${editingOrderId}` : "/api/serviceOrder";
      await Request(endpoint, editingOrderId ? "PUT" : "POST", {
        reservation_id: Number(orderForm.reservation_id),
        service_id: Number(orderForm.service_id),
        quantity: Number(orderForm.quantity),
        status: orderForm.status,
        order_date: orderForm.order_date
          ? new Date(orderForm.order_date).toISOString()
          : new Date().toISOString(),
      });
      alertSuccess({ title: "Saved", text: editingOrderId ? "Service order updated." : "Service order created." });
      resetOrderForm();
      await fetchData();
    } catch (error) {
      alertError({ title: "Could not save order", text: error?.response?.data?.message || error.message });
    }
  };

  const editService = (service) => {
    setEditingServiceId(service.id);
    setServiceForm({
      service_name: service.service_name || "",
      description: service.description || "",
      price: service.price || "",
    });
    setActiveView("catalog");
  };

  const editOrder = (order) => {
    setEditingOrderId(order.id);
    setOrderForm({
      reservation_id: String(order.reservation_id || ""),
      service_id: String(order.service_id || ""),
      quantity: order.quantity || 1,
      status: order.status || "Requested",
      order_date: order.order_date ? new Date(order.order_date).toISOString().slice(0, 16) : "",
    });
    setActiveView("orders");
  };

  const removeService = async (id) => {
    try {
      const confirmed = await confirmDelete(async () => {
        await Request(`/api/service/${id}`, "DELETE");
      });
      if (confirmed) await fetchData();
    } catch (error) {
      alertError({ title: "Could not delete service", text: error?.response?.data?.message || error.message });
    }
  };

  const removeOrder = async (id) => {
    try {
      const confirmed = await confirmDelete(async () => {
        await Request(`/api/serviceOrder/${id}`, "DELETE");
      });
      if (confirmed) await fetchData();
    } catch (error) {
      alertError({ title: "Could not delete order", text: error?.response?.data?.message || error.message });
    }
  };

  return (
    <div className="dashboard service-page">
      <LightMode title="Services & Orders" />

      <div className="service-toolbar">
        <div>
          <h2>Hotel service operations</h2>
          <p>Manage the service catalog and attach guest requests to reservations.</p>
        </div>
        <div className="service-tabs">
          <button type="button" className={activeView === "catalog" ? "active" : ""} onClick={() => setActiveView("catalog")}>
            Service catalog ({services.length})
          </button>
          <button type="button" className={activeView === "orders" ? "active" : ""} onClick={() => setActiveView("orders")}>
            Orders ({orders.length})
          </button>
        </div>
      </div>

      <div className="service-summary">
        <div><span>Catalog items</span><strong>{services.length}</strong></div>
        <div><span>Open orders</span><strong>{orders.filter((order) => ["Requested", "In Progress"].includes(order.status)).length}</strong></div>
        <div><span>Completed orders</span><strong>{orders.filter((order) => order.status === "Completed").length}</strong></div>
        <div><span>Order value</span><strong>{formatCurrency(orders.reduce((sum, order) => sum + Number(order.total || 0), 0))}</strong></div>
      </div>

      <div className="service-content-grid">
        <section className="service-form-card">
          <h3>{activeView === "catalog" ? (editingServiceId ? "Edit service" : "Add service") : (editingOrderId ? "Edit order" : "Create order")}</h3>
          {activeView === "catalog" ? (
            <form onSubmit={submitService}>
              <label>Service name<input required value={serviceForm.service_name} onChange={(event) => updateServiceField("service_name", event.target.value)} placeholder="Airport pickup, breakfast..." /></label>
              <label>Price<input required min="0" step="0.01" type="number" value={serviceForm.price} onChange={(event) => updateServiceField("price", event.target.value)} /></label>
              <label>Description<textarea value={serviceForm.description} onChange={(event) => updateServiceField("description", event.target.value)} rows="4" placeholder="What is included?" /></label>
              <div className="service-form-actions"><button type="submit" className="primary-action">{editingServiceId ? "Update service" : "Add service"}</button>{editingServiceId && <button type="button" onClick={resetServiceForm}>Cancel</button>}</div>
            </form>
          ) : (
            <form onSubmit={submitOrder}>
              <label>Reservation<select required value={orderForm.reservation_id} onChange={(event) => updateOrderField("reservation_id", event.target.value)}><option value="">Select reservation</option>{reservations.map((reservation) => <option key={reservation.id} value={reservation.id}>#{reservation.id} · {reservation.guest_name || reservation.email || "Guest"}</option>)}</select></label>
              <label>Service<select required value={orderForm.service_id} onChange={(event) => updateOrderField("service_id", event.target.value)}><option value="">Select service</option>{services.map((service) => <option key={service.id} value={service.id}>{service.service_name} · {formatCurrency(service.price)}</option>)}</select></label>
              <div className="service-form-row"><label>Quantity<input required min="1" step="1" type="number" value={orderForm.quantity} onChange={(event) => updateOrderField("quantity", event.target.value)} /></label><label>Status<select value={orderForm.status} onChange={(event) => updateOrderField("status", event.target.value)}>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select></label></div>
              <label>Order date<input type="datetime-local" value={orderForm.order_date} onChange={(event) => updateOrderField("order_date", event.target.value)} /></label>
              <div className="service-form-actions"><button type="submit" className="primary-action">{editingOrderId ? "Update order" : "Create order"}</button>{editingOrderId && <button type="button" onClick={resetOrderForm}>Cancel</button>}</div>
            </form>
          )}
        </section>

        <section className="service-list-card">
          <div className="service-list-header"><div><h3>{activeView === "catalog" ? "Available services" : "Guest service orders"}</h3><p>{activeView === "catalog" ? "Prices are used automatically when an order is created." : "Update progress as the hotel team fulfills each request."}</p></div><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search..." /></div>
          {loading ? <div className="service-empty">Loading service operations...</div> : activeView === "catalog" ? (
            <div className="service-table-wrap"><table className="service-table"><thead><tr><th>Service</th><th>Description</th><th>Price</th><th>Actions</th></tr></thead><tbody>{filteredServices.length ? filteredServices.map((service) => <tr key={service.id}><td><strong>{service.service_name}</strong></td><td>{service.description || "—"}</td><td>{formatCurrency(service.price)}</td><td className="service-actions"><button type="button" onClick={() => editService(service)}>Edit</button><button type="button" className="danger-action" onClick={() => removeService(service.id)}>Delete</button></td></tr>) : <tr><td colSpan="4" className="service-empty">No services found.</td></tr>}</tbody></table></div>
          ) : (
            <div className="service-table-wrap"><table className="service-table"><thead><tr><th>Guest / reservation</th><th>Service</th><th>Qty</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredOrders.length ? filteredOrders.map((order) => <tr key={order.id}><td><strong>{order.reservation?.guest_name || "Guest"}</strong><small>#{order.reservation_id}</small></td><td>{order.service?.service_name || "—"}</td><td>{order.quantity}</td><td>{formatCurrency(order.total)}</td><td><span className={`order-status ${order.status?.toLowerCase().replaceAll(" ", "-")}`}>{order.status || "Requested"}</span></td><td className="service-actions"><button type="button" onClick={() => editOrder(order)}>Edit</button><button type="button" className="danger-action" onClick={() => removeOrder(order.id)}>Delete</button></td></tr>) : <tr><td colSpan="6" className="service-empty">No service orders found.</td></tr>}</tbody></table></div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Service;
