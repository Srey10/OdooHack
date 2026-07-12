import { motion } from 'framer-motion';
import useMediaQuery from '../../hooks/useMediaQuery';
import { springPop } from '../../motion';
import styles from './ArrowButton.module.css';

export default function ArrowButton({
  variant = 'solid',
  direction = 'right',
  onClick,
  disabled = false,
}) {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      className={`${styles.btn} ${styles[variant]} ${styles[direction]}`}
      whileHover={!isMobile && !disabled ? { scale: 1.05 } : {}}
      whileTap={!isMobile && !disabled ? { scale: 0.95 } : {}}
      transition={springPop}
    >
      <svg
        className={styles.svg}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </motion.button>
  );
}
