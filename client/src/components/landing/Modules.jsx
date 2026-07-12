import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Eyebrow from './Eyebrow';
import InViewReveal from './InViewReveal';
import useMediaQuery from '../../hooks/useMediaQuery';
import { springConfigs } from '../../motion';
import styles from './Modules.module.css';

const MODULES = [
  {
    index: '01',
    name: 'Asset Registration & Directory',
    description: 'Register, tag, and search every asset with full lifecycle history.',
    href: '/assets',
  },
  {
    index: '02',
    name: 'Allocation & Transfers',
    description: 'Assign assets to people or departments with automatic conflict handling.',
    href: '/allocation',
  },
  {
    index: '03',
    name: 'Resource Booking',
    description: 'Reserve shared rooms, vehicles, and equipment with zero double-booking.',
    href: '/booking',
  },
  {
    index: '04',
    name: 'Maintenance & Audits',
    description: 'Route repairs through approval and run structured audit cycles.',
    href: '/maintenance',
  },
];

export default function Modules() {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return (
    <section id="modules" className={styles.section}>
      <div className={styles.header}>
        <Eyebrow tone="dark">Core modules</Eyebrow>
        <h2 className={styles.title}>
          Built for <br /> every workflow
        </h2>
      </div>

      <ul className={styles.list}>
        {MODULES.map((m, idx) => (
          <li key={m.index} className={styles.listItem}>
            <InViewReveal
              from={{ opacity: 0, y: 26 }}
              to={{ opacity: 1, y: 0 }}
              delay={idx * 0.09}
              transition={springConfigs.modulesRow}
            >
              <Link to={m.href} className={styles.rowLink}>
                <span className={styles.rowIdx}>{m.index}</span>
                <div className={styles.rowContent}>
                  <span className={styles.rowName}>{m.name}</span>
                  <p className={styles.rowDesc}>{m.description}</p>
                </div>
                <motion.div
                  className={styles.arrowCircle}
                  initial={false}
                  whileHover={!isMobile ? { x: 8 } : {}}
                  transition={springConfigs.modulesArrow}
                >
                  <svg
                    className={styles.arrowSvg}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </motion.div>
              </Link>
            </InViewReveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
