import React from 'react';

/**
 * ProfitToggle Component
 * Allows users to switch between Accrual, Cash, and Both profit views
 * 
 * @param {Object} props
 * @param {string} props.value - Current selected view ('accrual', 'cash', 'both')
 * @param {Function} props.onChange - Callback when selection changes
 */
const ProfitToggle = ({ value, onChange }) => {
    return (
        <div className="inline-flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl shadow-sm">
            {/* Accrual Button */}
            <button
                onClick={() => onChange('accrual')}
                className={`
          px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
          ${value === 'accrual'
                        ? 'bg-primary-700 text-white shadow-md transform scale-105'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }
        `}
                title="Business performance including all transactions"
            >
                <span className="flex items-center gap-2">
                    <span>📊</span>
                    <span>Accrual</span>
                </span>
            </button>

            {/* Cash Button */}
            <button
                onClick={() => onChange('cash')}
                className={`
          px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
          ${value === 'cash'
                        ? 'bg-green-500 text-white shadow-md transform scale-105'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }
        `}
                title="Actual cash flow from paid transactions only"
            >
                <span className="flex items-center gap-2">
                    <span>💵</span>
                    <span>Cash</span>
                </span>
            </button>

            {/* Both Button */}
            <button
                onClick={() => onChange('both')}
                className={`
          px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
          ${value === 'both'
                        ? 'bg-accent-500 text-white shadow-md transform scale-105'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }
        `}
                title="Compare both accrual and cash profit"
            >
                <span className="flex items-center gap-2">
                    <span>📈</span>
                    <span>Both</span>
                </span>
            </button>
        </div>
    );
};

export default ProfitToggle;
