import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Clock, Instagram, Youtube } from 'lucide-react';

const INSTAGRAM_URL = 'https://www.instagram.com/log.cloth';
const PINTEREST_URL = 'https://in.pinterest.com/logcloth/';
const YOUTUBE_URL = 'https://www.youtube.com/@logcloth';

// The icon library has no Pinterest icon, so its mark is drawn here.
function PinterestIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
    </svg>
  );
}
import ContentBlockLines from './ContentBlockLines';
import useContentBlocks from '../hooks/useContentBlocks';
import { getProducts } from '../lib/products';

export default function Footer({ onToast, onOpenCookieSettings }) {
  const [openSection, setOpenSection] = useState(null);
  const [subCategories, setSubCategories] = useState([]);
  const [colors, setColors] = useState([]);
  const [activeTab, setActiveTab] = useState('category'); // category, color, popular
  const contentBlocks = useContentBlocks();
  const footerLuxury = contentBlocks.footer_luxury;

  const [newArrivalSubcategories, setNewArrivalSubcategories] = useState([]);

  useEffect(() => {
    // Shares the catalog request with the product grid instead of issuing a
    // second identical one on every page load.
    getProducts()
      .then(products => {
        const subs = new Set();
        const cols = new Set();
        products.forEach(p => {
          if (p.subCategories) p.subCategories.forEach(sub => subs.add(sub));
          if (p.colors) p.colors.forEach(col => cols.add(col));
        });
        setSubCategories(Array.from(subs));
        setColors(Array.from(cols));

        // Get unique subcategories of the latest 5 added products
        const latestSubs = new Set();
        [...products].reverse().forEach(p => {
          if (p.subCategories) {
            p.subCategories.forEach(sub => {
              if (latestSubs.size < 5) latestSubs.add(sub);
            });
          }
        });
        setNewArrivalSubcategories(Array.from(latestSubs));
      })
      .catch(e => console.error(e));
  }, []);

  const toggleSection = (sectionName) => {
    setOpenSection(prev => prev === sectionName ? null : sectionName);
  };

  const handleContactClick = () => {
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'click_contact',
        sessionId: localStorage.getItem('log_session_id') || 'guest'
      })
    }).catch(() => {});
  };

  return (
    <>
      {/* Luxury categories and brand statement widget above the footer */}
      <div className="footer-luxury-widget-wrapper" style={{ background: footerLuxury.background || undefined }}>
        <div className="container">
          <div className="footer-luxury-widget">
            <div className="luxury-widget-left luxury-widget-heading">
              <h3>
                <ContentBlockLines block={footerLuxury} lineBreak={false} />
              </h3>
            </div>
            <div className="luxury-widget-right">
              <div className="widget-tabs">
                <button type="button" className={activeTab === 'popular' ? 'active' : ''} onClick={() => setActiveTab('popular')}>Popular searches</button>
                <button type="button" className={activeTab === 'category' ? 'active' : ''} onClick={() => setActiveTab('category')}>Shop by category</button>
                <button type="button" className={activeTab === 'color' ? 'active' : ''} onClick={() => setActiveTab('color')}>Shop by color</button>
              </div>
              <div className="widget-links">
                {activeTab === 'popular' && (
                  newArrivalSubcategories.length > 0 ? (
                    newArrivalSubcategories.map(sub => (
                      <Link key={sub} to={`/shop?subcategory=${sub}`}>{sub.charAt(0).toUpperCase() + sub.slice(1)}</Link>
                    ))
                  ) : (
                    <span style={{ opacity: 0.5, cursor: 'default', color: 'var(--grey-muted)', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Coming Soon</span>
                  )
                )}
                {activeTab === 'category' && (
                  subCategories.length > 0 ? (
                    subCategories.map(sub => (
                      <Link key={sub} to={`/shop?subcategory=${sub}`}>{sub.charAt(0).toUpperCase() + sub.slice(1)}</Link>
                    ))
                  ) : (
                    <span style={{ opacity: 0.5, cursor: 'default', color: 'var(--grey-muted)', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Coming Soon</span>
                  )
                )}
                {activeTab === 'color' && (
                  colors.length > 0 ? (
                    colors.map(col => (
                      <Link key={col} to={`/shop?color=${col.toLowerCase()}`}>{col.charAt(0).toUpperCase() + col.slice(1).toLowerCase()}</Link>
                    ))
                  ) : (
                    <span style={{ opacity: 0.5, cursor: 'default', color: 'var(--grey-muted)', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Coming Soon</span>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer>
        <div className="footer-watermark">LOG</div>
        <div className="container">
        
        {/* Main Footer Directory */}
        <div className="footer-grid bluorng-footer-grid">
          
          {/* Brand Info & Support Contact Panel */}
          <div className="footer-brand">
            <h2 style={{ fontSize: '28px', fontWeight: '700', letterSpacing: 0, textTransform: 'uppercase', marginBottom: '15px', fontFamily: "'Montserrat', sans-serif" }}>LOG</h2>
            <p style={{ fontSize: '13px', color: 'var(--grey-muted)', lineHeight: '1.6', marginBottom: '20px' }}>
              Premium Streetwear,<br />
              Real Purpose. Real Impact.
            </p>
            
            {/* Outline Contact Icons Panel instead of Newsletter */}
            <div style={{ display: 'flex', gap: '15px', marginTop: '20px', marginBottom: '10px' }}>
              <a 
                href="mailto:contact@logcloth.com" 
                aria-label="Email logcloth support"
                title="Email Support"
                onClick={handleContactClick}
                style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid rgba(255, 255, 255, 0.3)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}
              >
                <Mail size={16} color="#FFFFFF" />
              </a>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '13px' }}>
              <a href="mailto:contact@logcloth.com" style={{ color: 'rgba(255, 255, 255, 0.85)', textDecoration: 'underline' }}>contact@logcloth.com</a>
            </p>

            {/* Business Hours */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'rgba(255, 255, 255, 0.7)', fontSize: '12px', fontWeight: '700' }}>
              <Clock size={12} color="rgba(255, 255, 255, 0.7)" />
              <span>Mon - Sat, 12PM - 6PM</span>
            </div>
          </div>

          {/* Col 1: Follow the log movements */}
          <div className="footer-accordion-col footer-socials-col">
            <h3 className="footer-title" style={{ fontSize: '11px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Follow the log movements
            </h3>
            <ul className="footer-links pc-only">
              <li><a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a></li>
              <li><a href={PINTEREST_URL} target="_blank" rel="noreferrer">Pinterest</a></li>
              <li><a href={YOUTUBE_URL} target="_blank" rel="noreferrer">YouTube</a></li>
            </ul>
            <div className="footer-social-icons-row" style={{ display: 'flex', gap: '15px', marginTop: '10px' }}>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Follow logcloth on Instagram" style={{ color: 'white' }}><Instagram size={20} /></a>
              <a href={PINTEREST_URL} target="_blank" rel="noreferrer" aria-label="Follow logcloth on Pinterest" style={{ color: 'white' }}><PinterestIcon size={20} /></a>
              <a href={YOUTUBE_URL} target="_blank" rel="noreferrer" aria-label="Watch logcloth on YouTube" style={{ color: 'white' }}><Youtube size={20} /></a>
            </div>
          </div>

          {/* Col 2: We are LOG */}
          <div className="footer-accordion-col footer-we-are-log-col">
            <h3 className="footer-title" onClick={() => toggleSection('we-are-log')} style={{ fontSize: '11px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              We are LOG <span className="accordion-caret pc-only">▾</span>
            </h3>
            <ul className="footer-links always-visible">
              <li><Link to="/our-mission">Our Mission</Link></li>
              <li><Link to="/log-book">Log book</Link></li>
              <li><Link to="/reviews">Reviews</Link></li>
            </ul>
          </div>

          {/* Col 3: Order Support */}
          <div className="footer-accordion-col footer-order-support-col">
            <h3 className="footer-title" onClick={() => toggleSection('support')} style={{ fontSize: '11px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Order Support <span className="accordion-caret pc-only">▾</span>
            </h3>
            <ul className="footer-links always-visible">
              <li><Link to="/make-return">Make a return/Exchange</Link></li>
              <li><Link to="/refund-policy">Return & Refund Policy</Link></li>
              <li><Link to="/shipping-policy">Shipping policy</Link></li>
              <li><Link to="/privacy-policy">Privacy Policy</Link></li>
              <li><Link to="/terms">Terms & Conditions</Link></li>
              <li><Link to="/faqs">FAQ's</Link></li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="footer-cookie-settings-btn"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: 'inherit',
                    font: 'inherit',
                    fontSize: 'inherit',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  Cookie settings
                </button>
              </li>
            </ul>
          </div>

        </div>

        {/* Footer Bottom info */}
        <div className="footer-bottom" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '20px', marginTop: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px', color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px' }}>
          <span>
            © 2026 <strong style={{ fontWeight: '900', color: '#FFFFFF' }}>logcloth</strong>. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
    </>
  );
}
