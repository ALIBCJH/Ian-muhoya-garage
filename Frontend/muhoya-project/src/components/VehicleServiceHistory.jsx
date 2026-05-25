import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import { useToast } from "../hooks/useToast";
import api from "../Services/api";

export default function VehicleServiceHistory() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const [loading, setLoading] = useState(true);
    const [vehicle, setVehicle] = useState(null);
    const [services, setServices] = useState([]);
    const [expandedService, setExpandedService] = useState(null);

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line
    }, [id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            console.log("🔍 Fetching vehicle service history for vehicle ID:", id);

            const [vehicleRes, servicesRes] = await Promise.all([
                api.vehicles.getById(id),
                api.vehicles.getServices(id)
            ]);

            console.log("📊 Vehicle History Responses:", {
                vehicle: vehicleRes?.success,
                services: { success: servicesRes?.success, count: servicesRes?.data?.length || 0 }
            });

            const vehicleData = vehicleRes.data?.vehicle || vehicleRes.data;
            const servicesData = servicesRes.data || [];

            setVehicle(vehicleData);

            // Fetch detailed service info including parts for each service
            if (servicesData.length > 0) {
                console.log("🔧 Fetching parts for", servicesData.length, "services...");
                const servicesWithParts = await Promise.all(
                    servicesData.map(async (service) => {
                        try {
                            const serviceDetail = await api.services.getById(service.id);
                            return serviceDetail.data || service;
                        } catch (error) {
                            console.error(`Error fetching parts for service ${service.id}:`, error);
                            return service;
                        }
                    })
                );
                console.log("✅ Services with parts loaded:", servicesWithParts.length);
                setServices(servicesWithParts);
            } else {
                setServices([]);
            }
        } catch (error) {
            console.error("Error fetching data:", error);
            toast.error("Failed to load vehicle service history");
        } finally {
            setLoading(false);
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
                month: "long",
                day: "numeric",
            })
            : "N/A";

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case "completed":
                return "success";
            case "in_progress":
                return "warning";
            case "pending":
                return "info";
            case "cancelled":
                return "danger";
            default:
                return "default";
        }
    };

    const toggleServiceDetails = (serviceId) => {
        setExpandedService(expandedService === serviceId ? null : serviceId);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6 flex items-center justify-center">
                <Card>
                    <Card.Body className="text-center p-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
                        <p className="text-neutral-600 dark:text-neutral-400">Loading service history...</p>
                    </Card.Body>
                </Card>
            </div>
        );
    }

    if (!vehicle) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6 flex items-center justify-center">
                <Card>
                    <Card.Body className="text-center p-8">
                        <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">Vehicle Not Found</h2>
                        <Button onClick={() => navigate(-1)}>Go Back</Button>
                    </Card.Body>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="mb-6">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(-1)}
                        icon={
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                        }
                    >
                        Back
                    </Button>
                </div>

                {/* Vehicle Info Card */}
                <Card className="mb-6">
                    <Card.Header>
                        <div className="flex items-center justify-between">
                            <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-3">
                                <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                Service History
                            </h1>
                            <Badge variant="primary">{services.length} Service{services.length !== 1 ? 's' : ''}</Badge>
                        </div>
                    </Card.Header>
                    <Card.Body>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <p className="text-sm text-neutral-600 dark:text-neutral-400">Registration Number</p>
                                <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">{vehicle.registration_number}</p>
                            </div>
                            <div>
                                <p className="text-sm text-neutral-600 dark:text-neutral-400">Make & Model</p>
                                <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">{vehicle.make_model}</p>
                            </div>
                            <div>
                                <p className="text-sm text-neutral-600 dark:text-neutral-400">Owner</p>
                                <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                                    {vehicle.organization_name || vehicle.client_name || "N/A"}
                                </p>
                            </div>
                        </div>
                    </Card.Body>
                </Card>

                {/* Service History */}
                {services.length === 0 ? (
                    <Card>
                        <Card.Body className="text-center py-12">
                            <svg className="w-16 h-16 text-neutral-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-2">No Service History</h3>
                            <p className="text-neutral-600 dark:text-neutral-400">This vehicle has not been serviced yet.</p>
                        </Card.Body>
                    </Card>
                ) : (
                    <div className="space-y-4">
                        {services.map((service, index) => (
                            <Card key={service.id} hoverable>
                                <Card.Body>
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                                                    Service #{services.length - index}
                                                </h3>
                                                <Badge variant={getStatusColor(service.status)}>
                                                    {service.status || "Pending"}
                                                </Badge>
                                                {index === 0 && (
                                                    <Badge variant="info">Latest</Badge>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-3">
                                                <div>
                                                    <p className="text-xs text-neutral-600 dark:text-neutral-400">Service Date</p>
                                                    <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                                        {formatDate(service.service_date)}
                                                    </p>
                                                </div>
                                                {service.expected_next_service_date && (
                                                    <div>
                                                        <p className="text-xs text-neutral-600 dark:text-neutral-400">Next Service Due</p>
                                                        <p className="text-sm font-medium text-orange-600 dark:text-orange-400">
                                                            {formatDate(service.expected_next_service_date)}
                                                        </p>
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="text-xs text-neutral-600 dark:text-neutral-400">Labour Cost</p>
                                                    <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                                        {formatCurrency(service.labour_cost)}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-neutral-600 dark:text-neutral-400">Parts Total</p>
                                                    <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                                        {formatCurrency(service.parts_total)}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-neutral-600 dark:text-neutral-400">Total Amount</p>
                                                    <p className="text-sm font-semibold text-green-600 dark:text-green-400">
                                                        {formatCurrency(service.total_amount)}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Kilometre Readings */}
                                            {(service.kilometre_in || service.kilometre_out) && (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3 p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                                    {service.kilometre_in && (
                                                        <div className="flex items-center gap-2">
                                                            <svg className="w-4 h-4 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                                                            </svg>
                                                            <div>
                                                                <p className="text-xs text-neutral-600 dark:text-neutral-400">Km In</p>
                                                                <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                                                                    {service.kilometre_in?.toLocaleString()} km
                                                                </p>
                                                            </div>
                                                        </div>
                                                    )}
                                                    {service.kilometre_out && (
                                                        <div className="flex items-center gap-2">
                                                            <svg className="w-4 h-4 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                                            </svg>
                                                            <div>
                                                                <p className="text-xs text-neutral-600 dark:text-neutral-400">Km Out</p>
                                                                <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                                                                    {service.kilometre_out?.toLocaleString()} km
                                                                </p>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {service.description && (
                                                <p className="text-sm text-neutral-700 dark:text-neutral-300 mb-2">
                                                    {service.description}
                                                </p>
                                            )}

                                            {service.payment_method && (
                                                <div className="flex items-center gap-2 text-sm p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                                    <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                                    </svg>
                                                    <div>
                                                        <span className="text-xs text-neutral-600 dark:text-neutral-400 block">Payment Method</span>
                                                        <span className="font-semibold text-neutral-900 dark:text-neutral-100 capitalize">
                                                            {service.payment_method}
                                                        </span>
                                                        {service.payment_reference && (
                                                            <span className="text-sm text-neutral-600 dark:text-neutral-400 ml-2">
                                                                • {service.payment_reference}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => toggleServiceDetails(service.id)}
                                            icon={
                                                <svg
                                                    className={`w-5 h-5 transition-transform ${expandedService === service.id ? "rotate-180" : ""
                                                        }`}
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            }
                                        >
                                            {expandedService === service.id ? "Hide" : "Details"}
                                        </Button>
                                    </div>

                                    {/* Expanded Details */}
                                    {expandedService === service.id && (
                                        <div className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                                {service.mileage && (
                                                    <div>
                                                        <p className="text-xs text-neutral-600 dark:text-neutral-400">Mileage</p>
                                                        <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                                            {service.mileage.toLocaleString()} km
                                                        </p>
                                                    </div>
                                                )}
                                                {service.mechanic_name && (
                                                    <div>
                                                        <p className="text-xs text-neutral-600 dark:text-neutral-400">Mechanic</p>
                                                        <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                                            {service.mechanic_name}
                                                        </p>
                                                    </div>
                                                )}
                                                {service.notes && (
                                                    <div className="md:col-span-2">
                                                        <p className="text-xs text-neutral-600 dark:text-neutral-400 mb-1">Notes</p>
                                                        <p className="text-sm text-neutral-700 dark:text-neutral-300 bg-neutral-50 dark:bg-neutral-800 p-3 rounded-lg">
                                                            {service.notes}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Parts Used Section */}
                                            {service.parts && service.parts.length > 0 ? (
                                                <div className="mt-4">
                                                    <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3 flex items-center gap-2">
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                                        </svg>
                                                        Parts Used
                                                    </h4>
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-sm">
                                                            <thead className="bg-neutral-100 dark:bg-neutral-800">
                                                                <tr>
                                                                    <th className="text-left py-2 px-3 text-neutral-700 dark:text-neutral-300">Part Name</th>
                                                                    <th className="text-left py-2 px-3 text-neutral-700 dark:text-neutral-300">Code</th>
                                                                    <th className="text-right py-2 px-3 text-neutral-700 dark:text-neutral-300">Qty</th>
                                                                    <th className="text-right py-2 px-3 text-neutral-700 dark:text-neutral-300">Unit Price</th>
                                                                    <th className="text-right py-2 px-3 text-neutral-700 dark:text-neutral-300">Subtotal</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {service.parts.map((part, idx) => (
                                                                    <tr key={idx} className="border-b border-neutral-200 dark:border-neutral-700">
                                                                        <td className="py-2 px-3 text-neutral-900 dark:text-neutral-100">
                                                                            {part.part_name}
                                                                        </td>
                                                                        <td className="py-2 px-3 text-neutral-600 dark:text-neutral-400">
                                                                            {part.part_code}
                                                                        </td>
                                                                        <td className="py-2 px-3 text-right text-neutral-900 dark:text-neutral-100">
                                                                            {part.quantity}
                                                                        </td>
                                                                        <td className="py-2 px-3 text-right text-neutral-900 dark:text-neutral-100">
                                                                            {formatCurrency(part.unit_price)}
                                                                        </td>
                                                                        <td className="py-2 px-3 text-right font-semibold text-neutral-900 dark:text-neutral-100">
                                                                            {formatCurrency(part.subtotal)}
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                            <tfoot className="bg-neutral-100 dark:bg-neutral-800 font-semibold">
                                                                <tr>
                                                                    <td colSpan="4" className="py-2 px-3 text-right text-neutral-900 dark:text-neutral-100">
                                                                        Total:
                                                                    </td>
                                                                    <td className="py-2 px-3 text-right text-green-600 dark:text-green-400">
                                                                        {formatCurrency(service.parts_total)}
                                                                    </td>
                                                                </tr>
                                                            </tfoot>
                                                        </table>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="mt-4 text-center py-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                                                    <p className="text-sm text-neutral-600 dark:text-neutral-400">
                                                        No parts used in this service
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
