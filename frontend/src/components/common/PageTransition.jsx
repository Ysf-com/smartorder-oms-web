import { motion } from "framer-motion";
import { container } from "./pageTransitionVariants";

export default function PageTransition({ children, className = "" }) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </motion.div>
  );
}