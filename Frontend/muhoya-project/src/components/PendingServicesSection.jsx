import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Card from "./ui/Card";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import PendingServiceCard from "./PendingServiceCard";
import useToast from "../hooks/useToast";
import api from "../Services/api";

export default function PendingServicesSection() {
    const [pendingServices, setPendingServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [approving, setApproving] = useState(null);
    const [confirmingApprove, setConfirmingApprove] = useState(null);
    const navigate = useNavigate();
    const toast = useToast();

    useEffect(() => {
        fetchPendingServices();
    }, []);

    const fetchPendingServices = async () => {
        try {
            setLoading(true);
            const response = await api.services.getPending();
            setPendingServices(response.data || []);
        } catch (error) {
            console.error("Error fetching pending services:", error);
            toast.error("Failed to load pending services");
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = (serviceId) => {
        // Show confirmation dialog
        setConfirmingApprove(serviceId);
    };

    const confirmApprove = async () => {
        const serviceId = confirmingApprove;
        setConfirmingApprove(null);

        try {
            setApproving(serviceId);
            await api.services.approve(serviceId);
            toast.success("Service approved successfully!");
            // Remove from list
            setPendingServices(pendingServices.filter((s) => s.id !== serviceId));
        } catch (error) {
            console.error("Error approving service:", error);
            toast.error(error.message || "Failed to approve service");
        } finally {
            setApproving(null);
        }
    };

    const cancelApprove = () => {
        setConfirmingApprove(null);
    };

    const handleViewDetails = (serviceId) => {
        // Navigate to edit service page
        navigate(`/service/edit/${serviceId}`);
    };

    if (loading) {
        return (
            <Card>
                <Card.Body className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
                    <p className="text-neutral-600 dark:text-neutral-400 mt-4">Loading pending services...</p>
                </Card.Body>
            </Card>
        );
    }

    return (
        <Card>
            <Card.Header>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <svg
                            className="w-6 h-6 text-yellow-500"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                        <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                            Pending Services
                        </h2>
                    </div>
                    <div className="flex items-center gap-3">
                        <Badge variant="warning">{pendingServices.length} Awaiting Approval</Badge>
                        <Button size="sm" variant="outline" onClick={fetchPendingServices}>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                />
                            </svg>
                        </Button>
                    </div>
                </div>
            </Card.Header>
            <Card.Body>
                {pendingServices.length === 0 ? (
                    <div className="text-center py-12">
                        <svg
                            className="w-16 h-16 text-green-500 mx-auto mb-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                        <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">
                            All Clear!
                        </h3>
                        <p className="text-neutral-600 dark:text-neutral-400">
                            No services pending approval at the moment.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {pendingServices.map((service) => (
                            <PendingServiceCard
                                key={service.id}
                                service={service}
                                onApprove={handleApprove}
                                onViewDetails={handleViewDetails}
                                approving={approving === service.id}
                            />
                        ))}
                    </div>
                )}
            </Card.Body>

            {/* Confirmation Dialog */}
            {confirmingApprove && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-neutral-800 rounded-lg p-6 max-w-md mx-4 shadow-2xl">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                                <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                                Approve Service?
                            </h3>
                        </div>
                        <p className="text-neutral-600 dark:text-neutral-400 mb-6">
                            Are you sure you want to approve this service? This action will finalize the service record.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <Button
                                variant="outline"
                                onClick={cancelApprove}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="success"
                                onClick={confirmApprove}
                                icon={
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                }
                            >
                                Yes, Approve
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </Card>
    );
}
