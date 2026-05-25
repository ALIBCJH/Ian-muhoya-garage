import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Button from "./ui/Button";
import Card from "./ui/Card";
import Table from "./ui/Table";
import Input from "./ui/Input";
import Badge from "./ui/Badge";
import { TableSkeleton } from "./ui/Skeleton";
import useToast from "../hooks/useToast";
import api from "../Services/api";

const ClientPageEnhanced = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [searchingVehicle, setSearchingVehicle] = useState(false);

  // Fetch clients from API
  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const response = await api.clients.getAll();
      setClients(response.data || response || []);
    } catch (error) {
      toast.error("Failed to load clients");
      console.error("Error fetching clients:", error);
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter clients based on search
  const filteredClients = clients.filter((client) => {
    const matchesSearch =
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (client.phone && client.phone.includes(searchTerm));

    return matchesSearch;
  });

  const handleStartService = async (client) => {
    try {
      // Fetch client's vehicles
      const response = await api.vehicles.getByClient(client.id);
      const vehicles = response.data || response || [];

      if (vehicles.length === 0) {
        toast.error("This client has no vehicles. Please add a vehicle first.");
        navigate(`/clients/${client.id}/vehicles`);
      } else if (vehicles.length === 1) {
        // If only one vehicle, go directly to service page
        navigate(`/service/${encodeURIComponent(vehicles[0].registration_number)}`);
      } else {
        // If multiple vehicles, show vehicle selection page
        navigate(`/clients/${client.id}/vehicles`);
      }
    } catch (error) {
      console.error("Error fetching vehicles:", error);
      // Silently navigate to vehicle list page without showing error toast
      navigate(`/clients/${client.id}/vehicles`);
    }
  };

  const handleVehicleSearch = async (e) => {
    e.preventDefault();
    if (!vehicleSearch.trim()) {
      toast.error("Please enter a vehicle registration number");
      return;
    }

    setSearchingVehicle(true);
    try {
      // Search for vehicle by registration number
      const response = await api.get(`/vehicles/search?registration=${encodeURIComponent(vehicleSearch.trim())}`);
      
      if (response.data && response.data.data) {
        const vehicle = response.data.data;
        // Navigate to vehicle history page
        navigate(`/vehicle-history/${vehicle.id}`);
      } else {
        toast.error("Vehicle not found");
      }
    } catch (error) {
      console.error("Error searching vehicle:", error);
      toast.error(error.response?.data?.message || "Vehicle not found");
    } finally {
      setSearchingVehicle(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold mb-2">
                <span className="gradient-text">Walk-In Clients</span>
              </h1>
              <p className="text-neutral-600 dark:text-neutral-400">Manage individual customers and their vehicles</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {/* Add New Client Button */}
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate("/clients")}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                }
              >
                Add New Client
              </Button>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <Card className="mb-6">
          <Card.Body>
            {/* Vehicle Quick Search */}
            <div className="mb-4 pb-4 border-b border-neutral-200 dark:border-neutral-700">
              <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                </svg>
                Quick Vehicle Search
              </h3>
              <form onSubmit={handleVehicleSearch} className="flex gap-3">
                <div className="flex-1">
                  <Input
                    placeholder="Enter vehicle registration number (e.g., KCW 377Z)..."
                    value={vehicleSearch}
                    onChange={(e) => setVehicleSearch(e.target.value)}
                    icon={
                      <svg className="w-5 h-5 text-neutral-400 dark:text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                      </svg>
                    }
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={searchingVehicle}
                  icon={
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  }
                >
                  {searchingVehicle ? "Searching..." : "Search Vehicle"}
                </Button>
              </form>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-2">
                Search for any vehicle to view its complete service history
              </p>
            </div>

            {/* Client Search */}
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search by name, email, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  icon={
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  }
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={filterType === "all" ? "primary" : "outline"}
                  onClick={() => setFilterType("all")}
                  size="md"
                >
                  All
                </Button>
                <Button
                  variant={filterType === "active" ? "primary" : "outline"}
                  onClick={() => setFilterType("active")}
                  size="md"
                >
                  Active
                </Button>
              </div>
            </div>
          </Card.Body>
        </Card>

        {/* Clients Table */}
        <Card>
          <Card.Header>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              {filteredClients.length} {filteredClients.length === 1 ? 'Client' : 'Clients'}
            </h2>
          </Card.Header>
          <Card.Body className="p-0">
            {loading ? (
              <div className="p-6">
                <TableSkeleton rows={5} columns={5} />
              </div>
            ) : (
              <Table>
                <Table.Header>
                  <Table.Row>
                    <Table.Head>Client Name</Table.Head>
                    <Table.Head>Contact</Table.Head>
                    <Table.Head>Vehicles</Table.Head>
                    <Table.Head>Last Service</Table.Head>
                    <Table.Head>Actions</Table.Head>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {filteredClients.length > 0 ? (
                    filteredClients.map((client) => (
                      <Table.Row key={client.id}>
                        <Table.Cell>
                          <div className="flex items-center space-x-3">
                            <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-accent-400 to-accent-500 rounded-full flex items-center justify-center text-white font-bold shadow-soft">
                              {client.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold text-neutral-900 dark:text-neutral-100">{client.name}</p>
                              <p className="text-sm text-neutral-500 dark:text-neutral-400">ID: #{client.id}</p>
                            </div>
                          </div>
                        </Table.Cell>
                        <Table.Cell>
                          <div>
                            <p className="text-sm text-neutral-900 dark:text-neutral-100">{client.email}</p>
                            <p className="text-sm text-neutral-500 dark:text-neutral-400">{client.phone}</p>
                          </div>
                        </Table.Cell>
                        <Table.Cell>
                          <Badge variant="info">{client.vehicle_count || 0} {client.vehicle_count === 1 ? 'vehicle' : 'vehicles'}</Badge>
                        </Table.Cell>
                        <Table.Cell>
                          <span className="text-sm text-neutral-600 dark:text-neutral-400">{client.lastService || 'N/A'}</span>
                        </Table.Cell>
                        <Table.Cell>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => handleStartService(client)}
                              icon={
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                </svg>
                              }
                            >
                              Service
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/clients/${client.id}/edit`)}
                              icon={
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              }
                            >
                              Edit
                            </Button>
                          </div>
                        </Table.Cell>
                      </Table.Row>
                    ))
                  ) : (
                    <Table.EmptyState
                      message="No clients found"
                      action={
                        <Button
                          variant="primary"
                          onClick={() => navigate("/clients")}
                          className="mt-4"
                        >
                          Add Your First Client
                        </Button>
                      }
                    />
                  )}
                </Table.Body>
              </Table>
            )}
          </Card.Body>
        </Card>
      </div>
    </div>
  );
};

export default ClientPageEnhanced;
