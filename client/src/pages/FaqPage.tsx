const FAQS = [
  {
    question: "How do I book a bike?",
    answer:
      "Search for a bike, open its details page, choose the number of hours, and click 'Book this bike'. You'll receive a QR code and booking ID instantly.",
  },
  {
    question: "How is the rental price calculated?",
    answer: "Total price = base price + (price per hour × number of hours) you select.",
  },
  {
    question: "What does the 'Occupied' badge mean?",
    answer:
      "It means another user has already booked that bike. Availability refreshes automatically every few seconds.",
  },
  {
    question: "Where do I find my QR code?",
    answer:
      "Right after booking, and any time afterwards from the Upcoming Rentals page by clicking 'View QR'.",
  },
  {
    question: "Can I cancel a booking?",
    answer: "Yes, from the Upcoming Rentals page you can cancel any upcoming or active booking.",
  },
];

export function FaqPage() {
  return (
    <div className="page">
      <h1>Frequently Asked Questions</h1>
      <div className="faq-list">
        {FAQS.map((faq) => (
          <div key={faq.question} className="faq-item">
            <h3>{faq.question}</h3>
            <p>{faq.answer}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
