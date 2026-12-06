import React from 'react';
import { Link } from 'react-router-dom';
import {
  Facebook,
  Instagram,
  Twitter,
  Mail,
  Phone,
  MapPin,
  Github,
  Linkedin
} from 'lucide-react';

// Custom WhatsApp Icon Component
const WhatsAppIcon = ({ size = 20, className = "" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
  </svg>
);

const Footer: React.FC = () => {
  return (
    <footer className="bg-surface-muted text-text py-16 border-t border-line relative overflow-hidden">

      {/* Subtle accent line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-accent to-transparent"></div>

      <div className="container mx-auto">

        {/* --- Main Grid Section --- */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 mb-12">

          {/* 1. Brand, Socials & Developer Card */}
          {/* UPDATED: Added 'items-center text-center' for mobile centering, reset with 'lg:items-start lg:text-left' for desktop */}
          <div className="col-span-2 lg:col-span-1 flex flex-col space-y-6 items-center text-center lg:items-start lg:text-left">

            {/* Logo */}
            <Link to="/" className="flex items-center">
              <img
                src="/Logo/Hero_Logo.png"
                alt="Crystal Readymade Logo"
                className="h-12 w-auto"
              />
            </Link>

            {/* Social Icons */}
            <div className="flex space-x-4">
              <a href="#" className="text-muted hover:text-brand transition-colors">
                <Facebook size={20} />
              </a>
              <a href="#" className="text-muted hover:text-brand transition-colors">
                <Instagram size={20} />
              </a>
              <a href="#" className="text-muted hover:text-brand transition-colors">
                <Twitter size={20} />
              </a>
            </div>

            {/* --- DEVELOPER CARD --- */}
            <div className="pt-2">
              <div className="group relative bg-surface border border-line rounded-2xl px-4 py-3 flex flex-row items-center gap-3 transition-all duration-300 shadow-sm hover:shadow-soft w-fit sm:w-max">

                {/* Developer Text */}
                <div className="flex flex-col text-left">
                  <p className="text-[10px] uppercase tracking-widest text-muted font-medium leading-tight">Developed By</p>
                  <p className="text-text font-semibold text-sm tracking-wide">Akash Chaudhari</p>
                </div>

                {/* Vertical Divider */}
                <div className="w-px h-8 bg-line mx-1 transition-colors"></div>

                {/* Dev Social Links */}
                <div className="flex items-center space-x-2">
                  <a href="https://github.com/yourusername" target="_blank" rel="noreferrer" className="text-muted hover:text-text hover:scale-110 transition-all">
                    <Github size={16} />
                  </a>
                  <a href="https://linkedin.com/in/yourusername" target="_blank" rel="noreferrer" className="text-muted hover:text-text hover:scale-110 transition-all">
                    <Linkedin size={16} />
                  </a>
                  <a href="https://wa.me/919999999999" target="_blank" rel="noreferrer" className="text-muted hover:text-text hover:scale-110 transition-all">
                    <WhatsAppIcon size={16} />
                  </a>
                </div>
              </div>
            </div>

          </div>

          {/* 2. Terms */}
          <div className="col-span-1">
            <h4 className="text-lg font-semibold mb-4 text-text">Policies</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li>
                <Link to="/terms" className="hover:text-brand transition-colors">Terms of Service</Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-brand transition-colors">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/refund" className="hover:text-brand transition-colors">Refund Policy</Link>
              </li>
              <li>
                <Link to="/shipping" className="hover:text-brand transition-colors">Shipping Policy</Link>
              </li>
            </ul>
          </div>

          {/* 3. Support */}
          <div className="col-span-1">
            <h4 className="text-lg font-semibold mb-4 text-text">Support</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link to="/our-story#contact" className="hover:text-brand transition-colors">Contact Us</Link></li>
              <li><Link to="/faq" className="hover:text-brand transition-colors">FAQ</Link></li>
            </ul>
          </div>

          {/* 4. Newsletter */}
          <div className="col-span-2 lg:col-span-1">
            <h4 className="text-lg font-semibold mb-4 text-text">Stay Updated</h4>
            <form className="flex flex-col space-y-3" noValidate onSubmit={(e) => e.preventDefault()}>
              <input
                type="email"
                placeholder="Email address"
                className="input"
              />
              <button
                type="submit"
                className="btn btn-primary w-full"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>

        {/* --- Bottom Divider & Copyright --- */}
        <div className="divider pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center text-muted text-xs">

            {/* Contact Info Row */}
            <div className="flex flex-col sm:flex-row sm:space-x-6 space-y-3 sm:space-y-0 mb-4 md:mb-0 text-center sm:text-left w-full sm:w-auto">
              <div className="flex items-center justify-center sm:justify-start hover:text-text transition-colors">
                <Mail size={14} className="mr-2" />
                <span>support@crystalreadymades.com</span>
              </div>

              <div className="flex items-center justify-center sm:justify-start hover:text-text transition-colors">
                <Phone size={14} className="mr-2" />
                <span>+91 91300 94080</span>
              </div>

              <a
                href="https://maps.app.goo.gl/udjoPGbFH8BR2yR89"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center sm:justify-start hover:text-text transition-colors mx-auto sm:mx-0"
              >
                <MapPin size={14} className="mr-2 flex-shrink-0" />
                <span className="truncate max-w-[200px] sm:max-w-none sm:whitespace-normal text-left">
                  Aurangapura Rd, Gulmandi, Chhatrapati Sambhajinagar
                </span>
              </a>
            </div>

            <p className="mt-4 md:mt-0">© {new Date().getFullYear()} CrystalReadymade</p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
