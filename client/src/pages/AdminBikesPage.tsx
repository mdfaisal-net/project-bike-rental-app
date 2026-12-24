import { FormEvent, useEffect, useState } from "react";
import { bikeService } from "../services/bikeService";
import type { BikeInput } from "../services/bikeService";
import { bookingService, parseBookingIdInput } from "../services/bookingService";
import { BikeStatus } from "../types";
import type { Bike } from "../types";

const EMPTY_FORM: BikeInput = {
  name: "",
  model: "",
  type: "City",
  imageUrl: "",
  basePrice: 0,
  pricePerHour: 0,
  location: "",
  status: BikeStatus.AVAILABLE,
};

export function AdminBikesPage() {
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [form, setForm] = useState<BikeInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bookingInput, setBookingInput] = useState("");
  const [lifecycleMsg, setLifecycleMsg] = useState<string | null>(null);
  const [lifecycleError, setLifecycleError] = useState<string | null>(null);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);

  const load = () => bikeService.search().then(setBikes);

  const handleLifecycle = async (action: "pickup" | "return") => {
    setLifecycleMsg(null);
    setLifecycleError(null);
    const id = parseBookingIdInput(bookingInput);
    if (!id) {
      setLifecycleError('Enter a valid booking ID or QR JSON payload (e.g. {"bookingId": 1}).');
      return;
    }
    setLifecycleBusy(true);
    try {
      const updated =
        action === "pickup"
          ? await bookingService.pickup(id)
          : await bookingService.returnBike(id);
      setLifecycleMsg(`Booking #${updated.id} is now ${updated.status}.`);
      setBookingInput("");
      if (action === "return") {
        load();
      }
    } catch (err: any) {
      setLifecycleError(err?.response?.data?.message || `Failed to ${action} booking`);
    } finally {
      setLifecycleBusy(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleChange = (field: keyof BikeInput, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: field === "basePrice" || field === "pricePerHour" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingId) {
        await bikeService.update(editingId, form);
      } else {
        await bikeService.create(form);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Save failed");
    }
  };

  const handleEdit = (bike: Bike) => {
    setEditingId(bike.id);
    setForm({
      name: bike.name,
      model: bike.model,
      type: bike.type,
      imageUrl: bike.imageUrl,
      basePrice: Number(bike.basePrice),
      pricePerHour: Number(bike.pricePerHour),
      location: bike.location,
      status: bike.status,
    });
  };

  const handleDelete = async (id: number) => {
    await bikeService.remove(id);
    load();
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  return (
    <div className="page">
      <h1>Admin: Manage Bikes</h1>

      <section className="admin-bike-form">
        <h2>Rental Check-In / Check-Out</h2>
        {lifecycleError && <p className="form-error">{lifecycleError}</p>}
        {lifecycleMsg && <p>{lifecycleMsg}</p>}
        <div className="admin-form-grid">
          <label>
            Booking ID or QR Payload
            <input
              placeholder='12 or {"bookingId": 12}'
              value={bookingInput}
              onChange={(e) => setBookingInput(e.target.value)}
            />
          </label>
        </div>
        <div className="admin-form-actions">
          <button
            type="button"
            disabled={lifecycleBusy}
            onClick={() => handleLifecycle("pickup")}
          >
            Pickup (Check-In)
          </button>
          <button
            type="button"
            disabled={lifecycleBusy}
            onClick={() => handleLifecycle("return")}
          >
            Return (Check-Out)
          </button>
        </div>
      </section>

      <form className="admin-bike-form" onSubmit={handleSubmit}>
        <h2>{editingId ? `Edit Bike #${editingId}` : "Add New Bike"}</h2>
        {error && <p className="form-error">{error}</p>}
        <div className="admin-form-grid">
          <label>
            Name
            <input value={form.name} onChange={(e) => handleChange("name", e.target.value)} required />
          </label>
          <label>
            Model
            <input value={form.model} onChange={(e) => handleChange("model", e.target.value)} required />
          </label>
          <label>
            Type
            <input value={form.type} onChange={(e) => handleChange("type", e.target.value)} required />
          </label>
          <label>
            Location
            <input
              value={form.location}
              onChange={(e) => handleChange("location", e.target.value)}
              required
            />
          </label>
          <label>
            Image URL
            <input value={form.imageUrl} onChange={(e) => handleChange("imageUrl", e.target.value)} />
          </label>
          <label>
            Base Price
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.basePrice}
              onChange={(e) => handleChange("basePrice", e.target.value)}
              required
            />
          </label>
          <label>
            Price / Hour
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.pricePerHour}
              onChange={(e) => handleChange("pricePerHour", e.target.value)}
              required
            />
          </label>
          <label>
            Status
            <select value={form.status} onChange={(e) => handleChange("status", e.target.value)}>
              <option value={BikeStatus.AVAILABLE}>Available</option>
              <option value={BikeStatus.BOOKED}>Booked</option>
              <option value={BikeStatus.MAINTENANCE}>Maintenance</option>
            </select>
          </label>
        </div>
        <div className="admin-form-actions">
          <button type="submit">{editingId ? "Update Bike" : "Add Bike"}</button>
          {editingId && (
            <button type="button" onClick={handleCancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <table className="booking-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th>Location</th>
            <th>Base</th>
            <th>Per Hour</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {bikes.map((bike) => (
            <tr key={bike.id}>
              <td>{bike.name}</td>
              <td>{bike.type}</td>
              <td>{bike.location}</td>
              <td>${Number(bike.basePrice).toFixed(2)}</td>
              <td>${Number(bike.pricePerHour).toFixed(2)}</td>
              <td>{bike.status}</td>
              <td>
                <button onClick={() => handleEdit(bike)}>Edit</button>
                <button onClick={() => handleDelete(bike.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
