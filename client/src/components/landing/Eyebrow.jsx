import styles from './Eyebrow.module.css';

export default function Eyebrow({ tone = 'dark', children }) {
  return (
    <div className={`${styles.wrapper} ${styles[tone]}`}>
      <span className={styles.line} />
      <span className={styles.text}>{children}</span>
    </div>
  );
}
