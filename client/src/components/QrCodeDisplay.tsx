interface QrCodeDisplayProps {
  qrCodeBase64: string | null;
  bookingId: number;
}

export function QrCodeDisplay({ qrCodeBase64, bookingId }: QrCodeDisplayProps) {
  if (!qrCodeBase64) {
    return <p>QR code unavailable.</p>;
  }

  return (
    <div className="qr-code-display">
      <img src={qrCodeBase64} alt={`QR code for booking ${bookingId}`} />
      <p className="qr-code-caption">Booking ID: #{bookingId}</p>
    </div>
  );
}
