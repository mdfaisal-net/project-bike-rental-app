export function parseBookingIdInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const id = Number(trimmed);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  try {
    const parsed = JSON.parse(trimmed) as { bookingId?: unknown };
    const id = Number(parsed?.bookingId);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}
