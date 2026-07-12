import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useLenisCtx } from '../../hooks/useLenis.jsx';
import PillButton from './PillButton';
import Eyebrow from './Eyebrow';
import { springConfigs } from '../../motion';
import styles from './DemoModal.module.css';

export default function DemoModal({ open, onClose }) {
  const { stop, start } = useLenisCtx() || {};
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [solve, setSolve] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | success
  const nameRef = useRef(null);

  // Esc key closure
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // Handle scroll lock and focus
  useEffect(() => {
    if (open) {
      if (stop) stop();
      const timer = setTimeout(() => {
        if (nameRef.current) nameRef.current.focus();
      }, 120);
      return () => clearTimeout(timer);
    } else {
      // Re-enable scroll when closed
      if (start) start();
      // Reset form state after exit animation finishes
      const timer = setTimeout(() => {
        setName('');
        setEmail('');
        setSolve('');
        setStatus('idle');
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [open, stop, start]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !email) return;

    setStatus('sending');
    setTimeout(() => {
      setStatus('success');
    }, 1200);
  };

  const getFirstName = () => {
    if (!name) return 'there';
    return name.trim().split(' ')[0];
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
            transition={springConfigs.modalBackdrop}
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            className={styles.panel}
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.96 }}
            transition={springConfigs.modalPanel}
          >
            {/* Header */}
            <div className={styles.header}>
              <div className={styles.headerLeft}>
                <Eyebrow tone="dark">Book a demo</Eyebrow>
                <h2 className={styles.title}>
                  See it run <br /> on your fleet
                </h2>
              </div>
              <motion.button
                onClick={onClose}
                className={styles.closeBtn}
                whileHover={{ rotate: 90 }}
                transition={springConfigs.xRotate}
                aria-label="Close modal"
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

            {/* Form / Success Panel */}
            {status !== 'success' ? (
              <form onSubmit={handleSubmit} className={styles.form} noValidate>
                <label className={styles.label}>
                  <span className={styles.labelText}>Full name *</span>
                  <input
                    ref={nameRef}
                    type="text"
                    required
                    placeholder="Alex Rivera"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={styles.input}
                    disabled={status === 'sending'}
                  />
                </label>

                <label className={styles.label}>
                  <span className={styles.labelText}>Work email *</span>
                  <input
                    type="email"
                    required
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={styles.input}
                    disabled={status === 'sending'}
                  />
                </label>

                <label className={styles.label}>
                  <span className={styles.labelText}>What are you looking to solve?</span>
                  <textarea
                    rows={3}
                    placeholder="We need better visibility into who's holding what equipment…"
                    value={solve}
                    onChange={(e) => setSolve(e.target.value)}
                    className={styles.textarea}
                    disabled={status === 'sending'}
                  />
                </label>

                <PillButton
                  type="submit"
                  disabled={status === 'sending' || !name || !email}
                  className={styles.submitBtn}
                >
                  {status === 'sending' ? 'Sending...' : 'Request a demo'}
                </PillButton>
              </form>
            ) : (
              <div className={styles.successPanel}>
                <div className={styles.successCircle}>
                  <svg
                    className={styles.checkSvg}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <h3 className={styles.successTitle}>Request received</h3>
                <p className={styles.successText}>
                  Thanks, {getFirstName()} — our team will follow up to schedule your walkthrough.
                </p>
                <PillButton variant="solid" onClick={onClose} className={styles.doneBtn}>
                  Done
                </PillButton>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
