import React from 'react';
import { motion } from 'framer-motion';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import '../DatePickerCustom.css';

/**
 * Modern Input Component with icons, validation states, and smooth animations
 */
const Input = ({
  label,
  error,
  success,
  helperText,
  icon,
  rightIcon,
  className = '',
  containerClassName = '',
  type,
  value,
  onChange,
  ...props
}) => {
  const inputStyles = `w-full px-4 py-3 border rounded-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-1 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 ${error
      ? 'border-red-300 dark:border-red-700 focus:border-red-500 focus:ring-red-500'
      : success
        ? 'border-green-300 dark:border-green-700 focus:border-green-500 focus:ring-green-500'
        : 'border-neutral-300 dark:border-neutral-600 focus:border-primary-500 focus:ring-primary-500'
    } ${icon ? 'pl-11' : ''} ${rightIcon ? 'pr-11' : ''}`;

  // Handle date picker
  const isDateInput = type === 'date';
  const dateValue = isDateInput && value ? new Date(value) : null;
  
  const handleDateChange = (date) => {
    if (onChange && date) {
      const formattedDate = date.toISOString().split('T')[0];
      onChange({ target: { value: formattedDate } });
    }
  };

  return (
    <motion.div
      className={`${containerClassName}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {label && (
        <label className="block text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
          {label}
        </label>
      )}
      <div className="relative group">
        {icon && !isDateInput && (
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 dark:text-neutral-500 group-focus-within:text-primary-500 transition-colors z-10">
            {icon}
          </div>
        )}
        
        {isDateInput ? (
          <div className="relative">
            <DatePicker
              selected={dateValue}
              onChange={handleDateChange}
              dateFormat="yyyy-MM-dd"
              className={`${inputStyles} ${className}`}
              wrapperClassName="w-full"
              placeholderText={props.placeholder || "Select date"}
              {...props}
            />
            {icon && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-400 dark:text-neutral-500 pointer-events-none">
                {icon}
              </div>
            )}
          </div>
        ) : (
          <input
            type={type}
            value={value}
            onChange={onChange}
            className={`${inputStyles} ${className}`}
            {...props}
          />
        )}
        
        {rightIcon && !isDateInput && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-400 dark:text-neutral-500">
            {rightIcon}
          </div>
        )}
      </div>
      {error && (
        <motion.p
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center"
        >
          <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </motion.p>
      )}
      {success && (
        <motion.p
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="mt-2 text-sm text-green-600 dark:text-green-400 flex items-center"
        >
          <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          {success}
        </motion.p>
      )}
      {helperText && !error && !success && (
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">{helperText}</p>
      )}
    </motion.div>
  );
};

export default Input;
