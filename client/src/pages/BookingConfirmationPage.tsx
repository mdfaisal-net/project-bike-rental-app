import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { bookingService } from "../services/bookingService";
import { getApiErrorMessage } from "../services/api";
import { BookingStatus, bikeDisplayName } from "../types";
import type { Booking } from "../types";
import { QrCodeDisplay } from "../components/QrCodeDisplay";
import { BookingLifecycleActions } from "../components/BookingLifecycleActions";

function headingFor(status: BookingStatus): string {
  switch (status) {
    case BookingStatus.ACTIVE:
      return "Rental in progress";
    case BookingStatus.COMPLETED:
      return "Rental complete";
    case BookingStatus.CANCELLED:
      return "Booking cancelled";
    default:
      return "Booking confirmed";
  }
}

function subtitleFor(status: BookingStatus, bikeName: string): string {
  switch (status) {
    case BookingStatus.ACTIVE:
      return `You have picked up ${bikeName}.`;
    case BookingStatus.COMPLETED:
      return `${bikeName} has been returned.`;
    case BookingStatus.CANCELLED:
      return `Your reservation for ${bikeName} was cancelled.`;
    default:
      return `Your bike, ${bikeName}, is reserved.`;
  }
}

export function BookingConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBooking(null);
    setError(null);
    bookingService
      .getById(Number(id))
      .then(setBooking)
      .catch((err: unknown) => {
        setError(getApiErrorMessage(err, "Could not load booking"));
      });
  }, [id]);

  const runAction = async (action: () => Promise<Booking>) => {
    setError(null);
    try {
      const updated = await action();
      setBooking(updated);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err));
    }
  };

  if (error && !booking) {
    return (
      <div className="page booking-confirmation">
        <p className="form-error">{error}</p>
        <Link to="/bookings/upcoming">View Upcoming Bookings</Link>
      </div>
    );
  }

  if (!booking) {
    return <div className="page">Loading booking...</div>;
  }

  return (
    <div className="page booking-confirmation">
      <h1>{headingFor(booking.status)}</h1>
      <p>{subtitleFor(booking.status, bikeDisplayName(booking))}</p>
      {error && <p className="form-error">{error}</p>}
      <QrCodeDisplay qrCodeBase64={booking.qrCodeBase64} bookingId={booking.id} />
      <div className="booking-summary">
        <p>Duration: {booking.hours} hour(s)</p>
        <p>Total price: ${Number(booking.totalPrice).toFixed(2)}</p>
        <p>Status: {booking.status}</p>
      </div>
      <BookingLifecycleActions
        booking={booking}
        onCheckIn={() => void runAction(() => bookingService.checkIn(booking.id))}
        onCheckOut={() => void runAction(() => bookingService.checkOut(booking.id))}
        onCancel={() => void runAction(() => bookingService.cancel(booking.id))}
      />
      <Link to="/bookings/upcoming">View Upcoming Bookings</Link>
    </div>
  );
}
