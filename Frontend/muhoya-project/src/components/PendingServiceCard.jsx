import { useState } from "react";
import Button from "./ui/Button";
import Badge from "./ui/Badge";

export default function PendingServiceCard({ service, onApprove, onReject, onViewDetails }) {
    const [showDetails, setShowDetails] = useState(false);

    const formatCurrency = (amount) =>
        `${parseFloat(amount || 0).toLocaleString("en-KE", {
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

    return (
        <div className="border-2 border-yellow-400 dark:border-yellow-600 rounded-lg p-4 bg-yellow-50 dark:bg-yellow-900/20">
            <div className="flex justify-between items-start mb-3">
                <div>
                    <h3 className="font-bold text-lg text-neutral-900 dark:text-neutral-100">
                        {service.registration_number} - {service.make_model}
                    </h3>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">{service.owner_name}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-500">
                        {formatDate(service.service_date)}
                    </p>
                    {service.created_by_user && (
                        <p className="text-xs text-neutral-500 dark:text-neutral-500">
                            Created by: {service.created_by_user}
                        </p>
                    )}
                </div>
                <Badge variant="warning">Pending Approval</Badge>
            </div>

            <div className="grid grid-cols-4 gap-4 mb-4">
                <div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Parts</p>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                        KSh {formatCurrency(service.parts_total)}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Labour</p>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                        KSh {formatCurrency(service.labour_cost)}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Other Exp.</p>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                        KSh {formatCurrency(service.other_expenses)}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Total</p>
                    <p className="font-bold text-lg text-neutral-900 dark:text-neutral-100">
                        KSh {formatCurrency(service.total_amount)}
                    </p>
                </div>
            </div>

            {/* Parts Details */}
            {service.parts && service.parts.length > 0 && (
                <div className="mb-4">
                    <button
                        onClick={() => setShowDetails(!showDetails)}
                        className="text-sm text-orange-600 dark:text-orange-400 hover:underline mb-2"
                    >
                        {showDetails ? "Hide" : "Show"} Parts Details ({service.parts.length} parts)
                    </button>
                    {showDetails && (
                        <div className="bg-white dark:bg-neutral-800 rounded-lg p-3 space-y-2">
                            {service.parts.map((part, idx) => (
                                <div
                                    key={idx}
                                    className="flex justify-between items-center text-sm border-b border-neutral-200 dark:border-neutral-700 pb-2 last:border-b-0"
                                >
                                    <div>
                                        <p className="font-medium text-neutral-900 dark:text-neutral-100">
                                            {part.part_name}
                                        </p>
                                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                            Code: {part.part_code} | Qty: {part.quantity}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                                            KSh {formatCurrency(part.subtotal)}
                                        </p>
                                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                            @ KSh {formatCurrency(part.unit_price)} each
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Service Notes */}
            {service.notes && (
                <div className="mb-4 p-3 bg-white dark:bg-neutral-800 rounded-lg">
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">Notes:</p>
                    <p className="text-sm text-neutral-700 dark:text-neutral-300">{service.notes}</p>
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2">
                <Button
                    size="sm"
                    variant="success"
                    onClick={() => onApprove(service.id)}
                    icon={
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                            />
                        </svg>
                    }
                >
                    Approve
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onViewDetails && onViewDetails(service.id)}
                    icon={
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                        </svg>
                    }
                >
                    Edit
                </Button>
            </div>
        </div>
    );
}
