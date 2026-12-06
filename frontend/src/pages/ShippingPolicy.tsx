import LegalDocument, { LegalContactDetails, LegalLink, LegalList, LegalSection, Term } from '../components/legal/LegalDocument';
import { STORE } from '../config';

/**
 * Crystal Readymade Garments - Shipping Policy (route: /shipping)
 */

const sections: LegalSection[] = [
  {
    id: 'processing',
    title: 'Processing Time',
    body: (
      <p>
        Please allow two (2) to three (3) business days for your order to be prepared and quality-checked before
        dispatch.
      </p>
    ),
  },
  {
    id: 'delivery',
    title: 'Delivery Time',
    clauses: [
      <p>
        <Term>Metro cities:</Term> three (3) to five (5) business days after processing.
      </p>,
      <p>
        <Term>Rest of India:</Term> five (5) to seven (7) business days after processing.
      </p>,
      <p>
        The total estimated time from order to delivery is seven (7) to ten (10) business days. Most orders are delivered
        within three (3) to ten (10) business days.
      </p>,
    ],
  },
  {
    id: 'tracking',
    title: 'Order Tracking',
    body: (
      <>
        <p>
          You will receive a tracking link by email or SMS as soon as your order is dispatched, allowing you to follow
          your package until it is delivered. Your order passes through the following stages:
        </p>
        <LegalList
          ordered
          items={[
            <><Term>Order confirmed</Term> — confirmation sent by email.</>,
            <><Term>In preparation</Term> — two (2) to three (3) business days.</>,
            <><Term>Dispatched</Term> — tracking link sent.</>,
          ]}
        />
      </>
    ),
  },
  {
    id: 'courier-partners',
    title: 'Courier Partners',
    body: (
      <p>
        We ship through established courier partners, including BlueDart, Delhivery and Xpressbees, to ensure safe and
        timely delivery of your orders.
      </p>
    ),
  },
  {
    id: 'notes',
    title: 'Important Notes',
    body: (
      <LegalList
        items={[
          'Delivery times are estimates and may vary due to circumstances beyond our control.',
          'We are not responsible for delays caused by courier partners or customs processing.',
          'Business days exclude weekends and public holidays.',
          <>
            Once an order is handed over to the courier partner, the risk of loss passes to you, as set out in our{' '}
            <LegalLink to="/terms">Terms of Service</LegalLink>.
          </>,
        ]}
      />
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <>
        <p>For any question about the delivery of your order, please contact us:</p>
        <LegalContactDetails />
      </>
    ),
  },
];

export const ShippingPolicy = () => (
  <LegalDocument
    eyebrow="Shipping & Delivery"
    title="Shipping"
    highlight="Policy"
    lastUpdated="6 December 2026"
    intro={
      <p>
        This policy describes how {STORE.name} processes, dispatches and delivers orders placed through our website, to
        addresses across India.
      </p>
    }
    sections={sections}
  />
);

export default ShippingPolicy;
