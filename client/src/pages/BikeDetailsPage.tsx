import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { bikeService } from "../services/bikeService";
import { bookingService } from "../services/bookingService";
import { usePolling } from "../hooks/usePolling";
import { BikeStatus } from "../types";
import type { Bike } from "../types";
import { OccupiedBadge } from "../components/OccupiedBadge";
import { useAuth } from "../context/AuthContext";

export function BikeDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const bikeId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [bike, setBike] = useState<Bike | null>(null);
  const [hours, setHours] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    bikeService.getById(bikeId).then(setBike);
  }, [bikeId]);

  // Poll for live status so this page reflects if someone else books it first.
  const statuses = usePolling<Record<number, BikeStatus>>(
    () => bikeService.getStatuses(),
    5000
  );
  const liveStatus = statuses?.[bikeId] ?? bike?.status;

  const handleBook = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setError(null);
    setBooking(true);
    try {
      const created = await bookingService.create(bikeId, hours);
      navigate(`/bookings/${created.id}/confirmation`);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Booking failed");
    } finally {
      setBooking(false);
    }
  };

  if (!bike) {
    return <div className="page">Loading bike...</div>;
  }

  const totalPrice = Number(bike.basePrice) + Number(bike.pricePerHour) * hours;
  const isAvailable = liveStatus === BikeStatus.AVAILABLE;

  return (
    <div className="page bike-details">
      <div className="bike-details-image">
        {bike.imageUrl && <img src={bike.imageUrl} alt={bike.name} />}
      </div>
      <div className="bike-details-info">
        <h1>{bike.name}</h1>
        {liveStatus && <OccupiedBadge status={liveStatus} />}
        <p className="bike-card-meta">
          {bike.model} &middot; {bike.type} &middot; {bike.location}
        </p>

        <div className="price-breakdown">
          <p>Base price: ${Number(bike.basePrice).toFixed(2)}</p>
          <p>Per hour: ${Number(bike.pricePerHour).toFixed(2)}</p>
          <label>
            Hours:
            <input
              type="number"
              min={1}
              max={24}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
            />
          </label>
          <p className="total-price">Total: ${totalPrice.toFixed(2)}</p>
        </div>

        {error && <p className="form-error">{error}</p>}

        <button onClick={handleBook} disabled={!isAvailable || booking}>
          {isAvailable ? (booking ? "Booking..." : "Book this bike") : "Not available"}
        </button>
      </div>
    </div>
  );
}
