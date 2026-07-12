import Eyebrow from './Eyebrow';
import InViewReveal from './InViewReveal';
import { springConfigs } from '../../motion';
import styles from './Stats.module.css';

const STATS = [
  { value: '120+', label: 'Organizations onboarded' },
  { value: '12K+', label: 'Assets tracked live' },
  { value: '99.9%', label: 'Platform uptime' },
  { value: '6', label: 'Years in operations software' },
];

export default function Stats() {
  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <Eyebrow tone="light">By the numbers</Eyebrow>
        <h2 className={styles.title}>
          A platform that <br /> keeps count
        </h2>
      </div>

      <dl className={styles.grid}>
        {STATS.map((s, idx) => (
          <div key={s.label} className={styles.cellWrapper}>
            <InViewReveal
              from={{ opacity: 0, y: 30 }}
              to={{ opacity: 1, y: 0 }}
              delay={idx * 0.11}
              transition={springConfigs.statsCell}
              className={styles.cell}
            >
              <dt className={styles.value}>{s.value}</dt>
              <dd className={styles.label}>{s.label}</dd>
            </InViewReveal>
          </div>
        ))}
      </dl>
    </section>
  );
}
