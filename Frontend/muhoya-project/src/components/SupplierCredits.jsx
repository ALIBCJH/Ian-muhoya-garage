import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../Services/api";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { CardSkeleton } from "./ui/Skeleton";
import useToast from "../hooks/useToast";

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (dateStr) => {
  if (!dateStr) return "N/A";
  return new Date(dateStr).toLocaleDateString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const SupplierCredits = () => {
  const toast = useToast();
  const [unpaidBatches, setUnpaidBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mpesaCode, setMpesaCode] = useState({});
  const [updating, setUpdating] = useState({});

  useEffect(() => {
    fetchUnpaidBatches();
  }, []);

  const fetchUnpaidBatches = async () => {
    try {
      setLoading(true);
      const response = await api.batches.getUnpaidCredit();
      if (response.success) {
        setUnpaidBatches(response.data.batches || []);
      }
    } catch (err) {
      console.error("Error fetching unpaid batches:", err);
      toast.error("Failed to load supplier credit payments");
    } finally {
      setLoading(false);
    }
  };

  const handleClearPayment = async (batchId) => {
    const code = mpesaCode[batchId];
    if (!code || !code.trim()) {
      toast.warning("Please enter M-Pesa or bank transaction code");
      return;
    }

    try {
      setUpdating((prev) => ({ ...prev, [batchId]: true }));
      await api.batches.update(batchId, { transaction_code: code.trim() });
      toast.success("Payment cleared. This cost is now included in profit calculations.");
      setMpesaCode((prev) => ({ ...prev, [batchId]: "" }));
      setUnpaidBatches((prev) => prev.filter((b) => b.id !== batchId));
    } catch (err) {
      console.error("Error clearing payment:", err);
      toast.error("Failed to clear payment. Please try again.");
    } finally {
      setUpdating((prev) => ({ ...prev, [batchId]: false }));
    }
  };

  const totalOutstanding = unpaidBatches.reduce(
    (sum, b) => sum + b.quantity_received * b.buying_price,
    0
  );

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <CardSkeleton />
        <div className="mt-6">
          <CardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
            Supplier Credit Payments
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400 mt-1">
            Parts purchased on credit — clear each payment once you receive the M-Pesa or bank confirmation
          </p>
        </div>
        <Link
          to="/purchases"
          className="flex items-center space-x-2 px-4 py-2 rounded-xl font-medium text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all border border-neutral-200 dark:border-neutral-700"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <span>Add New Purchase</span>
        </Link>
      </div>

      {/* Summary Card */}
      {unpaidBatches.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-l-4 border-red-500">
            <Card.Body className="py-4">
              <p className="text-sm text-neutral-500 dark:text-neutral-400">Total Outstanding</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                {formatCurrency(totalOutstanding)}
              </p>
            </Card.Body>
          </Card>
          <Card className="border-l-4 border-amber-500">
            <Card.Body className="py-4">
              <p className="text-sm text-neutral-500 dark:text-neutral-400">Unpaid Batches</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                {unpaidBatches.length}
              </p>
            </Card.Body>
          </Card>
          <Card className="border-l-4 border-primary-700">
            <Card.Body className="py-4">
              <p className="text-sm text-neutral-500 dark:text-neutral-400">Oldest Unpaid</p>
              <p className="text-2xl font-bold text-primary-600 dark:text-primary-400 mt-1">
                {formatDate(unpaidBatches[0]?.date_of_purchase)}
              </p>
            </Card.Body>
          </Card>
        </div>
      )}

      {/* Main Table */}
      <Card>
        <Card.Header>
          <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
            Pending Supplier Payments
          </h2>
          {unpaidBatches.length > 0 && (
            <p className="text-sm text-amber-600 dark:text-amber-400 mt-1">
              Enter the M-Pesa or bank code from your payment confirmation to clear each item
            </p>
          )}
        </Card.Header>
        <Card.Body>
          {unpaidBatches.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-neutral-100 dark:bg-neutral-800">
                  <tr className="border-b border-neutral-200 dark:border-neutral-700">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                      Part Name
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                      Batch #
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                      Qty
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                      Supplier
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                      Amount Owed
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                      Purchase Date
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300 min-w-[180px]">
                      Transaction Code
                    </th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {unpaidBatches.map((batch) => {
                    const totalAmount = batch.quantity_received * batch.buying_price;
                    return (
                      <tr
                        key={batch.id}
                        className="border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium text-neutral-900 dark:text-neutral-100">
                            {batch.part_name || `Part #${batch.part_id}`}
                          </div>
                          {batch.part_code && (
                            <div className="text-xs text-neutral-500 dark:text-neutral-400">
                              {batch.part_code}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300 text-sm">
                          {batch.batch_number || `#${batch.id}`}
                        </td>
                        <td className="py-3 px-4 text-right text-neutral-900 dark:text-neutral-100">
                          {batch.quantity_received}
                        </td>
                        <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                          {batch.supplier_name || "—"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className="font-semibold text-red-600 dark:text-red-400">
                            {formatCurrency(totalAmount)}
                          </span>
                          <div className="text-xs text-neutral-500 dark:text-neutral-400">
                            {batch.quantity_received} × {formatCurrency(batch.buying_price)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300 text-sm">
                          {formatDate(batch.date_of_purchase)}
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="text"
                            placeholder="e.g. QGH4XY123"
                            value={mpesaCode[batch.id] || ""}
                            onChange={(e) =>
                              setMpesaCode((prev) => ({
                                ...prev,
                                [batch.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleClearPayment(batch.id);
                            }}
                            className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100 text-sm"
                          />
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => handleClearPayment(batch.id)}
                            disabled={updating[batch.id]}
                          >
                            {updating[batch.id] ? "Clearing..." : "Clear"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                    Total Outstanding: {formatCurrency(totalOutstanding)}
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                    Cleared payments are included in Cash Profit calculations on the dashboard
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="text-6xl mb-4">✅</div>
              <p className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-2">
                No Pending Supplier Payments
              </p>
              <p className="text-neutral-500 dark:text-neutral-400 mb-6">
                All parts have been paid for or none were purchased on credit.
              </p>
              <Link
                to="/purchases"
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-xl transition-colors text-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span>Record New Purchase</span>
              </Link>
            </div>
          )}
        </Card.Body>
      </Card>
    </div>
  );
};

export default SupplierCredits;
