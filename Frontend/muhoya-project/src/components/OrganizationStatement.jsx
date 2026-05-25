import React, { useState, useEffect } from 'react';
import api from '../Services/api';
import Button from './ui/Button';
import Card from './ui/Card';

const OrganizationStatement = () => {
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statementData, setStatementData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchOrganizations();
  }, []);

  const fetchOrganizations = async () => {
    try {
      const response = await api.organizations.getAll();
      setOrganizations(response.data || []);
    } catch (error) {
      console.error('Error fetching organizations:', error);
    }
  };

  const handleOrgSelect = async (orgId) => {
    if (!orgId) {
      setSelectedOrg(null);
      setStatementData(null);
      return;
    }

    try {
      const response = await api.organizations.getById(orgId);
      setSelectedOrg(response.data);
      setStatementData(null);
    } catch (error) {
      console.error('Error fetching organization:', error);
    }
  };

  const generateStatement = async () => {
    if (!selectedOrg) return;

    setLoading(true);
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const response = await api.get(`/invoices/statement/${selectedOrg.id}`, { params });
      setStatementData(response.data.data);
    } catch (error) {
      console.error('Error generating statement:', error);
      alert('Failed to generate statement');
    } finally {
      setLoading(false);
    }
  };

  const printStatement = () => {
    window.print();
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const generateInvoiceNumber = (serviceId, serviceDate) => {
    const date = new Date(serviceDate);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `INV-${year}${month}-${String(serviceId).padStart(4, '0')}`;
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Selection Form - Hidden on print */}
        <Card className="mb-6 print:hidden">
          <Card.Body>
            <h2 className="text-2xl font-bold mb-4 text-neutral-900 dark:text-neutral-100">
              Generate Organization Statement
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              {/* Select Organization */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Select Organization
                </label>
                <select
                  onChange={(e) => handleOrgSelect(e.target.value)}
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-4 py-2.5"
                >
                  <option value="">Choose organization...</option>
                  {organizations.map(org => (
                    <option key={org.id} value={org.id}>{org.name}</option>
                  ))}
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  disabled={!selectedOrg}
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-4 py-2.5 disabled:opacity-50"
                />
              </div>

              {/* End Date */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  disabled={!selectedOrg}
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-4 py-2.5 disabled:opacity-50"
                />
              </div>

              {/* Generate Button */}
              <div className="flex items-end">
                <Button
                  onClick={generateStatement}
                  disabled={!selectedOrg || loading}
                  variant="primary"
                  className="w-full"
                >
                  {loading ? 'Generating...' : 'Generate Statement'}
                </Button>
              </div>
            </div>

            {statementData && (
              <div className="flex justify-end gap-3">
                <Button
                  onClick={printStatement}
                  variant="primary"
                  icon={
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                  }
                >
                  Print Statement
                </Button>
              </div>
            )}
          </Card.Body>
        </Card>

        {/* Statement Preview/Print */}
        {statementData && (
          <div className="bg-white rounded-lg shadow-lg p-8 print:shadow-none print:p-0">
            <div className="relative">
              {/* Header */}
              <div className="text-center mb-6 pb-4 border-b-2 border-neutral-800">
                <h1 className="text-3xl font-bold text-neutral-900 mb-2">MUHOYA GARAGE</h1>
                <p className="text-sm">P.O. BOX 123-45678, NAIROBI</p>
                <p className="text-sm">TEL: +254 700 000 000 | EMAIL: info@muhoyagarage.com</p>
                <h2 className="text-xl font-bold mt-4">STATEMENT OF ACCOUNT</h2>
              </div>

              {/* Organization Details */}
              <div className="mb-6">
                <p className="font-bold text-lg mb-2">{statementData.organization.name}</p>
                <p className="text-sm">{statementData.organization.address}</p>
                <p className="text-sm">Contact: {statementData.organization.contact_person}</p>
                <p className="text-sm">Phone: {statementData.organization.phone}</p>
                {statementData.startDate && statementData.endDate && (
                  <p className="text-sm mt-2 font-semibold">
                    Period: {formatDate(statementData.startDate)} to {formatDate(statementData.endDate)}
                  </p>
                )}
              </div>

              {/* Services Table */}
              <table className="w-full mb-6 border-collapse border-2 border-neutral-800">
                <thead>
                  <tr className="bg-neutral-800 text-white">
                    <th className="px-3 py-2 text-left text-sm font-bold border border-neutral-700">DATE</th>
                    <th className="px-3 py-2 text-left text-sm font-bold border border-neutral-700">INVOICE NO.</th>
                    <th className="px-3 py-2 text-left text-sm font-bold border border-neutral-700">VEHICLE</th>
                    <th className="px-3 py-2 text-left text-sm font-bold border border-neutral-700">DESCRIPTION</th>
                    <th className="px-3 py-2 text-right text-sm font-bold border border-neutral-700">AMOUNT (KES)</th>
                  </tr>
                </thead>
                <tbody>
                  {statementData.services.map((service, index) => {
                    const invoiceNo = generateInvoiceNumber(service.id, service.service_date);
                    const description = [];
                    
                    // Build description from parts and labour
                    if (service.parts && service.parts.length > 0) {
                      const partNames = service.parts.map(p => p.part_name).join(', ');
                      description.push(partNames);
                    }
                    
                    if (service.labour_cost > 0) {
                      description.push('Labour');
                    }
                    
                    if (service.description) {
                      description.push(service.description);
                    }

                    return (
                      <tr key={service.id} className="border-b border-neutral-300">
                        <td className="px-3 py-2 text-sm border-r border-neutral-300">
                          {formatDate(service.service_date)}
                        </td>
                        <td className="px-3 py-2 text-sm border-r border-neutral-300 font-mono">
                          {invoiceNo}
                        </td>
                        <td className="px-3 py-2 text-sm border-r border-neutral-300 font-semibold">
                          {service.registration_number}
                        </td>
                        <td className="px-3 py-2 text-sm border-r border-neutral-300">
                          {description.join(' | ') || 'Service'}
                        </td>
                        <td className="px-3 py-2 text-sm text-right font-semibold">
                          {parseFloat(service.total_amount).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                  
                  {/* Total Row */}
                  <tr className="bg-neutral-100 font-bold">
                    <td colSpan="4" className="px-3 py-3 text-right text-sm border-r border-neutral-300">
                      TOTAL AMOUNT DUE:
                    </td>
                    <td className="px-3 py-3 text-right text-lg">
                      KES {parseFloat(statementData.totalAmount).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Payment Details */}
              <div className="mt-8 p-4 bg-neutral-50 border-2 border-neutral-300 rounded">
                <h3 className="font-bold text-sm mb-3">PAYMENT DETAILS:</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-semibold">Bank Transfer:</p>
                    <p>Bank: Equity Bank</p>
                    <p>Account Name: Muhoya Garage Ltd</p>
                    <p>Account No: 1234567890</p>
                  </div>
                  <div>
                    <p className="font-semibold">M-PESA Paybill:</p>
                    <p>Business No: 123456</p>
                    <p>Account No: {statementData.organization.name}</p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-8 text-center text-sm text-neutral-600">
                <p>Thank you for your business!</p>
                <p className="mt-2">This is a computer-generated statement and does not require a signature.</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:hidden {
            display: none !important;
          }
          .bg-white, .bg-neutral-800, .bg-neutral-100, .bg-neutral-50 {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          .shadow-lg {
            box-shadow: none !important;
          }
          @page {
            margin: 1cm;
          }
        }
      `}</style>
    </div>
  );
};

export default OrganizationStatement;
