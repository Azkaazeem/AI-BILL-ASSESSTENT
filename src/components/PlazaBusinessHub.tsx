import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Send,
  Download,
  Trash2,
  Edit,
  Zap,
  Phone,
  FileSpreadsheet,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TenantMeter } from '../types';

export const PlazaBusinessHub: React.FC = () => {
  const { user, setIsUpgradeModalOpen } = useApp();
  const [meters, setMeters] = useState<TenantMeter[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingMeter, setEditingMeter] = useState<TenantMeter | null>(null);

  // Form states
  const [unitName, setUnitName] = useState('');
  const [meterType, setMeterType] = useState<'Electricity' | 'Gas' | 'Water'>('Electricity');
  const [meterNumber, setMeterNumber] = useState('');
  const [consumerNumber, setConsumerNumber] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [tenantPhone, setTenantPhone] = useState('');
  const [previousReading, setPreviousReading] = useState<number>(0);
  const [currentReading, setCurrentReading] = useState<number>(0);
  const [unitRate, setUnitRate] = useState<number>(58);
  const [fixedCharges, setFixedCharges] = useState<number>(0);
  const [dueDate, setDueDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const isBusiness = user?.plan === 'business';

  // Load meters
  useEffect(() => {
    const fetchMeters = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const res = await fetch(`/api/meters?userId=${encodeURIComponent(user.id)}`);
        const data = await res.json();
        if (res.ok && data.meters && data.meters.length > 0) {
          setMeters(data.meters);
        } else {
          setMeters([
            {
              id: 'demo-1',
              userId: user.id,
              unitName: 'Shop #1 - Cloth Corner',
              meterType: 'Electricity',
              meterNumber: 'EM-98401',
              consumerNumber: '24-11200-8801',
              tenantName: 'Haji Muhammad',
              tenantPhone: '03001234567',
              previousReading: 1240,
              currentReading: 1460,
              unitRate: 58,
              fixedCharges: 500,
              dueDate: '10 Nov 2026',
              notes: 'Commercial meter inside ground floor',
            },
            {
              id: 'demo-2',
              userId: user.id,
              unitName: 'Shop #2 - Mobile Zone',
              meterType: 'Electricity',
              meterNumber: 'EM-98402',
              consumerNumber: '24-11200-8802',
              tenantName: 'Kamran Ali',
              tenantPhone: '03219876543',
              previousReading: 890,
              currentReading: 1045,
              unitRate: 58,
              fixedCharges: 500,
              dueDate: '10 Nov 2026',
              notes: 'Includes AC extra load',
            },
            {
              id: 'demo-3',
              userId: user.id,
              unitName: 'Flat #201 - Residential',
              meterType: 'Electricity',
              meterNumber: 'EM-98403',
              consumerNumber: '24-11200-8803',
              tenantName: 'Dr. Tariq',
              tenantPhone: '03335551234',
              previousReading: 2100,
              currentReading: 2320,
              unitRate: 48,
              fixedCharges: 300,
              dueDate: '12 Nov 2026',
              notes: 'Upper floor residential unit',
            },
          ]);
        }
      } catch {
        // demo fallback
      } finally {
        setLoading(false);
      }
    };

    fetchMeters();
  }, [user]);

  // Calculations
  const calculateMeterTotal = (m: TenantMeter) => {
    const consumed = Math.max(0, m.currentReading - m.previousReading);
    const energyCost = consumed * m.unitRate;
    return energyCost + (m.fixedCharges || 0);
  };

  const totalPlazaAmount = meters.reduce((acc, m) => acc + calculateMeterTotal(m), 0);
  const totalUnitsConsumed = meters.reduce(
    (acc, m) => acc + Math.max(0, m.currentReading - m.previousReading),
    0
  );

  // Send WhatsApp Slip
  const sendWhatsAppSlip = (m: TenantMeter) => {
    const consumed = Math.max(0, m.currentReading - m.previousReading);
    const total = calculateMeterTotal(m);
    const cleanPhone = m.tenantPhone.replace(/[^0-9]/g, '');

    const message = `*SmartBill Utility Slip - ${user?.businessName || 'Plaza Commercial'}*
━━━━━━━━━━━━━━━━━━
🏢 *Unit / Shop:* ${m.unitName}
👤 *Tenant:* ${m.tenantName || 'Tenant'}
⚡ *Meter No:* ${m.meterNumber || 'N/A'}
🔢 *Consumed Units:* ${consumed} Units
📊 *Readings:* Curr ${m.currentReading} - Prev ${m.previousReading}
💵 *Tariff Rate:* Rs. ${m.unitRate} / Unit
🏷️ *Maintenance / Fixed:* Rs. ${m.fixedCharges || 0}
━━━━━━━━━━━━━━━━━━
💰 *TOTAL AMOUNT DUE: Rs. ${total.toLocaleString()}*
📅 *Due Date:* ${m.dueDate || 'Upon Receipt'}
━━━━━━━━━━━━━━━━━━
_Generated automatically via SmartBill Plaza Hub._`;

    const encoded = encodeURIComponent(message);
    const url = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  // Export CSV Sheet
  const exportCSV = () => {
    const headers = [
      'Unit/Shop',
      'Tenant Name',
      'Tenant Phone',
      'Meter #',
      'Previous Reading',
      'Current Reading',
      'Consumed Units',
      'Unit Rate (Rs)',
      'Fixed Charges (Rs)',
      'Total Amount (Rs)',
      'Due Date',
    ];

    const rows = meters.map((m) => {
      const consumed = Math.max(0, m.currentReading - m.previousReading);
      const total = calculateMeterTotal(m);
      return [
        `"${m.unitName}"`,
        `"${m.tenantName}"`,
        `"${m.tenantPhone}"`,
        `"${m.meterNumber}"`,
        m.previousReading,
        m.currentReading,
        consumed,
        m.unitRate,
        m.fixedCharges,
        total,
        `"${m.dueDate}"`,
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `plaza_billing_sheet_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openAddModal = (m?: TenantMeter) => {
    if (m) {
      setEditingMeter(m);
      setUnitName(m.unitName);
      setMeterType(m.meterType as any);
      setMeterNumber(m.meterNumber);
      setConsumerNumber(m.consumerNumber);
      setTenantName(m.tenantName);
      setTenantPhone(m.tenantPhone);
      setPreviousReading(m.previousReading);
      setCurrentReading(m.currentReading);
      setUnitRate(m.unitRate);
      setFixedCharges(m.fixedCharges);
      setDueDate(m.dueDate);
      setNotes(m.notes || '');
    } else {
      setEditingMeter(null);
      setUnitName('');
      setMeterType('Electricity');
      setMeterNumber('');
      setConsumerNumber('');
      setTenantName('');
      setTenantPhone('');
      setPreviousReading(0);
      setCurrentReading(0);
      setUnitRate(58);
      setFixedCharges(500);
      setDueDate('10 Nov 2026');
      setNotes('');
    }
    setIsAddModalOpen(true);
  };

  const handleSaveMeter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim()) return;

    const meterData = {
      id: editingMeter?.id,
      userId: user?.id || 'plaza-owner',
      unitName: unitName.trim(),
      meterType,
      meterNumber: meterNumber.trim(),
      consumerNumber: consumerNumber.trim(),
      tenantName: tenantName.trim(),
      tenantPhone: tenantPhone.trim(),
      previousReading: Number(previousReading) || 0,
      currentReading: Number(currentReading) || 0,
      unitRate: Number(unitRate) || 58,
      fixedCharges: Number(fixedCharges) || 0,
      dueDate,
      notes,
    };

    try {
      const res = await fetch('/api/meters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(meterData),
      });
      const data = await res.json();
      if (res.ok && data.meter) {
        if (editingMeter) {
          setMeters((prev) => prev.map((m) => (m.id === data.meter.id ? data.meter : m)));
        } else {
          setMeters((prev) => [data.meter, ...prev]);
        }
      } else {
        if (editingMeter) {
          setMeters((prev) => prev.map((m) => (m.id === editingMeter.id ? { ...meterData, id: m.id } as TenantMeter : m)));
        } else {
          setMeters((prev) => [{ ...meterData, id: 'm-' + Date.now() } as TenantMeter, ...prev]);
        }
      }
    } catch {
      if (editingMeter) {
        setMeters((prev) => prev.map((m) => (m.id === editingMeter.id ? { ...meterData, id: m.id } as TenantMeter : m)));
      } else {
        setMeters((prev) => [{ ...meterData, id: 'm-' + Date.now() } as TenantMeter, ...prev]);
      }
    }

    setIsAddModalOpen(false);
  };

  const handleDeleteMeter = async (id: string) => {
    if (!window.confirm('Delete this shop/meter?')) return;
    try {
      await fetch(`/api/meters/${id}`, { method: 'DELETE' });
    } catch {}
    setMeters((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl mx-auto w-full space-y-5">
      {/* Top Banner if Free Plan */}
      {!isBusiness && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent border border-amber-300 dark:border-amber-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-gradient-to-tr from-amber-500 to-yellow-500 text-white rounded-lg shrink-0 shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-zinc-900 dark:text-white">
                  Plaza &amp; Shopkeeper Pro (Demo Preview)
                </span>
                <span className="text-[10px] bg-amber-500 text-white font-extrabold px-1.5 py-0.2 rounded uppercase shadow-xs">
                  Rs. 999/mo
                </span>
              </div>
              <p className="text-zinc-600 dark:text-zinc-300 mt-0.5">
                Manage 50+ sub-meters, 1-tap WhatsApp bill slips, and enjoy a 100% ad-free experience.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsUpgradeModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs rounded-lg transition shrink-0 shadow-sm cursor-pointer active:scale-95"
          >
            <span>Activate Pro</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Plaza Header & Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-lg shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
              {user?.businessName || 'Plaza & Commercial Hub'}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Sub-Meter Breakdown, Tenant Split Calculator &amp; WhatsApp Slips
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-semibold rounded-lg transition cursor-pointer shadow-xs"
            title="Download Excel / CSV sheet"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Export Excel</span>
          </button>
          <button
            onClick={() => openAddModal()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-lg transition cursor-pointer shadow-sm active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Shop / Meter</span>
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] shadow-xs">
          <span className="text-xs text-zinc-500">Registered Units</span>
          <p className="text-xl sm:text-2xl font-black font-mono text-zinc-900 dark:text-white mt-0.5">
            {meters.length}
          </p>
          <span className="text-[10px] text-zinc-400">Sub-meters</span>
        </div>

        <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/30 dark:bg-blue-950/20 shadow-xs">
          <span className="text-xs text-blue-700 dark:text-blue-300 font-semibold">Units Consumed</span>
          <p className="text-xl sm:text-2xl font-black font-mono text-blue-600 dark:text-blue-400 mt-0.5">
            {totalUnitsConsumed.toLocaleString()}
          </p>
          <span className="text-[10px] text-blue-500">kWh cycle total</span>
        </div>

        <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/20 shadow-xs">
          <span className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">Total Collection Due</span>
          <p className="text-xl sm:text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
            Rs. {totalPlazaAmount.toLocaleString()}
          </p>
          <span className="text-[10px] text-emerald-500">Combined tenant bills</span>
        </div>

        <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] shadow-xs">
          <span className="text-xs text-zinc-500">Plan Status</span>
          <p className="text-xs font-bold text-zinc-900 dark:text-white mt-1.5 flex items-center gap-1.5">
            {isBusiness ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Pro (100% Ad-Free)</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 text-amber-500" />
                <span className="text-amber-600 dark:text-amber-400">Demo Preview</span>
              </>
            )}
          </p>
          <span className="text-[10px] text-zinc-400">
            {isBusiness ? 'Unlimited sub-meters' : 'Click to activate Rs.999/mo'}
          </span>
        </div>
      </div>

      {/* Meter List Table / Cards */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white">
            Registered Shops &amp; Sub-Meters ({meters.length})
          </h2>
          <span className="text-[11px] text-zinc-500">
            Click &quot;WhatsApp Slip&quot; to send bill to tenant
          </span>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {meters.map((m) => {
            const consumed = Math.max(0, m.currentReading - m.previousReading);
            const total = calculateMeterTotal(m);

            return (
              <div
                key={m.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/40 transition"
              >
                {/* Left: Unit & Tenant Info */}
                <div className="flex items-start gap-3 min-w-[230px]">
                  <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-lg shrink-0 mt-0.5 border border-blue-100 dark:border-blue-900/40">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                      {m.unitName}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300">
                      <strong>Tenant:</strong> {m.tenantName || 'Unassigned'}
                      {m.tenantPhone && <span className="font-mono text-zinc-500 ml-1.5">({m.tenantPhone})</span>}
                    </p>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      Meter: {m.meterNumber || 'N/A'} {m.dueDate && `• Due: ${m.dueDate}`}
                    </div>
                  </div>
                </div>

                {/* Middle: Readings & Unit calculation */}
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-xs bg-zinc-50 dark:bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 shrink-0">
                  <div>
                    <span className="text-[10px] text-zinc-400 block">Prev</span>
                    <strong className="font-mono text-zinc-700 dark:text-zinc-300 text-xs">{m.previousReading}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-400 block">Curr</span>
                    <strong className="font-mono text-zinc-700 dark:text-zinc-300 text-xs">{m.currentReading}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-blue-600 dark:text-blue-400 block font-semibold">Units</span>
                    <strong className="font-mono text-blue-600 dark:text-blue-400 font-bold text-xs">{consumed}</strong>
                  </div>
                  <div className="hidden sm:block">
                    <span className="text-[10px] text-zinc-400 block">Rate</span>
                    <strong className="font-mono text-zinc-700 dark:text-zinc-300 text-xs">Rs. {m.unitRate}</strong>
                  </div>
                </div>

                {/* Right: Amount & Actions */}
                <div className="flex items-center justify-between lg:justify-end gap-3.5 shrink-0">
                  <div className="text-left lg:text-right">
                    <span className="text-[10px] text-zinc-400 block">Total Due</span>
                    <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                      Rs. {total.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => sendWhatsAppSlip(m)}
                      className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-bold text-xs px-3 py-2 rounded-lg transition shadow-xs active:scale-95 cursor-pointer"
                      title="Send WhatsApp Bill Slip"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </button>

                    <button
                      onClick={() => openAddModal(m)}
                      className="p-2 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
                      title="Edit Shop Meter"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleDeleteMeter(m.id)}
                      className="p-2 border border-zinc-200 dark:border-zinc-700 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg text-red-500 transition cursor-pointer"
                      title="Delete Unit"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Shop Meter Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 overflow-y-auto">
          <div className="relative my-auto flex flex-col w-full max-w-lg rounded-xl bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <h3 className="font-bold text-base text-zinc-900 dark:text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-blue-600" />
                <span>{editingMeter ? 'Edit Shop / Meter' : 'Add New Shop / Meter'}</span>
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveMeter} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Unit / Shop Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Shop #5 - Cloth Corner"
                    value={unitName}
                    onChange={(e) => setUnitName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Meter Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. EM-10928"
                    value={meterNumber}
                    onChange={(e) => setMeterNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Tenant Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Tariq Mehmood"
                    value={tenantName}
                    onChange={(e) => setTenantName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Tenant WhatsApp Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 03001234567"
                    value={tenantPhone}
                    onChange={(e) => setTenantPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                <div>
                  <label className="block font-semibold text-zinc-600 dark:text-zinc-400 mb-1 text-[11px]">
                    Prev Reading
                  </label>
                  <input
                    type="number"
                    value={previousReading}
                    onChange={(e) => setPreviousReading(Number(e.target.value))}
                    className="w-full px-2 py-1.5 font-mono rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-zinc-600 dark:text-zinc-400 mb-1 text-[11px]">
                    Curr Reading
                  </label>
                  <input
                    type="number"
                    value={currentReading}
                    onChange={(e) => setCurrentReading(Number(e.target.value))}
                    className="w-full px-2 py-1.5 font-mono rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-zinc-600 dark:text-zinc-400 mb-1 text-[11px]">
                    Rate / Unit (Rs)
                  </label>
                  <input
                    type="number"
                    value={unitRate}
                    onChange={(e) => setUnitRate(Number(e.target.value))}
                    className="w-full px-2 py-1.5 font-mono rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-zinc-600 dark:text-zinc-400 mb-1 text-[11px]">
                    Fixed Charges (Rs)
                  </label>
                  <input
                    type="number"
                    value={fixedCharges}
                    onChange={(e) => setFixedCharges(Number(e.target.value))}
                    className="w-full px-2 py-1.5 font-mono rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Calculated preview in lively emerald */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200">
                <span>Consumed: <strong>{Math.max(0, currentReading - previousReading)} Units</strong></span>
                <span>Total Due: <strong className="font-mono text-base font-black text-emerald-700 dark:text-emerald-300">Rs. {((Math.max(0, currentReading - previousReading) * unitRate) + fixedCharges).toLocaleString()}</strong></span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-700 dark:text-zinc-300 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-lg transition shadow-sm cursor-pointer"
                >
                  Save Meter Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
