import { useState, useEffect } from "react";
import api from "../Services/api";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { CardSkeleton } from "./ui/Skeleton";

const OtherServices = () => {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingService, setEditingService] = useState(null);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    const [formData, setFormData] = useState({
        service_name: "",
        service_date: new Date().toISOString().split("T")[0],
        offered_by: "",
        offered_to: "",
        payment_amount: "",
        payment_method: "",
        payment_reference: "",
        description: "",
        notes: "",
    });

    useEffect(() => {
        fetchServices();
    }, []);

    const fetchServices = async () => {
        try {
            setLoading(true);
            const response = await api.otherServices.getAll();
            setServices(response.data || []);
        } catch (err) {
            console.error("Error fetching services:", err);
            setError("Failed to load services");
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        try {
            if (editingService) {
                await api.otherServices.update(editingService.id, formData);
                setSuccess("Service updated successfully!");
            } else {
                await api.otherServices.create(formData);
                setSuccess("Service created successfully!");
            }

            // Reset form
            setFormData({
                service_name: "",
                service_date: new Date().toISOString().split("T")[0],
                offered_by: "",
                offered_to: "",
                payment_amount: "",
                payment_method: "",
                payment_reference: "",
                description: "",
                notes: "",
            });
            setShowForm(false);
            setEditingService(null);
            fetchServices();

            // Clear success message after 3 seconds
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error("Error saving service:", err);
            setError(err.response?.data?.message || "Failed to save service");
        }
    };

    const handleEdit = (service) => {
        setEditingService(service);
        setFormData({
            service_name: service.service_name || "",
            service_date: service.service_date?.split("T")[0] || new Date().toISOString().split("T")[0],
            offered_by: service.offered_by || "",
            offered_to: service.offered_to || "",
            payment_amount: service.payment_amount || "",
            payment_method: service.payment_method || "",
            payment_reference: service.payment_reference || "",
            description: service.description || "",
            notes: service.notes || "",
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this service?")) return;

        try {
            await api.otherServices.delete(id);
            setSuccess("Service deleted successfully!");
            fetchServices();
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error("Error deleting service:", err);
            setError("Failed to delete service");
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingService(null);
        setFormData({
            service_name: "",
            service_date: new Date().toISOString().split("T")[0],
            offered_by: "",
            offered_to: "",
            payment_amount: "",
            payment_method: "",
            payment_reference: "",
            description: "",
            notes: "",
        });
        setError(null);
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

    if (loading) return <CardSkeleton />;

    return (
        <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl sm:text-4xl font-bold gradient-text">Other Services</h1>
                        <p className="text-neutral-600 dark:text-neutral-400 mt-1">
                            Manage services not related to vehicle maintenance
                        </p>
                    </div>
                    <Button
                        onClick={() => setShowForm(!showForm)}
                        variant="primary"
                        size="lg"
                    >
                        {showForm ? "Cancel" : "+ Add Service"}
                    </Button>
                </div>

                {/* Success/Error Messages */}
                {success && (
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                        <p className="text-green-700 dark:text-green-300">{success}</p>
                    </div>
                )}

                {error && (
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                        <p className="text-red-700 dark:text-red-300">{error}</p>
                    </div>
                )}

                {/* Form */}
                {showForm && (
                    <Card>
                        <Card.Header>
                            <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                                {editingService ? "Edit Service" : "Add New Service"}
                            </h2>
                        </Card.Header>
                        <Card.Body>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Service Name */}
                                    <div>
                                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                            Service Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="service_name"
                                            value={formData.service_name}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                                            placeholder="e.g., Consultation, Training, etc."
                                        />
                                    </div>

                                    {/* Service Date */}
                                    <div>
                                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                            Service Date <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="date"
                                            name="service_date"
                                            value={formData.service_date}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                                        />
                                    </div>

                                    {/* Offered By */}
                                    <div>
                                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                            Offered By <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="offered_by"
                                            value={formData.offered_by}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                                            placeholder="Person or entity providing service"
                                        />
                                    </div>

                                    {/* Offered To */}
                                    <div>
                                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                            Offered To <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="offered_to"
                                            value={formData.offered_to}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                                            placeholder="Person or entity receiving service"
                                        />
                                    </div>

                                    {/* Payment Amount */}
                                    <div>
                                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                            Payment Amount (KSh)
                                        </label>
                                        <input
                                            type="number"
                                            name="payment_amount"
                                            value={formData.payment_amount}
                                            onChange={handleInputChange}
                                            min="0"
                                            step="0.01"
                                            className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                                            placeholder="0.00"
                                        />
                                    </div>

                                    {/* Payment Method */}
                                    <div>
                                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                            Payment Method
                                        </label>
                                        <select
                                            name="payment_method"
                                            value={formData.payment_method}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                                        >
                                            <option value="">Select method</option>
                                            <option value="cash">Cash</option>
                                            <option value="mpesa">M-Pesa</option>
                                            <option value="bank_transfer">Bank Transfer</option>
                                            <option value="cheque">Cheque</option>
                                            <option value="card">Card</option>
                                        </select>
                                    </div>

                                    {/* Payment Reference */}
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                            Payment Reference
                                        </label>
                                        <input
                                            type="text"
                                            name="payment_reference"
                                            value={formData.payment_reference}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                                            placeholder="Transaction ID, Receipt No., etc."
                                        />
                                    </div>

                                    {/* Description */}
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                            Description
                                        </label>
                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            rows="3"
                                            className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                                            placeholder="Brief description of the service"
                                        />
                                    </div>

                                    {/* Notes */}
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                            Notes
                                        </label>
                                        <textarea
                                            name="notes"
                                            value={formData.notes}
                                            onChange={handleInputChange}
                                            rows="2"
                                            className="w-full px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-neutral-800 dark:text-neutral-100"
                                            placeholder="Additional notes"
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-3 justify-end pt-4">
                                    <Button type="button" onClick={handleCancel} variant="secondary">
                                        Cancel
                                    </Button>
                                    <Button type="submit" variant="primary">
                                        {editingService ? "Update Service" : "Create Service"}
                                    </Button>
                                </div>
                            </form>
                        </Card.Body>
                    </Card>
                )}

                {/* Services List */}
                <Card>
                    <Card.Header>
                        <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                            Services List ({services.length})
                        </h2>
                    </Card.Header>
                    <Card.Body>
                        {services.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-neutral-200 dark:border-neutral-700">
                                            <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                                                Service Name
                                            </th>
                                            <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                                                Date
                                            </th>
                                            <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                                                Offered By
                                            </th>
                                            <th className="text-left py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                                                Offered To
                                            </th>
                                            <th className="text-right py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                                                Payment
                                            </th>
                                            <th className="text-center py-3 px-4 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {services.map((service) => (
                                            <tr
                                                key={service.id}
                                                className="border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
                                            >
                                                <td className="py-3 px-4">
                                                    <div className="font-medium text-neutral-900 dark:text-neutral-100">
                                                        {service.service_name}
                                                    </div>
                                                    {service.description && (
                                                        <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                                                            {service.description}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                                                    {formatDate(service.service_date)}
                                                </td>
                                                <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                                                    {service.offered_by}
                                                </td>
                                                <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                                                    {service.offered_to}
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <div className="font-semibold text-green-600 dark:text-green-400">
                                                        {formatCurrency(service.payment_amount)}
                                                    </div>
                                                    {service.payment_method && (
                                                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                                            {service.payment_method}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="flex gap-2 justify-center">
                                                        <button
                                                            onClick={() => handleEdit(service)}
                                                            className="px-3 py-1 text-sm bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded hover:bg-primary-200 dark:hover:bg-primary-900/50"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(service.id)}
                                                            className="px-3 py-1 text-sm bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-900/50"
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <svg
                                    className="w-16 h-16 text-neutral-400 mx-auto mb-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                </svg>
                                <p className="text-neutral-500 dark:text-neutral-400">
                                    No services found. Click "Add Service" to create one.
                                </p>
                            </div>
                        )}
                    </Card.Body>
                </Card>
            </div>
        </div>
    );
};

export default OtherServices;
