import LegalDocument, { LegalContactDetails, LegalLink, LegalList, LegalSection, Term } from '../components/legal/LegalDocument';
import { STORE } from '../config';

/**
 * Crystal Readymade Garments - Privacy Policy (route: /privacy)
 */

const sections: LegalSection[] = [
  {
    id: 'overview',
    title: 'Overview',
    clauses: [
      <p>
        {STORE.name} operates this store and website, including all related information, content, features, tools,
        products and services (the &ldquo;Services&rdquo;).
      </p>,
      <p>
        This Privacy Policy describes how we collect, use and disclose your personal information when you visit, use or
        make a purchase or other transaction using the Services, or otherwise communicate with us.
      </p>,
      <p>
        If there is a conflict between our <LegalLink to="/terms">Terms of Service</LegalLink> and this Privacy Policy,
        this Privacy Policy prevails with respect to the collection, processing and disclosure of your personal
        information.
      </p>,
    ],
  },
  {
    id: 'information-we-collect',
    title: 'Personal Information We Collect or Process',
    body: (
      <>
        <p>
          &ldquo;Personal information&rdquo; means information that identifies, or can reasonably be linked to, you or
          another person. It does not include information collected anonymously or that has been de-identified. We may
          collect or process the following categories of personal information:
        </p>
        <LegalList
          items={[
            <><Term>Contact details:</Term> name, address, billing address, shipping address, phone number and email address.</>,
            <><Term>Financial information:</Term> credit card, debit card and financial account numbers, payment card information and transaction details.</>,
            <><Term>Account information:</Term> username, password, security questions, preferences and settings.</>,
            <><Term>Transaction information:</Term> items you view, purchase, add to your wishlist or exchange, and past transaction history.</>,
            <><Term>Communications:</Term> information you include when communicating with us, including customer support enquiries.</>,
            <><Term>Device information:</Term> device details, browser type, IP address, network connection and unique identifiers.</>,
            <><Term>Usage information:</Term> how and when you interact with or navigate the Services, including inferences drawn from this information.</>,
          ]}
        />
      </>
    ),
  },
  {
    id: 'sources',
    title: 'Sources of Personal Information',
    body: (
      <>
        <p>We may collect personal information from the following sources:</p>
        <LegalList
          items={[
            <><Term>Directly from you,</Term> when you create an account, visit or use the Services, communicate with us or otherwise provide your personal information.</>,
            <><Term>Automatically through the Services,</Term> from your device when you use our products or services, including through cookies and similar technologies.</>,
            <><Term>From service providers,</Term> when we engage them to enable certain technology and they collect or process personal information on our behalf.</>,
            <><Term>From partners or other third parties,</Term> where such information supports the Services.</>,
          ]}
        />
      </>
    ),
  },
  {
    id: 'use',
    title: 'How We Use Your Personal Information',
    body: (
      <>
        <p>We may use personal information for the following purposes:</p>
        <LegalList
          items={[
            <><Term>Providing, tailoring and improving the Services:</Term> performing our contract with you, processing payments, fulfilling orders, remembering your preferences, sending account notifications, processing purchases, returns and exchanges, creating and maintaining your account, arranging shipping and personalising your shopping experience.</>,
            <><Term>Marketing and advertising:</Term> sending marketing, advertising and promotional communications by email, text message or post, and showing you online advertisements based on items you have previously purchased or viewed.</>,
            <><Term>Security and fraud prevention:</Term> authenticating your account, providing a secure payment experience, detecting and investigating fraudulent activity, protecting public safety and securing the Services.</>,
            <><Term>Communicating with you:</Term> providing customer support and maintaining our business relationship with you.</>,
            <><Term>Legal reasons:</Term> complying with applicable law, responding to valid legal process from law enforcement or government authorities, participating in litigation, and enforcing or investigating potential violations of our terms.</>,
          ]}
        />
      </>
    ),
  },
  {
    id: 'disclosure',
    title: 'How We Disclose Personal Information',
    body: (
      <>
        <p>
          In certain circumstances, we may disclose your personal information to third parties for legitimate purposes,
          subject to this Privacy Policy:
        </p>
        <LegalList
          items={[
            'to vendors and service providers who perform services on our behalf, such as IT management, payment processing, data analytics, customer support, cloud storage, fulfilment and shipping;',
            'to business and marketing partners who provide marketing services and advertise to you, who will use your information in accordance with their own privacy notices;',
            'where you direct, request or consent to the disclosure, for example to ship products to you or through your use of social media widgets;',
            'to our affiliates or within our group of businesses; and',
            'in connection with a business transaction such as a merger or insolvency, to comply with legal obligations, to enforce our terms, and to protect or defend our rights, the Services and our users.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'security',
    title: 'Security and Retention of Your Information',
    clauses: [
      <p>
        No security measures are perfect or impenetrable, and we cannot guarantee absolute security. Information sent to
        us may not be secure while in transit. We recommend that you do not use insecure channels to communicate
        sensitive or confidential information to us.
      </p>,
      <p>
        The period for which we retain your personal information depends on factors such as whether we need it to
        maintain your account, provide the Services, comply with legal obligations, resolve disputes or enforce
        applicable contracts and policies.
      </p>,
    ],
  },
  {
    id: 'rights',
    title: 'Your Rights and Choices',
    body: (
      <>
        <p>
          Depending on where you live, you may have some or all of the rights listed below in relation to your personal
          information. These rights are not absolute, may apply only in certain circumstances and, in certain cases, we
          may decline a request as permitted by law:
        </p>
        <LegalList
          items={[
            <><Term>Right to access:</Term> to request access to personal information we hold about you.</>,
            <><Term>Right to deletion:</Term> to request that we delete personal information we maintain about you.</>,
            <><Term>Right to correction:</Term> to request that we correct inaccurate personal information we maintain about you.</>,
            <><Term>Right of portability:</Term> to receive a copy of your personal information and to request its transfer to a third party, in certain circumstances and subject to exceptions.</>,
            <><Term>Communication preferences:</Term> you may opt out of promotional emails at any time using the unsubscribe option in those emails; we may continue to send non-promotional emails about your account or orders.</>,
          ]}
        />
        <p>
          You may exercise these rights by contacting us using the details below. We will not discriminate against you
          for exercising any of these rights. We may need to verify your identity before processing a request and, in
          accordance with applicable law, you may designate an authorised agent to make requests on your behalf.
        </p>
      </>
    ),
  },
  {
    id: 'children',
    title: "Children's Data",
    clauses: [
      <p>
        The Services are not intended for use by children, and we do not knowingly collect personal information about
        children below the age of majority. If you are the parent or guardian of a child who has provided us with
        personal information, you may contact us to request its deletion.
      </p>,
      <p>
        As of the effective date of this Privacy Policy, we have no actual knowledge that we &ldquo;share&rdquo; or
        &ldquo;sell&rdquo; (as those terms are defined in applicable law) the personal information of individuals under
        sixteen (16) years of age.
      </p>,
    ],
  },
  {
    id: 'changes',
    title: 'Changes to this Privacy Policy',
    body: (
      <p>
        We may update this Privacy Policy from time to time, including to reflect changes to our practices or for other
        operational, legal or regulatory reasons. We will post the revised Privacy Policy on this website, update the
        &ldquo;Last updated&rdquo; date and provide notice as required by applicable law.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'Contact Us and Complaints',
    clauses: [
      <>
        <p>
          For any question about our privacy practices or this Privacy Policy, or to exercise any of your rights, please
          contact us. We will respond to your request within the time required by applicable law.
        </p>
        <LegalContactDetails />
      </>,
      <p>
        If you have a complaint about how we process your personal information, please contact us first. Depending on
        where you live, you may also have the right to lodge a complaint with the relevant data protection authority.
      </p>,
    ],
  },
];

export const PrivacyPolicy = () => (
  <LegalDocument
    eyebrow="Data Protection & Privacy"
    title="Privacy"
    highlight="Policy"
    lastUpdated="6 December 2026"
    intro={
      <p>
        This policy explains how {STORE.name} collects, uses, discloses and protects your personal information when you
        use our website and online store.
      </p>
    }
    sections={sections}
  />
);

export default PrivacyPolicy;
