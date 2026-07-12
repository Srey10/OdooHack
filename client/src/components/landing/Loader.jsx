import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLenisCtx } from '../../hooks/useLenis.jsx';
import { easeInOutCubic } from '../../motion';
import styles from './Loader.module.css';

const MIN_VISIBLE_MS = 1400;
const MAX_VISIBLE_MS = 2600;
const EXIT_MS = 850;

export default function Loader({ onReady }) {
  const { stop, start } = useLenisCtx() || {};
  const [percent, setPercent] = useState(0);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    // Lock scroll on mount
    if (stop) stop();

    const startTimer = Date.now();
    let isLoadFired = false;
    let fallbackTimeout;

    const handleLoad = () => {
      isLoadFired = true;
      const elapsed = Date.now() - startTimer;
      const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);

      setTimeout(() => {
        setIsDone(true);
      }, remaining);
    };

    if (document.readyState === 'complete') {
      handleLoad();
    } else {
      window.addEventListener('load', handleLoad);
      // Force start after max timeout
      fallbackTimeout = setTimeout(() => {
        if (!isLoadFired) {
          handleLoad();
        }
      }, MAX_VISIBLE_MS);
    }

    // Progress bar fill animation
    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - startTimer;
      const progress = Math.min(100, (elapsed / MIN_VISIBLE_MS) * 100);
      setPercent(progress);
      if (progress >= 100) {
        clearInterval(progressInterval);
      }
    }, 30);

    return () => {
      window.removeEventListener('load', handleLoad);
      clearTimeout(fallbackTimeout);
      clearInterval(progressInterval);
    };
  }, [stop]);

  useEffect(() => {
    if (isDone) {
      // Trigger ready callback to reveal hero content
      onReady(true);
      // Unlock scroll after exit animation finishes
      const timer = setTimeout(() => {
        if (start) start();
      }, EXIT_MS);
      return () => clearTimeout(timer);
    }
  }, [isDone, onReady, start]);

  return (
    <AnimatePresence>
      {!isDone && (
        <motion.div
          className={styles.curtain}
          initial={{ translateY: '0%' }}
          exit={{ translateY: '-105%' }}
          transition={{ duration: EXIT_MS / 1000, ease: easeInOutCubic }}
        >
          <div className={styles.centerBlock}>
            {/* Wordmark */}
            <motion.div
              className={styles.wordmark}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 22 }}
            >
              <svg
                className={styles.logoMark}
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
              <span className={styles.title}>AssetFlow</span>
            </motion.div>

            {/* Progress track */}
            <div className={styles.progressTrack}>
              <motion.div
                className={styles.progressFill}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: percent / 100 }}
                transition={{ duration: 0.1, ease: 'easeOut' }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
