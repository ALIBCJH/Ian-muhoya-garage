import { useState, useEffect, useCallback } from "react";
import api from "../Services/api";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import { CardSkeleton } from "./ui/Skeleton";
import useToast from "../hooks/useToast";

const ExpensesManager = () => {
    const toast = useToast();
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("pending");
    const [showAddForm, setShowAddForm] = useState(false);
    const [showPayForm, setShowPayForm] = useState(false);
    const [showEditForm, setShowEditForm] = useState(false);
    const [selectedExpense, setSelectedExpense] = useState(null);

    // Form state for adding expense
    const [addFormData, setAddFormData] = useState({
        expense_name: "",
        amount: "",
        description: "",
    });

    // Form state for editing expense
    const [editFormData, setEditFormData] = useState({
        expense_name: "",
        amount: "",
        description: "",
    });

    // Form state for paying expense
    const [payFormData, setPayFormData] = useState({
        payment_date: new Date().toISOString().split("T")[0],
        payment_details: "",
    });

    useEffect(() => {
        fetchExpenses();
    }, []);

    const fetchExpenses = async () => {
        try {
            setLoading(true);
            const response = await api.expenses.getAll({ limit: 100 });
            setExpenses(response.data || []);
        } catch (err) {
            console.error("Error fetching expenses:", err);
            toast.error("Failed to load expenses");
        } finally {
            setLoading(false);
        }
    };

    const handleAddExpense = async (e) => {
        e.preventDefault();
        try {
            await api.expenses.create({
                ...addFormData,
                status: "pending",
                payment_date: new Date().toISOString().split("T")[0], // Required field
            });

            toast.success("Expense added successfully");
            setAddFormData({
                expense_name: "",
                amount: "",
                description: "",
            });
            setShowAddForm(false);
            await fetchExpenses();
        } catch (err) {
            console.error("Error adding expense:", err);
            toast.error(err.response?.data?.message || "Failed to add expense");
        }
    };

    const handlePayExpense = async (e) => {
        e.preventDefault();
        if (!selectedExpense) return;

        try {
            await api.expenses.pay(selectedExpense.id, payFormData);

            toast.success("Expense marked as paid");
            setPayFormData({
                payment_date: new Date().toISOString().split("T")[0],
                payment_details: "",
            });
            setShowPayForm(false);
            setSelectedExpense(null);
            await fetchExpenses();
        } catch (err) {
            console.error("Error paying expense:", err);
            toast.error(err.response?.data?.message || "Failed to pay expense");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this expense?")) return;

        try {
            await api.expenses.delete(id);
            toast.success("Expense deleted successfully");
            await fetchExpenses();
        } catch (err) {
            console.error("Error deleting expense:", err);
            toast.error("Failed to delete expense");
        }
    };

    const openPayForm = (expense) => {
        setSelectedExpense(expense);
        setPayFormData({
            payment_date: new Date().toISOString().split("T")[0],
            payment_details: "",
        });
        setShowPayForm(true);
    };

    const openEditForm = (expense) => {
        setSelectedExpense(expense);
        setEditFormData({
            expense_name: expense.expense_name,
            amount: expense.amount,
            description: expense.description || "",
        });
        setShowEditForm(true);
    };

    const handleEditExpense = async (e) => {
        e.preventDefault();
        if (!selectedExpense) return;
        try {
            await api.expenses.update(selectedExpense.id, {
                expense_name: editFormData.expense_name,
                amount: parseFloat(editFormData.amount),
                description: editFormData.description,
            });
            toast.success("Expense updated successfully");
            setShowEditForm(false);
            setSelectedExpense(null);
            await fetchExpenses();
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to update expense");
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

    const pendingExpenses = expenses.filter((e) => e.status === "pending");
    const paidExpenses = expenses.filter((e) => e.status === "paid");

    const totalPending = pendingExpenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    const totalPaid = paidExpenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);

    if (loading && expenses.length === 0) return <CardSkeleton />;

    return (
        <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h1 className="text-4xl sm:text-5xl font-bold mb-2 gradient-text">
                            Expenses Management
                        </h1>
                        <p className="text-neutral-600 dark:text-neutral-400">
                            Track and manage business expenses
                        </p>
                    </div>
                    <Button
                        variant="primary"
                        size="lg"
                        onClick={() => setShowAddForm(true)}
                        icon={
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                        }
                    >
                        Add Expense
                    </Button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                        <Card.Body className="text-center">
                            <div className="text-3xl mb-2">⏳</div>
                            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                                {formatCurrency(totalPending)}
                            </div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">
                                Pending ({pendingExpenses.length})
                            </div>
                        </Card.Body>
                    </Card>
                    <Card>
                        <Card.Body className="text-center">
                            <div className="text-3xl mb-2">✅</div>
                            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                                {formatCurrency(totalPaid)}
                            </div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">
                                Paid ({paidExpenses.length})
                            </div>
                        </Card.Body>
                    </Card>
                    <Card>
                        <Card.Body className="text-center">
                            <div className="text-3xl mb-2">💰</div>
                            <div className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                                {formatCurrency(totalPending + totalPaid)}
                            </div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">
                                Total ({expenses.length})
                            </div>
                        </Card.Body>
                    </Card>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap gap-2 border-b border-neutral-200 dark:border-neutral-700">
                    <button
                        onClick={() => setActiveTab("pending")}
                        className={`px-4 py-3 font-semibold transition-all text-sm sm:text-base ${activeTab === "pending"
                            ? "text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400"
                            : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                            }`}
                    >
                        ⏳ Pending ({pendingExpenses.length})
                    </button>
                    <button
                        onClick={() => setActiveTab("paid")}
                        className={`px-4 py-3 font-semibold transition-all text-sm sm:text-base ${activeTab === "paid"
                            ? "text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400"
                            : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                            }`}
                    >
                        ✅ Paid ({paidExpenses.length})
                    </button>
                </div>

                {/* Tab Content */}
                <div className="min-h-[500px]">
                    {activeTab === "pending" && (
                        <ExpensesList
                            expenses={pendingExpenses}
                            formatCurrency={formatCurrency}
                            formatDate={formatDate}
                            onPay={openPayForm}
                            onEdit={openEditForm}
                            onDelete={handleDelete}
                            isPending={true}
                        />
                    )}

                    {activeTab === "paid" && (
                        <ExpensesList
                            expenses={paidExpenses}
                            formatCurrency={formatCurrency}
                            formatDate={formatDate}
                            onEdit={openEditForm}
                            onDelete={handleDelete}
                            isPending={false}
                        />
                    )}
                </div>

                {/* Add Expense Modal */}
                {showAddForm && (
                    <Modal onClose={() => setShowAddForm(false)}>
                        <AddExpenseForm
                            formData={addFormData}
                            onInputChange={(e) =>
                                setAddFormData((prev) => ({
                                    ...prev,
                                    [e.target.name]: e.target.value,
                                }))
                            }
                            onSubmit={handleAddExpense}
                            onCancel={() => setShowAddForm(false)}
                        />
                    </Modal>
                )}

                {/* Pay Expense Modal */}
                {showPayForm && selectedExpense && (
                    <Modal onClose={() => setShowPayForm(false)}>
                        <PayExpenseForm
                            expense={selectedExpense}
                            formData={payFormData}
                            onInputChange={(e) =>
                                setPayFormData((prev) => ({
                                    ...prev,
                                    [e.target.name]: e.target.value,
                                }))
                            }
                            onSubmit={handlePayExpense}
                            onCancel={() => setShowPayForm(false)}
                            formatCurrency={formatCurrency}
                        />
                    </Modal>
                )}

                {/* Edit Expense Modal */}
                {showEditForm && selectedExpense && (
                    <Modal onClose={() => setShowEditForm(false)}>
                        <EditExpenseForm
                            expense={selectedExpense}
                            formData={editFormData}
                            onInputChange={(e) =>
                                setEditFormData((prev) => ({
                                    ...prev,
                                    [e.target.name]: e.target.value,
                                }))
                            }
                            onSubmit={handleEditExpense}
                            onCancel={() => setShowEditForm(false)}
                        />
                    </Modal>
                )}
            </div>
        </div>
    );
};

// Modal Component
const Modal = ({ children, onClose }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-xl shadow-2xl">
            <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors"
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
            {children}
        </div>
    </div>
);

// Groups expenses by month. For pending use created_at; for paid use payment_date.
const groupExpensesByMonth = (expenses, dateField) => {
    const groups = {};
    expenses.forEach((expense) => {
        const raw = expense[dateField] || expense.created_at;
        const date = new Date(raw);
        const sortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        const label = date.toLocaleDateString("en-KE", { year: "numeric", month: "long" });
        if (!groups[sortKey]) groups[sortKey] = { sortKey, label, expenses: [], total: 0 };
        groups[sortKey].expenses.push(expense);
        groups[sortKey].total += parseFloat(expense.amount || 0);
    });
    return Object.values(groups).sort((a, b) => b.sortKey.localeCompare(a.sortKey));
};

// Expenses List Component — grouped by month
const ExpensesList = ({ expenses, formatCurrency, formatDate, onPay, onEdit, onDelete, isPending }) => {
    const groups = groupExpensesByMonth(expenses, isPending ? "created_at" : "payment_date");
    const [collapsed, setCollapsed] = useState({});

    const toggleGroup = useCallback((key) => {
        setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
    }, []);

    if (expenses.length === 0) {
        return (
            <Card>
                <Card.Body>
                    <p className="text-center py-8 text-neutral-500 dark:text-neutral-400">
                        No {isPending ? "pending" : "paid"} expenses
                    </p>
                </Card.Body>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            {groups.map((group) => {
                const isCollapsed = !!collapsed[group.sortKey];
                return (
                    <Card key={group.sortKey}>
                        {/* Month header — clickable to collapse */}
                        <button
                            onClick={() => toggleGroup(group.sortKey)}
                            className="w-full flex items-center justify-between px-6 py-4 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors rounded-t-xl"
                        >
                            <div className="flex items-center gap-3">
                                <span className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
                                    {group.label}
                                </span>
                                <span className="px-2.5 py-0.5 bg-neutral-100 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 text-sm rounded-full font-medium">
                                    {group.expenses.length} {group.expenses.length === 1 ? "expense" : "expenses"}
                                </span>
                            </div>
                            <div className="flex items-center gap-4">
                                <span className={`text-base font-bold ${isPending ? "text-amber-600 dark:text-amber-400" : "text-green-600 dark:text-green-400"}`}>
                                    {formatCurrency(group.total)}
                                </span>
                                <svg
                                    className={`w-5 h-5 text-neutral-500 transition-transform duration-200 ${isCollapsed ? "-rotate-90" : ""}`}
                                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        </button>

                        {/* Expense rows */}
                        {!isCollapsed && (
                            <Card.Body className="pt-0">
                                <div className="overflow-x-auto -mx-6">
                                    <table className="w-full min-w-full table-auto">
                                        <thead className="bg-neutral-100 dark:bg-neutral-800">
                                            <tr>
                                                <th className="text-left py-3 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                    Expense Name
                                                </th>
                                                <th className="text-right py-3 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                    Amount
                                                </th>
                                                <th className="text-left py-3 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                    Status
                                                </th>
                                                <th className="text-left py-3 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                    {isPending ? "Created" : "Paid Date"}
                                                </th>
                                                <th className="text-left py-3 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                    Details
                                                </th>
                                                <th className="text-center py-3 px-6 text-sm font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
                                            {group.expenses.map((expense) => (
                                                <tr
                                                    key={expense.id}
                                                    className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
                                                >
                                                    <td className="py-4 px-6">
                                                        <div className="font-medium text-neutral-900 dark:text-neutral-100">
                                                            {expense.expense_name}
                                                        </div>
                                                        {expense.created_by_name && (
                                                            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                                                                By: {expense.created_by_name}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="py-4 px-6 text-right whitespace-nowrap">
                                                        <span className="font-semibold text-red-600 dark:text-red-400">
                                                            {formatCurrency(expense.amount)}
                                                        </span>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <Badge variant={expense.status === "paid" ? "success" : "warning"}>
                                                            {expense.status === "paid" ? "✅ Paid" : "⏳ Pending"}
                                                        </Badge>
                                                    </td>
                                                    <td className="py-4 px-6 whitespace-nowrap text-neutral-700 dark:text-neutral-300">
                                                        {formatDate(isPending ? expense.created_at : expense.payment_date)}
                                                    </td>
                                                    <td className="py-4 px-6 text-neutral-700 dark:text-neutral-300 max-w-xs">
                                                        <div className="truncate" title={expense.payment_details || expense.description}>
                                                            {expense.payment_details || expense.description || "N/A"}
                                                        </div>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                                                            {isPending && (
                                                                <Button variant="success" size="sm" onClick={() => onPay(expense)}>
                                                                    Pay
                                                                </Button>
                                                            )}
                                                            <Button variant="secondary" size="sm" onClick={() => onEdit(expense)}>
                                                                Edit
                                                            </Button>
                                                            <Button variant="danger" size="sm" onClick={() => onDelete(expense.id)}>
                                                                Delete
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </Card.Body>
                        )}
                    </Card>
                );
            })}
        </div>
    );
};

// Add Expense Form Component
const AddExpenseForm = ({ formData, onInputChange, onSubmit, onCancel }) => (
    <div className="p-6">
        <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-6">
            Add New Expense
        </h2>
        <form onSubmit={onSubmit} className="space-y-6">
            <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Expense Name *
                </label>
                <input
                    type="text"
                    name="expense_name"
                    value={formData.expense_name}
                    onChange={onInputChange}
                    required
                    className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                    placeholder="e.g., Office Rent, Utilities"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Amount (KSh) *
                </label>
                <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={onInputChange}
                    required
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                    placeholder="0.00"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Description
                </label>
                <textarea
                    name="description"
                    value={formData.description}
                    onChange={onInputChange}
                    rows="3"
                    className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                    placeholder="Additional details about this expense..."
                />
            </div>

            <div className="flex gap-4">
                <Button type="submit" variant="primary" size="lg">
                    Add Expense
                </Button>
                <Button type="button" variant="secondary" size="lg" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </form>
    </div>
);

// Pay Expense Form Component
const PayExpenseForm = ({ expense, formData, onInputChange, onSubmit, onCancel, formatCurrency }) => (
    <div className="p-6">
        <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-6">
            Pay Expense
        </h2>

        {/* Expense Details */}
        <div className="bg-neutral-100 dark:bg-neutral-800 rounded-lg p-4 mb-6">
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">Expense Name</p>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">{expense.expense_name}</p>
                </div>
                <div>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">Amount</p>
                    <p className="font-semibold text-red-600 dark:text-red-400">{formatCurrency(expense.amount)}</p>
                </div>
            </div>
            {expense.description && (
                <div className="mt-3">
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">Description</p>
                    <p className="text-neutral-900 dark:text-neutral-100">{expense.description}</p>
                </div>
            )}
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
            <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Payment Date *
                </label>
                <input
                    type="date"
                    name="payment_date"
                    value={formData.payment_date}
                    onChange={onInputChange}
                    required
                    className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Payment Details
                </label>
                <textarea
                    name="payment_details"
                    value={formData.payment_details}
                    onChange={onInputChange}
                    rows="3"
                    className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                    placeholder="Payment method, reference number, or other details..."
                />
            </div>

            <div className="flex gap-4">
                <Button type="submit" variant="success" size="lg">
                    Mark as Paid
                </Button>
                <Button type="button" variant="secondary" size="lg" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </form>
    </div>
);

// Edit Expense Form Component
const EditExpenseForm = ({ expense, formData, onInputChange, onSubmit, onCancel }) => (
    <div className="p-6">
        <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">
            Edit Expense
        </h2>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
            Editing: <span className="font-medium text-neutral-700 dark:text-neutral-300">{expense.expense_name}</span>
        </p>
        <form onSubmit={onSubmit} className="space-y-6">
            <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Expense Name *
                </label>
                <input
                    type="text"
                    name="expense_name"
                    value={formData.expense_name}
                    onChange={onInputChange}
                    required
                    className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Amount (KSh) *
                </label>
                <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={onInputChange}
                    required
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Description
                </label>
                <textarea
                    name="description"
                    value={formData.description}
                    onChange={onInputChange}
                    rows="3"
                    className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                />
            </div>
            <div className="flex gap-4">
                <Button type="submit" variant="primary" size="lg">Save Changes</Button>
                <Button type="button" variant="secondary" size="lg" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
    </div>
);

export default ExpensesManager;
