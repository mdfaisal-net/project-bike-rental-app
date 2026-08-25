import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bookingService } from "../services/bookingService";
import { getApiErrorMessage } from "../services/api";
import { bikeDisplayName } from "../types";
import type { Booking } from "../types";
import { BookingLifecycleActions } from "../components/BookingLifecycleActions";

export function UpcomingBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    bookingService
      .upcoming()
      .then(setBookings)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const runAction = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      load();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="page">
      <h1>Upcoming Rentals</h1>
      {error && <p className="form-error">{error}</p>}
      {loading ? (
        <p>Loading...</p>
      ) : bookings.length === 0 ? (
        <p>No upcoming bookings.</p>
      ) : (
        <div className="upcoming-list">
          {bookings.map((b) => (
            <div key={b.id} className="upcoming-card">
              <div>
                <h3>{bikeDisplayName(b)}</h3>
                <p>
                  {b.hours} hour(s) &middot; ${Number(b.totalPrice).toFixed(2)} &middot;{" "}
                  {b.status}
                </p>
              </div>
              <BookingLifecycleActions
                booking={b}
                extra={<Link to={`/bookings/${b.id}/confirmation`}>View QR</Link>}
                onCheckIn={() => void runAction(() => bookingService.checkIn(b.id))}
                onCheckOut={() => void runAction(() => bookingService.checkOut(b.id))}
                onCancel={() => void runAction(() => bookingService.cancel(b.id))}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
