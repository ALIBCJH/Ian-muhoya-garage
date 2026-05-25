const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

/**
 * Get authentication token from localStorage
 */
const getAuthToken = () => {
  return localStorage.getItem('token');
};

/**
 * Get default headers with authentication
 */
const getHeaders = () => {
  const headers = {
    'Content-Type': 'application/json',
  };

  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

/**
 * Generic fetch wrapper with error handling
 */
const fetchAPI = async (endpoint, options = {}) => {
  const config = {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      console.error(`❌ API Error [${response.status}]: ${endpoint}`, data.message || 'Request failed');
      const error = new Error(data.message || 'Request failed');
      error.response = { data };
      error.status = response.status;
      throw error;
    }

    return data;
  } catch (error) {
    console.error(`❌ API Exception: ${endpoint}`, error.message);
    throw error;
  }
};

/**
 * API Methods
 */
const api = {
  // Authentication
  auth: {
    login: (credentials) =>
      fetchAPI('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    signup: (userData) =>
      fetchAPI('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),
    getMe: () => fetchAPI('/auth/me'),
    logout: () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
  },

  // Clients
  clients: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/clients${queryString ? `?${queryString}` : ''}`);
    },
    getById: (id) => fetchAPI(`/clients/${id}`),
    create: (clientData) =>
      fetchAPI('/clients', {
        method: 'POST',
        body: JSON.stringify(clientData),
      }),
    createWithVehicles: (data) =>
      fetchAPI('/clients/with-vehicles', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id, clientData) =>
      fetchAPI(`/clients/${id}`, {
        method: 'PUT',
        body: JSON.stringify(clientData),
      }),
    updateWithVehicles: (id, data) =>
      fetchAPI(`/clients/${id}/with-vehicles`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id) =>
      fetchAPI(`/clients/${id}`, {
        method: 'DELETE',
      }),
    getVehicles: (id) => fetchAPI(`/clients/${id}/vehicles`),
    getServices: (id) => fetchAPI(`/clients/${id}/services`),
  },

  // Vehicles
  vehicles: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/vehicles${queryString ? `?${queryString}` : ''}`);
    },
    getById: (id) => fetchAPI(`/vehicles/${id}`),
    getByRegNo: (regNo) => fetchAPI(`/vehicles/regno/${regNo}`),
    getServices: (id, params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/vehicles/${id}/services${queryString ? `?${queryString}` : ''}`);
    },
    create: (vehicleData) =>
      fetchAPI('/vehicles', {
        method: 'POST',
        body: JSON.stringify(vehicleData),
      }),
    update: (id, vehicleData) =>
      fetchAPI(`/vehicles/${id}`, {
        method: 'PUT',
        body: JSON.stringify(vehicleData),
      }),
    delete: (id) =>
      fetchAPI(`/vehicles/${id}`, {
        method: 'DELETE',
      }),
  },

  // Organizations
  organizations: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/organizations${queryString ? `?${queryString}` : ''}`);
    },
    getById: (id) => fetchAPI(`/organizations/${id}`),
    create: (orgData) =>
      fetchAPI('/organizations', {
        method: 'POST',
        body: JSON.stringify(orgData),
      }),
    createWithVehicles: (data) =>
      fetchAPI('/organizations/with-vehicles', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id, orgData) =>
      fetchAPI(`/organizations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(orgData),
      }),
    updateWithVehicles: (id, data) =>
      fetchAPI(`/organizations/${id}/with-vehicles`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id) =>
      fetchAPI(`/organizations/${id}`, {
        method: 'DELETE',
      }),
    getVehicles: (id) => fetchAPI(`/organizations/${id}/vehicles`),
  },

  // Services
  services: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/services${queryString ? `?${queryString}` : ''}`);
    },
    getById: (id) => fetchAPI(`/services/${id}`),
    create: (serviceData) =>
      fetchAPI('/services', {
        method: 'POST',
        body: JSON.stringify(serviceData),
      }),
    update: (id, serviceData) =>
      fetchAPI(`/services/${id}`, {
        method: 'PUT',
        body: JSON.stringify(serviceData),
      }),
    delete: (id) =>
      fetchAPI(`/services/${id}`, {
        method: 'DELETE',
      }),
    addParts: (id, parts) =>
      fetchAPI(`/services/${id}/parts`, {
        method: 'POST',
        body: JSON.stringify({ parts }),
      }),
    getProfitAnalytics: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/services/analytics/profit${queryString ? `?${queryString}` : ''}`);
    },
    // Approval workflow
    getPending: () => fetchAPI('/services/pending'),
    approve: (id, notes) =>
      fetchAPI(`/services/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ notes }),
      }),
    reject: (id, reason) =>
      fetchAPI(`/services/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
  },

  // Parts
  parts: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/parts${queryString ? `?${queryString}` : ''}`);
    },
    getById: (id) => fetchAPI(`/parts/${id}`),
    getStockInventory: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/parts/inventory/stock${queryString ? `?${queryString}` : ''}`);
    },
    create: (partData) =>
      fetchAPI('/parts', {
        method: 'POST',
        body: JSON.stringify(partData),
      }),
    update: (id, partData) =>
      fetchAPI(`/parts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(partData),
      }),
    delete: (id) =>
      fetchAPI(`/parts/${id}`, {
        method: 'DELETE',
      }),
    updateStock: (id, quantity) =>
      fetchAPI(`/parts/${id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      }),
  },

  // Batches
  batches: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/batches${queryString ? `?${queryString}` : ''}`);
    },
    getPartBatches: (partId) => fetchAPI(`/batches/parts/${partId}/batches`),
    update: (id, data) =>
      fetchAPI(`/batches/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    previewUsage: (partId, quantity) =>
      fetchAPI(`/batches/parts/${partId}/batches/preview`, {
        method: 'POST',
        body: JSON.stringify({ quantity }),
      }),
    getByPart: (partId) => fetchAPI(`/batches/parts/${partId}/batches`),
    getInventorySummary: (partId) => fetchAPI(`/batches/parts/${partId}/inventory-summary`),
    getUnpaidCredit: () => fetchAPI('/batches/unpaid-credit'),
  },

  // Invoices
  invoices: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/invoices${queryString ? `?${queryString}` : ''}`);
    },
    getById: (id) => fetchAPI(`/invoices/${id}`),
    create: (invoiceData) =>
      fetchAPI('/invoices', {
        method: 'POST',
        body: JSON.stringify(invoiceData),
      }),
    update: (id, invoiceData) =>
      fetchAPI(`/invoices/${id}`, {
        method: 'PUT',
        body: JSON.stringify(invoiceData),
      }),
    delete: (id) =>
      fetchAPI(`/invoices/${id}`, {
        method: 'DELETE',
      }),
    updateStatus: (id, status) =>
      fetchAPI(`/invoices/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },

  // Other Services
  otherServices: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/other-services${queryString ? `?${queryString}` : ''}`);
    },
    getById: (id) => fetchAPI(`/other-services/${id}`),
    create: (serviceData) =>
      fetchAPI('/other-services', {
        method: 'POST',
        body: JSON.stringify(serviceData),
      }),
    update: (id, serviceData) =>
      fetchAPI(`/other-services/${id}`, {
        method: 'PUT',
        body: JSON.stringify(serviceData),
      }),
    delete: (id) =>
      fetchAPI(`/other-services/${id}`, {
        method: 'DELETE',
      }),
    getStats: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/other-services/stats/summary${queryString ? `?${queryString}` : ''}`);
    },
  },

  // Expenses
  expenses: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/expenses${queryString ? `?${queryString}` : ''}`);
    },
    getById: (id) => fetchAPI(`/expenses/${id}`),
    create: (expenseData) =>
      fetchAPI('/expenses', {
        method: 'POST',
        body: JSON.stringify(expenseData),
      }),
    update: (id, expenseData) =>
      fetchAPI(`/expenses/${id}`, {
        method: 'PUT',
        body: JSON.stringify(expenseData),
      }),
    pay: (id, paymentData) =>
      fetchAPI(`/expenses/${id}/pay`, {
        method: 'PUT',
        body: JSON.stringify(paymentData),
      }),
    delete: (id) =>
      fetchAPI(`/expenses/${id}`, {
        method: 'DELETE',
      }),
    getStats: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/expenses/stats/summary${queryString ? `?${queryString}` : ''}`);
    },
  },

  // Reports
  reports: {
    getWeekly: () => fetchAPI('/reports/weekly'),
    getMonthly: () => fetchAPI('/reports/monthly'),
    getCustom: (startDate, endDate) => {
      const params = new URLSearchParams({
        start_date: startDate,
        end_date: endDate
      }).toString();
      return fetchAPI(`/reports/custom?${params}`);
    },
  },

  // Credit Payments
  creditPayments: {
    getAll: () => fetchAPI('/credit-payments'),
    clear: (type, id, transactionCode) =>
      fetchAPI('/credit-payments/clear', {
        method: 'POST',
        body: JSON.stringify({ type, id, transaction_code: transactionCode }),
      }),
  },

  // Quotations
  quotations: {
    getAll: (params = {}) => {
      const queryString = new URLSearchParams(params).toString();
      return fetchAPI(`/quotations${queryString ? `?${queryString}` : ''}`);
    },
    getById: (id) => fetchAPI(`/quotations/${id}`),
    create: (data) =>
      fetchAPI('/quotations', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id, data) =>
      fetchAPI(`/quotations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id) =>
      fetchAPI(`/quotations/${id}`, {
        method: 'DELETE',
      }),
  },

  // Other Expenses
  otherExpenses: {
    create: (data) =>
      fetchAPI('/other-expenses', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getByServiceId: (serviceId) => fetchAPI(`/other-expenses/service/${serviceId}`),
    updatePayment: (id, data) =>
      fetchAPI(`/other-expenses/payment/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    getPendingCredit: () => fetchAPI('/other-expenses/pending-credit'),
    delete: (id) =>
      fetchAPI(`/other-expenses/${id}`, {
        method: 'DELETE',
      }),
  },
};

export default api;
