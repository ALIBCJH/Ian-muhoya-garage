import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { AuthProvider, AuthContext } from "./auth/AuthContext.jsx";
import { ThemeProvider } from "./contexts/ThemeContext.jsx";
import { ToastProvider } from "./components/ui/Toast";
import { useContext } from "react";

// Enhanced Components (Modern UI)
import NavbarEnhanced from "./components/NavbarEnhanced";
import DashboardEnhanced from "./components/DashboardEnhanced";
import ClientFormEnhanced from "./components/ClientFormEnhanced";
import ClientPageEnhanced from "./components/ClientPageEnhanced";
import ClientVehiclesPage from "./components/ClientVehiclesPage";
import OrganizationFormEnhanced from "./components/OrganizationFormEnhanced";
import OrganizationPageEnhanced from "./components/OrganizationPageEnhanced";
import OrganizationEditPage from "./components/OrganizationEditPage";
import OrganizationVehiclesPage from "./components/OrganizationVehiclesPage";
import VehicleServiceHistory from "./components/VehicleServiceHistory";
import VehicleHistoryManager from "./components/VehicleHistoryManager";
import VehicleServiceHistoryPage from "./components/VehicleServiceHistoryPage";
import LoginEnhanced from "./components/LoginEnhanced";
import SignupEnhanced from "./components/SignupEnhanced";
import ProtectedRoute from "./components/ProtectedRoute";
import OtherServices from "./components/OtherServices";
import ExpensesManager from "./components/ExpensesManager";
import CreditPayments from "./components/CreditPayments";
import SupplierCredits from "./components/SupplierCredits";
import OrganizationQuotation from "./components/OrganizationQuotation";
import StockInventory from "./components/StockInventory";
import ApiDebugTest from "./components/ApiDebugTest";
import OrganizationInvoice from "./components/OrganizationInvoice";
import OrganizationStatement from "./components/OrganizationStatement";

import Footer from "./components/Footer";
import Layout from "./components/Layout";

// Landing / Home
import Welcome from "./components/Welcome";
import Home from "./Home/Home";

// Dashboard & Features (Legacy - can be replaced)
import Purchases from "./components/Purchases";

// Maintenance & Service
import Maintenance from "./components/Maintenance";
import Service from "./components/Service";
import ServiceEdit from "./components/ServiceEdit";

import "./index.css";

function AppContent() {
  const location = useLocation();
  const { isAuthenticated } = useContext(AuthContext);

  // Pages where navbar/footer should never show
  const noLayoutPages = ["/login", "/signup"];
  const isNoLayoutPage = noLayoutPages.includes(location.pathname);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Show Navbar only when authenticated and NOT on login/signup pages */}
      {isAuthenticated && !isNoLayoutPage && <NavbarEnhanced />}

      <div className="flex-grow">
        {isNoLayoutPage ? (
          // Authentication pages - NO LAYOUT, NO PADDING
          <Routes>
            <Route path="/login" element={<LoginEnhanced />} />
            <Route path="/signup" element={<SignupEnhanced />} />
          </Routes>
        ) : (
          // All other pages - WITH LAYOUT
          <Layout>
            <Routes>
              {/* Landing / Welcome - Redirect to login if not authenticated */}
              <Route
                path="/"
                element={isAuthenticated ? <Welcome /> : <Navigate to="/login" replace />}
              />

              {/* Dashboard - Admin Only */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DashboardEnhanced />
                  </ProtectedRoute>
                }
              />

              {/* Expenses - Admin Only */}
              <Route
                path="/expenses"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ExpensesManager />
                  </ProtectedRoute>
                }
              />

              {/* Credit Payments - Admin Only */}
              <Route
                path="/credit-payments"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <CreditPayments />
                  </ProtectedRoute>
                }
              />

              {/* Supplier Credits - Admin Only */}
              <Route
                path="/supplier-credits"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <SupplierCredits />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/purchases"
                element={isAuthenticated ? <Purchases /> : <Navigate to="/login" replace />}
              />

              {/* Stock Inventory - All authenticated users can view */}
              <Route
                path="/stock-inventory"
                element={isAuthenticated ? <StockInventory /> : <Navigate to="/login" replace />}
              />

              {/* Home */}
              <Route
                path="/home"
                element={isAuthenticated ? <Home /> : <Navigate to="/login" replace />}
              />

              {/* Organizations - Using Enhanced Components */}
              <Route
                path="/organizations"
                element={isAuthenticated ? <OrganizationFormEnhanced /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/organizations-list"
                element={isAuthenticated ? <OrganizationPageEnhanced /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/organizations/:id/edit"
                element={isAuthenticated ? <OrganizationFormEnhanced /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/organizations/:id/vehicles"
                element={isAuthenticated ? <OrganizationVehiclesPage /> : <Navigate to="/login" replace />}
              />

              {/* Clients - Using Enhanced Components */}
              <Route
                path="/clients"
                element={isAuthenticated ? <ClientFormEnhanced /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/clients-list"
                element={isAuthenticated ? <ClientPageEnhanced /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/clients/:id/edit"
                element={isAuthenticated ? <ClientFormEnhanced /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/clients/:id/vehicles"
                element={isAuthenticated ? <ClientVehiclesPage /> : <Navigate to="/login" replace />}
              />

              {/* Maintenance & Service */}
              <Route
                path="/maintenance/:orgId"
                element={isAuthenticated ? <Maintenance /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/service/:regNo"
                element={isAuthenticated ? <Service /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/service/edit/:serviceId"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ServiceEdit />
                  </ProtectedRoute>
                }
              />

              {/* Vehicle History - Admin Only */}
              <Route
                path="/vehicle-history"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <VehicleHistoryManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vehicle-history/:id"
                element={isAuthenticated ? <VehicleServiceHistoryPage /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/vehicles/:id/history"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <VehicleServiceHistory />
                  </ProtectedRoute>
                }
              />

              {/* Quotations */}
              <Route
                path="/quotations"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <OrganizationQuotation />
                  </ProtectedRoute>
                }
              />

              {/* Invoices & Statements */}
              <Route
                path="/invoices"
                element={isAuthenticated ? <OrganizationInvoice /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/statements"
                element={isAuthenticated ? <OrganizationStatement /> : <Navigate to="/login" replace />}
              />

              {/* Other Services - No authentication required */}
              <Route
                path="/other-services"
                element={<OtherServices />}
              />

              {/* API Debug Test - For debugging only */}
              <Route
                path="/api-debug"
                element={isAuthenticated ? <ApiDebugTest /> : <Navigate to="/login" replace />}
              />
            </Routes>
          </Layout>
        )}
      </div>

      {/* Show Footer only when authenticated and NOT on login/signup pages */}
      {isAuthenticated && !isNoLayoutPage && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <AppContent />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
