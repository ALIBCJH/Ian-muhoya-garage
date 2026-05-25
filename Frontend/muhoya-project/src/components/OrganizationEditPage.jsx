import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "./ui/Button";
import Input from "./ui/Input";
import Card from "./ui/Card";
import useToast from "../hooks/useToast";
import api from "../Services/api";

export default function OrganizationEditPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const [loading, setLoading] = useState(false);
    const [fetchLoading, setFetchLoading] = useState(true);
    const [formData, setFormData] = useState({
        name: "",
        contact_person: "",
        phone: "",
        email: "",
        address: "",
    });
    const [errors, setErrors] = useState({});

    useEffect(() => {
        fetchOrganization();
        // eslint-disable-next-line
    }, [id]);

    const fetchOrganization = async () => {
        setFetchLoading(true);
        try {
            const response = await api.organizations.getById(id);
            const org = response.data || response;
            setFormData({
                name: org.name || "",
                contact_person: org.contact_person || "",
                phone: org.phone || "",
                email: org.email || "",
                address: org.address || "",
            });
        } catch (error) {
            toast.error("Failed to load organization details");
            console.error("Error fetching organization:", error);
        } finally {
            setFetchLoading(false);
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.name.trim()) {
            newErrors.name = "Organization name is required";
        }

        if (!formData.contact_person.trim()) {
            newErrors.contact_person = "Contact person is required";
        }

        if (!formData.phone.trim()) {
            newErrors.phone = "Phone number is required";
        }

        if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = "Invalid email format";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: null }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            toast.warning("Please fix the errors in the form");
            return;
        }

        setLoading(true);

        try {
            await api.organizations.update(id, formData);
            toast.success("Organization updated successfully!");

            // Navigate back to organization list after a short delay
            setTimeout(() => navigate("/organizations-list"), 1500);
        } catch (error) {
            toast.error(error.message || "Failed to update organization");
        } finally {
            setLoading(false);
        }
    };

    if (fetchLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full mx-auto"></div>
                    <p className="mt-4 text-neutral-600 dark:text-neutral-400">Loading organization details...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6">
            <div className="max-w-4xl mx-auto">
                {/* Header with Back Button */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">Edit Organization</h1>
                        <p className="text-neutral-600 dark:text-neutral-400 mt-1">Update organization details</p>
                    </div>
                    <Button
                        variant="ghost"
                        onClick={() => navigate("/organizations-list")}
                        icon={
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                        }
                    >
                        Back to Organizations
                    </Button>
                </div>

                {/* Form Card */}
                <Card>
                    <Card.Body className="p-8">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Organization Information Section */}
                            <div>
                                <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-4 flex items-center gap-2">
                                    <svg className="w-6 h-6 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                    Organization Details
                                </h2>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="md:col-span-2">
                                        <Input
                                            label="Organization Name"
                                            placeholder="e.g., ABC Transport Ltd"
                                            value={formData.name}
                                            onChange={(e) => handleChange("name", e.target.value)}
                                            error={errors.name}
                                            required
                                            icon={
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                </svg>
                                            }
                                        />
                                    </div>

                                    <Input
                                        label="Contact Person"
                                        placeholder="John Manager"
                                        value={formData.contact_person}
                                        onChange={(e) => handleChange("contact_person", e.target.value)}
                                        error={errors.contact_person}
                                        required
                                        icon={
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                        }
                                    />

                                    <Input
                                        label="Phone Number"
                                        placeholder="+254 700 123 456"
                                        value={formData.phone}
                                        onChange={(e) => handleChange("phone", e.target.value)}
                                        error={errors.phone}
                                        required
                                        icon={
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                            </svg>
                                        }
                                    />

                                    <Input
                                        type="email"
                                        label="Email Address"
                                        placeholder="info@organization.com"
                                        value={formData.email}
                                        onChange={(e) => handleChange("email", e.target.value)}
                                        error={errors.email}
                                        icon={
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                            </svg>
                                        }
                                    />

                                    <div className="md:col-span-2">
                                        <Input
                                            label="Address"
                                            placeholder="City, Country"
                                            value={formData.address}
                                            onChange={(e) => handleChange("address", e.target.value)}
                                            error={errors.address}
                                            icon={
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                            }
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-4 pt-6 border-t border-neutral-200 dark:border-neutral-700">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => navigate("/organizations-list")}
                                    disabled={loading}
                                    className="flex-1"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    loading={loading}
                                    className="flex-1"
                                    icon={
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    }
                                >
                                    {loading ? "Updating Organization..." : "Update Organization"}
                                </Button>
                            </div>
                        </form>
                    </Card.Body>
                </Card>
            </div>
        </div>
    );
}
