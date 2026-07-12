import { motion } from 'framer-motion';
import { easeOutExpo } from '../../motion';
import styles from './ClipReveal.module.css';

export default function ClipReveal({ words = [], stagger = 140, duration = 1100, className = '', resetKey = 0 }) {
  return (
    <div key={resetKey} className={`${styles.container} ${className}`}>
      {words.map((word, idx) => (
        <div key={idx} className={styles.clipBox}>
          <motion.span
            className={styles.word}
            initial={{ y: '115%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: duration / 1000,
              ease: easeOutExpo,
              delay: (idx * stagger) / 1000,
            }}
          >
            {word}&nbsp;
          </motion.span>
        </div>
      ))}
    </div>
  );
}
