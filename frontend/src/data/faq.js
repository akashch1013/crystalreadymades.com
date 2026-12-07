// The FAQ page's questions and answers.
//
// Plain JavaScript (typed by faq.d.ts) so the build's prerender script can read the same text for the
// FAQPage structured data that search engines use. Edit the questions here only.

export const FAQ_CATEGORIES = [
  {
    id: "shipping",
    title: "Shipping & Delivery",
    questions: [
      {
        q: "How long does delivery take in Chhatrapati Sambhajinagar?",
        a: "Orders are usually delivered within 7-10 business days of being placed, including 2-3 days to prepare and quality-check your order. Custom-tailored uniforms may take longer. You can also collect from our Gulmandi store.",
      },
      {
        q: "Do you ship across India?",
        a: "Yes, we ship our readymade collections pan-India via our trusted courier partners.",
      },
    ],
  },
  {
    id: "orders",
    title: "Payments & Orders",
    questions: [
      {
        q: "What payment methods do you accept?",
        a: "We accept all major Credit/Debit cards, UPI, and Net Banking. For in-store purchases at Aurangapura, we also accept cash.",
      },
      {
        q: "Can I modify my order after placing it?",
        a: "Standard readymade orders can be modified within 2 hours. Custom-tailored uniforms cannot be modified once the cutting process begins.",
      },
    ],
  },
  {
    id: "returns",
    title: "Returns & Exchanges",
    questions: [
      {
        q: "What is your return policy for e-commerce orders?",
        a: "Readymade garments can be returned within 7 days of delivery, unused and with tags intact. Refunds go back to your original payment method within 5-7 business days of us receiving the item. See our Refund Policy for details.",
      },
      {
        q: "Are custom uniforms returnable?",
        a: "Custom uniforms are non-returnable as they are made to your specific measurements, but we offer free alterations for 7 days.",
      },
    ],
  },
];
