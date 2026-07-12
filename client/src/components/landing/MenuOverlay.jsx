import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useLenisCtx } from '../../hooks/useLenis.jsx';
import PillButton from './PillButton';
import { springConfigs } from '../../motion';
import styles from './MenuOverlay.module.css';

const LINKS = [
  { label: 'Modules', href: '#modules' },
  { label: 'Platform', href: '#platform' },
  { label: 'Customers', href: '#testimonials' },
  { label: 'Contact', href: '#contact' },
];

export default function MenuOverlay({ open, onClose, onDemoOpen }) {
  const { stop, start, scrollTo } = useLenisCtx() || {};

  // Esc key closure
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // Handle scroll lock
  useEffect(() => {
    if (open) {
      if (stop) stop();
    } else {
      if (start) start();
    }
  }, [open, stop, start]);

  const handleLinkClick = (e, target) => {
    e.preventDefault();
    onClose();

    // Small delay to allow menu close animation
    setTimeout(() => {
      if (scrollTo) {
        scrollTo(target, { duration: 1.2 });
      } else {
        const el = document.querySelector(target);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 400);
  };

  const handleBookDemo = () => {
    onClose();
    setTimeout(() => {
      onDemoOpen();
    }, 400);
  };

  if (typeof window === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={styles.wrapper} role="dialog" aria-modal="true">
          {/* Backdrop */}
          <motion.div
            className={styles.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={springConfigs.menuBackdrop}
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            className={styles.panel}
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={springConfigs.menuPanel}
          >
            {/* Top Row */}
            <div className={styles.topRow}>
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
              <motion.button
                onClick={onClose}
                className={styles.closeBtn}
                whileHover={{ rotate: 90 }}
                transition={springConfigs.xRotate}
                aria-label="Close menu"
              >
                <svg
                  className={styles.closeSvg}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </motion.button>
            </div>

            {/* Center Nav */}
            <nav className={styles.centerNav}>
              {LINKS.map((link, idx) => (
                <div key={link.label} className={styles.linkRevealWrapper}>
                  <motion.a
                    href={link.href}
                    onClick={(e) => handleLinkClick(e, link.href)}
                    className={styles.navLink}
                    initial={{ opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      ...springConfigs.menuLinks,
                      delay: (120 + idx * 70) / 1000,
                    }}
                  >
                    {link.label}
                  </motion.a>
                </div>
              ))}
            </nav>

            {/* Bottom Row */}
            <div className={styles.bottomRow}>
              <PillButton variant="light" onClick={handleBookDemo} className={styles.demoBtn}>
                Book a Demo
              </PillButton>
              <div className={styles.socialNav}>
                <a href="#linkedin" className={styles.socialLink}>
                  LinkedIn
                </a>
                <a href="#x" className={styles.socialLink}>
                  X
                </a>
                <a href="#youtube" className={styles.socialLink}>
                  YouTube
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
