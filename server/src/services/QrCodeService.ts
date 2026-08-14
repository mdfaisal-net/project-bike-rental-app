import QRCode from "qrcode";

/** Wraps QR code generation so it can be swapped/mocked independently of booking logic. */
export class QrCodeService {
  async generateForBooking(bookingId: number): Promise<string> {
    const payload = JSON.stringify({ bookingId });
    return QRCode.toDataURL(payload, { margin: 1, width: 240 });
  }
}
