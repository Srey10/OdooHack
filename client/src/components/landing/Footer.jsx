import { Link } from 'react-router-dom';
import Eyebrow from './Eyebrow';
import InViewReveal from './InViewReveal';
import PillButton from './PillButton';
import { springConfigs } from '../../motion';
import styles from './Footer.module.css';

export default function Footer({ onDemoOpen }) {
  const handleNavClick = (e, target) => {
    // Only smooth scroll if anchor is on the same page
    if (target.startsWith('#')) {
      const el = document.querySelector(target);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <footer id="contact" className={styles.footer}>
      {/* CTA Band */}
      <div className={styles.ctaBand}>
        <div className={styles.ctaLeft}>
          <Eyebrow tone="light">Get started</Eyebrow>
          <p className={styles.ctaTitle}>
            Ready to <br /> take control?
          </p>
        </div>
        <div className={styles.ctaRight}>
          <InViewReveal
            from={{ opacity: 0, y: 20 }}
            to={{ opacity: 1, y: 0 }}
            delay={0.15}
            transition={springConfigs.footerCta}
          >
            <PillButton variant="light" onClick={onDemoOpen}>
              Book a Demo
            </PillButton>
          </InViewReveal>
        </div>
      </div>

      {/* Columns Grid */}
      <div className={styles.columnsGrid}>
        {/* Brand Column */}
        <div className={styles.brandCol}>
          <div className={styles.brandWordmark}>
            <svg
              className={styles.brandMark}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="4" y="4" width="16" height="16" rx="4" />
              <circle cx="16" cy="8" r="1.6" fill="currentColor" stroke="none" />
              <path d="M9 15l3-3 3 3" />
            </svg>
            <span className={styles.brandName}>AssetFlow</span>
          </div>
          <p className={styles.brandBlurb}>
            Enterprise asset and resource management built for operations teams that need real answers, fast.
          </p>
          <address className={styles.address}>
            <a href="mailto:hello@assetflow.io" className={styles.contactLink}>
              hello@assetflow.io
            </a>
            <a href="tel:+12125550148" className={styles.contactLink}>
              +1 (212) 555-0148
            </a>
            <span className={styles.addressLine}>120 Harbor Row, New York</span>
          </address>
        </div>

        {/* Modules Column */}
        <nav className={styles.navCol}>
          <span className={styles.navHeader}>Modules</span>
          <ul className={styles.navList}>
            <li>
              <Link to="/assets" className={styles.navLink}>
                Asset Registration
              </Link>
            </li>
            <li>
              <Link to="/allocation" className={styles.navLink}>
                Allocation & Transfers
              </Link>
            </li>
            <li>
              <Link to="/booking" className={styles.navLink}>
                Resource Booking
              </Link>
            </li>
            <li>
              <Link to="/maintenance" className={styles.navLink}>
                Maintenance & Audits
              </Link>
            </li>
          </ul>
        </nav>

        {/* Platform Column */}
        <nav className={styles.navCol}>
          <span className={styles.navHeader}>Platform</span>
          <ul className={styles.navList}>
            <li>
              <Link to="/dashboard" className={styles.navLink}>
                Dashboard
              </Link>
            </li>
            <li>
              <Link to="/reports" className={styles.navLink}>
                Reports & Analytics
              </Link>
            </li>
            <li>
              <Link to="/activity" className={styles.navLink}>
                Activity & Logs
              </Link>
            </li>
            <li>
              <Link to="/organization" className={styles.navLink}>
                Organization Setup
              </Link>
            </li>
          </ul>
        </nav>

        {/* Company Column */}
        <nav className={styles.navCol}>
          <span className={styles.navHeader}>Company</span>
          <ul className={styles.navList}>
            <li>
              <a href="#about" className={styles.navLink}>
                About
              </a>
            </li>
            <li>
              <a href="#testimonials" onClick={(e) => handleNavClick(e, '#testimonials')} className={styles.navLink}>
                Customers
              </a>
            </li>
            <li>
              <a href="#careers" className={styles.navLink}>
                Careers
              </a>
            </li>
            <li>
              <a href="#contact" onClick={(e) => handleNavClick(e, '#contact')} className={styles.navLink}>
                Contact
              </a>
            </li>
          </ul>
        </nav>
      </div>

      {/* Bottom Bar */}
      <div className={styles.bottomBar}>
        <span className={styles.copyright}>© 2026 AssetFlow. All rights reserved.</span>
        <div className={styles.bottomLinks}>
          <nav className={styles.socialNav}>
            <a href="#linkedin" className={styles.bottomLink}>
              LinkedIn
            </a>
            <a href="#x" className={styles.bottomLink}>
              X
            </a>
            <a href="#youtube" className={styles.bottomLink}>
              YouTube
            </a>
          </nav>
          <nav className={styles.legalNav}>
            <a href="#privacy" className={styles.bottomLink}>
              Privacy
            </a>
            <a href="#terms" className={styles.bottomLink}>
              Terms
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
