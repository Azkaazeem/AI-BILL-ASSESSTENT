import React, { useState } from 'react';
import {
  X,
  FileText,
  Copy,
  Printer,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
} from 'lucide-react';
import { SavedBill } from '../types';
import { showToast } from '../utils/alerts';

interface BillInspectorModalProps {
  bill: SavedBill | null;
  isOpen: boolean;
  onClose: () => void;
}

export const BillInspectorModal: React.FC<BillInspectorModalProps> = ({
  bill,
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'breakdown' | 'original'>('details');
  const [zoomLevel, setZoomLevel] = useState(1);

  if (!isOpen || !bill) return null;

  const data = bill.extractedData;

  const handleCopy = (text: string, label: string) => {
    if (text === 'Not available on bill' || text === 'Unclear') {
      showToast(`${label} is not available`, 'info');
      return;
    }
    navigator.clipboard.writeText(text);
    showToast(`Copied ${label} to clipboard`, 'success');
  };

  const renderValueCell = (value: string, isImportant = false) => {
    if (value === 'Not available on bill') {
      return <span className="text-zinc-400 dark:text-zinc-500 italic text-xs">Not available on bill</span>;
    }
    if (value === 'Unclear') {
      return (
        <span className="inline-flex items-center gap-1 border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-xs font-semibold rounded-[2px] text-zinc-900 dark:text-zinc-100">
          <AlertTriangle className="h-3 w-3 text-amber-500" /> Unclear
        </span>
      );
    }
    return (
      <span
        className={`font-mono text-xs sm:text-sm select-all ${
          isImportant ? 'font-bold text-zinc-900 dark:text-white' : 'text-zinc-800 dark:text-zinc-200'
        }`}
      >
        {value}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4">
      <div className="relative flex flex-col w-full max-w-4xl max-h-[92dvh] rounded-[4px] bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-3 border-b border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b]">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white truncate">
                  {bill.name}
                </h3>
                <span className="border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-mono rounded-[2px] uppercase shrink-0 text-zinc-800 dark:text-zinc-200">
                  {data.billType}
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {data.companyName} • {data.confidenceScore}% Confidence ({data.clarityStatus})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-2">
            <button
              onClick={() => window.print()}
              className="p-1.5 rounded-[3px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium hidden sm:flex items-center gap-1 cursor-pointer text-zinc-800 dark:text-zinc-200"
              title="Print"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-[3px] text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Controls: Horizontal scroll on mobile */}
        <div className="flex overflow-x-auto no-scrollbar border-b border-zinc-200 dark:border-zinc-800 px-3 sm:px-5 pt-2 bg-white dark:bg-[#121214] gap-1 sm:gap-2 whitespace-nowrap">
          <button
            onClick={() => setActiveTab('details')}
            className={`pb-2 px-2.5 sm:px-3 text-xs font-semibold border-b-2 transition cursor-pointer shrink-0 ${
              activeTab === 'details'
                ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            Table (13 Fields)
          </button>
          <button
            onClick={() => setActiveTab('breakdown')}
            className={`pb-2 px-2.5 sm:px-3 text-xs font-semibold border-b-2 transition cursor-pointer shrink-0 ${
              activeTab === 'breakdown'
                ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            Itemized Charges ({data.breakdownItems?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('original')}
            className={`pb-2 px-2.5 sm:px-3 text-xs font-semibold border-b-2 transition cursor-pointer shrink-0 ${
              activeTab === 'original'
                ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            Original Document &amp; Zoom
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3 sm:space-y-4">
          {/* Top 4 Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b] p-2.5 sm:p-3">
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Total Amount</span>
              <p className="text-base sm:text-lg font-bold font-mono text-zinc-900 dark:text-white mt-0.5">
                {data.totalAmount}
              </p>
            </div>
            <div className="rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b] p-2.5 sm:p-3">
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Due Date</span>
              <p className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white mt-0.5">
                {data.dueDate}
              </p>
            </div>
            <div className="rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b] p-2.5 sm:p-3">
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">After Due</span>
              <p className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white mt-0.5">
                {data.amountAfterDueDate}
              </p>
            </div>
            <div className="rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b] p-2.5 sm:p-3">
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Status</span>
              <p className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white mt-0.5">
                {data.paymentStatus}
              </p>
            </div>
          </div>

          {/* Tab 1: Detailed Table */}
          {activeTab === 'details' && (
            <div className="overflow-hidden rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[340px]">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b]">
                      <th className="py-2 px-3 font-semibold text-zinc-700 dark:text-zinc-300 w-1/3">
                        Bill Field
                      </th>
                      <th className="py-2 px-3 font-semibold text-zinc-700 dark:text-zinc-300">
                        Information on Document
                      </th>
                      <th className="py-2 px-3 font-semibold text-zinc-700 dark:text-zinc-300 w-12 text-right">
                        Copy
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {[
                      { label: 'Bill Type', val: data.billType },
                      { label: 'Company Name', val: data.companyName },
                      { label: 'Consumer Name', val: data.consumerName },
                      { label: 'Reference Number', val: data.referenceNumber },
                      { label: 'Billing Period', val: data.billingPeriod },
                      { label: 'Issue Date', val: data.issueDate },
                      { label: 'Due Date', val: data.dueDate, bold: true },
                      { label: 'Current Charges', val: data.currentCharges },
                      { label: 'Previous Balance', val: data.previousBalance },
                      { label: 'Adjustments / Taxes', val: data.adjustments },
                      { label: 'Total Amount', val: data.totalAmount, bold: true },
                      { label: 'Amount After Due Date', val: data.amountAfterDueDate },
                      { label: 'Payment Status', val: data.paymentStatus },
                    ].map((row, idx) => (
                      <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                        <td className="py-2 px-3 font-medium text-zinc-600 dark:text-zinc-400">
                          {row.label}
                        </td>
                        <td className="py-2 px-3">{renderValueCell(row.val, row.bold)}</td>
                        <td className="py-2 px-3 text-right">
                          <button
                            onClick={() => handleCopy(row.val, row.label)}
                            className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                            title="Copy"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 2: Itemized Charges */}
          {activeTab === 'breakdown' && (
            <div className="overflow-hidden rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214]">
              {data.breakdownItems && data.breakdownItems.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm min-w-[340px]">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b]">
                        <th className="py-2 px-3 font-semibold text-zinc-700 dark:text-zinc-300">
                          Description
                        </th>
                        <th className="py-2 px-3 font-semibold text-zinc-700 dark:text-zinc-300">
                          Usage / Tariff Note
                        </th>
                        <th className="py-2 px-3 font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                      {data.breakdownItems.map((item, index) => (
                        <tr key={index} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                          <td className="py-2 px-3 font-medium text-zinc-800 dark:text-zinc-200">
                            {item.item}
                          </td>
                          <td className="py-2 px-3 text-zinc-500 dark:text-zinc-400 text-xs">
                            {item.note || '—'}
                          </td>
                          <td className="py-2 px-3 font-bold text-right font-mono text-zinc-900 dark:text-zinc-100">
                            {item.amount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  No individual line items were itemized on this bill.
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Original Document & Zoom */}
          {activeTab === 'original' && (
            <div className="flex flex-col items-center justify-center p-3 sm:p-4 rounded-[4px] bg-[#f4f4f5] dark:bg-[#18181b] border border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center gap-2 bg-white dark:bg-[#121214] border border-zinc-300 dark:border-zinc-700 rounded-[3px] px-2.5 py-1 text-xs text-zinc-800 dark:text-zinc-200">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
                  className="p-1 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono font-semibold px-2">{Math.round(zoomLevel * 100)}%</span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
                  className="p-1 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="max-w-2xl w-full overflow-auto max-h-[300px] sm:max-h-[460px] rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] shadow-xs">
                <img
                  src={bill.imageUrl}
                  alt={bill.name}
                  style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top center' }}
                  className="w-full transition-transform duration-150"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
