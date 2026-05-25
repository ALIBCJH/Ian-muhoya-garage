import { useState, useEffect } from "react";
import api from "../Services/api";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import { CardSkeleton } from "./ui/Skeleton";
import useToast from "../hooks/useToast";

const CreditPayments = () => {
    const toast = useToast();
    const [creditData, setCreditData] = useState({
        parts: [],
        services: [],
        totalParts: 0,
        totalServices: 0,
        totalAmount: 0,
    });
    const [loading, setLoading] = useState(true);
    const [transactionCodes, setTransactionCodes] = useState({});
    const [clearing, setClearing] = useState({});

    useEffect(() => {
        fetchCreditPayments();
    }, []);

    const fetchCreditPayments = async () => {
        try {
            setLoading(true);
            const response = await api.creditPayments.getAll();
            setCreditData(response.data || {
                parts: [],
                services: [],
                totalParts: 0,
                totalServices: 0,
                totalAmount: 0,
            });
        } catch (err) {
            console.error("Error fetching credit payments:", err);
            toast.error("Failed to load credit payments");
        } finally {
            setLoading(false);
        }
    };

    const handleTransactionCodeChange = (type, id, value) => {
        setTransactionCodes(prev => ({
            ...prev,
            [`${type}-${id}`]: value
        }));
    };

    const handleClearPayment = async (type, id) => {
        const key = `${type}-${id}`;
        const transactionCode = transactionCodes[key];

        if (!transactionCode || !transactionCode.trim()) {
            toast.error("Please enter M-Pesa code");
            return;
        }

        try {
            setClearing(prev => ({ ...prev, [key]: true }));
            await api.creditPayments.clear(type, id, transactionCode);
            toast.success("Payment cleared successfully!");

            // Clear the input
            setTransactionCodes(prev => {
                const updated = { ...prev };
                delete updated[key];
                return updated;
            });

            // Refresh the list
            await fetchCreditPayments();
        } catch (err) {
            console.error("Error clearing payment:", err);
            toast.error(err.message || "Failed to clear payment");
        } finally {
            setClearing(prev => ({ ...prev, [key]: false }));
        }
    };

    const formatCurrency = (amount) =>
        `KSh ${parseFloat(amount || 0).toLocaleString("en-KE", {
            minimumFractionDigits: 2,
        })}`;

    const formatDate = (date) =>
        date
            ? new Date(date).toLocaleDateString("en-KE", {
                year: "numeric",
                month: "short",
                day: "numeric",
            })
            : "N/A";

    if (loading && creditData.parts.length === 0 && creditData.services.length === 0) {
        return <CardSkeleton />;
    }

    const totalItems = creditData.parts.length + creditData.services.length;

    return (
        <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h1 className="text-4xl sm:text-5xl font-bold mb-2 gradient-text">
                            Update Credit Payments
                        </h1>
                        <p className="text-neutral-600 dark:text-neutral-400">
                            Clear pending credit payments by entering M-Pesa codes
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="lg"
                        onClick={fetchCreditPayments}
                        disabled={loading}
                        icon={
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                        }
                    >
                        Refresh
                    </Button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                        <Card.Body className="text-center">
                            <div className="text-3xl mb-2">🔧</div>
                            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                                {formatCurrency(creditData.totalServices)}
                            </div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">
                                Services on Credit ({creditData.services.length})
                            </div>
                        </Card.Body>
                    </Card>
                    <Card>
                        <Card.Body className="text-center">
                            <div className="text-3xl mb-2">📦</div>
                            <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                                {formatCurrency(creditData.totalParts)}
                            </div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">
                                Parts on Credit ({creditData.parts.length})
                            </div>
                        </Card.Body>
                    </Card>
                    <Card>
                        <Card.Body className="text-center">
                            <div className="text-3xl mb-2">💰</div>
                            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                                {formatCurrency(creditData.totalAmount)}
                            </div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">
                                Total Outstanding ({totalItems})
                            </div>
                        </Card.Body>
                    </Card>
                </div>

                {/* Services on Credit */}
                {creditData.services.length > 0 && (
                    <Card>
                        <Card.Header>
                            <div className="flex items-center gap-3">
                                <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                                    Services Paid on Credit
                                </h2>
                            </div>
                            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                                Enter M-Pesa code to clear payment
                            </p>
                        </Card.Header>
                        <Card.Body>
                            <div className="overflow-x-auto -mx-6">
                                <table className="w-full min-w-full table-auto">
                                    <thead className="bg-neutral-100 dark:bg-neutral-800">
                                        <tr>
                                            <th className="text-left py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Vehicle
                                            </th>
                                            <th className="text-left py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Customer
                                            </th>
                                            <th className="text-right py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Amount
                                            </th>
                                            <th className="text-left py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Service Date
                                            </th>
                                            <th className="text-left py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                M-Pesa Code
                                            </th>
                                            <th className="text-center py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
                                        {creditData.services.map((service) => {
                                            const key = `service-${service.id}`;
                                            return (
                                                <tr
                                                    key={service.id}
                                                    className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
                                                >
                                                    <td className="py-4 px-6">
                                                        <div className="font-medium text-neutral-900 dark:text-neutral-100">
                                                            {service.name}
                                                        </div>
                                                    </td>
                                                    <td className="py-4 px-6 text-neutral-700 dark:text-neutral-300">
                                                        {service.customer_name}
                                                    </td>
                                                    <td className="py-4 px-6 text-right whitespace-nowrap">
                                                        <span className="font-semibold text-red-600 dark:text-red-400">
                                                            {formatCurrency(service.amount)}
                                                        </span>
                                                    </td>
                                                    <td className="py-4 px-6 whitespace-nowrap text-neutral-700 dark:text-neutral-300">
                                                        {formatDate(service.date)}
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <input
                                                            type="text"
                                                            placeholder="Enter M-Pesa code"
                                                            value={transactionCodes[key] || ""}
                                                            onChange={(e) => handleTransactionCodeChange("service", service.id, e.target.value)}
                                                            className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100 text-sm"
                                                        />
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <div className="flex justify-center">
                                                            <Button
                                                                variant="success"
                                                                size="sm"
                                                                onClick={() => handleClearPayment("service", service.id)}
                                                                disabled={clearing[key]}
                                                                loading={clearing[key]}
                                                            >
                                                                {clearing[key] ? "Clearing..." : "Clear Payment"}
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </Card.Body>
                    </Card>
                )}

                {/* Parts Purchased on Credit */}
                {creditData.parts.length > 0 && (
                    <Card>
                        <Card.Header>
                            <div className="flex items-center gap-3">
                                <svg className="w-6 h-6 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                </svg>
                                <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                                    Parts Purchased on Credit
                                </h2>
                            </div>
                            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                                Enter M-Pesa code to clear payment
                            </p>
                        </Card.Header>
                        <Card.Body>
                            <div className="overflow-x-auto -mx-6">
                                <table className="w-full min-w-full table-auto">
                                    <thead className="bg-neutral-100 dark:bg-neutral-800">
                                        <tr>
                                            <th className="text-left py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Part Name
                                            </th>
                                            <th className="text-left py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Supplier
                                            </th>
                                            <th className="text-right py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Amount
                                            </th>
                                            <th className="text-left py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Purchase Date
                                            </th>
                                            <th className="text-left py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                M-Pesa Code
                                            </th>
                                            <th className="text-center py-4 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
                                        {creditData.parts.map((part) => {
                                            const key = `part-${part.id}`;
                                            return (
                                                <tr
                                                    key={part.id}
                                                    className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
                                                >
                                                    <td className="py-4 px-6">
                                                        <div className="font-medium text-neutral-900 dark:text-neutral-100">
                                                            {part.name}
                                                        </div>
                                                    </td>
                                                    <td className="py-4 px-6 text-neutral-700 dark:text-neutral-300">
                                                        {part.supplier_name || "N/A"}
                                                    </td>
                                                    <td className="py-4 px-6 text-right whitespace-nowrap">
                                                        <span className="font-semibold text-red-600 dark:text-red-400">
                                                            {formatCurrency(part.amount)}
                                                        </span>
                                                    </td>
                                                    <td className="py-4 px-6 whitespace-nowrap text-neutral-700 dark:text-neutral-300">
                                                        {formatDate(part.date)}
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <input
                                                            type="text"
                                                            placeholder="Enter M-Pesa code"
                                                            value={transactionCodes[key] || ""}
                                                            onChange={(e) => handleTransactionCodeChange("part", part.id, e.target.value)}
                                                            className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100 text-sm"
                                                        />
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <div className="flex justify-center">
                                                            <Button
                                                                variant="success"
                                                                size="sm"
                                                                onClick={() => handleClearPayment("part", part.id)}
                                                                disabled={clearing[key]}
                                                                loading={clearing[key]}
                                                            >
                                                                {clearing[key] ? "Clearing..." : "Clear Payment"}
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </Card.Body>
                    </Card>
                )}

                {/* Empty State */}
                {creditData.parts.length === 0 && creditData.services.length === 0 && !loading && (
                    <Card>
                        <Card.Body className="text-center py-12">
                            <div className="text-6xl mb-4">✅</div>
                            <h3 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">
                                All Clear!
                            </h3>
                            <p className="text-neutral-600 dark:text-neutral-400">
                                No pending credit payments at the moment.
                            </p>
                        </Card.Body>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default CreditPayments;
