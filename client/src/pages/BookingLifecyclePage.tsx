import { useState } from "react";
import type { FormEvent } from "react";
import { bookingService } from "../services/bookingService";
import type { QrPayload } from "../services/bookingService";
import type { Booking } from "../types";

type IdentifierMode = "id" | "qr";

export function BookingLifecyclePage() {
  const [mode, setMode] = useState<IdentifierMode>("id");
  const [bookingId, setBookingId] = useState("");
  const [qrPayload, setQrPayload] = useState("");
  const [action, setAction] = useState<"pickup" | "return">("pickup");
  const [result, setResult] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const identifier = (): number | QrPayload => {
    if (mode === "id") {
      const parsed = Number(bookingId);
      if (!Number.isSafeInteger(parsed) || parsed <= 0) {
        throw new Error("Enter a positive booking ID.");
      }
      return parsed;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(qrPayload);
    } catch {
      throw new Error("Enter a valid JSON QR payload.");
    }
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("bookingId" in parsed) ||
      typeof (parsed as QrPayload).bookingId !== "number" ||
      !Number.isSafeInteger((parsed as QrPayload).bookingId) ||
      (parsed as QrPayload).bookingId <= 0
    ) {
      throw new Error('QR payload must contain a positive integer "bookingId".');
    }
    return parsed as QrPayload;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setResult(null);

    let value: number | QrPayload;
    try {
      value = identifier();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Invalid booking identifier.");
      return;
    }

    setSubmitting(true);
    try {
      const booking =
        action === "pickup"
          ? await bookingService.pickup(value)
          : await bookingService.return(value);
      setResult(booking);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Lifecycle action failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page lifecycle-page">
      <h1>Booking Pickup and Return</h1>
      <form className="lifecycle-form" onSubmit={submit}>
        <fieldset>
          <legend>Identifier</legend>
          <label>
            <input
              type="radio"
              checked={mode === "id"}
              onChange={() => setMode("id")}
            />
            Booking ID
          </label>
          <label>
            <input
              type="radio"
              checked={mode === "qr"}
              onChange={() => setMode("qr")}
            />
            QR payload
          </label>
        </fieldset>

        {mode === "id" ? (
          <label>
            Booking ID
            <input
              type="number"
              min="1"
              value={bookingId}
              onChange={(event) => setBookingId(event.target.value)}
            />
          </label>
        ) : (
          <label>
            QR payload JSON
            <textarea
              value={qrPayload}
              onChange={(event) => setQrPayload(event.target.value)}
              placeholder='{"bookingId":123}'
            />
          </label>
        )}

        <fieldset>
          <legend>Action</legend>
          <label>
            <input
              type="radio"
              checked={action === "pickup"}
              onChange={() => setAction("pickup")}
            />
            Pickup
          </label>
          <label>
            <input
              type="radio"
              checked={action === "return"}
              onChange={() => setAction("return")}
            />
            Return
          </label>
        </fieldset>

        <button type="submit" disabled={submitting}>
          {submitting ? "Submitting..." : action === "pickup" ? "Check in" : "Check out"}
        </button>
      </form>

      {error && <p className="form-error">{error}</p>}
      {result && (
        <div className="lifecycle-result">
          <h2>Booking #{result.id}</h2>
          <p>Status: {result.status}</p>
          <p>Bike: {result.bike.name}</p>
          <p>Bike status: {result.bike.status}</p>
        </div>
      )}
    </div>
  );
}
