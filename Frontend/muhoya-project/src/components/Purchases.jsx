import React, { useState } from "react";
import { motion } from "framer-motion";
import api from "../Services/api";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Input from "./ui/Input";
import useToast from "../hooks/useToast";

const Purchases = () => {
  const [partType, setPartType] = useState("solid");
  const [formData, setFormData] = useState({
    partName: "", partCode: "", description: "", buyingPrice: "",
    sellingPriceMin: "", sellingPriceMax: "", stockQuantity: "",
    supplierName: "", dateOfPurchase: "", paymentMethod: "",
    transactionCode: "", litres: "",
  });
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        part_name: formData.partName,
        part_code: formData.partCode,
        description: formData.description || '',
        buying_price: parseFloat(formData.buyingPrice) || 0,
        selling_price_min: formData.sellingPriceMin ? parseFloat(formData.sellingPriceMin) : undefined,
        selling_price_max: formData.sellingPriceMax ? parseFloat(formData.sellingPriceMax) : undefined,
        stock_quantity: partType === "solid" ? (formData.stockQuantity ? parseInt(formData.stockQuantity) : 0) : undefined,
        reorder_level: partType === "solid" ? 10 : undefined,
        supplier_name: formData.supplierName || '',
        date_of_purchase: formData.dateOfPurchase || undefined,
        payment_method: formData.paymentMethod || undefined,
        transaction_code: formData.transactionCode || undefined,
        part_type: partType,
        litres: partType === "liquid" && formData.litres ? parseFloat(formData.litres) : undefined,
      };

      Object.keys(payload).forEach(key => { if (payload[key] === undefined) delete payload[key]; });

      const res = await api.parts.create(payload);
      const responseData = res.data?.data || res.data;

      setFormData({
        partName: "", partCode: "", description: "", buyingPrice: "",
        sellingPriceMin: "", sellingPriceMax: "", stockQuantity: "",
        supplierName: "", dateOfPurchase: "", paymentMethod: "",
        transactionCode: "", litres: "",
      });

      if (responseData.stock_added) {
        toast.success(`Stock updated! Added ${responseData.stock_added} units. Previous: ${responseData.previous_stock}, New: ${responseData.new_stock}`);
      } else {
        toast.success("Part added successfully!");
      }
    } catch (err) {
      const errorMsg = err.response?.data?.errors
        ? err.response.data.errors.map(e => `${e.field}: ${e.message}`).join(', ')
        : err.response?.data?.message || "Failed to add part";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const showTransactionCode = formData.paymentMethod === "Mpesa" || formData.paymentMethod === "Bank";

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-8">

        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1 className="text-4xl sm:text-5xl font-bold">
            <span className="gradient-text">Add Stock</span>
          </h1>
          <p className="text-neutral-500 dark:text-neutral-400 mt-2">
            Add a new part or restock an existing one. To view and edit existing stock, go to Stock Inventory.
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}>
          <Card>
            <Card.Header>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <svg className="w-6 h-6 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Add New Part
                </h2>

                {/* Solid / Liquid toggle */}
                <div className="flex items-center gap-2 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl shadow-soft">
                  {["solid", "liquid"].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setPartType(type)}
                      className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 capitalize ${
                        partType === type
                          ? "bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-soft"
                          : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            </Card.Header>

            <Card.Body>
              <form onSubmit={handleSubmit} className="space-y-6">

                {/* Part Information */}
                <div>
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
                    Part Information
                    <span className="ml-3 text-sm font-normal px-3 py-1 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                      {partType === "solid" ? "Solid Part" : "Liquid Part"}
                    </span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Input label="Part Name" name="partName" placeholder={partType === "solid" ? "e.g., Brake Pads" : "e.g., Engine Oil"} value={formData.partName} onChange={handleChange} required />
                    <Input label="Part Code" name="partCode" placeholder="e.g., BP-001" value={formData.partCode} onChange={handleChange} required />
                    <Input label="Description" name="description" placeholder="Part description" value={formData.description} onChange={handleChange} />
                    {partType === "liquid" && (
                      <Input label="Litres" name="litres" type="number" step="0.01" placeholder="e.g., 5.0" value={formData.litres} onChange={handleChange} required />
                    )}
                  </div>
                </div>

                {/* Pricing */}
                <div>
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-4">Pricing</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Input label="Buying Price (KSh)" name="buyingPrice" type="number" step="0.01" placeholder="0.00" value={formData.buyingPrice} onChange={handleChange} required />
                    <Input label="Selling Price (Clients) KSh" name="sellingPriceMin" type="number" step="0.01" placeholder="0.00" value={formData.sellingPriceMin} onChange={handleChange} required />
                    <Input label="Selling Price (Organizations) KSh" name="sellingPriceMax" type="number" step="0.01" placeholder="0.00" value={formData.sellingPriceMax} onChange={handleChange} />
                    {partType === "solid" && (
                      <Input label="Stock Quantity" name="stockQuantity" type="number" step="1" placeholder="Units" value={formData.stockQuantity} onChange={handleChange} required />
                    )}
                  </div>
                </div>

                {/* Purchase Details */}
                <div>
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-4">Purchase Details</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Input label="Supplier Name" name="supplierName" placeholder="e.g., ABC Suppliers Ltd" value={formData.supplierName} onChange={handleChange} required />
                    <Input label="Date of Purchase" name="dateOfPurchase" type="date" value={formData.dateOfPurchase} onChange={handleChange} required />
                    <div>
                      <label className="block text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-2">Payment Method</label>
                      <select
                        name="paymentMethod"
                        value={formData.paymentMethod}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 border rounded-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-1 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 border-neutral-300 dark:border-neutral-600 focus:border-primary-500 focus:ring-primary-500"
                      >
                        <option value="">Select payment method</option>
                        <option value="Mpesa">Mpesa</option>
                        <option value="Bank">Bank</option>
                        <option value="Credit">Credit</option>
                      </select>
                    </div>
                  </div>
                  {showTransactionCode && (
                    <div className="mt-4">
                      <Input label="Transaction Code" name="transactionCode" placeholder="Enter transaction code" value={formData.transactionCode} onChange={handleChange} required />
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-4 border-t border-neutral-200 dark:border-neutral-700">
                  <Button type="submit" variant="primary" size="lg" loading={loading}
                    icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>}
                  >
                    Add Part
                  </Button>
                </div>

              </form>
            </Card.Body>
          </Card>
        </motion.div>

      </div>
    </div>
  );
};

export default Purchases;
