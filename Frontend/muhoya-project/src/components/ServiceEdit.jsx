import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Button from "./ui/Button";
import Card from "./ui/Card";
import Input from "./ui/Input";
import useToast from "../hooks/useToast";
import api from "../Services/api";

export default function ServiceEdit() {
    const { serviceId } = useParams();
    const navigate = useNavigate();
    const toast = useToast();

    const [service, setService] = useState(null);
    const [vehicle, setVehicle] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [parts, setParts] = useState([]);
    const [repairs, setRepairs] = useState([]);
    const [labourCost, setLabourCost] = useState("");
    const [otherExpenses, setOtherExpenses] = useState("");
    const [serviceDate, setServiceDate] = useState("");
    const [kilometreIn, setKilometreIn] = useState("");
    const [kilometreOut, setKilometreOut] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("mpesa");
    const [paymentReference, setPaymentReference] = useState("");
    const [serviceNotes, setServiceNotes] = useState("");

    // Auto-suggestions state
    const [allParts, setAllParts] = useState([]);
    const [partSuggestions, setPartSuggestions] = useState({});
    const [showSuggestions, setShowSuggestions] = useState({});

    useEffect(() => {
        fetchServiceDetails();
        fetchAllParts();
        // eslint-disable-next-line
    }, [serviceId]);

    const fetchServiceDetails = async () => {
        setLoading(true);
        try {
            const response = await api.services.getById(serviceId);
            const serviceData = response.data;

            setService(serviceData);
            setLabourCost(serviceData.labour_cost || "");
            setOtherExpenses(serviceData.other_expenses || "");
            setServiceDate(serviceData.service_date?.split('T')[0] || "");
            setKilometreIn(serviceData.kilometre_in || "");
            setKilometreOut(serviceData.kilometre_out || "");
            setPaymentMethod(serviceData.payment_method || "mpesa");
            setPaymentReference(serviceData.payment_reference || "");
            setServiceNotes(serviceData.notes || serviceData.description || "");

            // Load parts
            if (serviceData.parts && serviceData.parts.length > 0) {
                setParts(serviceData.parts.map(p => ({
                    name: p.part_name,
                    code: p.part_code,
                    quantity: p.quantity,
                    price: p.unit_price,
                    type: p.part_type || 'solid',
                    buyingPrice: p.buying_price,
                    partId: p.part_id
                })));
            }

            // Fetch vehicle details
            const vehicleResponse = await api.vehicles.getById(serviceData.vehicle_id);
            setVehicle(vehicleResponse.data);

        } catch (error) {
            console.error("Error fetching service:", error);
            toast.error("Failed to load service details");
            setTimeout(() => navigate(-1), 2000);
        } finally {
            setLoading(false);
        }
    };

    const fetchAllParts = async () => {
        try {
            const response = await api.parts.getAll({ limit: 100 });
            setAllParts(response.data || []);
        } catch (error) {
            console.error("Error fetching parts:", error);
        }
    };

    const handlePartChange = (index, field, value) => {
        const updatedParts = [...parts];
        updatedParts[index][field] = value;
        setParts(updatedParts);
    };

    const handlePartNameChange = (index, value) => {
        handlePartChange(index, "name", value);

        if (value.length > 0) {
            const filtered = allParts.filter(part =>
                part.part_name.toLowerCase().includes(value.toLowerCase()) ||
                part.part_code.toLowerCase().includes(value.toLowerCase())
            );
            setPartSuggestions({ ...partSuggestions, [index]: filtered.slice(0, 10) });
            setShowSuggestions({ ...showSuggestions, [index]: true });
        } else {
            setPartSuggestions({ ...partSuggestions, [index]: [] });
            setShowSuggestions({ ...showSuggestions, [index]: false });
        }
    };

    const selectPart = (index, part) => {
        const updatedParts = [...parts];
        const isOrganization = vehicle?.organization_id !== null;

        const sellingPrice = isOrganization
            ? parseFloat(part.selling_price_organizations || part.selling_price_max)
            : parseFloat(part.selling_price_clients || part.selling_price_min);

        updatedParts[index] = {
            ...updatedParts[index],
            name: part.part_name,
            code: part.part_code,
            partId: part.id,
            buyingPrice: parseFloat(part.buying_price) || 0,
            price: sellingPrice,
            type: part.part_type || 'solid'
        };

        setParts(updatedParts);
        setPartSuggestions({ ...partSuggestions, [index]: [] });
        setShowSuggestions({ ...showSuggestions, [index]: false });
    };

    const addPart = () => setParts([...parts, {
        name: "",
        code: "",
        quantity: "",
        price: "",
        type: "solid",
        buyingPrice: null,
        partId: null
    }]);

    const removePart = (index) => setParts(parts.filter((_, i) => i !== index));

    const addRepair = () => setRepairs([...repairs, { repair_type: "", repair_cost: "" }]);

    const removeRepair = (index) => setRepairs(repairs.filter((_, i) => i !== index));

    const handleRepairChange = (index, field, value) => {
        const updatedRepairs = [...repairs];
        updatedRepairs[index][field] = value;
        setRepairs(updatedRepairs);
    };

    const calculateTotal = () => {
        const totalPartsCost = parts.reduce(
            (sum, p) => sum + Number(p.quantity || 0) * Number(p.price || 0),
            0
        );
        const totalRepairsCost = repairs.reduce(
            (sum, r) => sum + Number(r.repair_cost || 0),
            0
        );
        return totalPartsCost + Number(labourCost || 0) + totalRepairsCost + Number(otherExpenses || 0);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!labourCost || Number(labourCost) <= 0) {
            toast.error("Please enter labour cost");
            return;
        }

        // Filter valid parts
        const validParts = parts.filter(p => p.name && p.quantity && Number(p.quantity) > 0 && p.partId);

        // Filter valid repairs
        const validRepairs = repairs.filter(r => r.repair_type && r.repair_cost && Number(r.repair_cost) > 0);

        setSubmitting(true);

        try {
            const updateData = {
                labour_cost: Number(labourCost),
                other_expenses: Number(otherExpenses || 0),
                service_date: serviceDate,
                kilometre_in: kilometreIn ? Number(kilometreIn) : null,
                kilometre_out: kilometreOut ? Number(kilometreOut) : null,
                payment_method: paymentMethod,
                payment_reference: paymentReference || null,
                notes: serviceNotes,
                // Include parts data
                parts: validParts.map(p => ({
                    part_id: p.partId,
                    quantity: Number(p.quantity),
                    unit_price: Number(p.price),
                    buying_price: Number(p.buyingPrice || 0),
                    part_type: p.type || 'solid'
                })),
                // Include repairs data
                repairs: validRepairs.map(r => ({
                    repair_type: r.repair_type,
                    repair_cost: Number(r.repair_cost)
                }))
            };

            console.log('Updating service with:', updateData);

            await api.services.update(serviceId, updateData);
            toast.success("Service updated successfully!");

            setTimeout(() => {
                navigate("/dashboard");
            }, 1500);

        } catch (error) {
            console.error("Error updating service:", error);
            toast.error(error.message || "Failed to update service");
        } finally {
            setSubmitting(false);
        }
    };

    const paymentMethods = [
        { id: "mpesa", label: "M-Pesa", icon: "📱" },
        { id: "bank", label: "Bank Transfer", icon: "🏦" },
        { id: "credit", label: "Credit", icon: "💳" },
    ];

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-orange-500 mx-auto mb-4"></div>
                    <p className="text-neutral-600 dark:text-neutral-400">Loading service details...</p>
                </div>
            </div>
        );
    }

    if (!service || !vehicle) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6 flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">Service Not Found</h2>
                    <Button onClick={() => navigate(-1)}>Go Back</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6">
            <div className="max-w-6xl mx-auto">
                <div className="mb-6 flex items-center justify-between">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(-1)}
                        disabled={submitting}
                        icon={
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                        }
                    >
                        Back
                    </Button>
                </div>

                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">Edit Service</h1>
                    <div className="flex items-center gap-2 text-lg text-neutral-600 dark:text-neutral-400">
                        <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        <span className="font-semibold">{vehicle.registration_number}</span>
                        <span className="text-neutral-400 dark:text-neutral-500">•</span>
                        <span className="text-neutral-600 dark:text-neutral-400">{vehicle.make_model}</span>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-6">

                            {/* Parts Section - Editable */}
                            <Card>
                                <Card.Header>
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Parts Used</h2>
                                        <Button
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            onClick={addPart}
                                            icon={
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                </svg>
                                            }
                                        >
                                            Add Part
                                        </Button>
                                    </div>
                                </Card.Header>
                                <Card.Body>
                                    {parts.length === 0 ? (
                                        <p className="text-neutral-500 dark:text-neutral-400">No parts used</p>
                                    ) : (
                                        <div className="space-y-4">
                                            {parts.map((part, index) => (
                                                <div key={index} className="border-2 border-neutral-200 dark:border-neutral-700 rounded-lg p-4">
                                                    <div className="flex items-start justify-between mb-3">
                                                        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Part #{index + 1}</h3>
                                                        <button
                                                            type="button"
                                                            onClick={() => removePart(index)}
                                                            className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                    <div className="space-y-3">
                                                        <div className="relative">
                                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                                Part Name {part.partId && <span className="text-green-600">✓</span>}
                                                            </label>
                                                            <input
                                                                type="text"
                                                                placeholder="Search part..."
                                                                value={part.name}
                                                                onChange={(e) => handlePartNameChange(index, e.target.value)}
                                                                onFocus={() => {
                                                                    if (part.name && partSuggestions[index]?.length > 0) {
                                                                        setShowSuggestions({ ...showSuggestions, [index]: true });
                                                                    }
                                                                }}
                                                                onBlur={() => {
                                                                    setTimeout(() => {
                                                                        setShowSuggestions({ ...showSuggestions, [index]: false });
                                                                    }, 200);
                                                                }}
                                                                className="w-full border-2 border-gray-300 bg-white text-gray-900 rounded-lg px-4 py-2.5"
                                                            />
                                                            {partSuggestions[index]?.length > 0 && showSuggestions[index] && (
                                                                <div className="absolute z-50 w-full mt-2 bg-white border-2 border-orange-500 rounded-lg shadow-2xl max-h-60 overflow-y-auto">
                                                                    {partSuggestions[index].map((suggestion, idx) => (
                                                                        <div
                                                                            key={idx}
                                                                            onClick={() => selectPart(index, suggestion)}
                                                                            className="px-4 py-3 hover:bg-orange-50 cursor-pointer border-b last:border-b-0"
                                                                        >
                                                                            <div className="font-semibold text-gray-900">{suggestion.part_name}</div>
                                                                            {suggestion.description && (
                                                                                <div className="text-xs text-gray-500 italic mt-0.5">
                                                                                    {suggestion.description}
                                                                                </div>
                                                                            )}
                                                                            <div className="text-sm text-gray-600 mt-1">{suggestion.part_code}</div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="grid grid-cols-3 gap-3">
                                                            <Input
                                                                label="Code"
                                                                value={part.code}
                                                                onChange={(e) => handlePartChange(index, "code", e.target.value)}
                                                                placeholder="Part code"
                                                            />
                                                            <Input
                                                                label="Quantity"
                                                                type="number"
                                                                value={part.quantity}
                                                                onChange={(e) => handlePartChange(index, "quantity", e.target.value)}
                                                                placeholder="0"
                                                                min="0"
                                                                step={part.type === "liquid" ? "0.1" : "1"}
                                                            />
                                                            <Input
                                                                label="Price (KSh)"
                                                                type="number"
                                                                value={part.price}
                                                                onChange={(e) => handlePartChange(index, "price", e.target.value)}
                                                                placeholder="0.00"
                                                                min="0"
                                                                step="0.01"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-3">
                                        ⚠️ Note: Editing parts will affect stock levels. Changes will be saved when you click "Save Changes".
                                    </p>
                                </Card.Body>
                            </Card>

                            {/* Repairs Section */}
                            <Card>
                                <Card.Header>
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Repairs</h2>
                                        <Button
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            onClick={addRepair}
                                            icon={
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                </svg>
                                            }
                                        >
                                            Add Repair
                                        </Button>
                                    </div>
                                </Card.Header>
                                <Card.Body>
                                    {repairs.length === 0 ? (
                                        <div className="text-center py-8 text-neutral-500 dark:text-neutral-400">
                                            No repairs added
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {repairs.map((repair, index) => (
                                                <div key={index} className="flex gap-3 items-start">
                                                    <div className="flex-1">
                                                        <input
                                                            type="text"
                                                            placeholder="Repair type"
                                                            value={repair.repair_type}
                                                            onChange={(e) => handleRepairChange(index, "repair_type", e.target.value)}
                                                            className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 rounded-lg px-4 py-2.5"
                                                        />
                                                    </div>
                                                    <div className="w-48">
                                                        <input
                                                            type="number"
                                                            placeholder="Cost"
                                                            value={repair.repair_cost}
                                                            onChange={(e) => handleRepairChange(index, "repair_cost", e.target.value)}
                                                            className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 rounded-lg px-4 py-2.5"
                                                            min="0"
                                                            step="0.01"
                                                        />
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeRepair(index)}
                                                        className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>

                            {/* Costs & Date */}
                            <Card>
                                <Card.Header>
                                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Costs & Date</h2>
                                </Card.Header>
                                <Card.Body>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <Input
                                            type="number"
                                            label="Labour Cost"
                                            placeholder="Enter labour cost"
                                            value={labourCost}
                                            onChange={(e) => setLabourCost(e.target.value)}
                                            min="0"
                                            step="0.01"
                                            required
                                            leftIcon={<span className="text-neutral-500">KSh</span>}
                                        />
                                        <Input
                                            type="number"
                                            label="Other Expenses"
                                            placeholder="Towing, parking, etc."
                                            value={otherExpenses}
                                            onChange={(e) => setOtherExpenses(e.target.value)}
                                            min="0"
                                            step="0.01"
                                            leftIcon={<span className="text-neutral-500">KSh</span>}
                                        />
                                        <Input
                                            type="date"
                                            label="Service Date"
                                            value={serviceDate}
                                            onChange={(e) => setServiceDate(e.target.value)}
                                            required
                                        />
                                    </div>
                                </Card.Body>
                            </Card>

                            {/* Kilometre Readings */}
                            <Card>
                                <Card.Header>
                                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Kilometre Readings</h2>
                                </Card.Header>
                                <Card.Body>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <Input
                                            type="number"
                                            label="Kilometre In"
                                            placeholder="Mileage when entering"
                                            value={kilometreIn}
                                            onChange={(e) => setKilometreIn(e.target.value)}
                                            min="0"
                                        />
                                        <Input
                                            type="number"
                                            label="Kilometre Out"
                                            placeholder="Mileage when leaving"
                                            value={kilometreOut}
                                            onChange={(e) => setKilometreOut(e.target.value)}
                                            min={kilometreIn || "0"}
                                        />
                                    </div>
                                </Card.Body>
                            </Card>

                            {/* Service Notes */}
                            <Card>
                                <Card.Header>
                                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Service Notes</h2>
                                </Card.Header>
                                <Card.Body>
                                    <textarea
                                        placeholder="Add any additional notes..."
                                        value={serviceNotes}
                                        onChange={(e) => setServiceNotes(e.target.value)}
                                        rows="3"
                                        className="w-full border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 rounded-lg px-4 py-3"
                                    />
                                </Card.Body>
                            </Card>
                        </div>

                        {/* Sidebar - Payment & Summary */}
                        <div className="lg:col-span-1 space-y-6">
                            {/* Payment Method */}
                            <Card>
                                <Card.Header>
                                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Payment Method</h2>
                                </Card.Header>
                                <Card.Body>
                                    <div className="space-y-3">
                                        {paymentMethods.map((method) => (
                                            <label
                                                key={method.id}
                                                className={`flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition ${paymentMethod === method.id
                                                    ? "border-orange-500 bg-orange-50 dark:bg-orange-900/20"
                                                    : "border-neutral-200 dark:border-neutral-700"
                                                    }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    value={method.id}
                                                    checked={paymentMethod === method.id}
                                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                                    className="w-5 h-5 text-orange-500"
                                                />
                                                <span className="text-2xl">{method.icon}</span>
                                                <span className="font-medium text-neutral-900 dark:text-neutral-100">{method.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                </Card.Body>
                            </Card>

                            {/* Payment Reference */}
                            {(paymentMethod === "mpesa" || paymentMethod === "bank") && (
                                <Card>
                                    <Card.Header>
                                        <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">
                                            {paymentMethod === "mpesa" ? "M-Pesa Code" : "Bank Reference"}
                                        </h2>
                                    </Card.Header>
                                    <Card.Body>
                                        <Input
                                            type="text"
                                            placeholder={paymentMethod === "mpesa" ? "M-Pesa code" : "Bank reference"}
                                            value={paymentReference}
                                            onChange={(e) => setPaymentReference(e.target.value)}
                                            leftIcon={<span className="text-neutral-500">#</span>}
                                        />
                                    </Card.Body>
                                </Card>
                            )}

                            {/* Summary */}
                            <Card>
                                <Card.Header>
                                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Summary</h2>
                                </Card.Header>
                                <Card.Body>
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center pb-3 border-b border-neutral-200">
                                            <span className="text-neutral-600">Parts Total:</span>
                                            <span className="font-semibold text-neutral-900">
                                                KSh {parts.reduce((sum, p) => sum + Number(p.quantity || 0) * Number(p.price || 0), 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center pb-3 border-b border-neutral-200">
                                            <span className="text-neutral-600">Labour Cost:</span>
                                            <span className="font-semibold text-neutral-900">
                                                KSh {Number(labourCost || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                                            </span>
                                        </div>
                                        {repairs.length > 0 && (
                                            <div className="flex justify-between items-center pb-3 border-b border-neutral-200">
                                                <span className="text-neutral-600">Repairs Total:</span>
                                                <span className="font-semibold text-neutral-900">
                                                    KSh {repairs.reduce((sum, r) => sum + Number(r.repair_cost || 0), 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                                                </span>
                                            </div>
                                        )}
                                        {otherExpenses && Number(otherExpenses) > 0 && (
                                            <div className="flex justify-between items-center pb-3 border-b border-neutral-200">
                                                <span className="text-neutral-600">Other Expenses:</span>
                                                <span className="font-semibold text-neutral-900">
                                                    KSh {Number(otherExpenses).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                                                </span>
                                            </div>
                                        )}
                                        <div className="flex justify-between items-center pt-3">
                                            <span className="text-lg font-bold text-neutral-900">Total Amount:</span>
                                            <span className="text-2xl font-bold text-orange-600">
                                                KSh {calculateTotal().toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                                            </span>
                                        </div>
                                    </div>
                                </Card.Body>
                            </Card>

                            {/* Submit Button */}
                            <Button
                                type="submit"
                                variant="primary"
                                size="lg"
                                className="w-full"
                                loading={submitting}
                                disabled={submitting}
                            >
                                {submitting ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
