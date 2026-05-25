import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../Services/api";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { CardSkeleton } from "./ui/Skeleton";
import { useToast } from "../hooks/useToast";
import PendingServicesSection from "./PendingServicesSection";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MONTH_NAMES = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];

const getAvailableMonths = () => {
  const months = [];
  let d = new Date(2026, 0);
  const now = new Date();
  while (d.getFullYear() < now.getFullYear() || d.getMonth() <= now.getMonth()) {
    months.push({ year: d.getFullYear(), month: d.getMonth() });
    d = new Date(d.getFullYear(), d.getMonth() + 1);
  }
  return months;
};

const getMonthDateRange = (monthObj) => {
  if (!monthObj) return {};
  const { year, month } = monthObj;
  return {
    start_date: new Date(year, month, 1).toISOString().split('T')[0],
    end_date: new Date(year, month + 1, 0).toISOString().split('T')[0],
  };
};

const formatMonthLabel = (m) => `${MONTH_NAMES[m.month].slice(0, 3)} ${m.year}`;

// ─── MonthSelector ────────────────────────────────────────────────────────────

const MonthSelector = ({ selectedMonth, onSelect }) => {
  const months = getAvailableMonths();
  return (
    <div className="bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 p-4">
      <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-3">
        Filter by Month
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onSelect(null)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
            !selectedMonth
              ? 'bg-primary-600 text-white shadow-sm'
              : 'bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-600'
          }`}
        >
          All Time
        </button>
        {months.map(m => {
          const isActive = selectedMonth?.year === m.year && selectedMonth?.month === m.month;
          return (
            <button
              key={`${m.year}-${m.month}`}
              onClick={() => onSelect(m)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                isActive
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-600'
              }`}
            >
              {formatMonthLabel(m)}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ─── StatCard ─────────────────────────────────────────────────────────────────

const StatCard = ({ label, value, color = "text-neutral-900 dark:text-neutral-100", icon, highlightClass }) => (
  <div className={`bg-white dark:bg-neutral-800 rounded-xl border p-4 ${highlightClass || 'border-neutral-200 dark:border-neutral-700'}`}>
    {icon && <div className="text-2xl mb-1">{icon}</div>}
    <div className={`text-xl sm:text-2xl font-bold ${color}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {value}
    </div>
    <div className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1">{label}</div>
  </div>
);

// ─── TransactionsTable ────────────────────────────────────────────────────────

const TransactionsTable = ({ services, formatCurrency, formatDate, showOwner = true }) => {
  if (!services || services.length === 0) {
    return (
      <div className="text-center py-8 text-neutral-500 dark:text-neutral-400">
        No transactions in this period
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60">
            <th className="text-left py-2.5 px-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">Date</th>
            <th className="text-left py-2.5 px-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">Vehicle</th>
            {showOwner && <th className="text-left py-2.5 px-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">Owner</th>}
            <th className="text-left py-2.5 px-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">Type</th>
            <th className="text-right py-2.5 px-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">Amount</th>
            <th className="text-right py-2.5 px-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">Parts Cost</th>
            <th className="text-right py-2.5 px-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">Labour</th>
            <th className="text-right py-2.5 px-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">Profit</th>
            <th className="text-left py-2.5 px-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">Payment</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
          {services.map((s) => {
            const profit = parseFloat(s.accrual_profit ?? s.total_profit ?? 0);
            const isCredit = s.payment_status === 'credit';
            return (
              <tr key={s.service_id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                <td className="py-2.5 px-3 text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                  {formatDate(s.service_date)}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="font-medium text-neutral-900 dark:text-neutral-100">{s.registration_number}</div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">{s.make_model}</div>
                </td>
                {showOwner && (
                  <td className="py-2.5 px-3 text-neutral-700 dark:text-neutral-300 whitespace-nowrap max-w-[150px] truncate">
                    {s.owner_name || '—'}
                  </td>
                )}
                <td className="py-2.5 px-3 whitespace-nowrap">
                  {s.owner_type === 'organization'
                    ? <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">Org</span>
                    : <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300">Walk-in</span>
                  }
                </td>
                <td className="py-2.5 px-3 text-right font-medium text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                  {formatCurrency(s.total_amount || 0)}
                </td>
                <td className="py-2.5 px-3 text-right text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                  {formatCurrency(s.accrual_parts_cost || 0)}
                </td>
                <td className="py-2.5 px-3 text-right text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                  {formatCurrency(s.labour_cost || 0)}
                </td>
                <td className={`py-2.5 px-3 text-right font-semibold whitespace-nowrap ${profit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {formatCurrency(profit)}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  {isCredit
                    ? <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">On Credit</span>
                    : <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">Paid</span>
                  }
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

// ─── EntityBreakdownRow — accordion for per-org / per-client ──────────────────

const EntityBreakdownRow = ({ name, services, formatCurrency, formatDate }) => {
  const [open, setOpen] = useState(false);

  const totalRevenue = services.reduce((sum, r) => sum + parseFloat(r.total_amount || 0), 0);
  const totalProfit  = services.reduce((sum, r) => sum + parseFloat(r.accrual_profit ?? r.total_profit ?? 0), 0);
  const creditCount  = services.filter(r => r.payment_status === 'credit').length;

  return (
    <div className="border border-neutral-200 dark:border-neutral-700 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(p => !p)}
        className="w-full flex items-center justify-between px-4 py-4 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700/50 transition-colors text-left"
      >
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">{name}</span>
          <span className="px-2 py-0.5 bg-neutral-100 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 rounded-full text-xs font-medium">
            {services.length} service{services.length !== 1 ? 's' : ''}
          </span>
          {creditCount > 0 && (
            <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full text-xs font-medium">
              {creditCount} on credit
            </span>
          )}
        </div>
        <div className="flex items-center gap-6 flex-shrink-0 ml-4">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Revenue</div>
            <div className="font-semibold text-neutral-900 dark:text-neutral-100" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatCurrency(totalRevenue)}
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Profit</div>
            <div className={`font-semibold ${totalProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatCurrency(totalProfit)}
            </div>
          </div>
          <span className="text-neutral-400 dark:text-neutral-500 text-sm ml-1">
            {open ? '▲' : '▼'}
          </span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-neutral-100 dark:border-neutral-700 px-2 py-3">
              <TransactionsTable
                services={services}
                formatCurrency={formatCurrency}
                formatDate={formatDate}
                showOwner={false}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── SingleReportView ─────────────────────────────────────────────────────────

const SingleReportView = ({ reportType, orgVehicles, clientVehicles, profitData, formatCurrency, formatDate, supplierCredit }) => {
  const [search, setSearch] = useState('');

  if (!profitData) return <CardSkeleton />;

  const accrual    = profitData.accrual    || {};
  const difference = profitData.difference || {};
  const allServices = accrual.services || [];

  const orgServices    = allServices.filter(s => s.owner_type === 'organization');
  const clientServices = allServices.filter(s => s.owner_type === 'client');

  const displayServices = reportType === 'full' ? allServices
    : reportType === 'organizations' ? orgServices
    : clientServices;

  // Group by entity name for the breakdown accordion
  const entityMap = useMemo(() => {
    const map = {};
    displayServices.forEach(s => {
      const key = s.owner_name || 'Unknown';
      if (!map[key]) map[key] = [];
      map[key].push(s);
    });
    return map;
  }, [displayServices]);

  const filteredEntities = useMemo(() => {
    const entries = Object.entries(entityMap);
    if (!search.trim()) return entries;
    const term = search.toLowerCase();
    return entries.filter(([name]) => name.toLowerCase().includes(term));
  }, [entityMap, search]);

  const totalVehicles = reportType === 'full'
    ? (orgVehicles?.length || 0) + (clientVehicles?.length || 0)
    : reportType === 'organizations'
      ? (orgVehicles?.length || 0)
      : (clientVehicles?.length || 0);

  // ── Full Garage Report ──
  if (reportType === 'full') {
    const netProfit   = accrual.net_profit   || 0;
    const grossProfit = accrual.gross_profit || 0;
    const expenses    = accrual.total_expenses || 0;
    const unpaid      = difference.revenue || 0;
    const partsRevenue = (accrual.total_revenue || 0)
      - (accrual.total_labour_revenue || 0)
      - (accrual.other_services_profit || 0);

    return (
      <div className="space-y-8">
        {/* Revenue sources */}
        <div>
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-4">Revenue Sources</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard icon="📊" label="Total Revenue"    value={formatCurrency(accrual.total_revenue || 0)}           color="text-primary-600 dark:text-primary-400" />
            <StatCard icon="🔧" label="Labour Revenue"   value={formatCurrency(accrual.total_labour_revenue || 0)}    color="text-blue-600 dark:text-blue-400" />
            <StatCard icon="🔩" label="Parts Revenue"    value={formatCurrency(partsRevenue)}                         color="text-indigo-600 dark:text-indigo-400" />
            <StatCard icon="🛠️" label="Other Services"   value={formatCurrency(accrual.other_services_profit || 0)}  color="text-amber-600 dark:text-amber-400" />
          </div>
        </div>

        {/* Costs */}
        <div>
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-4">Costs & Deductions</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <StatCard icon="📦" label="Parts Cost"                  value={formatCurrency(accrual.total_parts_cost || 0)} color="text-red-600 dark:text-red-400" />
            <StatCard icon="🧾" label="Operating Expenses"          value={formatCurrency(expenses)}                      color="text-red-600 dark:text-red-400" />
            <StatCard icon="⏳" label="Unpaid Invoices (On Credit)" value={formatCurrency(unpaid)}                        color="text-amber-600 dark:text-amber-400" />
          </div>
        </div>

        {/* Supplier Credit Alert — only shown when there are outstanding credit batches */}
        {supplierCredit?.total > 0 && (
          <div className="rounded-xl border-2 border-amber-300 dark:border-amber-600 bg-amber-50 dark:bg-amber-900/20 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="text-2xl">⚠️</span>
                <div>
                  <p className="font-bold text-amber-800 dark:text-amber-300 text-lg">
                    Outstanding Supplier Credit
                  </p>
                  <p className="text-amber-700 dark:text-amber-400 text-sm mt-0.5">
                    {supplierCredit.batches.length} unpaid {supplierCredit.batches.length === 1 ? 'batch' : 'batches'} from suppliers — parts cost is already included in profit above.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 sm:flex-shrink-0">
                <div className="text-right">
                  <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                    {formatCurrency(supplierCredit.total)}
                  </p>
                  <p className="text-xs text-amber-600 dark:text-amber-400">owed to suppliers</p>
                </div>
                <a
                  href="/supplier-credits"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  Pay Now →
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Profit summary */}
        <div>
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-4">Profit Breakdown</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <StatCard icon="🏢" label="Organization Profit" value={formatCurrency(accrual.org_profit    || 0)} color="text-primary-600 dark:text-primary-400" />
            <StatCard icon="👤" label="Walk-in Profit"      value={formatCurrency(accrual.walkin_profit || 0)} color="text-purple-600 dark:text-purple-400" />
            <StatCard icon="🛠️" label="Other Services"      value={formatCurrency(accrual.other_services_profit || 0)} color="text-amber-600 dark:text-amber-400" />
          </div>

          {/* Net Profit hero card */}
          <div className={`rounded-xl border-2 p-6 text-center ${netProfit >= 0
            ? 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-700'
            : 'bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 border-red-200 dark:border-red-700'
          }`}>
            <div className="text-4xl mb-2">{netProfit >= 0 ? '💰' : '📉'}</div>
            <div
              className={`text-3xl font-bold ${netProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatCurrency(netProfit)}
            </div>
            <div className="text-sm text-neutral-700 dark:text-neutral-300 mt-2 font-medium">
              Net Profit (After Expenses)
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Gross {formatCurrency(grossProfit)} − Expenses {formatCurrency(expenses)}
            </div>
          </div>
        </div>

        {/* Transactions table */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">All Transactions</h3>
            <span className="px-2.5 py-0.5 bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-full text-sm font-medium">
              {allServices.length}
            </span>
          </div>
          <div className="bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden">
            <TransactionsTable
              services={allServices}
              formatCurrency={formatCurrency}
              formatDate={formatDate}
              showOwner={true}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── Organization / Walk-in breakdown view ──
  const isOrg = reportType === 'organizations';
  const entityLabel = isOrg ? 'organizations' : 'walk-in clients';

  const displayRevenue = displayServices.reduce((sum, r) => sum + parseFloat(r.total_amount || 0), 0);
  const displayProfit  = displayServices.reduce((sum, r) => sum + parseFloat(r.accrual_profit ?? r.total_profit ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={isOrg ? '🏢' : '👤'} label="Total Vehicles"  value={totalVehicles}                         color="text-neutral-900 dark:text-neutral-100" />
        <StatCard icon="🔧"                  label="Total Services"  value={displayServices.length}                color="text-primary-600 dark:text-primary-400" />
        <StatCard icon="📊"                  label="Total Revenue"   value={formatCurrency(displayRevenue)}        color="text-blue-600 dark:text-blue-400" />
        <StatCard
          icon={displayProfit >= 0 ? '💰' : '📉'}
          label="Total Profit"
          value={formatCurrency(displayProfit)}
          color={displayProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
        />
      </div>

      {/* Search */}
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none">🔍</span>
        <input
          type="text"
          placeholder={`Search ${entityLabel}...`}
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-11 pr-10 py-3 text-base border border-neutral-300 dark:border-neutral-600 rounded-xl bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent shadow-sm transition-shadow focus:shadow-md"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
          >
            ✕
          </button>
        )}
      </div>

      {search && (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Showing{' '}
          <span className="font-semibold text-neutral-700 dark:text-neutral-200">{filteredEntities.length}</span>
          {' '}of {Object.keys(entityMap).length} {entityLabel}
        </p>
      )}

      {/* Accordion rows */}
      {filteredEntities.length > 0 ? (
        <div className="space-y-3">
          {filteredEntities.map(([name, svcs]) => (
            <EntityBreakdownRow
              key={name}
              name={name}
              services={svcs}
              formatCurrency={formatCurrency}
              formatDate={formatDate}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-neutral-500 dark:text-neutral-400">
          <div className="text-4xl mb-3">{isOrg ? '🏢' : '👤'}</div>
          <p className="text-lg font-medium">No {entityLabel} found</p>
          <p className="text-sm mt-1">
            {search ? 'Try a different search term' : 'No services recorded in this period'}
          </p>
        </div>
      )}
    </div>
  );
};

// ─── Main DashboardEnhanced ───────────────────────────────────────────────────

const DashboardEnhanced = () => {
  const [loading, setLoading] = useState(true);
  const [stockData, setStockData] = useState([]);
  const [orgData, setOrgData] = useState([]);
  const [walkInData, setWalkInData] = useState([]);
  const [orgVehicles, setOrgVehicles] = useState([]);
  const [clientVehicles, setClientVehicles] = useState([]);
  const [servicesData, setServicesData] = useState([]);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("full-report");
  const [profitData, setProfitData] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [supplierCredit, setSupplierCredit] = useState({ batches: [], total: 0 });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const token = localStorage.getItem('token');
        if (!token) {
          setError('Please login to view the dashboard');
          setLoading(false);
          return;
        }

        const dateRange = getMonthDateRange(selectedMonth);
        const profitParams = { ...dateRange };

        const [partsRes, orgRes, clientsRes, vehiclesRes, profitRes, creditRes] = await Promise.all([
          api.parts.getAll({ limit: 100 }).catch((e) => ({ success: false, data: [], error: e.message })),
          api.organizations.getAll({ limit: 100 }).catch((e) => ({ success: false, data: [], error: e.message })),
          api.clients.getAll({ limit: 100 }).catch((e) => ({ success: false, data: [], error: e.message })),
          api.vehicles.getAll({ limit: 100 }).catch((e) => ({ success: false, data: [], error: e.message })),
          api.services.getProfitAnalytics(profitParams).catch((e) => ({ success: false, data: null, error: e.message })),
          api.batches.getUnpaidCredit().catch(() => ({ success: false, data: { batches: [] } })),
        ]);

        setStockData(Array.isArray(partsRes?.data) ? partsRes.data : []);
        setOrgData(Array.isArray(orgRes?.data) ? orgRes.data : []);
        setWalkInData(Array.isArray(clientsRes?.data) ? clientsRes.data : []);
        setProfitData(profitRes?.data || null);

        const vehicles = Array.isArray(vehiclesRes?.data) ? vehiclesRes.data : [];
        setOrgVehicles(vehicles.filter((v) => v.organization_id));
        setClientVehicles(vehicles.filter((v) => v.client_id));

        const batches = creditRes?.data?.batches || [];
        const creditTotal = batches.reduce((sum, b) => sum + (b.quantity_received * b.buying_price), 0);
        setSupplierCredit({ batches, total: creditTotal });
      } catch (err) {
        console.error("Dashboard error:", err);
        setError("Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [activeTab, selectedMonth]);

  // Lazy-load services only for the vehicle maintenance tabs
  useEffect(() => {
    if ((activeTab === 'org-vehicles' || activeTab === 'client-vehicles') && servicesData.length === 0) {
      api.services.getAll({ limit: 500 })
        .then(res => { if (res?.success) setServicesData(Array.isArray(res.data) ? res.data : []); })
        .catch(() => {});
    }
  }, [activeTab]);

  const formatCurrency = (amount) =>
    `KSh ${parseFloat(amount || 0).toLocaleString("en-KE", { minimumFractionDigits: 2 })}`;

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-KE", { year: "numeric", month: "short", day: "numeric" })
      : "N/A";

  const getVehicleMaintenanceCost = (vehicleId) =>
    servicesData
      .filter((s) => s.vehicle_id === vehicleId)
      .reduce((total, service) => {
        const cost = parseFloat(service.total_amount || 0) ||
          (parseFloat(service.labour_cost || service.labor_cost || 0) + parseFloat(service.parts_total || 0));
        return total + cost;
      }, 0);

  if (loading) return <CardSkeleton />;
  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card>
          <Card.Body className="text-center">
            <svg className="w-16 h-16 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-red-600 dark:text-red-400">{error}</p>
          </Card.Body>
        </Card>
      </div>
    );

  const isReportTab = activeTab === "full-report" || activeTab === "org-report" || activeTab === "client-report";

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-2 gradient-text">Admin Dashboard</h1>
            <div className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              📊 Data: {orgData.length} orgs, {walkInData.length} clients, {orgVehicles.length + clientVehicles.length} vehicles
            </div>
          </div>
          <Button onClick={() => window.location.reload()} variant="secondary" size="sm">
            🔄 Refresh Data
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-neutral-200 dark:border-neutral-700">
          {[
            { key: "full-report",     label: "📊 Full Garage Report" },
            { key: "org-report",      label: "🏢 Organization Clients" },
            { key: "client-report",   label: "👤 Walk-in Clients" },
            { key: "stock",           label: "📦 Stock Inventory" },
            { key: "org-vehicles",    label: "🏢 Org Vehicles" },
            { key: "client-vehicles", label: "👤 Client Vehicles" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-3 font-semibold transition-all text-sm sm:text-base ${
                activeTab === tab.key
                  ? "text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Pending Services */}
        <PendingServicesSection />

        {/* Tab Content */}
        <div className="min-h-[500px]">

          {isReportTab && (
            <div className="space-y-6">
              <MonthSelector selectedMonth={selectedMonth} onSelect={setSelectedMonth} />

              {selectedMonth && (
                <div className="bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-700 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-primary-800 dark:text-primary-200">
                      {MONTH_NAMES[selectedMonth.month]} {selectedMonth.year}
                    </span>
                    <span className="text-primary-600 dark:text-primary-400 text-sm ml-2">— filtered report</span>
                  </div>
                  <span className="text-2xl">📆</span>
                </div>
              )}

              <SingleReportView
                reportType={
                  activeTab === "full-report"   ? "full"
                  : activeTab === "org-report"  ? "organizations"
                  : "clients"
                }
                orgVehicles={orgVehicles}
                clientVehicles={clientVehicles}
                profitData={profitData}
                formatCurrency={formatCurrency}
                formatDate={formatDate}
                supplierCredit={supplierCredit}
              />
            </div>
          )}

          {activeTab === "stock" && (
            <StockTable stockData={stockData} formatCurrency={formatCurrency} formatDate={formatDate} />
          )}

          {activeTab === "org-vehicles" && (
            <OrganizationVehiclesList
              orgData={orgData}
              orgVehicles={orgVehicles}
              servicesData={servicesData}
              getVehicleMaintenanceCost={getVehicleMaintenanceCost}
              formatCurrency={formatCurrency}
            />
          )}

          {activeTab === "client-vehicles" && (
            <ClientVehiclesList
              walkInData={walkInData}
              clientVehicles={clientVehicles}
              servicesData={servicesData}
              getVehicleMaintenanceCost={getVehicleMaintenanceCost}
              formatCurrency={formatCurrency}
            />
          )}

        </div>
      </div>
    </div>
  );
};

// ─── StockTable ───────────────────────────────────────────────────────────────

const StockTable = ({ stockData, formatCurrency, formatDate }) => (
  <Card>
    <Card.Header>
      <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Stock Inventory</h2>
    </Card.Header>
    <Card.Body>
      {stockData.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-neutral-100 dark:bg-neutral-800">
              <tr className="border-b border-neutral-200 dark:border-neutral-700">
                {["Part Name","Code","Type","Stock","Buying Price","Selling Price (Clients)","Selling Price (Orgs)","Supplier","Payment","Purchase Date"].map((h) => (
                  <th key={h} className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stockData.map((part, idx) => (
                <tr key={idx} className="border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-neutral-900 dark:text-neutral-100">{part.part_name}</div>
                    {part.description && <div className="text-xs text-neutral-500 dark:text-neutral-400">{part.description}</div>}
                  </td>
                  <td className="py-3 px-4 text-neutral-900 dark:text-neutral-100">{part.part_code}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      part.part_type === "liquid"
                        ? "bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300"
                        : "bg-gray-100 dark:bg-gray-900/30 text-gray-700 dark:text-gray-300"
                    }`}>
                      {part.part_type === "liquid" ? `Liquid (${part.litres}L)` : "Solid"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className={`font-semibold ${part.stock_quantity <= part.reorder_level ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}>
                      {part.stock_quantity || 0}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-neutral-900 dark:text-neutral-100">{formatCurrency(part.buying_price)}</td>
                  <td className="py-3 px-4 text-right text-neutral-900 dark:text-neutral-100">{formatCurrency(part.selling_price_clients || part.selling_price_min)}</td>
                  <td className="py-3 px-4 text-right text-neutral-900 dark:text-neutral-100">{formatCurrency(part.selling_price_organizations || part.selling_price_max)}</td>
                  <td className="py-3 px-4 text-neutral-900 dark:text-neutral-100">{part.supplier_name || "N/A"}</td>
                  <td className="py-3 px-4 text-neutral-900 dark:text-neutral-100">{part.payment_method || "N/A"}</td>
                  <td className="py-3 px-4 text-neutral-900 dark:text-neutral-100">{formatDate(part.date_of_purchase)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-center py-8 text-neutral-500 dark:text-neutral-400">No parts in inventory</p>
      )}
    </Card.Body>
  </Card>
);

// ─── OrganizationVehiclesList ─────────────────────────────────────────────────

const OrganizationVehiclesList = ({ orgData, orgVehicles, servicesData, getVehicleMaintenanceCost, formatCurrency }) => (
  <div className="space-y-6">
    {orgData && orgData.length > 0 ? (
      orgData.map((org) => {
        const vehicles = orgVehicles.filter((v) => v.organization_id === org.id);
        const totalOrgMaintenance = vehicles.reduce((sum, v) => sum + getVehicleMaintenanceCost(v.id), 0);
        return (
          <Card key={org.id} hoverable>
            <Card.Header>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
                <div>
                  <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">{org.name}</h3>
                  {org.contact_person && (
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">
                      Contact: {org.contact_person} | {org.phone || "N/A"}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-sm font-medium">
                    {vehicles.length} Vehicle{vehicles.length !== 1 ? "s" : ""}
                  </span>
                  <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                    Total Maintenance: {formatCurrency(totalOrgMaintenance)}
                  </span>
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              {vehicles.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-700">
                        {["Registration","Make/Model","Year","Services","Total Cost"].map(h => (
                          <th key={h} className={`py-2 px-3 text-sm font-semibold text-neutral-700 dark:text-neutral-300 ${h === "Services" || h === "Total Cost" ? "text-right" : "text-left"}`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {vehicles.map((vehicle) => {
                        const vehicleServices = servicesData.filter((s) => s.vehicle_id === vehicle.id);
                        return (
                          <tr key={vehicle.id} className="border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                            <td className="py-3 px-3 font-medium text-neutral-900 dark:text-neutral-100">{vehicle.registration_number || vehicle.license_plate}</td>
                            <td className="py-3 px-3 text-neutral-700 dark:text-neutral-300">{vehicle.make_model || `${vehicle.make} ${vehicle.model}`}</td>
                            <td className="py-3 px-3 text-neutral-700 dark:text-neutral-300">{vehicle.year || "N/A"}</td>
                            <td className="py-3 px-3 text-right">
                              <span className="px-2 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-xs font-medium">
                                {vehicleServices.length} service{vehicleServices.length !== 1 ? "s" : ""}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right font-semibold text-green-600 dark:text-green-400">
                              {formatCurrency(getVehicleMaintenanceCost(vehicle.id))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-center py-4 text-neutral-500 dark:text-neutral-400">No vehicles registered for this organization</p>
              )}
            </Card.Body>
          </Card>
        );
      })
    ) : (
      <Card><Card.Body><p className="text-center py-8 text-neutral-500 dark:text-neutral-400">No organizations found</p></Card.Body></Card>
    )}
  </div>
);

// ─── ClientVehiclesList ───────────────────────────────────────────────────────

const ClientVehiclesList = ({ walkInData, clientVehicles, servicesData, getVehicleMaintenanceCost, formatCurrency }) => (
  <div className="space-y-6">
    {walkInData && walkInData.length > 0 ? (
      walkInData.map((client) => {
        const vehicles = clientVehicles.filter((v) => v.client_id === client.id);
        const totalClientMaintenance = vehicles.reduce((sum, v) => sum + getVehicleMaintenanceCost(v.id), 0);
        return (
          <Card key={client.id} hoverable>
            <Card.Header>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
                <div>
                  <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">{client.full_name || client.name}</h3>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">Phone: {client.phone || "N/A"} | Email: {client.email || "N/A"}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="px-3 py-1 bg-accent-100 dark:bg-accent-900/30 text-accent-700 dark:text-accent-300 rounded-full text-sm font-medium">
                    {vehicles.length} Vehicle{vehicles.length !== 1 ? "s" : ""}
                  </span>
                  <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                    Total Maintenance: {formatCurrency(totalClientMaintenance)}
                  </span>
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              {vehicles.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-700">
                        {["Registration","Make/Model","Year","Services","Total Cost"].map(h => (
                          <th key={h} className={`py-2 px-3 text-sm font-semibold text-neutral-700 dark:text-neutral-300 ${h === "Services" || h === "Total Cost" ? "text-right" : "text-left"}`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {vehicles.map((vehicle) => {
                        const vehicleServices = servicesData.filter((s) => s.vehicle_id === vehicle.id);
                        return (
                          <tr key={vehicle.id} className="border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                            <td className="py-3 px-3 font-medium text-neutral-900 dark:text-neutral-100">{vehicle.registration_number || vehicle.license_plate}</td>
                            <td className="py-3 px-3 text-neutral-700 dark:text-neutral-300">{vehicle.make_model || `${vehicle.make} ${vehicle.model}`}</td>
                            <td className="py-3 px-3 text-neutral-700 dark:text-neutral-300">{vehicle.year || "N/A"}</td>
                            <td className="py-3 px-3 text-right">
                              <span className="px-2 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-xs font-medium">
                                {vehicleServices.length} service{vehicleServices.length !== 1 ? "s" : ""}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right font-semibold text-green-600 dark:text-green-400">
                              {formatCurrency(getVehicleMaintenanceCost(vehicle.id))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-center py-4 text-neutral-500 dark:text-neutral-400">No vehicles registered for this client</p>
              )}
            </Card.Body>
          </Card>
        );
      })
    ) : (
      <Card><Card.Body><p className="text-center py-8 text-neutral-500 dark:text-neutral-400">No walk-in clients found</p></Card.Body></Card>
    )}
  </div>
);

export default DashboardEnhanced;
