import { useState, useEffect } from 'react';
import api from '../Services/api';
import Button from './ui/Button';
import Card from './ui/Card';
import logoUrl from '../assets/image1.png';

// ── helpers ────────────────────────────────────────────────────────────────────

const fmt = (n) => parseFloat(n || 0).toLocaleString('en-KE');
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—';

const emptyItem = () => ({ id: Date.now() + Math.random(), description: '', amount: '' });

const genQuotationNo = () => {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const seq = String(Math.floor(Math.random() * 9000) + 1000);
  return `QT${y}${m}${seq}`;
};

// ── main component ─────────────────────────────────────────────────────────────

const OrganizationQuotation = () => {
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [showQuotation, setShowQuotation] = useState(false);
  const [savedQuotationId, setSavedQuotationId] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [quotationNo] = useState(genQuotationNo);

  const [quotationDate, setQuotationDate] = useState(new Date().toISOString().split('T')[0]);
  const [attName, setAttName] = useState('');
  const [city, setCity] = useState('');
  const [items, setItems] = useState([emptyItem()]);

  useEffect(() => {
    api.organizations.getAll().then((r) => setOrganizations(r.data || [])).catch(() => {});
  }, []);

  // Reset everything when org changes — a different org is a completely new quotation
  const handleOrgSelect = async (orgId) => {
    setSelectedOrg(null);
    setVehicles([]);
    setSelectedVehicle(null);
    setShowQuotation(false);
    setSavedQuotationId(null);
    setIsDirty(false);
    if (!orgId) return;
    const [orgRes, vehRes] = await Promise.all([
      api.organizations.getById(orgId),
      api.organizations.getVehicles(orgId),
    ]);
    const org = orgRes.data?.organization || orgRes.data;
    setSelectedOrg(org);
    setVehicles(vehRes.data || []);
    setAttName(org?.contact_person || '');
  };

  const handleVehicleSelect = (vehicleId) => {
    setShowQuotation(false);
    setIsDirty(true);
    if (!vehicleId) { setSelectedVehicle(null); return; }
    setSelectedVehicle(vehicles.find((v) => v.id === parseInt(vehicleId)) || null);
  };

  const markDirty = () => {
    setShowQuotation(false);
    setIsDirty(true);
  };

  const updateItem = (id, field, value) => {
    setItems((prev) => prev.map((item) => item.id === id ? { ...item, [field]: value } : item));
    markDirty();
  };
  const addItem = () => { setItems((prev) => [...prev, emptyItem()]); markDirty(); };
  const removeItem = (id) => {
    setItems((prev) => prev.length > 1 ? prev.filter((i) => i.id !== id) : prev);
    markDirty();
  };

  const filledItems = items
    .filter((i) => i.description.trim() && parseFloat(i.amount) > 0)
    .map((i, idx) => ({ ...i, no: idx + 1, amount: parseFloat(i.amount) }));

  const subTotal    = filledItems.reduce((s, i) => s + i.amount, 0);
  const vatAmount   = Math.round(subTotal * 0.16);
  const totalAmount = subTotal + vatAmount;

  const regNo     = (selectedVehicle?.registration_number || '').toUpperCase();
  const kmReading = selectedVehicle?.km_reading || selectedVehicle?.mileage || null;
  const kmLabel   = kmReading ? `${Number(kmReading).toLocaleString()}KM` : '';

  const canGenerate = selectedOrg && filledItems.length > 0;

  // ── save / update quotation in DB ──────────────────────────────────────────

  const buildPayload = () => ({
    organization_id: selectedOrg?.id || null,
    vehicle_id: selectedVehicle?.id || null,
    quotation_date: quotationDate,
    att_name: attName || null,
    city: city || null,
    subtotal: subTotal,
    vat_amount: vatAmount,
    total_amount: totalAmount,
    items: filledItems.map((i) => ({ description: i.description, amount: i.amount })),
  });

  const handleGenerateQuotation = async () => {
    setShowQuotation(true);
    // Already saved and nothing changed — just show the preview, no DB call needed
    if (savedQuotationId && !isDirty) return;

    setIsSaving(true);
    try {
      if (savedQuotationId) {
        // Update existing record
        await api.quotations.update(savedQuotationId, buildPayload());
      } else {
        // First save
        const result = await api.quotations.create({
          quotation_number: quotationNo,
          ...buildPayload(),
        });
        setSavedQuotationId(result.data?.quotation?.id || true);
      }
      setIsDirty(false);
    } catch (err) {
      if (err.status !== 409) console.error('Failed to save quotation:', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // ── button label ───────────────────────────────────────────────────────────

  const buttonLabel = () => {
    if (isSaving) return 'Saving…';
    if (!savedQuotationId) return 'Generate Quotation';
    if (isDirty) return 'Save Changes';
    return 'Quotation Saved ✓';
  };

  // ── print ──────────────────────────────────────────────────────────────────
  const handlePrint = () => window.print();

  // ── save as Word (docxtemplater — uses branded letterhead template) ─────────
  const saveAsWord = async () => {
    const PizZip        = (await import('pizzip')).default;
    const Docxtemplater = (await import('docxtemplater')).default;
    const { saveAs }    = await import('file-saver');

    try {
      const templateResp = await fetch('/quotation-template.docx');
      if (!templateResp.ok) throw new Error('Template not found');
      const templateBuf = await templateResp.arrayBuffer();
      const zip = new PizZip(templateBuf);
      const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });

      const MAX_ITEMS = 20;
      const data = {};
      data.org_name     = (selectedOrg?.name || '').toUpperCase();
      data.address      = selectedOrg?.address || '';
      data.city         = city ? city.toUpperCase() : '';
      data.att          = attName ? attName.toUpperCase() : '';
      data.date         = fmtDate(quotationDate);
      data.reg_no       = regNo || '';
      data.km           = kmLabel ? ` AT ${kmLabel}` : '';
      data.sub_total    = fmt(subTotal);
      data.vat          = fmt(vatAmount);
      data.total_amount = fmt(totalAmount);

      for (let i = 1; i <= MAX_ITEMS; i++) {
        const item = filledItems[i - 1];
        data[`item${i}`] = item ? item.description.toUpperCase() : '';
        data[`amt${i}`]  = item ? `${fmt(item.amount)}/=` : '';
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
      const filename = ['Quotation', selectedOrg?.name, regNo || null, quotationDate]
        .filter(Boolean).join('-').replace(/\s+/g, '-').replace(/[^a-zA-Z0-9\-_.]/g, '') + '.docx';
      saveAs(blob, filename);
    } catch (err) {
      console.error('Word generation failed:', err);
      alert('Failed to generate Word document. Please try again.');
    }
  };

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* ── Form ─────────────────────────────────────────────────────────── */}
        <Card className="print:hidden">
          <Card.Body>
            <h2 className="text-2xl font-bold mb-6 text-neutral-900 dark:text-neutral-100">
              Generate Quotation — Organization
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Organization <span className="text-red-500">*</span></label>
                <select onChange={(e) => handleOrgSelect(e.target.value)} className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2.5 text-sm">
                  <option value="">Choose organization…</option>
                  {organizations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Vehicle (for subject line)</label>
                <select onChange={(e) => handleVehicleSelect(e.target.value)} disabled={!selectedOrg} className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2.5 text-sm disabled:opacity-50">
                  <option value="">Choose vehicle…</option>
                  {vehicles.map((v) => <option key={v.id} value={v.id}>{v.registration_number}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Date</label>
                <input
                  type="date" value={quotationDate}
                  onChange={(e) => { setQuotationDate(e.target.value); markDirty(); }}
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">ATT (Contact Person)</label>
                <input
                  type="text" value={attName}
                  onChange={(e) => { setAttName(e.target.value); markDirty(); }}
                  placeholder="e.g. STEVE"
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">City</label>
                <input
                  type="text" value={city}
                  onChange={(e) => { setCity(e.target.value); markDirty(); }}
                  placeholder="e.g. MOMBASA"
                  className="w-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Items */}
            <div className="border-t border-neutral-200 dark:border-neutral-700 pt-5">
              <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-3">Quotation Items</h3>
              <div className="space-y-2 mb-3">
                <div className="grid gap-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400 px-1" style={{ gridTemplateColumns: '1fr 160px 36px' }}>
                  <span>Description</span><span>Amount (KSh)</span><span />
                </div>
                {items.map((item, idx) => (
                  <div key={item.id} className="grid gap-2 items-center" style={{ gridTemplateColumns: '1fr 160px 36px' }}>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-neutral-400 w-5 text-right flex-shrink-0">{idx + 1}.</span>
                      <input
                        type="text" value={item.description}
                        onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addItem(); } }}
                        placeholder="e.g. TOYOTA ENGINE OIL"
                        className="flex-1 border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <input
                      type="number" value={item.amount}
                      onChange={(e) => updateItem(item.id, 'amount', e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addItem(); } }}
                      placeholder="0" min="0"
                      className="border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    />
                    <button onClick={() => removeItem(item.id)} disabled={items.length === 1}
                      className="flex items-center justify-center w-9 h-9 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                ))}
              </div>
              <button onClick={addItem} className="flex items-center gap-2 text-sm text-primary-600 dark:text-primary-400 hover:text-primary-800 font-medium px-1 py-1 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                Add item
              </button>
              {filledItems.length > 0 && (
                <div className="mt-4 p-3 bg-neutral-100 dark:bg-neutral-800 rounded-lg text-sm flex flex-wrap gap-6">
                  <span>Sub Total: <strong>KSh {fmt(subTotal)}</strong></span>
                  <span>16% VAT: <strong>KSh {fmt(vatAmount)}</strong></span>
                  <span>Total: <strong className="text-green-700 dark:text-green-400">KSh {fmt(totalAmount)}</strong></span>
                </div>
              )}
            </div>

            {/* unsaved changes notice */}
            {savedQuotationId && isDirty && (
              <p className="mt-3 text-sm text-amber-600 dark:text-amber-400">
                You have unsaved changes — click "Save Changes" to update the record.
              </p>
            )}

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-700">
              <Button
                onClick={handleGenerateQuotation}
                disabled={!canGenerate || isSaving || (savedQuotationId && !isDirty)}
                variant="primary"
              >
                {buttonLabel()}
              </Button>
              {showQuotation && (
                <>
                  <Button onClick={handlePrint} variant="secondary">Print / Save PDF</Button>
                  <Button onClick={saveAsWord} variant="secondary">Save as Word</Button>
                </>
              )}
            </div>
          </Card.Body>
        </Card>

        {/* ── Quotation document ───────────────────────────────────────────── */}
        {showQuotation && (
          <div
            id="quotation-print-area"
            className="bg-white text-black shadow-xl print:shadow-none"
            style={{ fontFamily: 'Arial, sans-serif', fontSize: '12px', padding: '36px 44px', position: 'relative', overflow: 'hidden' }}
          >
            {/* Watermark */}
            <img
              src={logoUrl}
              alt=""
              style={{
                position: 'absolute', top: '50%', left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '420px', height: '420px', objectFit: 'contain',
                opacity: 0.07, pointerEvents: 'none', zIndex: 0,
              }}
            />

            {/* Content layer */}
            <div style={{ position: 'relative', zIndex: 1 }}>
              {/* ── Header ──────────────────────────────────────────────── */}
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
              </div>

              {/* ── Divider ─────────────────────────────────────────────── */}
              <div style={{ borderTop: '4px solid #000080', borderBottom: '6px solid #DAA520', margin: '10px 0 16px' }} />

              {/* ── Client / Date ────────────────────────────────────────── */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{ fontSize: '11px', lineHeight: '1.8' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>{(selectedOrg?.name || '').toUpperCase()}</div>
                  {selectedOrg?.address && <div>{selectedOrg.address}</div>}
                  {city && <div>{city.toUpperCase()}</div>}
                  {attName && <div>ATT {attName.toUpperCase()}</div>}
                </div>
                <div style={{ fontSize: '11px' }}>{fmtDate(quotationDate)}</div>
              </div>

              {/* ── Subject ─────────────────────────────────────────────── */}
              <div style={{ fontWeight: 'bold', textDecoration: 'underline', fontSize: '12px', marginBottom: '10px' }}>
                RE: SERVICE AND REPAIRS FOR {regNo || '[VEHICLE]'}{kmLabel ? ` AT ${kmLabel}` : ''}
              </div>

              <div style={{ fontSize: '11px', marginBottom: '14px' }}>
                Please see below the repair estimate for your vehicle;
              </div>

              {/* ── Items ────────────────────────────────────────────────── */}
              <div style={{ fontSize: '11px', marginBottom: '24px' }}>
                {filledItems.map((item) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'baseline', marginBottom: '4px' }}>
                    <span style={{ width: '28px', flexShrink: 0 }}>{item.no}.</span>
                    <span style={{ flex: 1 }}>{item.description.toUpperCase()}</span>
                    <span style={{ minWidth: '120px', textAlign: 'right' }}>=&gt;&nbsp;{fmt(item.amount)}/=</span>
                  </div>
                ))}
              </div>

              {/* ── Totals ───────────────────────────────────────────────── */}
              <div style={{ paddingLeft: '28px', fontSize: '11px', lineHeight: '2.2', marginBottom: '40px' }}>
                <div style={{ display: 'flex' }}>
                  <span style={{ width: '160px' }}>SUB TOTAL</span>
                  <span>=&gt;{fmt(subTotal)}/=</span>
                </div>
                <div style={{ display: 'flex' }}>
                  <span style={{ width: '160px' }}>16% VAT</span>
                  <span>=&gt;&nbsp;{fmt(vatAmount)}/=</span>
                </div>
                <div style={{ display: 'flex', fontWeight: 'bold' }}>
                  <span style={{ width: '160px' }}>TOTAL AMOUNT</span>
                  <span>=&gt;{fmt(totalAmount)}/=</span>
                </div>
              </div>

              {/* ── Footer ───────────────────────────────────────────────── */}
              <div style={{ fontSize: '11px', marginTop: '48px' }}>
                <div style={{ fontWeight: 'bold', fontStyle: 'italic' }}>FOR IAN MUHOYA AUTO GARAGE K LTD</div>
                <div style={{ fontStyle: 'italic', marginTop: '6px' }}>This is a System generated mail</div>
              </div>
              <div style={{ textAlign: 'center', fontStyle: 'italic', fontSize: '10px', color: '#555', marginTop: '56px' }}>
                DRIVE WITH CONFIDENCE POWERED BY US
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 15mm; }
          body > * { visibility: hidden; }
          #quotation-print-area { visibility: visible !important; position: fixed; top: 0; left: 0; width: 100%; padding: 0 !important; box-shadow: none !important; }
          #quotation-print-area * { visibility: visible !important; }
          .print\\:hidden { display: none !important; }
        }
      `}</style>
    </div>
  );
};

export default OrganizationQuotation;
