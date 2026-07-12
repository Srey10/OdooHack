import styles from './CarouselDots.module.css';

export default function CarouselDots({
  count = 3,
  active = 0,
  tone = 'dark',
  onDotClick,
}) {
  return (
    <div className={styles.container}>
      {Array.from({ length: count }).map((_, idx) => (
        <button
          key={idx}
          onClick={() => onDotClick && onDotClick(idx)}
          className={`${styles.dot} ${styles[tone]} ${active === idx ? styles.active : ''}`}
          aria-label={`Go to slide ${idx + 1}`}
        />
      ))}
    </div>
  );
}
