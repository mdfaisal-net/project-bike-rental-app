import type { ReactNode } from "react";
import { BookingStatus } from "../types";
import type { Booking } from "../types";

interface BookingLifecycleActionsProps {
  booking: Booking;
  extra?: ReactNode;
  onCheckIn: () => void;
  onCheckOut: () => void;
  onCancel: () => void;
}

export function BookingLifecycleActions({
  booking,
  extra,
  onCheckIn,
  onCheckOut,
  onCancel,
}: BookingLifecycleActionsProps) {
  const canCancel =
    booking.status === BookingStatus.UPCOMING || booking.status === BookingStatus.ACTIVE;

  return (
    <div className="upcoming-actions">
      {extra}
      {booking.status === BookingStatus.UPCOMING && (
        <button type="button" onClick={onCheckIn}>
          Check in
        </button>
      )}
      {booking.status === BookingStatus.ACTIVE && (
        <button type="button" onClick={onCheckOut}>
          Check out
        </button>
      )}
      {canCancel && (
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </div>
  );
}
