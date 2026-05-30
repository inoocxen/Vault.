import React, { useEffect } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';

export default function AnimatedNumber({ value, duration = 0.8, prefix = '' }) {
  const count = useMotionValue(0);
  
  const formatted = useTransform(count, (latest) => {
    // Determine if the original value has decimals to format correctly
    const hasDecimals = value % 1 !== 0;
    const formattedNumber = latest.toLocaleString('en-US', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    });
    return `${prefix}${formattedNumber}`;
  });

  useEffect(() => {
    const controls = animate(count, value, { 
      duration: duration, 
      ease: "easeOut" 
    });
    return controls.stop;
  }, [value, duration, count]);

  return <motion.span>{formatted}</motion.span>;
}
