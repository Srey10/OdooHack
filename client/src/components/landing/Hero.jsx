import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import Header from './Header';
import ClipReveal from './ClipReveal';
import InViewReveal from './InViewReveal';
import CarouselDots from './CarouselDots';
import useMediaQuery from '../../hooks/useMediaQuery';
import { springConfigs } from '../../motion';
import styles from './Hero.module.css';

const ACTIVITIES = [
  {
    state: 'allocated',
    kicker: 'Allocation',
    event: 'Laptop AF-0114 → Priya Anand',
    cta: 'View history',
    color: '#3f7d8c', // allocation/blue
  },
  {
    state: 'maintenance',
    kicker: 'Maintenance',
    event: 'Forklift AF-0287 flagged for repair',
    cta: 'Open request',
    color: '#ff8f66', // maintenance/amber
  },
  {
    state: 'booking',
    kicker: 'Resource Booking',
    event: 'Room B2 reserved 10:00–11:00',
    cta: 'View calendar',
    color: '#8a5cf6', // booking/violet
  },
];

export default function Hero({ ready, onDemoOpen, onMenuOpen }) {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const sectionRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);

  // Parallax Scroll logic
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);

  // Auto-advance Activity Slider
  useEffect(() => {
    if (!ready) return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % ACTIVITIES.length);
    }, 3800);
    return () => clearInterval(interval);
  }, [ready]);

  return (
    <section ref={sectionRef} className={styles.section}>
      {/* Parallax Background */}
      <div className={styles.parallaxBg}>
        <motion.div
          className={styles.bgImageWrapper}
          style={{ y: bgY }}
        >
          <img
            src="/images/hero_warehouse.png"
            alt="Rows of tagged equipment in a modern storage facility"
            className={styles.bgImage}
          />
        </motion.div>
        <div className={styles.overlay} />
      </div>

      {/* Header */}
      <Header onDemoOpen={onDemoOpen} onMenuOpen={onMenuOpen} />

      {/* Content */}
      <div className={styles.content}>
        {/* Giant Title */}
        <h1 id="hero-title" className={styles.title}>
          {ready ? (
            <ClipReveal
              words={['Know', 'Every', 'Asset']}
              stagger={140}
              duration={1100}
            />
          ) : (
            <span style={{ opacity: 0 }}>Know Every Asset</span>
          )}
        </h1>

        {/* Bottom cluster */}
        <div className={styles.bottomRow}>
          {/* Tagline */}
          <div className={styles.tagline}>
            {ready ? (
              <ClipReveal
                words={['Track', 'It,', 'Trust', 'It']}
                stagger={110}
                duration={900}
                resetKey={1}
              />
            ) : (
              <span style={{ opacity: 0 }}>Track It, Trust It</span>
            )}
          </div>

          {/* Right cluster */}
          <div className={styles.rightCluster}>
            {/* Activity Slider */}
            {!isMobile && (
              <InViewReveal
                from={{ opacity: 0, y: 28 }}
                to={{ opacity: 1, y: 0 }}
                delay={0.65}
                transition={springConfigs.heroInview}
                className={styles.sliderWrapper}
              >
                <div className={styles.sliderCard}>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlide}
                      className={styles.slide}
                      initial={{ opacity: 0, y: 16, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -16, scale: 0.96 }}
                      transition={springConfigs.heroSlider}
                    >
                      <div
                        className={styles.slideIcon}
                        style={{ backgroundColor: ACTIVITIES[activeSlide].color }}
                      >
                        <svg
                          className={styles.activityIcon}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                        </svg>
                      </div>
                      <div className={styles.slideContent}>
                        <span className={styles.slideKicker}>
                          {ACTIVITIES[activeSlide].kicker}
                        </span>
                        <span className={styles.slideEvent}>
                          {ACTIVITIES[activeSlide].event}
                        </span>
                        <Link to="/assets" className={styles.slideCta}>
                          {ACTIVITIES[activeSlide].cta} →
                        </Link>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
                <div className={styles.sliderDots}>
                  <CarouselDots
                    count={ACTIVITIES.length}
                    active={activeSlide}
                    tone="light"
                    onDotClick={(idx) => setActiveSlide(idx)}
                  />
                </div>
              </InViewReveal>
            )}

            {/* Live Stat Card */}
            <InViewReveal
              from={{ opacity: 0, y: 28 }}
              to={{ opacity: 1, y: 0 }}
              delay={0.78}
              transition={springConfigs.heroInview}
              className={styles.statCard}
            >
              <article className={styles.statCardInner}>
                <div className={styles.statCardLeft}>
                  <span className={styles.statValue}>12K+</span>
                  <div className={styles.avatarRow}>
                    <span className={styles.avatar} style={{ backgroundColor: '#ff8f66' }} />
                    <span className={styles.avatar} style={{ backgroundColor: '#c2e029' }} />
                    <span className={styles.avatar} style={{ backgroundColor: '#3f7d8c' }} />
                    <span className={styles.avatar} style={{ backgroundColor: '#ffffff' }} />
                  </div>
                  <span className={styles.statCaption}>Assets tracked live</span>
                </div>
                <div className={styles.statCardRight}>
                  <img
                    src="/images/scanner_shelf.png"
                    alt="Handheld scanner checking an asset tag on a shelf"
                    className={styles.statImage}
                  />
                </div>
              </article>
            </InViewReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
