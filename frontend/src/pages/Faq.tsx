import { useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { HelpCircle, Truck, RefreshCcw, CreditCard, ChevronDown, Sparkles, MessageCircle } from 'lucide-react';
import { FAQ_CATEGORIES } from '../data/faq';
import { useStaticPageMeta } from '../hooks/usePageMeta';

/** Icon per FAQ section (the questions themselves live in src/data/faq.js). */
const FAQ_ICONS: Record<string, JSX.Element> = {
  shipping: <Truck size={24} />,
  orders: <CreditCard size={24} />,
  returns: <RefreshCcw size={24} />,
};

/**
 * CrystalReadymade - FAQ Page
 * 100% Aesthetic Match: White & Pink theme, Modern Retail Layout
 */
export const FAQ = () => {
  useStaticPageMeta('/faq');
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [hash]);

  const faqCategories = FAQ_CATEGORIES.map((category) => ({
    ...category,
    icon: FAQ_ICONS[category.id] ?? <HelpCircle size={24} />,
  }));

  return (
    <div className="page">
      
      {/* Hero Section */}
      <section className="section-hero section-muted border-b border-line">
        <div className="container mx-auto max-w-7xl">
          <div>
            <p className="caption text-brand mb-4">
              Help & Support
            </p>
            <h1 className="h1 mb-6">
              Frequently Asked <span className="text-brand">Questions</span>
            </h1>
            <p className="text-muted text-lg max-w-3xl">
              Find answers to common questions about shipping, payments, returns, and more. Can't find what you're looking for? Our support team is here to help.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Content */}
      <div className="section">
        <div className="container mx-auto max-w-7xl">
        <div className="grid gap-16">
          {faqCategories.map((category) => (
            <section key={category.id} id={category.id} className="scroll-mt-36">
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-brand/10 rounded-2xl text-brand">
                  {category.icon}
                </div>
                <h2 className="h2">
                  {category.title}
                </h2>
              </div>

              <div className="space-y-3">
                {category.questions.map((faq, idx) => (
                  <details key={idx} className="group card rounded-2xl hover:border-brand/40 hover:shadow-soft transition-all">
                    <summary className="flex items-center justify-between p-5 cursor-pointer list-none">
                      <h3 className="text-lg font-semibold text-text pr-4">{faq.q}</h3>
                      <div className="text-brand group-open:rotate-180 transition-transform shrink-0">
                        <ChevronDown size={20} />
                      </div>
                    </summary>
                    <div className="px-5 pb-5 text-muted leading-relaxed">
                      {faq.a}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Support CTA */}
        <div className="mt-20 border-t border-line pt-16">
          <div className="bg-surface-muted rounded-2xl p-12 text-center border border-brand/20">
            <div className="flex justify-center mb-6">
              <MessageCircle className="w-12 h-12 text-brand" />
            </div>
            
            <h3 className="h3 mb-4">Still have questions?</h3>
            <p className="text-muted mb-8 max-w-2xl mx-auto">
              Can't find what you're looking for? Reach out to our support team. We're here to help!
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/our-story#contact" className="btn btn-primary text-center">
                Contact Support
              </Link>
              <a href="mailto:support@crystalreadymades.com" className="btn btn-secondary text-center">
                Send Email
              </a>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};
