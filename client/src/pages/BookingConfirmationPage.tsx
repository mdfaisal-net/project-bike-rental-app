import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { bookingService, BOOKING_LIFECYCLE_UPDATED_EVENT } from "../services/bookingService";
import type { Booking } from "../types";
import { QrCodeDisplay } from "../components/QrCodeDisplay";

export function BookingConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);

  useEffect(() => {
    const load = () => bookingService.getById(Number(id)).then(setBooking);
    load();
    window.addEventListener(BOOKING_LIFECYCLE_UPDATED_EVENT, load);
    return () => window.removeEventListener(BOOKING_LIFECYCLE_UPDATED_EVENT, load);
  }, [id]);

  if (!booking) {
    return <div className="page">Loading booking...</div>;
  }

  return (
    <div className="page booking-confirmation">
      <h1>Booking Confirmed 🎉</h1>
      <p>Your bike, {booking.bike.name}, is reserved.</p>
      <QrCodeDisplay qrCodeBase64={booking.qrCodeBase64} bookingId={booking.id} />
      <div className="booking-summary">
        <p>Duration: {booking.hours} hour(s)</p>
        <p>Total price: ${Number(booking.totalPrice).toFixed(2)}</p>
        <p>Status: {booking.status}</p>
      </div>
      <Link to="/bookings/upcoming">View Upcoming Bookings</Link>
    </div>
  );
}
