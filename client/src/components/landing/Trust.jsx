import { useState, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import Eyebrow from './Eyebrow';
import ClipReveal from './ClipReveal';
import InViewReveal from './InViewReveal';
import CarouselDots from './CarouselDots';
import ArrowButton from './ArrowButton';
import { springConfigs } from '../../motion';
import styles from './Trust.module.css';

const SLIDES = [
  {
    words: ['Zero', 'Asset-', 'Level', 'Guesswork'],
    image: '/images/trust_slide1.png',
    name: 'Renee Aoyama',
    role: 'Operations Director',
    alt: 'Operations director reviewing an inventory dashboard on a tablet',
  },
  {
    words: ['Faster', 'Cleaner', 'Tighter', 'Audits'],
    image: '/images/trust_slide2.png',
    name: 'David Mensah',
    role: 'IT Asset Lead',
    alt: 'IT asset lead scanning a barcode on stored equipment',
  },
  {
    words: ['Total', 'Visibility', 'Starts', 'Here'],
    image: '/images/trust_slide3.png',
    name: 'Lina Torres',
    role: 'Facilities Manager',
    alt: 'Facilities manager inspecting equipment on the floor',
  },
];

export default function Trust() {
  const [activeSlide, setActiveSlide] = useState(0);
  const sectionRef = useRef(null);

  // Parallax scroll on X for ghost words
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const xWord1 = useTransform(scrollYProgress, [0, 1], ['-3%', '3%']);
  const xWord2 = useTransform(scrollYProgress, [0, 1], ['3%', '-3%']);
  const xWord3 = useTransform(scrollYProgress, [0, 1], ['-2%', '4%']);
  const xWord4 = useTransform(scrollYProgress, [0, 1], ['4%', '-3%']);

  const handleNext = () => {
    setActiveSlide((prev) => (prev + 1) % SLIDES.length);
  };

  const handlePrev = () => {
    setActiveSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const slide = SLIDES[activeSlide];

  return (
    <section ref={sectionRef} className={styles.section}>
      {/* Top Badges Row */}
      <div className={styles.topRow}>
        <InViewReveal
          from={{ opacity: 0, scale: 0.9 }}
          to={{ opacity: 1, scale: 1 }}
          transition={springConfigs.trustBadge}
          className={styles.percentCircle}
        >
          <span className={styles.percentVal}>99.9%</span>
          <span className={styles.percentCap}>Platform uptime, audited quarterly</span>
        </InViewReveal>

        <InViewReveal
          from={{ opacity: 0, y: 24 }}
          to={{ opacity: 1, y: 0 }}
          delay={0.12}
          transition={springConfigs.trustCard}
          className={styles.badgeCard}
        >
          <span className={styles.indexChip}>#01</span>
          <div className={styles.badgeCardContent}>
            <h3 className={styles.badgeCardTitle}>Trusted by operations teams</h3>
            <p className={styles.badgeCardBody}>
              From single-site teams to multi-department enterprises, organizations run AssetFlow because every asset stays accounted for.
            </p>
          </div>
        </InViewReveal>
      </div>

      {/* Oversized Ghost Heading */}
      <h2 id="trust-title" className={styles.ghostTitle}>
        <div className={styles.ghostRow}>
          <motion.span style={{ x: xWord1 }} className={styles.ghostWord}>
            <ClipReveal words={[slide.words[0]]} duration={700} resetKey={activeSlide} />
          </motion.span>
          <motion.span style={{ x: xWord2 }} className={styles.ghostWord}>
            <ClipReveal words={[slide.words[1]]} duration={700} resetKey={activeSlide} />
          </motion.span>
        </div>
        <div className={styles.ghostRow}>
          <motion.span style={{ x: xWord3 }} className={`${styles.ghostWord} ${styles.inkColor}`}>
            <ClipReveal words={[slide.words[2]]} duration={700} resetKey={activeSlide} />
          </motion.span>
          <motion.span style={{ x: xWord4 }} className={styles.ghostWord}>
            <ClipReveal words={[slide.words[3]]} duration={700} resetKey={activeSlide} />
          </motion.span>
        </div>
      </h2>

      {/* Center Highlight Card */}
      <InViewReveal
        from={{ opacity: 0, y: 60, scale: 0.92 }}
        to={{ opacity: 1, y: 0, scale: 1 }}
        transition={springConfigs.trustHighlight}
        className={styles.centerCardWrapper}
      >
        <figure className={styles.centerCard}>
          <div className={styles.imageContainer}>
            <AnimatePresence mode="wait">
              <motion.img
                key={activeSlide}
                src={slide.image}
                alt={slide.alt}
                className={styles.cardImage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={springConfigs.trustPhoto}
              />
            </AnimatePresence>
          </div>
          <figcaption className={styles.cardCaption}>
            <span className={styles.captionName}>{slide.name}</span>
            <span className={styles.captionRole}>{slide.role}</span>
          </figcaption>
        </figure>
      </InViewReveal>

      {/* Carousel Controls */}
      <div className={styles.controlsRow}>
        <ArrowButton variant="outline" direction="left" onClick={handlePrev} />
        <CarouselDots
          count={SLIDES.length}
          active={activeSlide}
          tone="dark"
          onDotClick={(idx) => setActiveSlide(idx)}
        />
        <ArrowButton variant="solid" direction="right" onClick={handleNext} />
      </div>
    </section>
  );
}
