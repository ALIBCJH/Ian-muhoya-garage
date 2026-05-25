import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Button from "./ui/Button";
import Card from "./ui/Card";
import Badge from "./ui/Badge";
import { CardSkeleton } from "./ui/Skeleton";
import useToast from "../hooks/useToast";
import api from "../Services/api";

const VehicleServiceHistoryPage = () => {
  const { id } = useParams(); // vehicle ID
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [vehicle, setVehicle] = useState(null);
  const [services, setServices] = useState([]);
  const [owner, setOwner] = useState(null);
  const [ownerType, setOwnerType] = useState(null);

  useEffect(() => {
    fetchVehicleHistory();
    // eslint-disable-next-line
  }, [id]);

  const fetchVehicleHistory = async () => {
    setLoading(true);
    try {
      // Fetch vehicle details
      const vehicleResponse = await api.vehicles.getById(id);
      const vehicleData = vehicleResponse.data?.vehicle || vehicleResponse.data || vehicleResponse;
      setVehicle(vehicleData);

      // Determine owner type and fetch owner details
      if (vehicleData.organization_id) {
        setOwnerType("organization");
        const orgResponse = await api.organizations.getById(vehicleData.organization_id);
        setOwner(orgResponse.data?.organization || orgResponse.data || orgResponse);
      } else if (vehicleData.client_id) {
        setOwnerType("client");
        const clientResponse = await api.clients.getById(vehicleData.client_id);
        setOwner(clientResponse.data?.client || clientResponse.data || clientResponse);
      }

      // Fetch service history for this vehicle
      const servicesResponse = await api.services.getAll({ vehicle_id: id, limit: 1000 });
      const servicesData = servicesResponse.data || servicesResponse || [];
      
      // Sort by date descending (newest first)
      const sortedServices = servicesData.sort((a, b) => 
        new Date(b.service_date) - new Date(a.service_date)
      );
      
      setServices(sortedServices);
    } catch (error) {
      toast.error("Failed to load vehicle history");
      console.error("Error fetching vehicle history:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return `KSh ${parseFloat(amount || 0).toLocaleString("en-KE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-KE", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      completed: "success",
      pending: "warning",
      in_progress: "info",
      cancelled: "danger",
    };
    return colors[status?.toLowerCase()] || "default";
  };

  const getPaymentMethodColor = (method) => {
    const colors = {
      cash: "success",
      credit: "warning",
      mpesa: "info",
      bank: "primary",
    };
    return colors[method?.toLowerCase()] || "default";
  };

  // Calculate totals
  const totalSpent = services.reduce((sum, s) => sum + parseFloat(s.total_amount || 0), 0);
  const totalLabour = services.reduce((sum, s) => sum + parseFloat(s.labour_cost || 0), 0);
  const totalParts = services.reduce((sum, s) => sum + parseFloat(s.parts_total || 0), 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6 flex items-center justify-center">
        <Card>
          <Card.Body className="text-center py-12">
            <svg className="w-16 h-16 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-2">Vehicle Not Found</h3>
            <p className="text-neutral-600 dark:text-neutral-400 mb-4">The vehicle you're looking for doesn't exist.</p>
            <Button onClick={() => navigate(-1)}>Go Back</Button>
          </Card.Body>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Back Button */}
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

        {/* Vehicle Information Card */}
        <Card className="border-2 border-primary-200 dark:border-primary-700">
          <Card.Header>
            <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-3">
              <div className="bg-gradient-to-br from-primary-700 to-primary-900 p-3 rounded-xl">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              Vehicle Service History
            </h2>
          </Card.Header>
          <Card.Body>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Vehicle Details */}
              <div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-3 flex items-center gap-2">
                  🚗 Vehicle Details
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-600 dark:text-neutral-400">Registration:</span>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">{vehicle.registration_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600 dark:text-neutral-400">Make/Model:</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">{vehicle.make_model || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600 dark:text-neutral-400">Type:</span>
                    <span className="text-neutral-900 dark:text-neutral-100">{vehicle.vehicle_type || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600 dark:text-neutral-400">Year:</span>
                    <span className="text-neutral-900 dark:text-neutral-100">{vehicle.year || "N/A"}</span>
                  </div>
                  {vehicle.color && (
                    <div className="flex justify-between items-center">
                      <span className="text-neutral-600 dark:text-neutral-400">Color:</span>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded-full border border-neutral-300"
                          style={{ backgroundColor: vehicle.color.toLowerCase() }}
                        />
                        <span className="text-neutral-900 dark:text-neutral-100">{vehicle.color}</span>
                      </div>
                    </div>
                  )}
                  {vehicle.vin && (
                    <div className="flex justify-between">
                      <span className="text-neutral-600 dark:text-neutral-400">VIN:</span>
                      <span className="font-mono text-xs text-neutral-900 dark:text-neutral-100">{vehicle.vin}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Owner Details */}
              {owner && (
                <div>
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-3 flex items-center gap-2">
                    {ownerType === "organization" ? "🏢 Organization" : "👤 Walk-in Client"}
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-neutral-600 dark:text-neutral-400">Name:</span>
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">{owner.name}</span>
                    </div>
                    {ownerType === "organization" && owner.contact_person && (
                      <div className="flex justify-between">
                        <span className="text-neutral-600 dark:text-neutral-400">Contact Person:</span>
                        <span className="text-neutral-900 dark:text-neutral-100">{owner.contact_person}</span>
                      </div>
                    )}
                    {owner.phone && (
                      <div className="flex justify-between">
                        <span className="text-neutral-600 dark:text-neutral-400">Phone:</span>
                        <span className="text-neutral-900 dark:text-neutral-100">{owner.phone}</span>
                      </div>
                    )}
                    {owner.email && (
                      <div className="flex justify-between">
                        <span className="text-neutral-600 dark:text-neutral-400">Email:</span>
                        <span className="text-neutral-900 dark:text-neutral-100">{owner.email}</span>
                      </div>
                    )}
                    {owner.address && (
                      <div className="flex justify-between">
                        <span className="text-neutral-600 dark:text-neutral-400">Address:</span>
                        <span className="text-neutral-900 dark:text-neutral-100">{owner.address}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card.Body>
        </Card>

        {/* Financial Summary */}
        {services.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <Card.Body className="text-center">
                <div className="text-3xl mb-2">🔧</div>
                <div className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">{services.length}</div>
                <div className="text-sm text-neutral-600 dark:text-neutral-400">Total Services</div>
              </Card.Body>
            </Card>
            <Card>
              <Card.Body className="text-center">
                <div className="text-3xl mb-2">💰</div>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">{formatCurrency(totalSpent)}</div>
                <div className="text-sm text-neutral-600 dark:text-neutral-400">Total Spent</div>
              </Card.Body>
            </Card>
            <Card>
              <Card.Body className="text-center">
                <div className="text-3xl mb-2">🔩</div>
                <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">{formatCurrency(totalParts)}</div>
                <div className="text-sm text-neutral-600 dark:text-neutral-400">Parts Cost</div>
              </Card.Body>
            </Card>
            <Card>
              <Card.Body className="text-center">
                <div className="text-3xl mb-2">👨‍🔧</div>
                <div className="text-2xl font-bold text-accent-600 dark:text-accent-400">{formatCurrency(totalLabour)}</div>
                <div className="text-sm text-neutral-600 dark:text-neutral-400">Labour Cost</div>
              </Card.Body>
            </Card>
          </div>
        )}

        {/* Service History */}
        <Card>
          <Card.Header>
            <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              📋 Service Records ({services.length})
            </h3>
          </Card.Header>
          <Card.Body>
            {services.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-16 h-16 text-neutral-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-2">No Service History</h3>
                <p className="text-neutral-600 dark:text-neutral-400">This vehicle has no service records yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {services.map((service, index) => (
                  <Card key={service.id} className="border border-neutral-200 dark:border-neutral-700">
                    <Card.Body>
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="bg-gradient-to-br from-primary-500 to-primary-600 text-white w-10 h-10 rounded-lg flex items-center justify-center font-bold">
                            #{index + 1}
                          </div>
                          <div>
                            <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                              Service #{service.id}
                            </h4>
                            <p className="text-sm text-neutral-600 dark:text-neutral-400">
                              {formatDate(service.service_date)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={getStatusColor(service.status)}>
                            {service.status}
                          </Badge>
                          {service.payment_method && (
                            <Badge variant={getPaymentMethodColor(service.payment_method)}>
                              {service.payment_method}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-2">Description:</p>
                          <p className="text-neutral-900 dark:text-neutral-100">{service.description || "N/A"}</p>
                        </div>
                        <div className="space-y-2 text-sm">
                          {service.mileage && (
                            <div className="flex justify-between">
                              <span className="text-neutral-600 dark:text-neutral-400">Mileage:</span>
                              <span className="font-medium text-neutral-900 dark:text-neutral-100">{service.mileage.toLocaleString()} km</span>
                            </div>
                          )}
                          {service.mechanic_name && (
                            <div className="flex justify-between">
                              <span className="text-neutral-600 dark:text-neutral-400">Mechanic:</span>
                              <span className="text-neutral-900 dark:text-neutral-100">{service.mechanic_name}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-neutral-600 dark:text-neutral-400">Parts:</span>
                            <span className="font-medium text-primary-600 dark:text-primary-400">{formatCurrency(service.parts_total || 0)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-600 dark:text-neutral-400">Labour:</span>
                            <span className="font-medium text-accent-600 dark:text-accent-400">{formatCurrency(service.labour_cost || 0)}</span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-neutral-200 dark:border-neutral-700">
                            <span className="font-semibold text-neutral-900 dark:text-neutral-100">Total:</span>
                            <span className="font-bold text-green-600 dark:text-green-400">{formatCurrency(service.total_amount || 0)}</span>
                          </div>
                        </div>
                      </div>

                      {service.notes && (
                        <div className="mt-4 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-1">Notes:</p>
                          <p className="text-sm text-neutral-900 dark:text-neutral-100">{service.notes}</p>
                        </div>
                      )}
                    </Card.Body>
                  </Card>
                ))}
              </div>
            )}
          </Card.Body>
        </Card>

      </div>
    </div>
  );
};

export default VehicleServiceHistoryPage;
