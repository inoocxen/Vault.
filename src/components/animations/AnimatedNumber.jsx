import React, { useEffect } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useCurrency } from '../../contexts/CurrencyContext';

export default function AnimatedNumber({ value, duration = 0.8, prefix = '' }) {
  const count = useMotionValue(0);
  const { formatCurrency } = useCurrency();
  
  const formatted = useTransform(count, (latest) => {
    // Determine if the original value has decimals to format correctly
    const hasDecimals = value % 1 !== 0;
    // formatCurrency handles the symbol. But prefix might still be used if needed?
    // Let's just return formatCurrency. We can ignore prefix since formatCurrency has its own.
    return formatCurrency(latest);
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
