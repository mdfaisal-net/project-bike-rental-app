import { useState, type FormEvent } from "react";
import { bookingService } from "../services/bookingService";
import { getApiErrorMessage } from "../services/api";
import { bikeDisplayName } from "../types";
import type { Booking } from "../types";

export function AdminStationPage() {
  const [bookingId, setBookingId] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const parsedId = Number(bookingId);

  const run = async (action: (id: number) => Promise<Booking>) => {
    setError(null);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      setError("Enter a positive booking id");
      return;
    }
    setBusy(true);
    try {
      const result = await action(parsedId);
      setBooking(result);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err));
      setBooking(null);
    } finally {
      setBusy(false);
    }
  };

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    void run((id) => bookingService.getById(id));
  };

  return (
    <div className="page">
      <h1>Admin: Station</h1>
      <form className="admin-bike-form" onSubmit={handleLookup}>
        <p>Paste a booking id to look up, check in, or check out.</p>
        {error && <p className="form-error">{error}</p>}
        <label>
          Booking ID
          <input
            type="number"
            min={1}
            step={1}
            value={bookingId}
            onChange={(e) => setBookingId(e.target.value)}
            required
          />
        </label>
        <div className="admin-form-actions">
          <button type="submit" disabled={busy}>
            Look up
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void run((id) => bookingService.checkIn(id))}
          >
            Check in
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void run((id) => bookingService.checkOut(id))}
          >
            Check out
          </button>
        </div>
      </form>

      {booking && (
        <div className="booking-summary" style={{ marginTop: 16 }}>
          <p>
            <strong>#{booking.id}</strong> · {bikeDisplayName(booking)} · {booking.status}
          </p>
          <p>
            Rider userId {booking.userId} · {booking.hours} hour(s) · $
            {Number(booking.totalPrice).toFixed(2)}
          </p>
        </div>
      )}
    </div>
  );
}
