import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import Input from "./ui/Input";
import { useToast } from "../hooks/useToast";
import api from "../Services/api";

export default function VehicleHistoryManager() {
    const navigate = useNavigate();
    const toast = useToast();
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("organizations");
    const [searchTerm, setSearchTerm] = useState("");
    const [organizations, setOrganizations] = useState([]);
    const [clients, setClients] = useState([]);
    const [orgVehicles, setOrgVehicles] = useState({});
    const [clientVehicles, setClientVehicles] = useState({});
    const [expandedOrg, setExpandedOrg] = useState(null);
    const [expandedClient, setExpandedClient] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            console.log("🔍 Fetching vehicle history data...");

            const [orgsRes, clientsRes, vehiclesRes] = await Promise.all([
                api.organizations.getAll({ limit: 100 }),
                api.clients.getAll({ limit: 100 }),
                api.vehicles.getAll({ limit: 100 })
            ]);

            console.log("📊 Vehicle History API Responses:", {
                orgs: { success: orgsRes?.success, count: orgsRes?.data?.length || 0 },
                clients: { success: clientsRes?.success, count: clientsRes?.data?.length || 0 },
                vehicles: { success: vehiclesRes?.success, count: vehiclesRes?.data?.length || 0 }
            });

            const orgs = orgsRes.data || [];
            const cls = clientsRes.data || [];
            const vehicles = vehiclesRes.data || [];

            console.log("✅ Data extracted:", {
                organizations: orgs.length,
                clients: cls.length,
                vehicles: vehicles.length
            });

            setOrganizations(orgs);
            setClients(cls);

            // Group vehicles by organization
            const orgVehiclesMap = {};
            vehicles.forEach(v => {
                if (v.organization_id) {
                    if (!orgVehiclesMap[v.organization_id]) {
                        orgVehiclesMap[v.organization_id] = [];
                    }
                    orgVehiclesMap[v.organization_id].push(v);
                }
            });
            setOrgVehicles(orgVehiclesMap);

            // Group vehicles by client
            const clientVehiclesMap = {};
            vehicles.forEach(v => {
                if (v.client_id) {
                    if (!clientVehiclesMap[v.client_id]) {
                        clientVehiclesMap[v.client_id] = [];
                    }
                    clientVehiclesMap[v.client_id].push(v);
                }
            });
            setClientVehicles(clientVehiclesMap);

            console.log("🚗 Vehicles grouped:", {
                orgVehicles: Object.keys(orgVehiclesMap).length + " organizations with vehicles",
                clientVehicles: Object.keys(clientVehiclesMap).length + " clients with vehicles",
                totalOrgVehicles: Object.values(orgVehiclesMap).flat().length,
                totalClientVehicles: Object.values(clientVehiclesMap).flat().length
            });

        } catch (error) {
            console.error("Error fetching data:", error);
            toast.error("Failed to load vehicle history data");
        } finally {
            setLoading(false);
        }
    };

    const toggleOrganization = (orgId) => {
        setExpandedOrg(expandedOrg === orgId ? null : orgId);
    };

    const toggleClient = (clientId) => {
        setExpandedClient(expandedClient === clientId ? null : clientId);
    };

    const filteredOrganizations = organizations.filter(org =>
        org.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        org.contact_person?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredClients = clients.filter(client =>
        client.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.phone?.includes(searchTerm) ||
        client.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6 flex items-center justify-center">
                <Card>
                    <Card.Body className="text-center p-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
                        <p className="text-neutral-600 dark:text-neutral-400">Loading vehicle history...</p>
                    </Card.Body>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100 mb-2 flex items-center gap-3">
                        <svg className="w-10 h-10 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Vehicle Service History
                    </h1>
                    <p className="text-neutral-600 dark:text-neutral-400">
                        View complete maintenance history for all vehicles
                    </p>
                </div>

                {/* Search Bar */}
                <Card className="mb-6">
                    <Card.Body>
                        <Input
                            placeholder="Search by name, contact, phone, or email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            icon={
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            }
                        />
                    </Card.Body>
                </Card>

                {/* Tabs */}
                <div className="flex gap-2 mb-6 border-b border-neutral-200 dark:border-neutral-700">
                    <button
                        onClick={() => setActiveTab("organizations")}
                        className={`px-6 py-3 font-semibold transition-all ${activeTab === "organizations"
                            ? "text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400"
                            : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                            }`}
                    >
                        🏢 Organizations ({filteredOrganizations.length})
                    </button>
                    <button
                        onClick={() => setActiveTab("clients")}
                        className={`px-6 py-3 font-semibold transition-all ${activeTab === "clients"
                            ? "text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400"
                            : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                            }`}
                    >
                        👤 Walk-in Clients ({filteredClients.length})
                    </button>
                </div>

                {/* Organizations Tab */}
                {activeTab === "organizations" && (
                    <div className="space-y-4">
                        {filteredOrganizations.length === 0 ? (
                            <Card>
                                <Card.Body className="text-center py-12">
                                    <svg className="w-16 h-16 text-neutral-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                    <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-2">
                                        No Organizations Found
                                    </h3>
                                    <p className="text-neutral-600 dark:text-neutral-400">
                                        {searchTerm ? "Try adjusting your search" : "No organizations registered yet"}
                                    </p>
                                </Card.Body>
                            </Card>
                        ) : (
                            filteredOrganizations.map((org) => {
                                const vehicles = orgVehicles[org.id] || [];
                                const isExpanded = expandedOrg === org.id;

                                return (
                                    <Card key={org.id} hoverable>
                                        <Card.Body>
                                            <div className="flex items-center justify-between">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <div className="bg-gradient-to-br from-primary-500 to-primary-600 p-3 rounded-lg">
                                                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                            </svg>
                                                        </div>
                                                        <div>
                                                            <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                                                                {org.name}
                                                            </h3>
                                                            <p className="text-sm text-neutral-600 dark:text-neutral-400">
                                                                {org.contact_person && `Contact: ${org.contact_person}`}
                                                                {org.phone && ` • ${org.phone}`}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <Badge variant="primary">{vehicles.length} Vehicle{vehicles.length !== 1 ? 's' : ''}</Badge>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => toggleOrganization(org.id)}
                                                        icon={
                                                            <svg
                                                                className={`w-5 h-5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                                                                fill="none"
                                                                stroke="currentColor"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                            </svg>
                                                        }
                                                    >
                                                        {isExpanded ? "Hide" : "Show"} Vehicles
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Vehicles List */}
                                            {isExpanded && (
                                                <div className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                                                    {vehicles.length === 0 ? (
                                                        <p className="text-center text-neutral-500 dark:text-neutral-400 py-4">
                                                            No vehicles registered for this organization
                                                        </p>
                                                    ) : (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                            {vehicles.map((vehicle) => (
                                                                <div
                                                                    key={vehicle.id}
                                                                    className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:shadow-md transition-all"
                                                                >
                                                                    <div className="flex items-start justify-between mb-2">
                                                                        <div>
                                                                            <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                                                {vehicle.registration_number}
                                                                            </p>
                                                                            <p className="text-sm text-neutral-600 dark:text-neutral-400">
                                                                                {vehicle.make_model}
                                                                            </p>
                                                                        </div>
                                                                        {vehicle.vehicle_type && (
                                                                            <Badge variant="info" size="sm">{vehicle.vehicle_type}</Badge>
                                                                        )}
                                                                    </div>
                                                                    <Button
                                                                        variant="primary"
                                                                        size="sm"
                                                                        className="w-full"
                                                                        onClick={() => navigate(`/vehicles/${vehicle.id}/history`)}
                                                                        icon={
                                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                                            </svg>
                                                                        }
                                                                    >
                                                                        View History
                                                                    </Button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </Card.Body>
                                    </Card>
                                );
                            })
                        )}
                    </div>
                )}

                {/* Walk-in Clients Tab */}
                {activeTab === "clients" && (
                    <div className="space-y-4">
                        {filteredClients.length === 0 ? (
                            <Card>
                                <Card.Body className="text-center py-12">
                                    <svg className="w-16 h-16 text-neutral-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                    <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-2">
                                        No Walk-in Clients Found
                                    </h3>
                                    <p className="text-neutral-600 dark:text-neutral-400">
                                        {searchTerm ? "Try adjusting your search" : "No walk-in clients registered yet"}
                                    </p>
                                </Card.Body>
                            </Card>
                        ) : (
                            filteredClients.map((client) => {
                                const vehicles = clientVehicles[client.id] || [];
                                const isExpanded = expandedClient === client.id;

                                return (
                                    <Card key={client.id} hoverable>
                                        <Card.Body>
                                            <div className="flex items-center justify-between">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <div className="bg-gradient-to-br from-accent-500 to-accent-600 p-3 rounded-lg">
                                                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                            </svg>
                                                        </div>
                                                        <div>
                                                            <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                                                                {client.name}
                                                            </h3>
                                                            <p className="text-sm text-neutral-600 dark:text-neutral-400">
                                                                {client.phone && `Phone: ${client.phone}`}
                                                                {client.email && ` • ${client.email}`}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <Badge variant="accent">{vehicles.length} Vehicle{vehicles.length !== 1 ? 's' : ''}</Badge>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => toggleClient(client.id)}
                                                        icon={
                                                            <svg
                                                                className={`w-5 h-5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                                                                fill="none"
                                                                stroke="currentColor"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                            </svg>
                                                        }
                                                    >
                                                        {isExpanded ? "Hide" : "Show"} Vehicles
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Vehicles List */}
                                            {isExpanded && (
                                                <div className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                                                    {vehicles.length === 0 ? (
                                                        <p className="text-center text-neutral-500 dark:text-neutral-400 py-4">
                                                            No vehicles registered for this client
                                                        </p>
                                                    ) : (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                            {vehicles.map((vehicle) => (
                                                                <div
                                                                    key={vehicle.id}
                                                                    className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:shadow-md transition-all"
                                                                >
                                                                    <div className="flex items-start justify-between mb-2">
                                                                        <div>
                                                                            <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                                                {vehicle.registration_number}
                                                                            </p>
                                                                            <p className="text-sm text-neutral-600 dark:text-neutral-400">
                                                                                {vehicle.make_model}
                                                                            </p>
                                                                        </div>
                                                                        {vehicle.vehicle_type && (
                                                                            <Badge variant="info" size="sm">{vehicle.vehicle_type}</Badge>
                                                                        )}
                                                                    </div>
                                                                    <Button
                                                                        variant="primary"
                                                                        size="sm"
                                                                        className="w-full"
                                                                        onClick={() => navigate(`/vehicles/${vehicle.id}/history`)}
                                                                        icon={
                                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                                            </svg>
                                                                        }
                                                                    >
                                                                        View History
                                                                    </Button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </Card.Body>
                                    </Card>
                                );
                            })
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
