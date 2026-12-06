import LegalDocument, { LegalContactDetails, LegalLink, LegalList, LegalSection, Term } from '../components/legal/LegalDocument';
import { STORE } from '../config';

/**
 * Crystal Readymade Garments - Refund & Returns Policy (route: /refund)
 */

const sections: LegalSection[] = [
  {
    id: 'overview',
    title: 'Overview',
    body: (
      <p>
        We strive to ensure your complete satisfaction with every purchase. If you are not entirely satisfied with your
        order, you may return it subject to the conditions set out in this policy.
      </p>
    ),
  },
  {
    id: 'eligibility',
    title: 'Return Eligibility',
    clauses: [
      <p>
        <Term>Timeframe.</Term> Returns are accepted within seven (7) days from the date of delivery.
      </p>,
      <p>
        <Term>Condition.</Term> Items must be unworn, unwashed and in their original condition, with all tags and
        packaging intact.
      </p>,
      <p>
        <Term>Proof of purchase.</Term> A valid order number or receipt is required for all returns.
      </p>,
    ],
  },
  {
    id: 'quality',
    title: 'Defective, Damaged or Incorrect Items',
    clauses: [
      <p>
        If you receive a defective, damaged or incorrect item, you must submit an uncut unboxing video of the product
        within forty-eight (48) hours of delivery.
      </p>,
      <p>The video must clearly show the condition of the product and its packaging, and any defect.</p>,
      <p>Failure to provide such a video may result in the return request being declined.</p>,
    ],
  },
  {
    id: 'non-returnable',
    title: 'Non-Returnable Items',
    body: (
      <>
        <p>The following items cannot be returned:</p>
        <LegalList items={['discounted and sale items; and', 'accessories and items marked as “Final Sale”.']} />
      </>
    ),
  },
  {
    id: 'process',
    title: 'Return Process',
    clauses: [
      <p>
        <Term>School uniforms.</Term> Returns and exchanges of school uniforms are accepted only in person at our store,{' '}
        {STORE.address}.
      </p>,
      <p>
        <Term>Contact support.</Term> Contact our customer support at{' '}
        <LegalLink to={`mailto:${STORE.email}`}>{STORE.email}</LegalLink> within seven (7) days of delivery.
      </p>,
      <p>
        <Term>Provide details.</Term> Provide your order details, the reason for the return and, where applicable, the
        unboxing video.
      </p>,
      <p>
        <Term>Approval.</Term> Once your request is approved, our team will send you return instructions.
      </p>,
      <p>
        <Term>Return shipment.</Term> Pack the item securely and ship it to the address provided.
      </p>,
    ],
  },
  {
    id: 'refunds',
    title: 'Refunds',
    clauses: [
      <p>
        <Term>Timeline.</Term> Refunds are credited within five (5) to seven (7) business days after we receive and
        inspect the returned item.
      </p>,
      <p>
        <Term>Payment method.</Term> Refunds are issued to the original payment method.
      </p>,
      <p>
        <Term>Shipping charges.</Term> Shipping charges are non-refundable, except in the case of defective or incorrect
        items.
      </p>,
    ],
  },
  {
    id: 'exchanges',
    title: 'Exchanges',
    clauses: [
      <p>Exchanges are subject to product availability. If the requested item is unavailable, a refund will be issued instead.</p>,
      <p>All approved exchange and replacement requests are completed within seven (7) business days.</p>,
    ],
  },
  {
    id: 'return-shipping',
    title: 'Return Shipping',
    clauses: [
      <p>
        <Term>Standard returns.</Term> The customer bears the cost of return shipping for returns that are not
        quality-related.
      </p>,
      <p>
        <Term>Quality issues.</Term> Return shipping is free for quality-related returns (defective or incorrect items).
      </p>,
    ],
  },
  {
    id: 'right-to-refuse',
    title: 'Right to Refuse',
    body: (
      <p>
        {STORE.name} reserves the right to reject returns that do not meet the conditions above. All decisions on return
        eligibility and refund processing are final and subject to our verification process. This policy forms part of
        our <LegalLink to="/terms">Terms of Service</LegalLink>.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <>
        <p>For any question about returns, refunds or exchanges, please contact us:</p>
        <LegalContactDetails />
      </>
    ),
  },
];

export const RefundPolicy = () => (
  <LegalDocument
    eyebrow="Refunds & Returns"
    title="Refund &"
    highlight="Returns Policy"
    lastUpdated="6 December 2026"
    intro={
      <p>
        This policy sets out the conditions under which orders placed with {STORE.name} may be returned, exchanged or
        refunded. It applies to all orders placed through our website.
      </p>
    }
    sections={sections}
  />
);

export default RefundPolicy;
