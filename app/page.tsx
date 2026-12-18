"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { MENU } from "@/lib/menu";

type CartLine = { id: number; quantity: number };
type Booking = {
  id: number; name: string; phone: string; guests: number;
  date: string; time: string; createdAt?: string;
};
type OrderItem = { id: number; name: string; price: number; quantity: number };
type Order = {
  id: number; items: OrderItem[]; total: number; status: string;
  paymentStatus: string; paymentMethod: string; createdAt: string;
};

const statuses = ["Pending", "Preparing", "Ready", "Completed", "Cancelled"];

const styles: Record<string, CSSProperties> = {
  page: { minHeight: "100vh", background: "#fffaf6", color: "#2f241f", fontFamily: "Arial, sans-serif" },
  header: { background: "#38271f", color: "white", padding: "26px 16px", textAlign: "center" },
  section: { maxWidth: 1050, margin: "24px auto", padding: "22px", background: "white", borderRadius: 14, boxShadow: "0 3px 14px rgba(0,0,0,.07)" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 16 },
  card: { border: "1px solid #eee0d8", borderRadius: 12, padding: 16, textAlign: "center", background: "#fffdfb" },
  input: { width: "100%", boxSizing: "border-box", padding: 12, border: "1px solid #d8cbc3", borderRadius: 8, margin: "7px 0 14px", fontSize: 15 },
  button: { border: 0, borderRadius: 8, background: "#c85b45", color: "white", padding: "11px 16px", cursor: "pointer", fontWeight: 600 },
  secondary: { border: "1px solid #c85b45", borderRadius: 8, background: "white", color: "#a34432", padding: "9px 13px", cursor: "pointer" },
  row: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", borderBottom: "1px solid #eee", padding: "12px 0" },
  muted: { color: "#766a64", fontSize: 13 },
  success: { color: "#137b43", fontWeight: 600 },
  error: { color: "#b42318", fontWeight: 600 },
};

export default function Home() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [booking, setBooking] = useState({ name: "", phone: "", guests: "2", date: "", time: "" });
  const [trackingId, setTrackingId] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackingError, setTrackingError] = useState("");

  const cartItems = useMemo(() => cart.map((line) => {
    const food = MENU.find((item) => item.id === line.id)!;
    return { ...food, quantity: line.quantity };
  }), [cart]);

  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [bookingRes, orderRes] = await Promise.all([
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
      ]);
      if (!bookingRes.ok || !orderRes.ok) throw new Error("Backend data load failed. Check PostgreSQL connection.");
      const [bookingData, orderData] = await Promise.all([bookingRes.json(), orderRes.json()]);
      setBookings(bookingData);
      setOrders(orderData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadData(); }, []);

  function addToCart(id: number) {
    setMessage("");
    setCart((old) => {
      const found = old.find((line) => line.id === id);
      return found
        ? old.map((line) => line.id === id ? { ...line, quantity: line.quantity + 1 } : line)
        : [...old, { id, quantity: 1 }];
    });
  }

  function changeQuantity(id: number, amount: number) {
    setCart((old) => old
      .map((line) => line.id === id ? { ...line, quantity: line.quantity + amount } : line)
      .filter((line) => line.quantity > 0));
  }

  async function placeOrder() {
    if (!cart.length) { setError("Add at least one food item to the cart."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cart, paymentMethod }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Order could not be placed.");
      setOrders((old) => [data, ...old]);
      setCart([]);
      setMessage(`Order placed successfully! Your order ID is ${data.id}. Save this ID to track your order.`);
      setTrackingId(String(data.id));
      setTrackedOrder(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Order failed.");
    } finally {
      setBusy(false);
    }
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(booking),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Booking failed.");
      setBookings((old) => [data, ...old]);
      setBooking({ name: "", phone: "", guests: "2", date: "", time: "" });
      setMessage("Table booked successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteBooking(id: number) {
    if (!window.confirm("Delete this booking?")) return;
    try {
      const response = await fetch(`/api/bookings/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Delete failed.");
      setBookings((old) => old.filter((item) => item.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete booking.");
    }
  }

  async function updateStatus(id: number, status: string) {
    try {
      const response = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Status update failed.");
      setOrders((old) => old.map((order) => order.id === id ? { ...order, status: data.status } : order));
      setTrackedOrder((old) => old?.id === id ? { ...old, status: data.status } : old);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update status.");
    }
  }

  async function deleteOrder(id: number) {
    if (!window.confirm("Delete this order?")) return;
    try {
      const response = await fetch(`/api/orders/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Delete failed.");
      setOrders((old) => old.filter((order) => order.id !== id));
      if (trackedOrder?.id === id) setTrackedOrder(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete order.");
    }
  }

  async function trackOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setTrackingError(""); setTrackedOrder(null);
    const id = Number(trackingId);
    if (!Number.isSafeInteger(id) || id <= 0) { setTrackingError("Enter a valid order ID."); return; }
    try {
      const response = await fetch(`/api/orders/${id}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Order not found.");
      setTrackedOrder(data);
    } catch (e) {
      setTrackingError(e instanceof Error ? e.message : "Could not track order.");
    }
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <h1 style={{ margin: 0, fontSize: 32 }}>🍽️ DineDesk</h1>
        <p style={{ marginBottom: 0 }}>Good Food, Great Moments.</p>
        <p style={styles.muted}>Digital Restaurant Ordering & Table Management</p>
      </header>

      <section style={styles.section}>
        <h2>🍴 Digital Food Menu</h2>
        <div style={styles.grid}>
          {MENU.map((food) => (
            <article key={food.id} style={styles.card}>
              <div style={{ fontSize: 42 }}>{food.emoji}</div>
              <h3>{food.name}</h3>
              <p>₹{food.price}</p>
              <button style={styles.button} onClick={() => addToCart(food.id)}>Add to Cart</button>
            </article>
          ))}
        </div>
      </section>

      <section style={styles.section}>
        <h2>🛒 Shopping Cart</h2>
        {!cartItems.length ? <p>Your cart is empty.</p> : cartItems.map((item) => (
          <div key={item.id} style={styles.row}>
            <div><strong>{item.emoji} {item.name}</strong><div style={styles.muted}>₹{item.price} × {item.quantity}</div></div>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <button style={styles.secondary} onClick={() => changeQuantity(item.id, -1)} aria-label="Decrease quantity">−</button>
              <strong>{item.quantity}</strong>
              <button style={styles.secondary} onClick={() => changeQuantity(item.id, 1)} aria-label="Increase quantity">+</button>
            </div>
            <strong>₹{item.price * item.quantity}</strong>
          </div>
        ))}
        <h3 style={{ textAlign: "right" }}>Total: ₹{total}</h3>
        <label htmlFor="payment"><strong>Payment Method</strong></label>
        <select id="payment" style={styles.input} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
          <option>UPI</option><option>Credit Card</option><option>Debit Card</option><option>Cash on Delivery</option>
        </select>
        <button style={{ ...styles.button, width: "100%", opacity: busy || !cart.length ? .6 : 1 }} disabled={busy || !cart.length} onClick={placeOrder}>
          {busy ? "Please wait..." : `Place Demo Order – ₹${total}`}
        </button>
        <p style={styles.muted}>Demo checkout only. No real UPI/card payment is processed or charged.</p>
      </section>

      <section style={styles.section}>
        <h2>📅 Table Reservation</h2>
        <form onSubmit={submitBooking} style={{ maxWidth: 520 }}>
          <label htmlFor="customerName">Customer Name</label>
          <input id="customerName" style={styles.input} value={booking.name} maxLength={100} required onChange={(e) => setBooking({ ...booking, name: e.target.value })} />
          <label htmlFor="phone">Phone Number</label>
          <input id="phone" style={styles.input} type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} placeholder="10-digit mobile number" value={booking.phone} required onChange={(e) => setBooking({ ...booking, phone: e.target.value })} />
          <label htmlFor="guests">Number of Guests</label>
          <select id="guests" style={styles.input} value={booking.guests} onChange={(e) => setBooking({ ...booking, guests: e.target.value })}>
            {[1,2,3,4,5,6,7,8,9,10,12,15,20].map((n) => <option key={n} value={n}>{n} Guest{n > 1 ? "s" : ""}</option>)}
          </select>
          <label htmlFor="date">Reservation Date</label>
          <input id="date" style={styles.input} type="date" value={booking.date} required onChange={(e) => setBooking({ ...booking, date: e.target.value })} />
          <label htmlFor="time">Reservation Time</label>
          <input id="time" style={styles.input} type="time" value={booking.time} required onChange={(e) => setBooking({ ...booking, time: e.target.value })} />
          <button style={styles.button} disabled={busy}>{busy ? "Please wait..." : "Book Table"}</button>
        </form>
      </section>

      <section style={styles.section}>
        <h2>📋 Booking History</h2>
        {loading ? <p>Loading bookings...</p> : bookings.length === 0 ? <p>No bookings yet.</p> : bookings.map((item) => (
          <div key={item.id} style={styles.row}>
            <div>
              <strong>{item.name}</strong>
              <div style={styles.muted}>Phone: {item.phone} · Guests: {item.guests} · Date: {item.date} · Time: {item.time}</div>
              <div style={styles.muted}>Booking ID: {item.id}</div>
            </div>
            <button style={styles.secondary} onClick={() => deleteBooking(item.id)}>Delete Booking</button>
          </div>
        ))}
      </section>

      <section style={styles.section}>
        <h2>🔎 Customer Order Tracking</h2>
        <form onSubmit={trackOrder} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input style={{ ...styles.input, flex: "1 1 180px" }} type="number" min="1" placeholder="Enter your Order ID" value={trackingId} onChange={(e) => setTrackingId(e.target.value)} required />
          <button style={styles.button}>Track Order</button>
        </form>
        {trackingError && <p style={styles.error}>{trackingError}</p>}
        {trackedOrder && (
          <div style={{ background: "#fff7ef", borderRadius: 10, padding: 16 }}>
            <strong>Order #{trackedOrder.id}</strong>
            <p>Status: <strong>{trackedOrder.status}</strong></p>
            <p>Total: ₹{trackedOrder.total}</p>
            <p>Payment: {trackedOrder.paymentStatus} ({trackedOrder.paymentMethod})</p>
            {trackedOrder.items.map((item) => <p key={item.id}>{item.name} × {item.quantity}</p>)}
          </div>
        )}
      </section>

      <section style={styles.section}>
        <h2>👨‍🍳 Kitchen Dashboard</h2>
        <div style={styles.grid}>
          {statuses.slice(0, 4).map((status) => (
            <div key={status} style={styles.card}>
              <h3>{orders.filter((order) => order.status === status).length}</h3>
              <p>{status} Orders</p>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
          <h3>Incoming Orders ({orders.length})</h3>
          <button style={styles.secondary} onClick={() => void loadData()}>Refresh Orders</button>
        </div>
        {loading ? <p>Loading orders...</p> : orders.length === 0 ? <p>No orders yet.</p> : orders.map((order) => (
          <article key={order.id} style={{ border: "1px solid #eaded7", borderRadius: 10, padding: 16, margin: "12px 0" }}>
            <div style={styles.row}>
              <strong>Order #{order.id}</strong>
              <strong>{order.status}</strong>
            </div>
            {order.items.map((item) => <p key={item.id}>{item.name} × {item.quantity} — ₹{item.price * item.quantity}</p>)}
            <p><strong>Total: ₹{order.total}</strong></p>
            <p style={styles.muted}>Payment: {order.paymentStatus} · Method: {order.paymentMethod}</p>
            <label htmlFor={`status-${order.id}`}>Update Status</label>
            <select id={`status-${order.id}`} style={styles.input} value={order.status} onChange={(e) => updateStatus(order.id, e.target.value)}>
              {statuses.map((status) => <option key={status}>{status}</option>)}
            </select>
            <button style={styles.secondary} onClick={() => deleteOrder(order.id)}>Delete Order</button>
          </article>
        ))}
      </section>

      {(message || error) && (
        <section style={styles.section} aria-live="polite">
          {message && <p style={styles.success}>{message}</p>}
          {error && <p style={styles.error}>{error}</p>}
        </section>
      )}

      <footer style={{ ...styles.header, marginTop: 35 }}>
        <h3>🍽️ DineDesk</h3>
        <p>Good Food, Great Moments.</p>
        <p style={styles.muted}>© 2026 DineDesk</p>
      </footer>
    </main>
  );
}
