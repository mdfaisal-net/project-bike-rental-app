import { BikeStatus } from "../types";

interface OccupiedBadgeProps {
  status: BikeStatus;
}

const LABELS: Record<BikeStatus, string> = {
  [BikeStatus.AVAILABLE]: "Available",
  [BikeStatus.BOOKED]: "Occupied",
  [BikeStatus.MAINTENANCE]: "Under Maintenance",
};

export function OccupiedBadge({ status }: OccupiedBadgeProps) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{LABELS[status]}</span>;
}
