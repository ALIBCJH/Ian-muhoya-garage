import React from 'react';
import Card from './ui/Card';

/**
 * DualProfitSummary Component
 * Displays accrual profit, cash profit, and outstanding credits side by side
 * 
 * @param {Object} props
 * @param {number} props.accrualProfit - Total accrual profit
 * @param {number} props.cashProfit - Total cash profit
 * @param {number} props.difference - Difference between accrual and cash
 * @param {Function} props.formatCurrency - Function to format currency values
 */
const DualProfitSummary = ({ accrualProfit, cashProfit, difference, formatCurrency }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Accrual Profit Card */}
            <Card className="border-2 border-primary-200 dark:border-primary-700 bg-gradient-to-br from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20">
                <Card.Body className="text-center py-6">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
                            Accrual Profit
                        </h3>
                        <div
                            className="group relative cursor-help"
                            title="Business performance including all transactions"
                        >
                            <svg
                                className="w-5 h-5 text-neutral-500 dark:text-neutral-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                            <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block w-64 p-2 bg-neutral-800 text-white text-xs rounded shadow-lg z-10">
                                Business performance including all transactions regardless of payment status
                            </div>
                        </div>
                    </div>
                    <div className="text-4xl font-bold text-primary-600 dark:text-primary-400 mb-2" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatCurrency(accrualProfit)}
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">
                        Total business profitability
                    </p>
                </Card.Body>
            </Card>

            {/* Cash Profit Card */}
            <Card className="border-2 border-green-200 dark:border-green-700 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
                <Card.Body className="text-center py-6">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
                            Cash Profit
                        </h3>
                        <div
                            className="group relative cursor-help"
                            title="Actual cash flow from paid transactions only"
                        >
                            <svg
                                className="w-5 h-5 text-neutral-500 dark:text-neutral-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                            <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block w-64 p-2 bg-neutral-800 text-white text-xs rounded shadow-lg z-10">
                                Actual cash in hand from paid services and paid supplier invoices
                            </div>
                        </div>
                    </div>
                    <div className="text-4xl font-bold text-green-600 dark:text-green-400 mb-2" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatCurrency(cashProfit)}
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">
                        Actual cash in hand
                    </p>
                </Card.Body>
            </Card>

            {/* Outstanding Credits Card */}
            <Card className={`border-2 ${difference >= 0
                    ? 'border-amber-200 dark:border-amber-700 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20'
                    : 'border-red-200 dark:border-red-700 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20'
                }`}>
                <Card.Body className="text-center py-6">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
                            Outstanding Credits
                        </h3>
                        <div
                            className="group relative cursor-help"
                            title="Difference between accrual and cash profit"
                        >
                            <svg
                                className="w-5 h-5 text-neutral-500 dark:text-neutral-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                            <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block w-64 p-2 bg-neutral-800 text-white text-xs rounded shadow-lg z-10">
                                Pending collections from customers and payments to suppliers
                            </div>
                        </div>
                    </div>
                    <div className={`text-4xl font-bold mb-2 ${difference >= 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-red-600 dark:text-red-400'
                        }`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatCurrency(Math.abs(difference))}
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">
                        {difference >= 0 ? 'Pending collections/payments' : 'Over-collected'}
                    </p>
                </Card.Body>
            </Card>
        </div>
    );
};

export default DualProfitSummary;
