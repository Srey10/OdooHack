import { motion } from 'framer-motion';
import Eyebrow from './Eyebrow';
import InViewReveal from './InViewReveal';
import useMediaQuery from '../../hooks/useMediaQuery';
import { springConfigs } from '../../motion';
import styles from './Testimonials.module.css';

const TESTIMONIALS = [
  {
    quote: "We finally know who has what, in real time. Allocation conflicts just don't happen anymore.",
    name: 'Renee Aoyama',
    role: 'Operations Director',
  },
  {
    quote: 'The maintenance approval flow alone paid for the rollout in the first quarter.',
    name: 'David Mensah',
    role: 'IT Asset Lead',
  },
  {
    quote: 'Audit cycles used to take a week. Now they close in a day, discrepancies and all.',
    name: 'Lina Torres',
    role: 'Facilities Manager',
  },
];

export default function Testimonials() {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return (
    <section id="testimonials" className={styles.section}>
      <div className={styles.header}>
        <Eyebrow tone="dark">What teams say</Eyebrow>
        <h2 className={styles.title}>
          Loved by <br /> operations teams
        </h2>
      </div>

      <ul className={styles.grid}>
        {TESTIMONIALS.map((t, idx) => (
          <li key={t.name} className={styles.gridItem}>
            <InViewReveal
              from={{ opacity: 0, y: 40 }}
              to={{ opacity: 1, y: 0 }}
              delay={idx * 0.12}
              transition={springConfigs.testimonialCard}
            >
              <motion.div
                className={styles.card}
                whileHover={!isMobile ? { y: -8 } : {}}
                transition={springConfigs.testimonialHover}
              >
                <span className={styles.quoteGlyph}>“</span>
                <blockquote className={styles.quoteText}>{t.quote}</blockquote>
                <figcaption className={styles.authorInfo}>
                  <span className={styles.authorName}>{t.name}</span>
                  <span className={styles.authorRole}>{t.role}</span>
                </figcaption>
              </motion.div>
            </InViewReveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
