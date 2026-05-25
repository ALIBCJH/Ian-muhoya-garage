import React from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import './DatePickerCustom.css'; // Custom styles for dark mode

const DatePickerInput = ({ 
  selected, 
  onChange, 
  placeholder = "Select date",
  className = "",
  minDate = null,
  maxDate = null,
  disabled = false,
  required = false,
  ...props 
}) => {
  return (
    <div className="relative">
      <DatePicker
        selected={selected}
        onChange={onChange}
        minDate={minDate}
        maxDate={maxDate}
        disabled={disabled}
        required={required}
        dateFormat="yyyy-MM-dd"
        placeholderText={placeholder}
        className={`w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition ${className}`}
        wrapperClassName="w-full"
        {...props}
      />
      <svg 
        className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-neutral-400 dark:text-neutral-500 pointer-events-none" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    </div>
  );
};

export default DatePickerInput;
