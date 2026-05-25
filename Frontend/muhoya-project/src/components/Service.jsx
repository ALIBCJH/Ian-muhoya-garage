import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Button from "./ui/Button";
import Card from "./ui/Card";
import Input from "./ui/Input";
import useToast from "../hooks/useToast";
import api from "../Services/api";

export default function VehicleService() {
  const { regNo } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [partType, setPartType] = useState("solid"); // 'solid' or 'liquid'
  const [parts, setParts] = useState([{
    name: "",
    code: "",
    quantity: "",
    price: "",
    type: "solid",
    buyingPrice: null,
    minSellingPrice: null,
    partId: null
  }]);
  const [repairs, setRepairs] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [labourCost, setLabourCost] = useState("");
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedNextServiceDate, setExpectedNextServiceDate] = useState("");
  const [kilometreIn, setKilometreIn] = useState("");
  const [kilometreOut, setKilometreOut] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("mpesa");
  const [paymentReference, setPaymentReference] = useState("");
  const [serviceNotes, setServiceNotes] = useState("");

  // Auto-suggestions state
  const [allParts, setAllParts] = useState([]);
  const [partSuggestions, setPartSuggestions] = useState({});
  const [showSuggestions, setShowSuggestions] = useState({});

  // Batch preview warnings
  const [batchWarnings, setBatchWarnings] = useState({});

  useEffect(() => {
    fetchVehicle();
    fetchAllParts();
    // eslint-disable-next-line
  }, [regNo]);

  const fetchVehicle = async () => {
    setLoading(true);
    try {
      const response = await api.vehicles.getAll({ search: decodeURIComponent(regNo) });
      const vehicles = response.data || [];

      if (vehicles.length > 0) {
        const matchedVehicle = vehicles.find(
          v => v.registration_number?.toLowerCase() === decodeURIComponent(regNo).toLowerCase()
        );
        setVehicle(matchedVehicle || vehicles[0]);
      } else {
        toast.error("Vehicle not found");
        setTimeout(() => navigate(-1), 2000);
      }
    } catch (error) {
      console.error("Error fetching vehicle:", error);
      toast.error("Failed to load vehicle details");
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
    // Don't automatically update type - it should be set when part is selected or added
    setParts(updatedParts);

    // Check batch usage when quantity changes
    if (field === 'quantity' && updatedParts[index].partId) {
      checkBatchUsage(index, updatedParts[index].partId, value);
    }
  };

  const handlePartNameChange = (index, value) => {
    handlePartChange(index, "name", value);

    if (value.length > 0) {
      // Filter by name/code AND by the current part type toggle
      const filtered = allParts.filter(part => {
        const matchesSearch = part.part_name.toLowerCase().includes(value.toLowerCase()) ||
          part.part_code.toLowerCase().includes(value.toLowerCase());

        // Determine part type - if not set, check if it has litres (liquid) or not (solid)
        const actualPartType = part.part_type || (part.litres && part.litres > 0 ? 'liquid' : 'solid');

        return matchesSearch && actualPartType === partType;
      });
      setPartSuggestions({ ...partSuggestions, [index]: filtered.slice(0, 10) });
      setShowSuggestions({ ...showSuggestions, [index]: true });
    } else {
      setPartSuggestions({ ...partSuggestions, [index]: [] });
      setShowSuggestions({ ...showSuggestions, [index]: false });
    }
  };

  const selectPart = async (index, part) => {
    const updatedParts = [...parts];
    const isOrganization = vehicle?.organization_id !== null;

    let currentBuyingPrice = parseFloat(part.buying_price) || 0;
    let currentMinSellingPrice = isOrganization
      ? parseFloat(part.selling_price_organizations || part.selling_price_max)
      : parseFloat(part.selling_price_clients || part.selling_price_min);

    console.log('🔍 Selecting part:', {
      part_name: part.part_name,
      part_id: part.id,
      isOrganization,
      buying_price: part.buying_price,
      selling_price_orgs: part.selling_price_organizations,
      selling_price_clients: part.selling_price_clients,
      currentMinSellingPrice
    });

    try {
      const batchesResponse = await api.batches.getPartBatches(part.id);
      if (batchesResponse.data && batchesResponse.data.length > 0) {
        const firstBatch = batchesResponse.data[0];
        currentBuyingPrice = parseFloat(firstBatch.buying_price) || currentBuyingPrice;
        currentMinSellingPrice = isOrganization
          ? parseFloat(firstBatch.selling_price_organizations || firstBatch.selling_price_max)
          : parseFloat(firstBatch.selling_price_clients || firstBatch.selling_price_min);

        console.log('📦 Using batch prices:', {
          batch_number: firstBatch.batch_number,
          buying_price: firstBatch.buying_price,
          selling_price_orgs: firstBatch.selling_price_organizations,
          selling_price_clients: firstBatch.selling_price_clients,
          currentMinSellingPrice
        });
      }
    } catch (error) {
      console.warn('Could not fetch batch prices, using part table prices:', error);
    }

    // Ensure we have valid prices
    if (!currentMinSellingPrice || isNaN(currentMinSellingPrice)) {
      console.error('❌ Invalid selling price!', { currentMinSellingPrice });
      currentMinSellingPrice = currentBuyingPrice * 1.2; // Default 20% markup
      console.log('Using default markup:', currentMinSellingPrice);
    }

    updatedParts[index] = {
      ...updatedParts[index],
      name: part.part_name,
      code: part.part_code,
      partId: part.id,
      buyingPrice: currentBuyingPrice,
      minSellingPrice: currentMinSellingPrice,
      price: currentMinSellingPrice,
      type: part.part_type || partType
    };

    console.log('✅ Part selected with price:', updatedParts[index].price);

    setParts(updatedParts);
    setPartSuggestions({ ...partSuggestions, [index]: [] });
    setShowSuggestions({ ...showSuggestions, [index]: false });

    const newWarnings = { ...batchWarnings };
    delete newWarnings[index];
    setBatchWarnings(newWarnings);
  };

  const checkBatchUsage = async (index, partId, quantity) => {
    if (!partId || !quantity || quantity <= 0) {
      const newWarnings = { ...batchWarnings };
      delete newWarnings[index];
      setBatchWarnings(newWarnings);
      return;
    }

    try {
      const response = await api.batches.previewUsage(partId, quantity);
      const preview = response.data;

      console.log('📊 Batch preview:', preview);

      const updatedParts = [...parts];
      const isOrganization = vehicle?.organization_id !== null;
      const minSellingPrice = isOrganization
        ? preview.minimum_selling_price_organizations
        : preview.minimum_selling_price_clients;

      updatedParts[index].buyingPrice = preview.weighted_average_cost || updatedParts[index].buyingPrice;
      updatedParts[index].minSellingPrice = minSellingPrice || updatedParts[index].minSellingPrice;

      // Only update price if it's not set or below minimum
      const currentPrice = parseFloat(updatedParts[index].price);
      if (!currentPrice || isNaN(currentPrice) || currentPrice < minSellingPrice) {
        updatedParts[index].price = preview.recommended_selling_price || minSellingPrice;
        console.log('💰 Updated price to:', updatedParts[index].price);
      }

      setParts(updatedParts);

      if (preview.has_different_prices || preview.uses_multiple_batches) {
        setBatchWarnings({
          ...batchWarnings,
          [index]: {
            message: preview.warning,
            batches: preview.batches_used,
            weightedAverageCost: preview.weighted_average_cost,
            recommendedPrice: preview.recommended_selling_price,
            hasDifferentPrices: preview.has_different_prices
          }
        });
      } else {
        const newWarnings = { ...batchWarnings };
        delete newWarnings[index];
        setBatchWarnings(newWarnings);
      }
    } catch (error) {
      console.error('Error checking batch usage:', error);
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  };

  const addPart = () => setParts([...parts, {
    name: "",
    code: "",
    quantity: "",
    price: "",
    type: partType,
    buyingPrice: null,
    minSellingPrice: null,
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

  const addExpense = () => setExpenses([...expenses, {
    description: "",
    amount: "",
    payment_type: "cash",
    mpesa_code: ""
  }]);

  const removeExpense = (index) => setExpenses(expenses.filter((_, i) => i !== index));

  const handleExpenseChange = (index, field, value) => {
    const updatedExpenses = [...expenses];
    updatedExpenses[index][field] = value;
    if (field === 'payment_type' && value === 'credit') {
      updatedExpenses[index].mpesa_code = "";
    }
    setExpenses(updatedExpenses);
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
    const totalExpenses = expenses.reduce(
      (sum, e) => sum + Number(e.amount || 0),
      0
    );
    return totalPartsCost + Number(labourCost || 0) + totalRepairsCost + totalExpenses;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!vehicle) {
      toast.error("Vehicle information not loaded");
      return;
    }

    if (!labourCost || Number(labourCost) <= 0) {
      toast.error("Please enter labour cost");
      return;
    }

    if ((paymentMethod === "mpesa" || paymentMethod === "bank") && !paymentReference.trim()) {
      toast.error(`Please enter ${paymentMethod === "mpesa" ? "M-Pesa" : "Bank"} reference code`);
      return;
    }

    // Filter valid parts
    const validParts = parts.filter(p => p.name && p.quantity && Number(p.quantity) > 0 && p.partId);

    // Check for parts without IDs
    const partsWithoutIds = parts.filter(p => p.name && p.quantity && Number(p.quantity) > 0 && !p.partId);
    if (partsWithoutIds.length > 0) {
      const partNames = partsWithoutIds.map(p => p.name).join(', ');
      toast.error(`Please select these parts from the dropdown: ${partNames}`);
      return;
    }

    // Validate selling prices
    for (let i = 0; i < validParts.length; i++) {
      const part = validParts[i];
      if (part.buyingPrice && part.price && Number(part.price) < Number(part.buyingPrice)) {
        toast.error(`${part.name}: Selling price (KSh ${Number(part.price).toFixed(2)}) cannot be lower than buying price (KSh ${Number(part.buyingPrice).toFixed(2)})`);
        return;
      }
    }

    // Validate kilometre readings
    if (kilometreIn && kilometreOut) {
      const kmIn = Number(kilometreIn);
      const kmOut = Number(kilometreOut);
      if (kmOut < kmIn) {
        toast.error('Kilometre Out cannot be less than Kilometre In');
        return;
      }
    }

    // STRICT VALIDATION: Reject if using multiple batches with different prices
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const warning = batchWarnings[i];

      if (warning && warning.hasDifferentPrices) {
        toast.error(
          `${part.name}: Cannot use ${part.quantity} units. ` +
          `This quantity would use stock from ${warning.batches.length} batches with different prices. ` +
          `Please adjust quantity to use stock from a single batch.`
        );
        return;
      }
    }

    setSubmitting(true);

    try {
      // Filter valid repairs
      const validRepairs = repairs.filter(r => r.repair_type && r.repair_cost && Number(r.repair_cost) > 0);

      // Filter valid expenses
      const validExpenses = expenses.filter(e => e.description && e.amount && Number(e.amount) > 0);

      console.log('💾 Creating service with:', {
        vehicle_id: vehicle.id,
        payment_method: paymentMethod,
        payment_reference: paymentReference || null,
        parts_count: validParts.length,
        repairs_count: validRepairs.length,
        expenses_count: validExpenses.length,
        labor_cost: labourCost
      });

      const serviceData = {
        vehicle_id: vehicle.id,
        description: serviceNotes || `Service for ${vehicle.registration_number}`,
        labor_cost: Number(labourCost),
        repairs: validRepairs.map(r => ({
          repair_type: r.repair_type,
          repair_cost: Number(r.repair_cost)
        })),
        expenses: validExpenses.map(e => ({
          description: e.description,
          amount: Number(e.amount),
          payment_type: e.payment_type,
          mpesa_code: e.payment_type === 'cash' ? e.mpesa_code : null
        })),
        parts: validParts.map(p => ({
          part_id: p.partId,
          quantity: Number(p.quantity),
          unit_price: Number(p.price),
          buying_price: Number(p.buyingPrice || 0),
          part_type: p.type
        })),
        service_date: serviceDate,
        expected_next_service_date: expectedNextServiceDate || null,
        kilometre_in: kilometreIn ? Number(kilometreIn) : null,
        kilometre_out: kilometreOut ? Number(kilometreOut) : null,
        status: 'completed',
        payment_method: paymentMethod,
        payment_reference: paymentReference || null,
      };

      await api.services.create(serviceData);

      toast.success("Service completed successfully!");

      setTimeout(() => {
        navigate(-1);
      }, 1500);

    } catch (error) {
      console.error("Error creating service:", error);
      toast.error(error.message || "Failed to save service record");
    } finally {
      setSubmitting(false);
    }
  };

  const paymentMethods = [
    { id: "mpesa", label: "M-Pesa", icon: "📱", requiresReference: true },
    { id: "bank", label: "Bank Transfer", icon: "🏦", requiresReference: true },
    { id: "credit", label: "Credit", icon: "💳", requiresReference: false },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-orange-500 mx-auto mb-4"></div>
          <p className="text-neutral-600 dark:text-neutral-400">Loading vehicle details...</p>
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">Vehicle Not Found</h2>
          <p className="text-neutral-600 dark:text-neutral-400 mb-4">Could not find vehicle with registration: {decodeURIComponent(regNo)}</p>
          <Button onClick={() => navigate(-1)}>Go Back</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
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
          <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">Vehicle Service</h1>
          <div className="flex items-center gap-2 text-lg text-neutral-600 dark:text-neutral-400">
            <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-semibold">{vehicle.registration_number}</span>
            <span className="text-neutral-400 dark:text-neutral-500">•</span>
            <span className="text-neutral-600 dark:text-neutral-400">{vehicle.make_model}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">

              {/* Parts Section with Autocomplete */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <svg className="w-7 h-7 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Parts Used</h2>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setPartType("solid")}
                      className={`px-4 py-2 rounded-lg font-medium transition-all ${partType === "solid"
                        ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white"
                        : "text-neutral-700 dark:text-neutral-300"
                        }`}
                    >
                      Solid
                    </button>
                    <button
                      type="button"
                      onClick={() => setPartType("liquid")}
                      className={`px-4 py-2 rounded-lg font-medium transition-all ${partType === "liquid"
                        ? "bg-gradient-to-r from-primary-700 to-primary-900 text-white"
                        : "text-neutral-700 dark:text-neutral-300"
                        }`}
                    >
                      Liquid
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={addPart}
                    icon={
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    }
                  >
                    Add Part
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                {parts.map((part, index) => (
                  <Card key={index}>
                    <Card.Body>
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-bold text-sm">
                            {index + 1}
                          </div>
                          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                            Part #{index + 1}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePart(index)}
                          disabled={parts.length === 1}
                          className="text-red-600 hover:text-red-700 dark:text-red-500 dark:hover:text-red-400 transition disabled:opacity-30 disabled:cursor-not-allowed p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>

                      <div className="space-y-5">
                        <div className="relative">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Part Name {part.partId && <span className="text-green-600">✓ Selected</span>}
                            {part.name && !part.partId && <span className="text-red-600">⚠ Not selected from list</span>}
                          </label>
                          <input
                            type="text"
                            placeholder="Search and select a part..."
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
                            className={`w-full text-lg border-2 ${part.name && !part.partId ? 'border-red-500' : 'border-gray-300'
                              } bg-white text-gray-900 placeholder-gray-400 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition`}
                          />

                          {partSuggestions[index]?.length > 0 && showSuggestions[index] && (
                            <div className="absolute z-50 w-full mt-2 bg-white border-2 border-orange-500 rounded-xl shadow-2xl max-h-72 overflow-y-auto">
                              {partSuggestions[index].map((suggestion, idx) => {
                                const isLiquid = suggestion.part_type === 'liquid';
                                const stockQty = Number(suggestion.stock_quantity || 0);
                                // Only check stock for solid parts
                                const isOutOfStock = !isLiquid && stockQty <= 0;
                                const isLowStock = !isLiquid && stockQty > 0 && stockQty <= (suggestion.reorder_level || 10);

                                return (
                                  <div
                                    key={idx}
                                    onClick={() => !isOutOfStock && selectPart(index, suggestion)}
                                    className={`px-5 py-3 border-b border-gray-100 last:border-b-0 transition ${isOutOfStock
                                      ? 'bg-red-50 cursor-not-allowed opacity-60'
                                      : 'hover:bg-orange-50 cursor-pointer'
                                      }`}
                                  >
                                    <div className="flex items-start justify-between mb-1">
                                      <div className="flex-1">
                                        <div className="font-semibold text-base text-gray-900">
                                          {suggestion.part_name}
                                        </div>
                                        {suggestion.description && (
                                          <div className="text-xs text-gray-500 mt-0.5 italic">
                                            {suggestion.description}
                                          </div>
                                        )}
                                      </div>
                                      {isOutOfStock && (
                                        <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-1 rounded ml-2">
                                          OUT OF STOCK
                                        </span>
                                      )}
                                      {isLowStock && !isOutOfStock && (
                                        <span className="text-xs font-bold text-yellow-600 bg-yellow-100 px-2 py-1 rounded ml-2">
                                          LOW STOCK
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-3 text-sm text-gray-600">
                                      <span>{suggestion.part_code}</span>
                                      {!isLiquid && (
                                        <>
                                          <span className="text-gray-300">•</span>
                                          <span className={`font-medium ${isOutOfStock ? 'text-red-600' :
                                            isLowStock ? 'text-yellow-600' :
                                              'text-green-600'
                                            }`}>
                                            Stock: {stockQty}
                                          </span>
                                        </>
                                      )}
                                      <span className="text-gray-300">•</span>
                                      <span>KSh {parseFloat(suggestion.buying_price).toFixed(2)}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                              Part Code
                            </label>
                            <input
                              type="text"
                              placeholder="Enter code"
                              value={part.code}
                              onChange={(e) => handlePartChange(index, "code", e.target.value)}
                              className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                              Quantity {part.type === "liquid" && "(Litres)"}
                            </label>
                            <input
                              type="number"
                              placeholder={part.type === "liquid" ? "0.0" : "0"}
                              value={part.quantity}
                              onChange={(e) => handlePartChange(index, "quantity", e.target.value)}
                              className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                              min="0"
                              step={part.type === "liquid" ? "0.1" : "1"}
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                              Selling Price (KSh)
                            </label>
                            <input
                              type="number"
                              placeholder="0.00"
                              value={part.price || ''}
                              onChange={(e) => handlePartChange(index, "price", e.target.value)}
                              className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                              step="0.01"
                              min="0"
                            />
                            {part.minSellingPrice && (
                              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1.5">
                                Minimum: KSh {parseFloat(part.minSellingPrice).toFixed(2)}
                              </p>
                            )}
                            {part.buyingPrice && (
                              <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">
                                Cost: KSh {parseFloat(part.buyingPrice).toFixed(2)}
                              </p>
                            )}
                          </div>
                        </div>

                        {batchWarnings[index] && (
                          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-400 dark:border-yellow-600 rounded-lg">
                            <div className="flex items-start gap-3">
                              <svg className="w-6 h-6 text-yellow-600 dark:text-yellow-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                              <div className="flex-1">
                                <h4 className="text-sm font-semibold text-yellow-800 dark:text-yellow-300 mb-2">
                                  Multiple Batches with Different Prices
                                </h4>
                                <p className="text-sm text-yellow-700 dark:text-yellow-400 mb-3">
                                  {batchWarnings[index].message}
                                </p>
                                <div className="space-y-2">
                                  <p className="text-xs font-medium text-yellow-800 dark:text-yellow-300">Stock will be taken from:</p>
                                  {batchWarnings[index].batches.map((batch, bIdx) => (
                                    <div key={bIdx} className="flex justify-between items-center text-xs bg-white/50 dark:bg-neutral-800/50 p-2 rounded">
                                      <span className="text-neutral-700 dark:text-neutral-300">
                                        {batch.quantity_used} units from {batch.batch_number}
                                      </span>
                                      <span className="font-medium text-neutral-900 dark:text-neutral-100">
                                        @ KSh {parseFloat(batch.buying_price).toFixed(2)}
                                      </span>
                                    </div>
                                  ))}
                                  <div className="pt-2 border-t border-yellow-300 dark:border-yellow-700">
                                    <div className="flex justify-between items-center text-sm">
                                      <span className="font-medium text-yellow-800 dark:text-yellow-300">Weighted Avg Cost:</span>
                                      <span className="font-bold text-yellow-900 dark:text-yellow-200">
                                        KSh {parseFloat(batchWarnings[index].weightedAverageCost).toFixed(2)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm mt-1">
                                      <span className="font-medium text-yellow-800 dark:text-yellow-300">Recommended Price:</span>
                                      <span className="font-bold text-green-600 dark:text-green-400">
                                        KSh {parseFloat(batchWarnings[index].recommendedPrice).toFixed(2)}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </Card.Body>
                  </Card>
                ))}
              </div>

              {/* Repairs Section */}
              <Card>
                <Card.Header>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Repairs</h2>
                    </div>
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
                      No repairs added. Click "Add Repair" to add repairs like welding, painting, etc.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {repairs.map((repair, index) => (
                        <div key={index} className="flex gap-3 items-start">
                          <div className="flex-1">
                            <input
                              type="text"
                              placeholder="Repair type (e.g., Welding, Painting)"
                              value={repair.repair_type}
                              onChange={(e) => handleRepairChange(index, "repair_type", e.target.value)}
                              className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                            />
                          </div>
                          <div className="w-48">
                            <input
                              type="number"
                              placeholder="Cost (KSh)"
                              value={repair.repair_cost}
                              onChange={(e) => handleRepairChange(index, "repair_cost", e.target.value)}
                              className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                              min="0"
                              step="0.01"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeRepair(index)}
                            className="text-red-600 hover:text-red-700 dark:text-red-500 dark:hover:text-red-400 transition p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-3">
                    💡 Repair costs are 100% profit (like labour)
                  </p>
                </Card.Body>
              </Card>

              {/* Other Expenses Section */}
              <Card>
                <Card.Header>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Other Expenses</h2>
                    </div>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={addExpense}
                      icon={
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                      }
                    >
                      Add Expense
                    </Button>
                  </div>
                </Card.Header>
                <Card.Body>
                  {expenses.length === 0 ? (
                    <div className="text-center py-8 text-neutral-500 dark:text-neutral-400">
                      <svg className="w-16 h-16 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <p>No other expenses added yet.</p>
                      <p className="text-sm mt-1">Click "Add Expense" to add miscellaneous expenses.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {expenses.map((expense, index) => (
                        <div key={index} className="border-2 border-neutral-200 dark:border-neutral-700 rounded-lg p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-bold text-sm">
                                {index + 1}
                              </div>
                              <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                                Expense #{index + 1}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeExpense(index)}
                              className="text-red-600 hover:text-red-700 dark:text-red-500 dark:hover:text-red-400 transition p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>

                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                                Description
                              </label>
                              <input
                                type="text"
                                placeholder="e.g., Towing charges, Parking fees, etc."
                                value={expense.description}
                                onChange={(e) => handleExpenseChange(index, "description", e.target.value)}
                                className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                              />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                                  Amount (KSh)
                                </label>
                                <input
                                  type="number"
                                  placeholder="0.00"
                                  value={expense.amount}
                                  onChange={(e) => handleExpenseChange(index, "amount", e.target.value)}
                                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                                  min="0"
                                  step="0.01"
                                />
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                                  Payment Type
                                </label>
                                <select
                                  value={expense.payment_type}
                                  onChange={(e) => handleExpenseChange(index, "payment_type", e.target.value)}
                                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                                >
                                  <option value="cash">Cash</option>
                                  <option value="credit">Credit</option>
                                </select>
                              </div>
                            </div>

                            {expense.payment_type === 'cash' && (
                              <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                                  M-Pesa Transaction Code
                                </label>
                                <input
                                  type="text"
                                  placeholder="Enter M-Pesa code"
                                  value={expense.mpesa_code}
                                  onChange={(e) => handleExpenseChange(index, "mpesa_code", e.target.value)}
                                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                                />
                              </div>
                            )}

                            {expense.payment_type === 'credit' && (
                              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700 rounded-lg p-3">
                                <div className="flex items-center gap-2">
                                  <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                  </svg>
                                  <p className="text-sm text-yellow-800 dark:text-yellow-300">
                                    This expense will be marked as unpaid credit. Admin can clear it from the dashboard.
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {expenses.length > 0 && (
                    <div className="mt-4 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-300 dark:border-orange-700 rounded-lg">
                      <p className="text-sm text-neutral-700 dark:text-neutral-300">
                        💡 <strong>Note:</strong> Other expenses are costs outside of parts, labor, and repairs (e.g., towing, parking fees).
                      </p>
                    </div>
                  )}
                </Card.Body>
              </Card>

              {/* Labor Cost & Other Expenses */}
              <Card>
                <Card.Header>
                  <div className="flex items-center gap-2">
                    <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Costs & Date</h2>
                  </div>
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
                      leftIcon={<span className="text-neutral-500 dark:text-neutral-400">KSh</span>}
                    />
                    <Input
                      type="date"
                      label="Service Date"
                      value={serviceDate}
                      onChange={(e) => setServiceDate(e.target.value)}
                      required
                      icon={
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      }
                    />
                    <Input
                      type="date"
                      label="Expected Next Service"
                      value={expectedNextServiceDate}
                      onChange={(e) => setExpectedNextServiceDate(e.target.value)}
                      icon={
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      }
                    />
                  </div>
                </Card.Body>
              </Card>

              {/* Kilometre Readings */}
              <Card>
                <Card.Header>
                  <div className="flex items-center gap-2">
                    <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Kilometre Readings</h2>
                  </div>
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
                      icon={
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                        </svg>
                      }
                    />
                    <Input
                      type="number"
                      label="Kilometre Out"
                      placeholder="Mileage when leaving"
                      value={kilometreOut}
                      onChange={(e) => setKilometreOut(e.target.value)}
                      min={kilometreIn || "0"}
                      icon={
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                      }
                    />
                  </div>
                </Card.Body>
              </Card>

              {/* Service Notes */}
              <Card>
                <Card.Header>
                  <div className="flex items-center gap-2">
                    <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Service Notes</h2>
                  </div>
                </Card.Header>
                <Card.Body>
                  <textarea
                    placeholder="Add any additional notes about the service..."
                    value={serviceNotes}
                    onChange={(e) => setServiceNotes(e.target.value)}
                    rows="2"
                    className="w-full border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-500 dark:placeholder-neutral-400 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                  />
                </Card.Body>
              </Card>
            </div>

            {/* Sidebar - Payment & Summary */}
            <div className="lg:col-span-1 space-y-6">
              {/* Payment Method */}
              <Card>
                <Card.Header>
                  <div className="flex items-center gap-2">
                    <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Payment Method</h2>
                  </div>
                </Card.Header>
                <Card.Body>
                  <div className="space-y-3">
                    {paymentMethods.map((method) => (
                      <label
                        key={method.id}
                        className={`flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition ${paymentMethod === method.id
                          ? "border-orange-500 bg-orange-50 dark:bg-orange-900/20"
                          : "border-neutral-200 dark:border-neutral-700 hover:border-orange-300 dark:hover:border-orange-600"
                          }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method.id}
                          checked={paymentMethod === method.id}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="w-5 h-5 text-orange-500 focus:ring-orange-500"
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
                    <div className="flex items-center gap-2">
                      <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                      </svg>
                      <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">
                        {paymentMethod === "mpesa" ? "M-Pesa Code" : "Bank Reference"}
                      </h2>
                    </div>
                  </Card.Header>
                  <Card.Body>
                    <Input
                      type="text"
                      placeholder={paymentMethod === "mpesa" ? "Enter M-Pesa transaction code" : "Enter bank reference number"}
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      required
                      leftIcon={<span className="text-neutral-500 dark:text-neutral-400">#</span>}
                    />
                  </Card.Body>
                </Card>
              )}

              {/* Cost Summary */}
              <Card>
                <Card.Header>
                  <div className="flex items-center gap-2">
                    <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Summary</h2>
                  </div>
                </Card.Header>
                <Card.Body>
                  <div className="space-y-3">
                    {parts.some(p => p.name && !p.partId) && (
                      <div className="bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-700 rounded-lg p-3 mb-3">
                        <p className="text-sm text-red-700 dark:text-red-400 font-medium">
                          ⚠️ Some parts are not properly selected. Click on a part from the dropdown to select it.
                        </p>
                      </div>
                    )}
                    <div className="flex justify-between items-center pb-3 border-b border-neutral-200 dark:border-neutral-700">
                      <span className="text-neutral-600 dark:text-neutral-400">Parts Total:</span>
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                        KSh {parts.filter(p => p.partId).reduce((sum, p) => sum + Number(p.quantity || 0) * Number(p.price || 0), 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-neutral-200 dark:border-neutral-700">
                      <span className="text-neutral-600 dark:text-neutral-400">Labour Cost:</span>
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                        KSh {Number(labourCost || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    {repairs.length > 0 && (
                      <div className="flex justify-between items-center pb-3 border-b border-neutral-200 dark:border-neutral-700">
                        <span className="text-neutral-600 dark:text-neutral-400">Repairs Total:</span>
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                          KSh {repairs.reduce((sum, r) => sum + Number(r.repair_cost || 0), 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                    {expenses.length > 0 && (
                      <div className="flex justify-between items-center pb-3 border-b border-neutral-200 dark:border-neutral-700">
                        <span className="text-neutral-600 dark:text-neutral-400">Expenses Total:</span>
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                          KSh {expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-3">
                      <span className="text-lg font-bold text-neutral-900 dark:text-neutral-100">Total Amount:</span>
                      <span className="text-2xl font-bold text-orange-600 dark:text-orange-500">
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
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                }
              >
                {submitting ? "Saving..." : "Complete Service"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
