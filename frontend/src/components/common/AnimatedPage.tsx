import { motion } from 'framer-motion';
import { pageVariants } from '../../lib/motion';
import { cn } from '../../lib/cn';

interface AnimatedPageProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Reusable route-level transition wrapper.
 * Pair with `<AnimatePresence mode="wait">` keyed by `location.pathname`.
 */
export function AnimatedPage({ children, className }: AnimatedPageProps) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className={cn('w-full', className)}
    >
      {children}
    </motion.div>
  );
}
