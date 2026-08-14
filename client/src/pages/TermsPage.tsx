export function TermsPage() {
  return (
    <div className="page terms-page">
      <h1>Terms &amp; Conditions</h1>
      <p>By using the Bike Rental application, you agree to the following terms:</p>
      <ol>
        <li>You must be at least 18 years old, or have guardian consent, to rent a bike.</li>
        <li>Rental charges are calculated as the base price plus the per-hour rate for the selected duration.</li>
        <li>Bikes must be returned in the same condition as received; damage may incur additional fees.</li>
        <li>A booking reserves the bike exclusively for you; other users will see it marked as occupied.</li>
        <li>Bookings may be cancelled prior to pickup from the Upcoming Rentals page.</li>
        <li>Present your booking QR code to station staff to unlock/collect the bike.</li>
        <li>We reserve the right to suspend accounts that violate these terms or misuse rented bikes.</li>
      </ol>
    </div>
  );
}
