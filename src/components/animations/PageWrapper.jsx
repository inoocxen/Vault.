import React from 'react';
import { motion } from 'framer-motion';

export default function PageWrapper({ children, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ 
        opacity: 1, 
        y: 0,
        transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
      }}
      exit={{ 
        opacity: 0, 
        y: -10,
        transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] }
      }}
      className={`w-full pb-24 ${className}`}
    >
      {children}
    </motion.div>
  );
}
