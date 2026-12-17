import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bookingService, BOOKING_LIFECYCLE_UPDATED_EVENT } from "../services/bookingService";
import type { Booking } from "../types";

export function UpcomingBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    bookingService
      .upcoming()
      .then(setBookings)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    window.addEventListener(BOOKING_LIFECYCLE_UPDATED_EVENT, load);
    return () => window.removeEventListener(BOOKING_LIFECYCLE_UPDATED_EVENT, load);
  }, []);

  const handleCancel = async (id: number) => {
    await bookingService.cancel(id);
    load();
  };

  return (
    <div className="page">
      <h1>Upcoming Rentals</h1>
      {loading ? (
        <p>Loading...</p>
      ) : bookings.length === 0 ? (
        <p>No upcoming bookings.</p>
      ) : (
        <div className="upcoming-list">
          {bookings.map((b) => (
            <div key={b.id} className="upcoming-card">
              <div>
                <h3>{b.bike.name}</h3>
                <p>
                  {b.hours} hour(s) &middot; ${Number(b.totalPrice).toFixed(2)} &middot; {b.status}
                </p>
              </div>
              <div className="upcoming-actions">
                <Link to={`/bookings/${b.id}/confirmation`}>View QR</Link>
                <button onClick={() => handleCancel(b.id)}>Cancel</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
