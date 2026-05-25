import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, Search, Filter, AlertTriangle, CheckCircle,
  XCircle, RefreshCw, Droplet, Box, Pencil, X,
  ChevronDown, ChevronUp, Tag, Calendar, Truck, CreditCard, SortAsc
} from 'lucide-react';
import api from '../Services/api';

// ─── Formatters ──────────────────────────────────────────────────────────────

const fmtKES = (val) => {
  if (val == null || val === '') return '—';
  return Number(val).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const fmtDate = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d)) return val;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

// ─── Status / type helpers ───────────────────────────────────────────────────

const STATUS_META = {
  in_stock:     { bg: 'bg-green-100 dark:bg-green-900/30',  text: 'text-green-800 dark:text-green-300',  icon: CheckCircle,  label: 'In Stock',     border: 'border-l-green-500',  dot: 'bg-green-500' },
  low_stock:    { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-800 dark:text-yellow-300', icon: AlertTriangle, label: 'Low Stock',    border: 'border-l-yellow-400', dot: 'bg-yellow-400' },
  out_of_stock: { bg: 'bg-red-100 dark:bg-red-900/30',      text: 'text-red-800 dark:text-red-300',      icon: XCircle,      label: 'Out of Stock', border: 'border-l-red-500',    dot: 'bg-red-500' },
};

const iconColorForStatus = {
  in_stock:     'text-green-500',
  low_stock:    'text-yellow-500',
  out_of_stock: 'text-red-500',
};

const StatusBadge = ({ status }) => {
  const meta = STATUS_META[status] || STATUS_META.out_of_stock;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${meta.bg} ${meta.text}`}>
      <Icon className="w-3.5 h-3.5" />{meta.label}
    </span>
  );
};

// ─── Sort helpers ────────────────────────────────────────────────────────────

const STATUS_ORDER = { out_of_stock: 0, low_stock: 1, in_stock: 2 };

const SORT_OPTIONS = [
  { value: 'name_asc',    label: 'Name A→Z' },
  { value: 'name_desc',   label: 'Name Z→A' },
  { value: 'stock_asc',   label: 'Stock Low→High' },
  { value: 'stock_desc',  label: 'Stock High→Low' },
  { value: 'status',      label: 'Status (critical first)' },
];

const applySortOrder = (parts, sortKey) => {
  const copy = [...parts];
  switch (sortKey) {
    case 'name_asc':   return copy.sort((a, b) => a.part_name.localeCompare(b.part_name));
    case 'name_desc':  return copy.sort((a, b) => b.part_name.localeCompare(a.part_name));
    case 'stock_asc':  return copy.sort((a, b) => (a.stock_quantity ?? 0) - (b.stock_quantity ?? 0));
    case 'stock_desc': return copy.sort((a, b) => (b.stock_quantity ?? 0) - (a.stock_quantity ?? 0));
    case 'status':     return copy.sort((a, b) => (STATUS_ORDER[a.stock_status] ?? 2) - (STATUS_ORDER[b.stock_status] ?? 2));
    default:           return copy;
  }
};

// ─── Batch table inside expanded accordion row ───────────────────────────────

const BatchTable = ({ batches }) => {
  if (!batches || batches.length === 0) {
    return (
      <p className="text-sm text-gray-400 dark:text-gray-500 italic py-2">
        No batch records found.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-600">
            <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">
              <span className="inline-flex items-center gap-1"><Tag className="w-3 h-3" /> Batch</span>
            </th>
            <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">
              Qty Remaining
            </th>
            <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">
              <span className="inline-flex items-center gap-1 justify-end"><CreditCard className="w-3 h-3" /> Buy Price</span>
            </th>
            <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">
              <span className="inline-flex items-center gap-1"><Calendar className="w-3 h-3" /> Purchase Date</span>
            </th>
            <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">
              <span className="inline-flex items-center gap-1"><Truck className="w-3 h-3" /> Supplier</span>
            </th>
            <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">
              Payment
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {batches.map((batch) => {
            const exhausted = Number(batch.quantity_remaining) === 0;
            return (
              <tr
                key={batch.id}
                className={`${exhausted ? 'opacity-50' : 'hover:bg-gray-50 dark:hover:bg-gray-700/40'} transition-colors`}
              >
                <td className="py-2 px-3 font-mono text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                  {batch.batch_number || '—'}
                  {exhausted && (
                    <span className="ml-2 px-1.5 py-0.5 bg-gray-200 dark:bg-gray-600 text-gray-500 dark:text-gray-400 rounded text-xs">
                      Exhausted
                    </span>
                  )}
                </td>
                <td className={`py-2 px-3 text-right font-semibold whitespace-nowrap ${
                  exhausted
                    ? 'line-through text-gray-400 dark:text-gray-500'
                    : 'text-green-600 dark:text-green-400'
                }`}>
                  {batch.quantity_remaining ?? '—'}
                </td>
                <td className="py-2 px-3 text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">
                  KES {fmtKES(batch.buying_price)}
                </td>
                <td className="py-2 px-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                  {fmtDate(batch.date_of_purchase)}
                </td>
                <td className="py-2 px-3 text-gray-700 dark:text-gray-300 whitespace-nowrap max-w-[160px] truncate">
                  {batch.supplier_name || '—'}
                </td>
                <td className="py-2 px-3 text-gray-600 dark:text-gray-400 whitespace-nowrap capitalize">
                  {batch.payment_method || '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

// ─── Accordion part row ──────────────────────────────────────────────────────

const PartRow = ({ part, onEdit }) => {
  const [open, setOpen] = useState(false);
  const isLiquid = part.part_type === 'liquid';
  const meta = STATUS_META[part.stock_status] || STATUS_META.out_of_stock;
  const iconColor = iconColorForStatus[part.stock_status] || 'text-gray-400';
  const batchCount = part.batches ? part.batches.length : 0;

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 border-l-4 ${meta.border} overflow-hidden`}>
      {/* Collapsed header row — always visible */}
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors text-left"
      >
        {/* Icon circle */}
        <div className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-700`}>
          {isLiquid
            ? <Droplet className={`w-4.5 h-4.5 w-[18px] h-[18px] ${iconColor}`} />
            : <Box className={`w-4.5 h-4.5 w-[18px] h-[18px] ${iconColor}`} />
          }
        </div>

        {/* Name + code */}
        <div className="flex-1 min-w-0">
          <span className="font-semibold text-gray-900 dark:text-white text-sm truncate block leading-snug">
            {part.part_name}
          </span>
          <span className="text-xs text-gray-400 dark:text-gray-500 font-mono">{part.part_code}</span>
        </div>

        {/* Right section */}
        <div className="flex-shrink-0 flex items-center gap-3 ml-2">
          {/* Quantity */}
          <div className="text-right hidden sm:block">
            <span className={`text-lg font-bold leading-none ${
              part.stock_quantity <= 0
                ? 'text-red-600 dark:text-red-400'
                : part.stock_quantity <= part.reorder_level
                ? 'text-yellow-600 dark:text-yellow-400'
                : 'text-green-600 dark:text-green-400'
            }`}>
              {part.stock_quantity ?? '—'}
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-500 ml-1">{isLiquid ? 'L' : 'pcs'}</span>
          </div>

          {/* Batch count pill */}
          {batchCount > 0 && (
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-medium whitespace-nowrap">
              {batchCount} {batchCount === 1 ? 'batch' : 'batches'}
            </span>
          )}

          {/* Status badge */}
          <StatusBadge status={part.stock_status} />

          {/* Chevron */}
          <div className="text-gray-400 dark:text-gray-500 ml-1">
            {open
              ? <ChevronUp className="w-4 h-4" />
              : <ChevronDown className="w-4 h-4" />
            }
          </div>
        </div>
      </button>

      {/* Expanded section — animated */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-gray-100 dark:border-gray-700 px-4 py-4 space-y-4">
              {/* Description (if any) */}
              {part.description && (
                <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                  {part.description}
                </p>
              )}

              {/* Mobile-only quick stats */}
              <div className="flex items-center gap-4 sm:hidden">
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Stock</p>
                  <p className={`font-bold ${part.stock_quantity <= 0 ? 'text-red-600 dark:text-red-400' : part.stock_quantity <= part.reorder_level ? 'text-yellow-600 dark:text-yellow-400' : 'text-green-600 dark:text-green-400'}`}>
                    {part.stock_quantity ?? '—'} {isLiquid ? 'L' : 'pcs'}
                  </p>
                </div>
                {batchCount > 0 && (
                  <div>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Batches</p>
                    <p className="font-bold text-gray-700 dark:text-gray-300">{batchCount}</p>
                  </div>
                )}
              </div>

              {/* Batch table */}
              <div>
                <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                  Batch History
                </h4>
                <BatchTable batches={part.batches} />
              </div>

              {/* Edit button */}
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onEdit(part); }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 hover:bg-primary-100 dark:hover:bg-primary-900/50 transition-colors text-xs font-medium"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit Part Details
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────

const StockInventory = () => {
  const [inventory, setInventory] = useState({ in_stock: [], low_stock: [], out_of_stock: [] });
  const [summary, setSummary] = useState({ in_stock_count: 0, low_stock_count: 0, out_of_stock_count: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Search — internal value updates immediately; debounced value triggers API call
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Filter pills
  const [statusFilter, setStatusFilter] = useState('all');   // all | in_stock | low_stock | out_of_stock
  const [typeFilter, setTypeFilter] = useState('all');        // all | solid | liquid

  // Sort
  const [sortKey, setSortKey] = useState('name_asc');

  // Auto-refresh
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);

  // Debounce search input → debouncedSearch (300ms)
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  // ── API fetch ──
  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      // part_type filter sent to backend only when a specific type is selected
      if (typeFilter !== 'all') params.part_type = typeFilter;

      const response = await api.parts.getStockInventory(params);

      if (response.success) {
        setInventory(response.data.inventory);
        setSummary(response.data.summary);
      } else {
        setError(response.message || 'Failed to load inventory');
      }
    } catch (err) {
      console.error('StockInventory fetch error:', err);
      setError(err.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, typeFilter]);

  // Fetch on mount and whenever debounced search or type filter changes
  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  // Auto-refresh every 30s
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(fetchInventory, 30000);
    return () => clearInterval(id);
  }, [autoRefresh, fetchInventory]);

  // ── Edit handlers ──
  const openEdit = (part) => {
    setEditingPart(part);
    setEditFormData({
      part_name:         part.part_name || '',
      part_code:         part.part_code || '',
      description:       part.description || '',
      selling_price_min: part.selling_price_min || '',
      selling_price_max: part.selling_price_max || '',
      reorder_level:     part.reorder_level || '',
      litres:            part.litres || '',
    });
    setEditError(null);
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    setEditError(null);
    try {
      const payload = { ...editFormData };
      ['selling_price_min', 'selling_price_max', 'reorder_level', 'litres'].forEach((k) => {
        if (payload[k] !== '' && payload[k] !== undefined) payload[k] = parseFloat(payload[k]);
        else delete payload[k];
      });
      await api.parts.update(editingPart.id, payload);
      setEditModalOpen(false);
      fetchInventory();
    } catch (err) {
      setEditError(err.response?.data?.message || err.message || 'Failed to update part');
    } finally {
      setEditLoading(false);
    }
  };

  // ── Client-side filtering + sorting ──
  // Combines all parts from the three backend buckets, applies local search +
  // status/type pill filters, then sorts, then re-buckets for the display sections.
  const allParts = useMemo(
    () => [...inventory.out_of_stock, ...inventory.low_stock, ...inventory.in_stock],
    [inventory]
  );

  const clientFiltered = useMemo(() => {
    const term = searchInput.trim().toLowerCase();

    return allParts.filter((part) => {
      // Status pill filter
      if (statusFilter !== 'all' && part.stock_status !== statusFilter) return false;
      // Type pill filter
      if (typeFilter !== 'all' && part.part_type !== typeFilter) return false;
      // Client-side search (instant feel while debounce is pending)
      if (term) {
        const inBasic =
          (part.part_name || '').toLowerCase().includes(term) ||
          (part.part_code || '').toLowerCase().includes(term) ||
          (part.description || '').toLowerCase().includes(term);

        const inBatches = (part.batches || []).some(
          (b) =>
            (b.supplier_name || '').toLowerCase().includes(term) ||
            (b.batch_number || '').toLowerCase().includes(term)
        );

        if (!inBasic && !inBatches) return false;
      }
      return true;
    });
  }, [allParts, statusFilter, typeFilter, searchInput]);

  const sortedParts = useMemo(
    () => applySortOrder(clientFiltered, sortKey),
    [clientFiltered, sortKey]
  );

  // Re-bucket after client filtering for summary counts
  const displayCounts = useMemo(() => ({
    total:        sortedParts.length,
    in_stock:     sortedParts.filter(p => p.stock_status === 'in_stock').length,
    low_stock:    sortedParts.filter(p => p.stock_status === 'low_stock').length,
    out_of_stock: sortedParts.filter(p => p.stock_status === 'out_of_stock').length,
  }), [sortedParts]);

  const totalParts = summary.in_stock_count + summary.low_stock_count + summary.out_of_stock_count;

  // ─── Pill button helper ───
  const Pill = ({ active, onClick, children, colorClass = '' }) => (
    <button
      type="button"
      onClick={onClick}
      className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
        active
          ? colorClass || 'bg-primary-700 dark:bg-primary-600 text-white'
          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
      }`}
    >
      {children}
    </button>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-primary-700 dark:bg-primary-600 p-3 rounded-lg">
            <Package className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Stock Inventory</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">Real-time parts availability</p>
          </div>
        </div>
        <button
          onClick={fetchInventory}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 text-gray-700 dark:text-gray-300"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* ── Error banner ── */}
      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Parts',   value: totalParts,                    icon: Package,       color: 'text-primary-600 dark:text-primary-400' },
          { label: 'In Stock',      value: summary.in_stock_count,        icon: CheckCircle,   color: 'text-green-600 dark:text-green-400' },
          { label: 'Low Stock',     value: summary.low_stock_count,       icon: AlertTriangle, color: 'text-yellow-600 dark:text-yellow-400' },
          { label: 'Out of Stock',  value: summary.out_of_stock_count,    icon: XCircle,       color: 'text-red-600 dark:text-red-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
              </div>
              <Icon className={`w-8 h-8 ${color}`} />
            </div>
          </div>
        ))}
      </div>

      {/* ── Search bar ── */}
      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
        <input
          type="text"
          placeholder="Search by name, code, supplier, or batch number..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-full pl-12 pr-12 py-3 text-base border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 shadow-sm transition-shadow focus:shadow-md"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => setSearchInput('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── Filter pills + sort + auto-refresh ── */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6 space-y-3">
        {/* Status pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <Pill active={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>All</Pill>
          <Pill
            active={statusFilter === 'in_stock'}
            onClick={() => setStatusFilter(statusFilter === 'in_stock' ? 'all' : 'in_stock')}
            colorClass="bg-green-600 dark:bg-green-700 text-white"
          >
            In Stock
          </Pill>
          <Pill
            active={statusFilter === 'low_stock'}
            onClick={() => setStatusFilter(statusFilter === 'low_stock' ? 'all' : 'low_stock')}
            colorClass="bg-yellow-500 dark:bg-yellow-600 text-white"
          >
            Low Stock
          </Pill>
          <Pill
            active={statusFilter === 'out_of_stock'}
            onClick={() => setStatusFilter(statusFilter === 'out_of_stock' ? 'all' : 'out_of_stock')}
            colorClass="bg-red-600 dark:bg-red-700 text-white"
          >
            Out of Stock
          </Pill>

          {/* Divider */}
          <span className="w-px h-5 bg-gray-200 dark:bg-gray-600 mx-1" />

          <Pill
            active={typeFilter === 'solid'}
            onClick={() => setTypeFilter(typeFilter === 'solid' ? 'all' : 'solid')}
            colorClass="bg-gray-700 dark:bg-gray-500 text-white"
          >
            <span className="inline-flex items-center gap-1"><Box className="w-3.5 h-3.5" /> Solid</span>
          </Pill>
          <Pill
            active={typeFilter === 'liquid'}
            onClick={() => setTypeFilter(typeFilter === 'liquid' ? 'all' : 'liquid')}
            colorClass="bg-primary-700 dark:bg-primary-600 text-white"
          >
            <span className="inline-flex items-center gap-1"><Droplet className="w-3.5 h-3.5" /> Liquid</span>
          </Pill>
        </div>

        {/* Sort + auto-refresh row */}
        <div className="flex items-center gap-3 flex-wrap pt-1 border-t border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <SortAsc className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value)}
              className="text-sm px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:outline-none"
            >
              {SORT_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`ml-auto px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-colors text-sm font-medium ${
              autoRefresh
                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
            Auto-refresh {autoRefresh ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* ── Content ── */}
      {loading && sortedParts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <RefreshCw className="w-8 h-8 text-primary-600 dark:text-primary-400 animate-spin" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">Loading inventory...</p>
        </div>
      ) : sortedParts.length === 0 && !error ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-400">
          <Package className="w-12 h-12" />
          <p className="text-lg font-medium">No parts found</p>
          <p className="text-sm">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Filtered count hint */}
          {(searchInput.trim() || statusFilter !== 'all' || typeFilter !== 'all') && (
            <p className="text-sm text-gray-500 dark:text-gray-400 pb-1">
              Showing <span className="font-semibold text-gray-700 dark:text-gray-200">{sortedParts.length}</span> of {totalParts} parts
            </p>
          )}

          <AnimatePresence>
            {sortedParts.map((part) => (
              <motion.div
                key={part.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
              >
                <PartRow part={part} onEdit={openEdit} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* ── Edit Part Modal ── */}
      <AnimatePresence>
        {editModalOpen && editingPart && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setEditModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg p-6 z-10"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Edit — {editingPart.part_name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2 mb-4">
                Stock quantity and buying price are managed through batch operations to protect FIFO integrity.
              </p>

              {editError && (
                <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-lg px-3 py-2 mb-4">
                  {editError}
                </p>
              )}

              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Part Name</label>
                    <input
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm"
                      value={editFormData.part_name}
                      onChange={(e) => setEditFormData(p => ({ ...p, part_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Part Code</label>
                    <input
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm"
                      value={editFormData.part_code}
                      onChange={(e) => setEditFormData(p => ({ ...p, part_code: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                  <input
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm"
                    value={editFormData.description}
                    onChange={(e) => setEditFormData(p => ({ ...p, description: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sell Price (Clients) KSh</label>
                    <input
                      type="number" step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm"
                      value={editFormData.selling_price_min}
                      onChange={(e) => setEditFormData(p => ({ ...p, selling_price_min: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sell Price (Orgs) KSh</label>
                    <input
                      type="number" step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm"
                      value={editFormData.selling_price_max}
                      onChange={(e) => setEditFormData(p => ({ ...p, selling_price_max: e.target.value }))}
                    />
                  </div>
                </div>

                {editingPart.part_type === 'solid' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reorder Level</label>
                    <input
                      type="number" step="1"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm"
                      value={editFormData.reorder_level}
                      onChange={(e) => setEditFormData(p => ({ ...p, reorder_level: e.target.value }))}
                    />
                  </div>
                )}

                {editingPart.part_type === 'liquid' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Litres</label>
                    <input
                      type="number" step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm"
                      value={editFormData.litres}
                      onChange={(e) => setEditFormData(p => ({ ...p, litres: e.target.value }))}
                    />
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 text-sm font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editLoading}
                    className="px-4 py-2 rounded-lg bg-primary-700 hover:bg-primary-800 text-white text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {editLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default StockInventory;
