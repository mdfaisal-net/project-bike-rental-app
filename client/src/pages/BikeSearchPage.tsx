import { useCallback, useEffect, useState } from "react";
import { bikeService } from "../services/bikeService";
import { usePolling } from "../hooks/usePolling";
import { BikeStatus } from "../types";
import type { Bike } from "../types";
import { BikeCard } from "../components/BikeCard";

export function BikeSearchPage() {
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [loading, setLoading] = useState(true);

  const loadBikes = useCallback(async () => {
    setLoading(true);
    try {
      const results = await bikeService.search({
        q: query || undefined,
        type: type || undefined,
      });
      setBikes(results);
    } finally {
      setLoading(false);
    }
  }, [query, type]);

  useEffect(() => {
    loadBikes();
  }, [loadBikes]);

  // Poll bike statuses every 5s so other users see occupied/available changes live.
  const statuses = usePolling<Record<number, BikeStatus>>(
    () => bikeService.getStatuses(),
    5000
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadBikes();
  };

  return (
    <div className="page">
      <h1>Find a Bike</h1>
      <form className="search-bar" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          placeholder="Search by name, model or type..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All Types</option>
          <option value="Mountain">Mountain</option>
          <option value="City">City</option>
          <option value="Road">Road</option>
          <option value="Hybrid">Hybrid</option>
          <option value="Electric">Electric</option>
        </select>
        <button type="submit">Search</button>
      </form>

      {loading ? (
        <p>Loading bikes...</p>
      ) : bikes.length === 0 ? (
        <p>No bikes found.</p>
      ) : (
        <div className="bike-grid">
          {bikes.map((bike) => (
            <BikeCard key={bike.id} bike={bike} liveStatus={statuses?.[bike.id]} />
          ))}
        </div>
      )}
    </div>
  );
}
