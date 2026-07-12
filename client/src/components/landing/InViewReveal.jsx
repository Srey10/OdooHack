import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

export default function InViewReveal({
  children,
  from = { opacity: 0, y: 28 },
  to = { opacity: 1, y: 0 },
  transition = {},
  delay = 0,
  className = '',
  as = 'div',
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });
  const Component = motion[as] || motion.div;

  return (
    <Component
      ref={ref}
      initial={from}
      animate={isInView ? to : from}
      transition={{
        ...transition,
        delay: delay,
      }}
      className={className}
    >
      {children}
    </Component>
  );
}
