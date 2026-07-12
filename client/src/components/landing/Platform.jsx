import { motion } from 'framer-motion';
import InViewReveal from './InViewReveal';
import useMediaQuery from '../../hooks/useMediaQuery';
import { springConfigs, easeOutQuart } from '../../motion';
import styles from './Platform.module.css';

const BODY_TEXT =
  'Every screen is built around real operations — from a live KPI dashboard to a structured maintenance approval flow you can trust.';

export default function Platform() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const words = BODY_TEXT.split(' ');

  return (
    <section id="platform" className={styles.section}>
      <div className={styles.grid}>
        {/* Intro Column */}
        <div className={styles.introCol}>
          {/* Icon Tile */}
          <InViewReveal
            from={{ opacity: 0, scale: 0.85 }}
            to={{ opacity: 1, scale: 1 }}
            transition={springConfigs.platformIcon}
            className={styles.iconTile}
          >
            <svg
              className={styles.iconSvg}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <rect x="8" y="2" width="8" height="4" rx="1" />
              <path d="M9 14l2 2 4-4" />
            </svg>
          </InViewReveal>

          {/* Title */}
          <h2 className={styles.title}>
            <InViewReveal
              from={{ opacity: 0, y: 28 }}
              to={{ opacity: 1, y: 0 }}
              transition={springConfigs.platformCard}
            >
              See The <br /> Platform In <br /> Action
            </InViewReveal>
          </h2>

          {/* Body */}
          <p className={styles.bodyParagraph}>
            {words.map((word, idx) => (
              <span key={idx} className={styles.wordClip}>
                <InViewReveal
                  as="span"
                  from={{ y: 18, opacity: 0 }}
                  to={{ y: 0, opacity: 1 }}
                  delay={0.25 + idx * 0.028}
                  transition={{ duration: 0.7, ease: easeOutQuart }}
                  className={styles.wordSpan}
                >
                  {word}&nbsp;
                </InViewReveal>
              </span>
            ))}
          </p>
        </div>

        {/* Screenshot Cards Column */}
        <div className={styles.cardsCol}>
          {/* Tile 1: Live Dashboard */}
          <InViewReveal
            from={{ opacity: 0, y: 48 }}
            to={{ opacity: 1, y: 0 }}
            transition={springConfigs.platformCard}
            className={styles.cardReveal}
          >
            <motion.figure
              className={`${styles.screenshotCard} ${styles.darkCard}`}
              whileHover={!isMobile ? { scale: 1.03 } : {}}
              transition={springConfigs.platformHover}
            >
              <img
                src="/images/platform_tile1.png"
                alt="Dashboard screen showing asset KPI cards"
                className={styles.screenshotImage}
              />
              <figcaption className={`${styles.caption} ${styles.darkCaption}`}>
                <span className={styles.captionTitle}>Live Dashboard</span>
                <span className={styles.captionDesc}>
                  Every KPI your operations team needs, in one view.
                </span>
              </figcaption>
            </motion.figure>
          </InViewReveal>

          {/* Tile 2: Maintenance Board */}
          <InViewReveal
            from={{ opacity: 0, y: 48 }}
            to={{ opacity: 1, y: 0 }}
            delay={0.14}
            transition={springConfigs.platformCard}
            className={`${styles.cardReveal} ${styles.offsetCard}`}
          >
            <motion.figure
              className={`${styles.screenshotCard} ${styles.tealCard}`}
              whileHover={!isMobile ? { scale: 1.03 } : {}}
              transition={springConfigs.platformHover}
            >
              <img
                src="/images/platform_tile2.png"
                alt="Kanban board showing maintenance request stages"
                className={styles.screenshotImage}
              />
              <figcaption className={`${styles.caption} ${styles.tealCaption}`}>
                <span className={styles.captionTitle}>Maintenance Board</span>
                <span className={styles.captionDesc}>
                  Approvals and repair status tracked stage by stage.
                </span>
              </figcaption>
            </motion.figure>
          </InViewReveal>
        </div>
      </div>
    </section>
  );
}
