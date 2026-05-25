import React from 'react';
import Badge from './Badge';

/**
 * Modern Table Component with advanced features
 */
const Table = ({ children, className = '', ...props }) => {
  return (
    <div className="overflow-x-auto rounded-xl shadow-lg border border-neutral-200 dark:border-neutral-700">
      <table className={`min-w-full divide-y divide-neutral-200 dark:divide-neutral-700 ${className}`} {...props}>
        {children}
      </table>
    </div>
  );
};

const TableHeader = ({ children, className = '' }) => (
  <thead className={`bg-gradient-to-r from-neutral-50 to-neutral-100 dark:from-neutral-800 dark:to-neutral-700 ${className}`}>
    {children}
  </thead>
);

const TableBody = ({ children, className = '' }) => (
  <tbody className={`bg-white dark:bg-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-700 ${className}`}>
    {children}
  </tbody>
);

const TableRow = ({ children, className = '', hoverable = true, ...props }) => (
  <tr
    className={`${hoverable ? 'hover:bg-neutral-50 dark:hover:bg-neutral-700/50 transition-colors' : ''} ${className}`}
    {...props}
  >
    {children}
  </tr>
);

const TableHead = ({ children, className = '', sortable = false, ...props }) => (
  <th
    className={`px-6 py-4 text-left text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider ${sortable ? 'cursor-pointer select-none hover:bg-neutral-200 dark:hover:bg-neutral-600' : ''
      } ${className}`}
    {...props}
  >
    {children}
  </th>
);

const TableCell = ({ children, className = '', ...props }) => (
  <td className={`px-6 py-4 whitespace-nowrap text-sm text-neutral-900 dark:text-neutral-100 ${className}`} {...props}>
    {children}
  </td>
);

const EmptyState = ({ message = 'No data available', icon, action }) => (
  <tr>
    <td colSpan="100" className="px-6 py-12 text-center">
      <div className="flex flex-col items-center justify-center space-y-3">
        {icon || (
          <svg className="w-16 h-16 text-neutral-300 dark:text-neutral-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
        )}
        <p className="text-neutral-500 dark:text-neutral-400 font-medium">{message}</p>
        {action}
      </div>
    </td>
  </tr>
);

Table.Header = TableHeader;
Table.Body = TableBody;
Table.Row = TableRow;
Table.Head = TableHead;
Table.Cell = TableCell;
Table.EmptyState = EmptyState;

// Helper component for status badges in tables
export const StatusBadge = ({ status }) => {
  const statusMap = {
    completed: { variant: 'success', label: 'Completed' },
    pending: { variant: 'warning', label: 'Pending' },
    'in-progress': { variant: 'info', label: 'In Progress' },
    cancelled: { variant: 'danger', label: 'Cancelled' },
    paid: { variant: 'success', label: 'Paid' },
    unpaid: { variant: 'warning', label: 'Unpaid' },
    overdue: { variant: 'danger', label: 'Overdue' },
  };

  const statusConfig = statusMap[status?.toLowerCase()] || { variant: 'default', label: status };

  return <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>;
};

export default Table;
