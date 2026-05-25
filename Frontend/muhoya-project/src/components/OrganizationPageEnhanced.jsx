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

const OrganizationPageEnhanced = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [organizations, setOrganizations] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [searchingVehicle, setSearchingVehicle] = useState(false);

  // Fetch organizations from API
  useEffect(() => {
    fetchOrganizations();
    // eslint-disable-next-line
  }, []);

  const fetchOrganizations = async () => {
    setLoading(true);
    try {
      const response = await api.organizations.getAll();
      setOrganizations(response.data || response || []);
    } catch (error) {
      toast.error("Failed to load organizations");
      console.error("Error fetching organizations:", error);
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter organizations based on search
  const filteredOrganizations = organizations.filter((org) => {
    const matchesSearch =
      org.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.contact_person?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (org.phone && org.phone.includes(searchTerm));

    return matchesSearch;
  });

  const handleViewVehicles = (orgId) => {
    navigate(`/organizations/${orgId}/vehicles`);
  };

  const handleEdit = (orgId) => {
    navigate(`/organizations/${orgId}/edit`);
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
                <span className="gradient-text">Fleet Organizations</span>
              </h1>
              <p className="text-neutral-600 dark:text-neutral-400">Manage corporate clients and their vehicle fleets</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {/* Get Quotation Button */}
              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate("/quotations?type=organization")}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                }
              >
                Get Quotation
              </Button>

              {/* Get Invoice Button */}
              <Button
                variant="success"
                size="lg"
                onClick={() => navigate("/invoices?type=organization")}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                  </svg>
                }
              >
                Get Invoice
              </Button>

              {/* Add New Organization Button */}
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate("/organizations")}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                }
              >
                Add New Organization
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

            {/* Organization Search */}
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search by name, contact person, email, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  icon={
                    <svg className="w-5 h-5 text-neutral-400 dark:text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  }
                />
              </div>
            </div>
          </Card.Body>
        </Card>

        {/* Organizations Table */}
        <Card>
          <Card.Body>
            {loading ? (
              <TableSkeleton rows={5} columns={6} />
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                    Organizations ({filteredOrganizations.length})
                  </h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={fetchOrganizations}
                    icon={
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    }
                  >
                    Refresh
                  </Button>
                </div>

                {filteredOrganizations.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="w-16 h-16 text-neutral-300 dark:text-neutral-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-2">No organizations found</h3>
                    <p className="text-neutral-600 dark:text-neutral-400 mb-4">
                      {searchTerm ? "Try adjusting your search terms" : "Get started by adding your first organization"}
                    </p>
                    {!searchTerm && (
                      <Button
                        variant="primary"
                        onClick={() => navigate("/organizations")}
                      >
                        Add Organization
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <Table.Header>
                        <Table.Row>
                          <Table.Head>Organization</Table.Head>
                          <Table.Head>Contact Person</Table.Head>
                          <Table.Head>Phone</Table.Head>
                          <Table.Head>Email</Table.Head>
                          <Table.Head>Vehicles</Table.Head>
                          <Table.Head className="text-right">Actions</Table.Head>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {filteredOrganizations.map((org) => (
                          <Table.Row key={org.id}>
                            <Table.Cell>
                              <div className="flex items-center gap-3">
                                <div className="bg-gradient-to-br from-accent-400 to-accent-600 p-2 rounded-lg">
                                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                  </svg>
                                </div>
                                <div>
                                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">{org.name}</div>
                                  <div className="text-sm text-neutral-500 dark:text-neutral-400">ID: {org.id}</div>
                                </div>
                              </div>
                            </Table.Cell>
                            <Table.Cell>
                              <div className="text-neutral-900 dark:text-neutral-100">{org.contact_person || "N/A"}</div>
                            </Table.Cell>
                            <Table.Cell>
                              <div className="text-neutral-700 dark:text-neutral-300">{org.phone || "N/A"}</div>
                            </Table.Cell>
                            <Table.Cell>
                              <div className="text-neutral-700 dark:text-neutral-300">{org.email || "N/A"}</div>
                            </Table.Cell>
                            <Table.Cell>
                              <Badge variant="info">
                                {org.vehicle_count || 0} vehicles
                              </Badge>
                            </Table.Cell>
                            <Table.Cell>
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleViewVehicles(org.id)}
                                  icon={
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                  }
                                >
                                  View Fleet
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(org.id)}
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
                        ))}
                      </Table.Body>
                    </Table>
                  </div>
                )}
              </>
            )}
          </Card.Body>
        </Card>
      </div>
    </div>
  );
};

export default OrganizationPageEnhanced;
