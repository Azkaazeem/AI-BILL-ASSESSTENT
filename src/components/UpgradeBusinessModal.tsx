import React, { useState } from 'react';
import {
  Building2,
  Check,
  CreditCard,
  Copy,
  CheckCircle,
  X,
  Send,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const UpgradeBusinessModal: React.FC = () => {
  const { user, isUpgradeModalOpen, setIsUpgradeModalOpen, upgradeToBusiness, downgradeToFree, setCurrentView } = useApp();
  const [businessName, setBusinessName] = useState(user?.businessName || '');
  const [selectedMethod, setSelectedMethod] = useState<'easypaisa' | 'jazzcash' | 'bank'>('easypaisa');
  const [transactionId, setTransactionId] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isUpgradeModalOpen) return null;

  const isAlreadyBusiness = user?.plan === 'business';

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleInstantTrial = async () => {
    setIsActivating(true);
    const res = await upgradeToBusiness(businessName || 'Plaza / Market Hub', 'free-trial');
    setIsActivating(false);
    if (res.success) {
      setSuccessMsg('🎉 Business Plaza Pro activated! Enjoy 100% ad-free & multi-meter tools.');
      setTimeout(() => {
        setIsUpgradeModalOpen(false);
        setCurrentView('business');
        setSuccessMsg(null);
      }, 1400);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId.trim()) return;
    setIsActivating(true);
    const res = await upgradeToBusiness(
      businessName || 'Plaza Commercial',
      `${selectedMethod.toUpperCase()}-${transactionId.trim()}`
    );
    setIsActivating(false);
    if (res.success) {
      setSuccessMsg('🎉 Payment submitted and Business Plaza Pro unlocked!');
      setTimeout(() => {
        setIsUpgradeModalOpen(false);
        setCurrentView('business');
        setSuccessMsg(null);
      }, 1400);
    }
  };

  const handleDowngrade = async () => {
    await downgradeToFree();
    setIsUpgradeModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 overflow-y-auto">
      <div className="relative my-auto flex flex-col w-full max-w-xl rounded-2xl bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 sm:p-7 space-y-5 animate-in fade-in duration-200">
        {/* Close Button */}
        <button
          onClick={() => setIsUpgradeModalOpen(false)}
          className="absolute right-4 top-4 p-1 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-xl shadow-md shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                SmartBill Plaza &amp; Shopkeeper Pro
              </h2>
              <span className="text-[10px] font-extrabold bg-gradient-to-r from-amber-500 to-yellow-500 text-white px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                Commercial
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Designed for Plaza Owners, Hostels, Commercial Markets &amp; Landlords with Multiple Meters.
            </p>
          </div>
        </div>

        {successMsg ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-sm font-semibold flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        ) : isAlreadyBusiness ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>You are on Plaza &amp; Shopkeeper Pro Plan</span>
              </div>
              <p>
                <strong>Business Name:</strong> {user?.businessName || 'Commercial Plaza'}
              </p>
              <p>
                <strong>Status:</strong> Active (100% Ad-Free, Multi-Meter Enabled, WhatsApp Slips Active)
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setIsUpgradeModalOpen(false);
                  setCurrentView('business');
                }}
                className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-lg transition shadow-sm cursor-pointer"
              >
                Open Plaza Hub
              </button>
              <button
                onClick={handleDowngrade}
                className="py-2.5 px-4 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                Downgrade to Free
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Features Comparison Pill */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40 space-y-2">
                <span className="font-bold text-zinc-500 uppercase text-[10px]">Free Tier</span>
                <p className="text-zinc-800 dark:text-zinc-200 font-semibold">For Personal Home Bills</p>
                <ul className="space-y-1.5 text-zinc-500 text-[11px]">
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500" /> 1-5 bills per month
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500" /> AI Urdu/English Voice
                  </li>
                  <li className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                    &bull; Contains Sponsored Ads
                  </li>
                </ul>
              </div>

              <div className="p-3.5 rounded-xl border-2 border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 space-y-2 relative overflow-hidden shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-600 dark:text-blue-400 uppercase text-[10px]">
                    Plaza Pro Tier
                  </span>
                  <span className="text-sm font-black font-mono text-blue-700 dark:text-blue-300">
                    Rs. 999 <span className="text-[10px] font-normal text-zinc-500">/mo</span>
                  </span>
                </div>
                <p className="text-zinc-900 dark:text-white font-semibold">For Plazas, Markets &amp; Hostels</p>
                <ul className="space-y-1.5 text-zinc-700 dark:text-zinc-300 text-[11px]">
                  <li className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                    <Check className="w-3.5 h-3.5 text-emerald-500" /> 100% Zero Ads (Clean)
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500" /> Multi-Meter &amp; 50+ Tenants
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500" /> 1-Tap WhatsApp Bill Slips
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500" /> Excel Plaza Collection Report
                  </li>
                </ul>
              </div>
            </div>

            {/* Business Name Field */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Your Plaza / Market / Business Name
              </label>
              <input
                type="text"
                placeholder="e.g. Al-Madina Shopping Plaza or Gulberg Heights"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Quick 7-Day Instant Trial Action */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between gap-3 shadow-sm">
              <div className="space-y-0.5">
                <span className="font-bold text-xs flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Try Plaza Pro Instantly (Free 7 Days)
                </span>
                <p className="text-[11px] text-blue-100">
                  Instant activation with zero upfront cost so you can test all features right now.
                </p>
              </div>
              <button
                type="button"
                onClick={handleInstantTrial}
                disabled={isActivating}
                className="px-3.5 py-1.5 bg-white text-blue-700 hover:bg-blue-50 font-bold rounded-lg text-xs shadow-xs transition shrink-0 active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {isActivating ? 'Activating...' : 'Activate Now'}
              </button>
            </div>

            {/* Local Payment Methods */}
            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 bg-zinc-50 dark:bg-zinc-900/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  Pay Monthly (Easypaisa / JazzCash / Bank)
                </span>
                <span className="text-xs font-bold font-mono text-blue-600 dark:text-blue-400">
                  Rs. 999 / month
                </span>
              </div>

              {/* Method Tabs */}
              <div className="grid grid-cols-3 gap-2">
                {(['easypaisa', 'jazzcash', 'bank'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setSelectedMethod(method)}
                    className={`py-1.5 text-xs font-bold rounded-lg capitalize border transition cursor-pointer ${
                      selectedMethod === method
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>

              {/* Account details card */}
              <div className="p-3 bg-white dark:bg-zinc-800/80 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs space-y-1.5">
                {selectedMethod === 'easypaisa' && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Account Title:</span>
                      <strong className="text-zinc-900 dark:text-white">Azka Azeem</strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Easypaisa Number:</span>
                      <div className="flex items-center gap-1.5">
                        <strong className="font-mono text-zinc-900 dark:text-white">0300-1234567</strong>
                        <button
                          type="button"
                          onClick={() => copyToClipboard('03001234567', 'ep')}
                          className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded text-blue-600"
                        >
                          {copiedField === 'ep' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}
                {selectedMethod === 'jazzcash' && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Account Title:</span>
                      <strong className="text-zinc-900 dark:text-white">Azka Azeem</strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">JazzCash Number:</span>
                      <div className="flex items-center gap-1.5">
                        <strong className="font-mono text-zinc-900 dark:text-white">0300-7654321</strong>
                        <button
                          type="button"
                          onClick={() => copyToClipboard('03007654321', 'jc')}
                          className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded text-blue-600"
                        >
                          {copiedField === 'jc' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}
                {selectedMethod === 'bank' && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Bank Name:</span>
                      <strong className="text-zinc-900 dark:text-white">Meezan Bank / Nayapay</strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Account Title:</span>
                      <strong className="text-zinc-900 dark:text-white">SmartBill Commercial</strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">IBAN / Acc #:</span>
                      <div className="flex items-center gap-1.5">
                        <strong className="font-mono text-zinc-900 dark:text-white text-[11px]">PK12MEZN0000123456789</strong>
                        <button
                          type="button"
                          onClick={() => copyToClipboard('PK12MEZN0000123456789', 'bank')}
                          className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded text-blue-600"
                        >
                          {copiedField === 'bank' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Transaction ID Submit form */}
              <form onSubmit={handleSubmitPayment} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter Transaction ID / TID after sending Rs. 999"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={!transactionId.trim() || isActivating}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs rounded-lg transition shrink-0 cursor-pointer flex items-center gap-1 shadow-xs"
                >
                  <Send className="w-3 h-3" />
                  <span>Verify</span>
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
