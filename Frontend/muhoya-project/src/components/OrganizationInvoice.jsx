import { useState, useEffect } from 'react';
import api from '../Services/api';
import Button from './ui/Button';
import Card from './ui/Card';
import logoUrl from '../assets/image1.png';

// ── helpers ──────────────────────────────────────────────────────────────────

const fmt = (n) => parseFloat(n || 0).toLocaleString('en-KE');
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—';
const genInvoiceNo = () => {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const seq = String(Math.floor(Math.random() * 9000) + 1000);
  return `${y}${m}${seq}`;
};

// ── main component ────────────────────────────────────────────────────────────

const OrganizationInvoice = () => {
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [loadingVehicle, setLoadingVehicle] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [savedInvoiceId, setSavedInvoiceId] = useState(null);
  const [invoiceNo] = useState(genInvoiceNo);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [orderNo, setOrderNo] = useState('TO FOLLOW');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [items, setItems] = useState([]);

  useEffect(() => {
    api.organizations
      .getAll()
      .then((r) => setOrganizations(r.data || []))
      .catch(() => {});
  }, []);

  const handleOrgSelect = async (orgId) => {
    setSelectedOrg(null);
    setVehicles([]);
    setSelectedVehicle(null);
    setSelectedService(null);
    setItems([]);
    setShowInvoice(false);
    if (!orgId) return;
    const [orgRes, vehRes] = await Promise.all([
      api.organizations.getById(orgId),
      api.organizations.getVehicles(orgId),
    ]);
    setSelectedOrg(orgRes.data?.organization || orgRes.data);
    setVehicles(vehRes.data || []);
  };

  const handleVehicleSelect = async (vehicleId) => {
    setSelectedVehicle(null);
    setSelectedService(null);
    setItems([]);
    setShowInvoice(false);
    if (!vehicleId) return;
    const vehicle = vehicles.find((v) => v.id === parseInt(vehicleId));
    setSelectedVehicle(vehicle);

    // Auto-load the most recent service for this vehicle
    setLoadingVehicle(true);
    try {
      const res = await api.vehicles.getServices(vehicleId);
      const allServices = res.data || [];
      // Most recent first (sorted by service_date desc)
      const latest = allServices.sort(
        (a, b) => new Date(b.service_date) - new Date(a.service_date)
      )[0];
      if (!latest) return;

      const svcRes = await api.services.getById(latest.id);
      const svc = svcRes.data;
      setSelectedService(svc);

      const built = [];
      let n = 1;
      (svc.parts || []).forEach((p) => {
        built.push({
          no: n++,
          description: (p.part_name || p.name || '').toUpperCase(),
          qty: p.quantity,
          unitPrice: parseFloat(p.unit_price || p.selling_price || 0),
          total: p.quantity * parseFloat(p.unit_price || p.selling_price || 0),
        });
      });
      const labour = parseFloat(svc.labour_cost || svc.labor_cost || 0);
      if (labour > 0) {
        built.push({ no: n++, description: 'LABOUR CHARGE', qty: 1, unitPrice: labour, total: labour });
      }
      setItems(built);
      // Set invoice date to the service date
      if (svc.service_date) {
        setInvoiceDate(svc.service_date.split('T')[0]);
      }
    } catch {
      // leave items empty — user will see empty invoice
    } finally {
      setLoadingVehicle(false);
    }
  };

  // ── calculations ───────────────────────────────────────────────────────────

  const grossTotal = items.reduce((s, i) => s + i.total, 0);
  const discountAmount = (grossTotal * (discountPercent || 0)) / 100;
  const subtotal = grossTotal - discountAmount;
  const vatAmount = Math.round(subtotal * 0.16);
  const netTotal = subtotal + vatAmount;

  // ── save invoice to DB ─────────────────────────────────────────────────────

  const handleGenerateInvoice = async () => {
    setShowInvoice(true);
    if (savedInvoiceId || !selectedService) return;
    try {
      const result = await api.invoices.create({
        invoice_number: invoiceNo,
        service_id: selectedService.id,
        issue_date: invoiceDate,
        order_no: orderNo,
        discount_percent: discountPercent,
        gross_total: grossTotal,
        discount_amount: discountAmount,
        subtotal,
        vat_amount: vatAmount,
        net_total: netTotal,
        items: items.map((i) => ({
          description: i.description,
          qty: i.qty,
          unitPrice: i.unitPrice,
          total: i.total,
        })),
      });
      setSavedInvoiceId(result.data?.invoice?.id || true);
    } catch (err) {
      if (err.status !== 409) console.error('Failed to save invoice:', err.message);
    }
  };

  // ── print ──────────────────────────────────────────────────────────────────

  const handlePrint = () => window.print();

  // ── save as Word (uses the original branded template via docxtemplater) ───────

  const saveAsWord = async () => {
    const PizZip    = (await import('pizzip')).default;
    const Docxtemplater = (await import('docxtemplater')).default;
    const { saveAs } = await import('file-saver');

    try {
      const templateResp = await fetch('/invoice-template.docx');
      if (!templateResp.ok) throw new Error('Template not found');
      const templateBuf = await templateResp.arrayBuffer();
      const zip = new PizZip(templateBuf);
      const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });

      const MAX_ROWS = 17;
      const data = {};
      data.org_name    = (selectedOrg?.name || '').toUpperCase();
      data.address     = selectedOrg?.address || '';
      data.date        = fmtDate(invoiceDate);
      data.vehicle     = (selectedVehicle?.registration_number || '').toUpperCase();
      data.order_no    = orderNo;
      data.km_reading  = kmReading ? `${Number(kmReading).toLocaleString()}KM` : '';
      data.invoice_no  = invoiceNo;
      data.gross_total = `${fmt(grossTotal)}/=`;
      data.discount_label = discountPercent > 0 ? `DISCOUNT ${discountPercent}%` : 'DISCOUNT';
      data.discount_val   = discountPercent > 0 ? `${fmt(discountAmount)}/=` : '-';
      data.subtotal    = discountPercent > 0 ? `${fmt(subtotal)}/=` : '-';
      data.vat         = `${fmt(vatAmount)}/=`;
      data.net_total   = `${fmt(netTotal)}/=`;

      for (let i = 1; i <= MAX_ROWS; i++) {
        const item = items[i - 1];
        data[`d${i}`]  = item ? item.description : '';
        data[`q${i}`]  = item ? String(item.qty) : '';
        data[`up${i}`] = item ? `${fmt(item.unitPrice)}/=` : '';
        data[`t${i}`]  = item ? `${fmt(item.total)}/=` : '';
      }

      doc.render(data);
      const out = doc.getZip().generate({
        type: 'arraybuffer',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });
      const blob = new Blob([out], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      const filename = ['Invoice', selectedOrg?.name, selectedVehicle?.registration_number, invoiceDate]
        .filter(Boolean).join('-').replace(/\s+/g, '-').replace(/[^a-zA-Z0-9\-_.]/g, '') + '.docx';
      saveAs(blob, filename);
    } catch (err) {
      console.error('Word generation failed:', err);
      alert('Failed to generate Word document. Please try again.');
    }
  };

  // ── render ─────────────────────────────────────────────────────────────────

  const kmReading =
    selectedService?.kilometre_in ||
    selectedVehicle?.km_reading ||
    selectedVehicle?.mileage ||
    null;

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 p-6">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* ── Selection form (hidden on print) ────────────────────────────── */}
        <Card className="print:hidden">
          <Card.Body>
            <h2 className="text-2xl font-bold mb-6 text-neutral-900 dark:text-neutral-100">
              Generate Invoice — Organization
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              {/* Org */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Organization
                </label>
                <select
                  onChange={(e) => handleOrgSelect(e.target.value)}
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2.5 text-sm"
                >
                  <option value="">Choose organization…</option>
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
              </div>

              {/* Vehicle */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Vehicle
                </label>
                <select
                  onChange={(e) => handleVehicleSelect(e.target.value)}
                  disabled={!selectedOrg}
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2.5 text-sm disabled:opacity-50"
                >
                  <option value="">Choose vehicle…</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>{v.registration_number}</option>
                  ))}
                </select>
                {loadingVehicle && (
                  <p className="text-xs text-neutral-500 mt-1">Loading service data…</p>
                )}
                {selectedService && !loadingVehicle && (
                  <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                    Service: {fmtDate(selectedService.service_date)} — KES {parseFloat(selectedService.total_amount || 0).toLocaleString()}
                  </p>
                )}
              </div>

              {/* Order No */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Order No.
                </label>
                <input
                  type="text"
                  value={orderNo}
                  onChange={(e) => setOrderNo(e.target.value)}
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              {/* Discount */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Discount %
                </label>
                <input
                  type="number"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                  min="0"
                  max="100"
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                onClick={handleGenerateInvoice}
                disabled={items.length === 0}
                variant="primary"
              >
                {savedInvoiceId ? 'Invoice Saved ✓' : 'Generate Invoice'}
              </Button>
              {showInvoice && (
                <>
                  <Button onClick={handlePrint} variant="secondary">
                    Print / Save PDF
                  </Button>
                  <Button onClick={saveAsWord} variant="secondary">
                    Save as Word
                  </Button>
                </>
              )}
            </div>
          </Card.Body>
        </Card>

        {/* ── Invoice (shown after Generate, always visible on print) ──────── */}
        {showInvoice && (
          <div
            id="invoice-print-area"
            className="bg-white text-black shadow-xl print:shadow-none"
            style={{ fontFamily: 'Arial, sans-serif', fontSize: '12px', padding: '36px 44px', position: 'relative', overflow: 'hidden' }}
          >
            {/* Watermark */}
            <img src={logoUrl} alt="" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '420px', height: '420px', objectFit: 'contain', opacity: 0.07, pointerEvents: 'none', zIndex: 0 }} />

            <div style={{ position: 'relative', zIndex: 1 }}>
            {/* ── Company Header ───────────────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '10px' }}>
              <img src={logoUrl} alt="Logo" style={{ width: '110px', height: '110px', objectFit: 'contain', flexShrink: 0 }} />
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '22px', fontWeight: 900, color: '#DAA520', textTransform: 'uppercase', lineHeight: 1.2 }}>
                  IAN MUHOYA AUTO GARAGE K LTD.
                </div>
                <div style={{ fontSize: '11px', marginTop: '6px', lineHeight: '1.7' }}>
                  <div>P.O BOX 1775-10100 NYERI</div>
                  <div><strong>PIN:</strong> P052324236V</div>
                  <div><strong>Cell no.</strong> 0114431131 / 0702925889</div>
                  <div><strong>EMAIL:</strong> <em>muhoyaauto@gmail.com</em></div>
                </div>
              </div>
              <div style={{ textAlign: 'right', alignSelf: 'flex-start' }}>
                <div style={{ fontSize: '32px', fontWeight: 900, letterSpacing: '4px', color: '#1e40af' }}>INVOICE</div>
              </div>
            </div>
            {/* Divider */}
            <div style={{ borderTop: '4px solid #000080', borderBottom: '6px solid #DAA520', margin: '10px 0 16px' }} />

            {/* ── Client / Vehicle Fields ───────────────────────────────────── */}
            <div className="grid grid-cols-2 gap-x-8 mb-4 text-xs">
              <div className="space-y-1">
                <div>
                  <span className="font-bold">NAME: </span>
                  <span className="uppercase">{selectedOrg?.name || '…'}</span>
                </div>
                <div>
                  <span className="font-bold">ADDRESS: </span>
                  <span>{selectedOrg?.address || '…'}</span>
                </div>
                <div>
                  <span className="font-bold">DATE: </span>
                  <span>{fmtDate(invoiceDate)}</span>
                </div>
              </div>
              <div className="space-y-1">
                <div>
                  <span className="font-bold">VEHICLE: </span>
                  <span className="uppercase">{selectedVehicle?.registration_number || '…'}</span>
                </div>
                <div>
                  <span className="font-bold">ORDER NO: </span>
                  <span>{orderNo}</span>
                </div>
                <div>
                  <span className="font-bold">KM READING: </span>
                  <span>{kmReading ? `${Number(kmReading).toLocaleString()}KM` : '…'}</span>
                </div>
              </div>
            </div>

            {/* ── Items Table ───────────────────────────────────────────────── */}
            <table
              className="w-full mb-4 border-collapse text-xs"
              style={{ borderCollapse: 'collapse' }}
            >
              <thead>
                <tr style={{ backgroundColor: '#1e40af', color: '#ffffff' }}>
                  <th className="px-2 py-2 text-left border border-primary-800" style={{ width: '4%' }}></th>
                  <th className="px-2 py-2 text-left border border-primary-800" style={{ width: '50%' }}>DESCRIPTION</th>
                  <th className="px-2 py-2 text-center border border-primary-800" style={{ width: '8%' }}>QTY</th>
                  <th className="px-2 py-2 text-right border border-primary-800" style={{ width: '19%' }}>UNIT PRICE</th>
                  <th className="px-2 py-2 text-right border border-primary-800" style={{ width: '19%' }}>TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {/* Populated rows */}
                {items.map((item) => (
                  <tr key={item.no} style={{ borderBottom: '1px solid #d1d5db' }}>
                    <td className="px-2 py-1.5 border-r border-neutral-300">{item.no}.</td>
                    <td className="px-2 py-1.5 font-medium border-r border-neutral-300">{item.description}</td>
                    <td className="px-2 py-1.5 text-center border-r border-neutral-300">{item.qty}</td>
                    <td className="px-2 py-1.5 text-right border-r border-neutral-300">{fmt(item.unitPrice)}/=</td>
                    <td className="px-2 py-1.5 text-right">{fmt(item.total)}/=</td>
                  </tr>
                ))}
                {/* Empty rows to fill up to 17 */}
                {Array.from({ length: Math.max(0, 17 - items.length) }).map((_, i) => (
                  <tr key={`empty-${i}`} style={{ borderBottom: '1px solid #d1d5db' }}>
                    <td className="px-2 py-1.5 border-r border-neutral-300" style={{ height: '24px' }}>
                      {items.length + i + 1}.
                    </td>
                    <td className="px-2 py-1.5 border-r border-neutral-300">&nbsp;</td>
                    <td className="px-2 py-1.5 border-r border-neutral-300">&nbsp;</td>
                    <td className="px-2 py-1.5 border-r border-neutral-300">&nbsp;</td>
                    <td className="px-2 py-1.5">&nbsp;</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* ── Footer ───────────────────────────────────────────────────── */}
            <div className="flex justify-between items-end gap-4">
              {/* Left — stamp / received */}
              <div className="flex-1 space-y-3 text-xs">
                <div className="flex items-start gap-6">
                  <div className="space-y-1">
                    <div className="font-bold">E &amp; O.E.</div>
                    <div className="font-bold">NO. {invoiceNo}</div>
                  </div>
                  {/* KRA stamp box */}
                  <div className="border border-neutral-400 p-2 text-center" style={{ minWidth: '90px' }}>
                    <div className="text-xs font-semibold mb-1">STAMP:</div>
                    <div
                      className="flex items-center justify-center border border-neutral-400 bg-neutral-50"
                      style={{ width: '80px', height: '80px', fontSize: '9px', color: '#888' }}
                    >
                      QR
                    </div>
                    <div className="text-xs font-bold mt-1" style={{ fontSize: '8px' }}>
                      KRACU0200068500
                    </div>
                  </div>
                </div>
                <div className="font-semibold">
                  RECEIVED BY: ………………………………… DATE: ……/………/………
                </div>
              </div>

              {/* Right — totals */}
              <div style={{ minWidth: '260px' }}>
                <table className="w-full text-xs border-collapse">
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #d1d5db' }}>
                      <td className="py-1.5 px-3 font-bold">GROSS TOTAL</td>
                      <td className="py-1.5 px-3 text-right font-bold">{fmt(grossTotal)}/=</td>
                    </tr>
                    <tr style={{ backgroundColor: '#000', color: '#fff' }}>
                      <td className="py-1.5 px-3 font-bold">
                        DISCOUNT{discountPercent > 0 ? ` ${discountPercent}%` : ''}
                      </td>
                      <td className="py-1.5 px-3 text-right font-bold">
                        {discountPercent > 0 ? `${fmt(discountAmount)}/=` : '-'}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #d1d5db' }}>
                      <td className="py-1.5 px-3 font-bold">SUBTOTAL</td>
                      <td className="py-1.5 px-3 text-right font-bold">
                        {discountPercent > 0 ? `${fmt(subtotal)}/=` : '-'}
                      </td>
                    </tr>
                    <tr style={{ backgroundColor: '#000', color: '#fff', borderBottom: '1px solid #fff' }}>
                      <td className="py-1.5 px-3 font-bold">16% V.A.T.</td>
                      <td className="py-1.5 px-3 text-right font-bold">{fmt(vatAmount)}/=</td>
                    </tr>
                    <tr style={{ backgroundColor: '#1f2937', color: '#fff' }}>
                      <td className="py-2 px-3 font-black text-sm">NET TOTAL</td>
                      <td className="py-2 px-3 text-right font-black text-sm">{fmt(netTotal)}/=</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            </div>{/* end content layer */}
          </div>
        )}
      </div>

      {/* ── Print styles ─────────────────────────────────────────────────────── */}
      <style>{`
        @media print {
          @page { size: A4; margin: 15mm; }
          body > * { visibility: hidden; }
          #invoice-print-area { visibility: visible !important; position: fixed; top: 0; left: 0; width: 100%; }
          #invoice-print-area * { visibility: visible !important; }
          .print\\:hidden { display: none !important; }
          thead tr { background-color: #1e40af !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          [style*="background-color: #000"] { background-color: #000 !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          [style*="background-color: #1f2937"] { background-color: #1f2937 !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
    </div>
  );
};

export default OrganizationInvoice;
