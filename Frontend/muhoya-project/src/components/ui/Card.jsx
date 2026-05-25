import React from 'react';
import { motion } from 'framer-motion';

/**
 * Modern Card Component with hover effects and animations
 */
const Card = ({
  children,
  className = '',
  hoverable = false,
  gradient = false,
  glass = false,
  ...props
}) => {
  const baseStyles = 'bg-white dark:bg-neutral-800 rounded-2xl shadow-soft overflow-hidden transition-all duration-300 border border-neutral-100 dark:border-neutral-700';
  const hoverStyles = hoverable ? 'hover:shadow-soft-lg hover:-translate-y-1 cursor-pointer' : '';
  const gradientStyles = gradient ? 'bg-gradient-to-br from-white to-neutral-50 dark:from-neutral-800 dark:to-neutral-900' : '';
  const glassStyles = glass ? 'glass dark:glass-dark' : '';

  const CardComponent = hoverable ? motion.div : 'div';
  const motionProps = hoverable ? {
    whileHover: { y: -4, scale: 1.01 },
    transition: { duration: 0.2 }
  } : {};

  return (
    <CardComponent
      className={`${baseStyles} ${hoverStyles} ${gradientStyles} ${glassStyles} ${className}`}
      {...motionProps}
      {...props}
    >
      {children}
    </CardComponent>
  );
};

const CardHeader = ({ children, className = '' }) => (
  <div className={`px-6 py-4 border-b border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 ${className}`}>
    {children}
  </div>
);

const CardBody = ({ children, className = '' }) => (
  <div className={`px-6 py-5 ${className}`}>
    {children}
  </div>
);

const CardFooter = ({ children, className = '' }) => (
  <div className={`px-6 py-4 border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 ${className}`}>
    {children}
  </div>
);

Card.Header = CardHeader;
Card.Body = CardBody;
Card.Footer = CardFooter;

export default Card;
