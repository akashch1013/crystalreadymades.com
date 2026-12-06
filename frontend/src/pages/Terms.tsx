import LegalDocument, { LegalContactDetails, LegalLink, LegalList, LegalSection } from '../components/legal/LegalDocument';
import { STORE } from '../config';

/**
 * Crystal Readymade Garments - Terms of Service (route: /terms)
 */

const sections: LegalSection[] = [
  {
    id: 'acceptance',
    title: 'Acceptance of Terms',
    clauses: [
      <p>
        These Terms, together with our <LegalLink to="/privacy">Privacy Policy</LegalLink>,{' '}
        <LegalLink to="/refund">Refund Policy</LegalLink> and <LegalLink to="/shipping">Shipping Policy</LegalLink>{' '}
        (together, the &ldquo;Policies&rdquo;), which are incorporated into these Terms by reference, constitute a legally
        binding agreement between you and {STORE.name}.
      </p>,
      <p>
        By visiting, browsing or using the Services, creating an account or placing an order, you agree to be bound by these
        Terms and the Policies. If you do not agree, you must not access or use the Services.
      </p>,
      <p>
        These Terms are an electronic record within the meaning of the Information Technology Act, 2000 and the rules made
        under it, and do not require any physical or digital signature.
      </p>,
      <p>
        Please read these Terms carefully. They contain important information about your legal rights, including
        disclaimers of warranties and limitations of liability.
      </p>,
    ],
  },
  {
    id: 'account',
    title: 'Eligibility and Account',
    clauses: [
      <p>
        By agreeing to these Terms, you represent that you are at least eighteen (18) years of age and competent to enter
        into a contract under the Indian Contract Act, 1872. A person below that age may use the Services only under the
        supervision of a parent or legal guardian who agrees to these Terms, and you consent to any minor dependants using
        the Services on devices that you own, purchase or manage.
      </p>,
      <p>
        To use the Services, including browsing the online store or purchasing any product, you may be asked to provide
        information such as your name, email address, phone number, billing, payment and shipping details. You represent
        and warrant that all information you provide is correct, current and complete, and that you have the right to
        provide it.
      </p>,
      <p>
        You are solely responsible for maintaining the confidentiality of your account credentials and for all activity
        under your account. You may not transfer, sell, assign or license your account to any other person.
      </p>,
    ],
  },
  {
    id: 'products',
    title: 'Products and Descriptions',
    clauses: [
      <p>
        We make every reasonable effort to represent our products accurately. However, colours and appearance may differ
        from how they are displayed on your screen, depending on your device and its settings.
      </p>,
      <p>
        We do not warrant that the appearance or quality of any product purchased by you will meet your expectations or
        will be identical to its depiction in the online store.
      </p>,
      <p>
        Product descriptions are subject to change at any time without notice, at our sole discretion. We reserve the
        right to discontinue any product at any time and to limit the quantities of any product offered to any person,
        geographic region or jurisdiction, on a case-by-case basis.
      </p>,
    ],
  },
  {
    id: 'orders',
    title: 'Orders and Acceptance',
    clauses: [
      <p>
        When you place an order, you make an offer to purchase. We may accept or decline your order for any reason at our
        discretion. An order is accepted only when we confirm its acceptance, and we must receive and process your payment
        before an order is accepted.
      </p>,
      <p>
        Please review your order carefully before submitting it, as we may be unable to accommodate cancellation requests
        after an order has been accepted. If we do not accept, modify or cancel an order, we will attempt to notify you
        using the email address, billing address and/or phone number provided at the time of the order.
      </p>,
      <p>
        You represent and warrant that your purchases are for your own personal or household use and not for commercial
        resale or export.
      </p>,
    ],
  },
  {
    id: 'pricing',
    title: 'Prices, Payment and Billing',
    clauses: [
      <p>
        All prices are in Indian Rupees (INR). Prices, discounts and promotions are subject to change without notice. The
        price charged for a product will be the price in effect at the time the order is placed, as set out in your order
        confirmation. Unless expressly stated otherwise, posted prices do not include taxes, shipping, handling or other
        applicable charges.
      </p>,
      <p>
        Prices in our online store may differ from prices offered in our physical store at Gulmandi or by third parties.
        Promotions may be governed by separate terms; where those terms conflict with these Terms, the promotion terms
        prevail.
      </p>,
      <p>
        Online payments are processed by third-party payment gateways. You agree to provide current, complete and accurate
        purchase, payment and account information, and to promptly update it so that we can complete your transactions
        and contact you as needed.
      </p>,
      <p>
        You represent and warrant that (i) the payment information you provide (including card, UPI or net banking
        details) is true, correct and complete; (ii) you are duly authorised to use that payment instrument; (iii) charges
        incurred by you will be honoured by your bank or payment provider; and (iv) you will pay all charges incurred by
        you at the posted prices, including shipping and handling charges and all applicable taxes.
      </p>,
    ],
  },
  {
    id: 'shipping',
    title: 'Shipping and Delivery',
    body: (
      <p>
        Delivery is governed by our <LegalLink to="/shipping">Shipping Policy</LegalLink>. All delivery times are estimates
        and are not guaranteed. We are not liable for delays caused by courier partners or by events beyond our reasonable
        control. Title to and risk of loss of the products pass to you upon their handover to the courier partner.
      </p>
    ),
  },
  {
    id: 'returns',
    title: 'Returns, Refunds and Exchanges',
    body: (
      <p>
        Purchases may be returned or exchanged solely in accordance with our{' '}
        <LegalLink to="/refund">Refund Policy</LegalLink>. Returns and exchanges of school uniforms are handled at our
        store only.
      </p>
    ),
  },
  {
    id: 'intellectual-property',
    title: 'Intellectual Property',
    clauses: [
      <p>
        The Services and all content on them, including trademarks, brand names, text, images, graphics, product reviews,
        video and audio, and the design, selection and arrangement thereof, are owned by {STORE.name} or its licensors and
        are protected under the Copyright Act, 1957, the Trade Marks Act, 1999 and other applicable intellectual property
        laws.
      </p>,
      <p>
        These Terms permit you to use the Services for personal, non-commercial purposes only. You must not reproduce,
        distribute, modify, create derivative works of, publicly display or perform, republish, download, store or
        transmit any material on the Services without our prior written consent. Nothing in these Terms grants you any
        licence or other right in any intellectual property of {STORE.name} or any third party. All rights not expressly
        granted are reserved.
      </p>,
      <p>
        Our names, logos, product and service names, designs and slogans may not be used without our prior written
        permission. All other names, logos and marks on the Services belong to their respective owners.
      </p>,
    ],
  },
  {
    id: 'optional-tools',
    title: 'Optional Tools and New Features',
    clauses: [
      <p>
        We may provide access to third-party tools which we neither monitor nor control. Such tools are provided
        &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without any warranty, representation, condition or
        endorsement, and we shall have no liability arising from your use of them. Any such use is entirely at your own
        risk, and you should familiarise yourself with the terms on which the relevant provider offers them.
      </p>,
      <p>
        Any new features or tools added to the Services in future shall also be subject to these Terms.
      </p>,
    ],
  },
  {
    id: 'third-party-links',
    title: 'Third-Party Links',
    body: (
      <p>
        The Services may contain links to, or materials provided by, third-party websites. We are not responsible for
        examining or evaluating the content or accuracy of such websites or materials, and you access them at your own
        risk. We are not liable for any harm or damage arising from your use of third-party websites or from any
        transaction with a third party. Complaints, claims or questions regarding third-party products or services should
        be directed to the third party concerned.
      </p>
    ),
  },
  {
    id: 'service-providers',
    title: 'Relationship with Service Providers',
    body: (
      <p>
        The Services are supported by various service providers (including hosting, payment and courier partners). Any
        sale or purchase you make through the Services is made directly with {STORE.name}. You acknowledge that such
        service providers are not responsible for any aspect of a sale between you and us, and you release them and their
        affiliates from all claims, damages and liabilities arising from or related to your purchases from us.
      </p>
    ),
  },
  {
    id: 'privacy',
    title: 'Privacy',
    body: (
      <p>
        All personal information collected through the Services is handled in accordance with our{' '}
        <LegalLink to="/privacy">Privacy Policy</LegalLink>. By using the Services, you acknowledge that you have read and
        agree to the Privacy Policy. Your information may be shared with service providers, including those located
        outside your state or country, solely to provide the Services to you.
      </p>
    ),
  },
  {
    id: 'feedback',
    title: 'Feedback and Reviews',
    clauses: [
      <p>
        If you submit any ideas, suggestions, feedback, reviews or other content (&ldquo;Feedback&rdquo;), you grant us a
        perpetual, worldwide, royalty-free, sub-licensable licence to use, reproduce, modify, publish, distribute and
        display such Feedback in any medium and for any purpose, including commercial purposes.
      </p>,
      <p>
        You represent and warrant that (i) you own or have all necessary rights to the Feedback; (ii) you have disclosed
        any compensation or incentive received in connection with it; and (iii) it complies with these Terms. We are under
        no obligation to keep Feedback confidential, to pay compensation for it, or to respond to it.
      </p>,
      <p>
        We may, but are not obliged to, monitor, edit or remove any Feedback that we determine, in our sole discretion, to
        be unlawful, offensive, defamatory, obscene or otherwise objectionable, or that infringes any person&rsquo;s
        rights or these Terms.
      </p>,
    ],
  },
  {
    id: 'errors',
    title: 'Errors, Inaccuracies and Omissions',
    body: (
      <p>
        Information on the Services may occasionally contain typographical errors, inaccuracies or omissions relating to
        product descriptions, pricing, promotions, offers, shipping charges, transit times or availability. We reserve the
        right to correct any such error, to change or update information, and to cancel orders if any information is
        inaccurate, at any time and without prior notice, including after an order has been submitted.
      </p>
    ),
  },
  {
    id: 'prohibited-uses',
    title: 'Prohibited Uses',
    clauses: [
      <>
        <p>You may use the Services for lawful purposes only. You must not use the Services, directly or indirectly:</p>
        <LegalList
          ordered
          items={[
            'for any unlawful or malicious purpose;',
            'to violate any applicable law, regulation or local ordinance;',
            'to infringe our intellectual property rights or those of any other person;',
            'to harass, abuse, insult, defame, intimidate or harm any of our employees or any other person;',
            'to transmit false or misleading information;',
            'to send or use any material that does not comply with these Terms;',
            'to transmit unsolicited advertising or promotional material, including spam or chain letters;',
            'to impersonate any person or entity; or',
            'to engage in any conduct that restricts or inhibits any person’s use of the Services, or that may harm us or other users or expose them to liability.',
          ]}
        />
      </>,
      <>
        <p>You further agree not to:</p>
        <LegalList
          ordered
          items={[
            'upload or transmit viruses or any other malicious code;',
            'reproduce, duplicate, copy, sell, resell or exploit any part of the Services;',
            'collect or track the personal information of others;',
            'spam, phish, pharm, pretext, spider, crawl or scrape; or',
            'interfere with or circumvent the security features of the Services.',
          ]}
        />
      </>,
      <p>
        We may suspend, disable or terminate your account at any time, without notice, if we determine that you have
        breached these Terms.
      </p>,
    ],
  },
  {
    id: 'termination',
    title: 'Termination',
    clauses: [
      <p>
        We may terminate these Terms or your access to the Services, in whole or in part, at our sole discretion at any
        time and without notice. You remain liable for all amounts due up to and including the date of termination.
      </p>,
      <p>
        The provisions on Intellectual Property, Feedback, Termination, Disclaimer of Warranties, Limitation of Liability,
        Indemnification, Severability, Waiver and Entire Agreement, Assignment, Governing Law and Privacy, and any other
        provisions which by their nature should survive, shall survive termination.
      </p>,
    ],
  },
  {
    id: 'disclaimer',
    title: 'Disclaimer of Warranties',
    clauses: [
      <p>
        Information presented on or through the Services is made available for general information purposes only. We do
        not warrant its accuracy, completeness or usefulness, and any reliance you place on it is strictly at your own
        risk.
      </p>,
      <p>
        Except as expressly stated by {STORE.name}, the Services and all products offered through them are provided
        &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without any representation, warranty or condition of any kind,
        express or implied, including implied warranties of merchantability, merchantable quality, fitness for a
        particular purpose, durability, title and non-infringement. We do not warrant that your use of the Services will
        be uninterrupted, timely, secure or error-free.
      </p>,
    ],
  },
  {
    id: 'limitation-of-liability',
    title: 'Limitation of Liability',
    clauses: [
      <p>
        To the fullest extent permitted by law, in no event shall {STORE.name}, its partners, employees, affiliates,
        agents, contractors, service providers or licensors be liable for any injury, loss, claim, or any direct,
        indirect, incidental, punitive, special or consequential damages of any kind, including loss of profits, revenue,
        savings or data, or replacement costs, whether in contract, tort (including negligence), strict liability or
        otherwise, arising from your use of the Services or of any product procured through them, even if advised of
        their possibility.
      </p>,
      <p>
        Nothing in these Terms excludes or limits any liability, or any right you may have as a consumer, that cannot be
        excluded or limited under applicable law, including the Consumer Protection Act, 2019.
      </p>,
    ],
  },
  {
    id: 'indemnification',
    title: 'Indemnification',
    clauses: [
      <p>
        You agree to indemnify, defend and hold harmless {STORE.name} and its affiliates, partners, employees, agents,
        contractors, licensors and service providers from any losses, damages, liabilities or claims, including reasonable
        legal fees, payable to any third party arising out of (i) your breach of these Terms or the Policies; (ii) your
        violation of any law or the rights of a third party; or (iii) your access to and use of the Services.
      </p>,
      <p>
        We will notify you of any claim for which we seek indemnification. We may control the defence and settlement of
        such a claim at your expense, but will not settle any claim requiring non-monetary obligations from you without
        your consent, which shall not be unreasonably withheld. You will cooperate in the defence of such claims.
      </p>,
    ],
  },
  {
    id: 'severability',
    title: 'Severability',
    body: (
      <p>
        If any provision of these Terms is held to be unlawful, void or unenforceable, that provision shall be enforced to
        the fullest extent permitted by law and the unenforceable portion shall be deemed severed, without affecting the
        validity and enforceability of the remaining provisions.
      </p>
    ),
  },
  {
    id: 'entire-agreement',
    title: 'Waiver and Entire Agreement',
    clauses: [
      <p>Our failure to exercise or enforce any right or provision of these Terms shall not constitute a waiver of it.</p>,
      <p>
        These Terms and the Policies constitute the entire agreement between you and us regarding the Services and
        supersede all prior or contemporaneous agreements, communications and proposals, whether oral or written,
        including any prior version of these Terms.
      </p>,
      <p>Any ambiguity in the interpretation of these Terms shall not be construed against the drafting party.</p>,
    ],
  },
  {
    id: 'assignment',
    title: 'Assignment',
    body: (
      <p>
        You may not assign, transfer or delegate these Terms or any of your rights or obligations under them without our
        prior written consent; any attempt to do so shall be void. We may assign, transfer or delegate these Terms and our
        rights and obligations without notice or consent.
      </p>
    ),
  },
  {
    id: 'governing-law',
    title: 'Governing Law and Jurisdiction',
    body: (
      <p>
        These Terms and any separate agreement under which we provide the Services shall be governed by and construed in
        accordance with the laws of India. Subject to applicable law, the courts at Chhatrapati Sambhajinagar,
        Maharashtra shall have exclusive jurisdiction over any dispute arising out of or in connection with these Terms
        or the Services.
      </p>
    ),
  },
  {
    id: 'grievances',
    title: 'Grievance Redressal',
    body: (
      <p>
        Complaints or grievances regarding the Services or any order may be addressed to us at{' '}
        <LegalLink to={`mailto:${STORE.email}`}>{STORE.email}</LegalLink> or on {STORE.phoneDisplay}. We will acknowledge
        a complaint within forty-eight (48) hours of receipt and endeavour to resolve it within one (1) month, in
        accordance with the Consumer Protection (E-Commerce) Rules, 2020.
      </p>
    ),
  },
  {
    id: 'headings',
    title: 'Headings',
    body: <p>Headings in these Terms are for convenience only and shall not limit or otherwise affect these Terms.</p>,
  },
  {
    id: 'changes',
    title: 'Changes to these Terms',
    body: (
      <p>
        The current version of these Terms is always available on this page. We may update, change or replace any part of
        these Terms by posting the revised version on this website, and will give notice of material changes as required
        by applicable law. Your continued use of the Services after the changes are posted constitutes acceptance of them.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'Contact Information',
    body: (
      <>
        <p>Questions about these Terms may be sent to us at:</p>
        <LegalContactDetails />
      </>
    ),
  },
];

export const TermsAndPolicies = () => (
  <LegalDocument
    eyebrow="Legal"
    title="Terms of"
    highlight="Service"
    lastUpdated="6 December 2026"
    intro={
      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of the website, online store and
        related services (the &ldquo;Services&rdquo;) operated by {STORE.name}, {STORE.addressShort}, Maharashtra
        (&ldquo;{STORE.shortName}&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo; or &ldquo;our&rdquo;).
      </p>
    }
    sections={sections}
  />
);

export default TermsAndPolicies;
