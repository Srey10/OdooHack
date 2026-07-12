import { motion } from 'framer-motion';
import useMediaQuery from '../../hooks/useMediaQuery';
import { springPop } from '../../motion';
import styles from './PillButton.module.css';

export default function PillButton({
  variant = 'solid',
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
}) {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${styles.btn} ${styles[variant]} ${className}`}
      whileHover={!isMobile && !disabled ? { scale: 1.02 } : {}}
      whileTap={!isMobile && !disabled ? { scale: 0.98 } : {}}
      transition={springPop}
    >
      {children}
    </motion.button>
  );
}
