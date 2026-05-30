import React from 'react';
import { motion } from 'framer-motion';

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { 
    opacity: 1, 
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 24 }
  }
};

export default function AnimatedListItem({ children, className = "", as = "div" }) {
  const Component = motion[as] || motion.div;
  return (
    <Component
      variants={itemVariants}
      className={className}
    >
      {children}
    </Component>
  );
}
