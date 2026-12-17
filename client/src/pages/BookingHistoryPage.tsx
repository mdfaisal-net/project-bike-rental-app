import { useEffect, useState } from "react";
import { bookingService, BOOKING_LIFECYCLE_UPDATED_EVENT } from "../services/bookingService";
import type { Booking } from "../types";

export function BookingHistoryPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = () => {
      setLoading(true);
      bookingService
        .history()
        .then(setBookings)
        .finally(() => setLoading(false));
    };
    load();
    window.addEventListener(BOOKING_LIFECYCLE_UPDATED_EVENT, load);
    return () => window.removeEventListener(BOOKING_LIFECYCLE_UPDATED_EVENT, load);
  }, []);

  return (
    <div className="page">
      <h1>Booking History</h1>
      {loading ? (
        <p>Loading...</p>
      ) : bookings.length === 0 ? (
        <p>No past bookings yet.</p>
      ) : (
        <table className="booking-table">
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Bike</th>
              <th>Hours</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id}>
                <td>#{b.id}</td>
                <td>{b.bike.name}</td>
                <td>{b.hours}</td>
                <td>${Number(b.totalPrice).toFixed(2)}</td>
                <td>{b.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
