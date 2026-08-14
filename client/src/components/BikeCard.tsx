import { Link } from "react-router-dom";
import { BikeStatus } from "../types";
import type { Bike } from "../types";
import { OccupiedBadge } from "./OccupiedBadge";

interface BikeCardProps {
  bike: Bike;
  liveStatus?: BikeStatus;
}

export function BikeCard({ bike, liveStatus }: BikeCardProps) {
  const status = liveStatus ?? bike.status;

  return (
    <Link to={`/bikes/${bike.id}`} className="bike-card">
      <div className="bike-card-image">
        {bike.imageUrl && <img src={bike.imageUrl} alt={bike.name} />}
        <div className="bike-card-badge">
          <OccupiedBadge status={status} />
        </div>
      </div>
      <div className="bike-card-body">
        <h3>{bike.name}</h3>
        <p className="bike-card-meta">
          {bike.type} &middot; {bike.location}
        </p>
        <p className="bike-card-price">
          ${Number(bike.basePrice).toFixed(2)} base + ${Number(bike.pricePerHour).toFixed(2)}/hr
        </p>
      </div>
    </Link>
  );
}
