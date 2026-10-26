import React, { useState } from 'react';
import {
  FileText,
  Calendar,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye,
  ZoomIn,
  ZoomOut,
  Copy,
  Printer,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Layers,
  ArrowRight,
  AlertCircle,
  HelpCircle,
  X,
} from 'lucide-react';
import { SavedBill, ExtractedBillData } from '../types';
import { useApp } from '../context/AppContext';
import { showToast } from '../utils/alerts';

interface BillInspectorProps {
  bill: SavedBill;
  onOpenChat?: () => void;
  onUploadAnother?: () => void;
}

export const BillInspector: React.FC<BillInspectorProps> = ({
  bill,
  onOpenChat,
  onUploadAnother,
}) => {
  const { createNewChat, selectChat, chatSessions } = useApp();
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'breakdown' | 'original'>('details');

  const data = bill.extractedData;

  const handleCopy = (text: string, label: string) => {
    if (text === 'Not available on bill' || text === 'Unclear') {
      showToast(`${label} is not available`, 'info');
      return;
    }
    navigator.clipboard.writeText(text);
    showToast(`Copied ${label} to clipboard!`, 'success');
  };

  const handleStartChatWithBill = () => {
    if (bill.chatId) {
      const existing = chatSessions.find((c) => c.id === bill.chatId);
      if (existing) {
        selectChat(bill.chatId);
        if (onOpenChat) onOpenChat();
        return;
      }
    }
    const newChatId = createNewChat(bill);
    selectChat(newChatId);
    if (onOpenChat) onOpenChat();
  };

  const handlePrint = () => {
    window.print();
  };

  // Helper for styling table values
  const renderValueCell = (value: string, isAmountOrDate = false) => {
    if (value === 'Not available on bill') {
      return (
        <span className="inline-flex items-center gap-1 text-slate-400 italic text-xs">
          Not available on bill
        </span>
      );
    }
    if (value === 'Unclear') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-3 w-3" /> Unclear / Blurry
        </span>
      );
    }
    return (
      <span
        className={`font-mono text-xs sm:text-sm font-semibold select-all ${
          isAmountOrDate
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-slate-900 dark:text-white'
        }`}
      >
        {value}
      </span>
    );
  };

  return (
    <div className="w-full space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-emerald-100 dark:bg-emerald-950/70 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              {data.billType} Bill
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Provider: <strong className="text-slate-700 dark:text-slate-300">{data.companyName}</strong>
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            {bill.name}
          </h2>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleStartChatWithBill}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Chat About This Bill</span>
          </button>

          <button
            onClick={() => setImageModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition"
            title="Inspect Bill Document Image"
          >
            <Eye className="h-4 w-4 text-emerald-500" />
            <span className="hidden sm:inline">View Image</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition"
            title="Print Summary"
          >
            <Printer className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Top 4 Highlights Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Amount Due */}
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-teal-50/40 dark:border-emerald-900/60 dark:from-emerald-950/40 dark:to-teal-950/20 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            <span>Total Payable</span>
            <DollarSign className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {data.totalAmount}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Status: </span>
            <span
              className={`font-bold ${
                data.paymentStatus === 'Paid'
                  ? 'text-green-600'
                  : data.paymentStatus === 'Unpaid'
                  ? 'text-amber-600'
                  : 'text-slate-500'
              }`}
            >
              {data.paymentStatus}
            </span>
          </div>
        </div>

        {/* Due Date */}
        <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <span>Payment Due Date</span>
            <Calendar className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {data.dueDate}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Issue Date: {data.issueDate}
          </div>
        </div>

        {/* Amount After Due Date */}
        <div className="rounded-2xl border border-red-200 bg-red-50/50 dark:border-red-950/60 dark:bg-red-950/20 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">
            <span>Late Payment Total</span>
            <Clock className="h-4 w-4" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-extrabold text-red-700 dark:text-red-400">
            {data.amountAfterDueDate}
          </div>
          <div className="mt-1 text-[11px] text-red-600/80 dark:text-red-400/80">
            Includes late fee penalty if paid after due date
          </div>
        </div>

        {/* Previous Balance */}
        <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <span>Previous Balance</span>
            <Layers className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {data.previousBalance}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Arrears / Prior billing balance
          </div>
        </div>
      </div>

      {/* AI Plain-Language Summary Box */}
      <div className="rounded-2xl border border-emerald-200/80 bg-white dark:border-emerald-900/40 dark:bg-slate-900/90 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              AI Plain-Language Summary &amp; Guidance
            </h3>
          </div>

          {/* Confidence Indicator */}
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                data.confidenceScore >= 80
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                  : data.confidenceScore >= 50
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
                  : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400'
              }`}
            >
              {data.confidenceScore}% Confidence • {data.clarityStatus}
            </span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
          {data.summaryExplanation}
        </p>

        {/* Key Highlights Bullets */}
        {data.keyHighlights && data.keyHighlights.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
              Key Highlights:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {data.keyHighlights.map((highlight, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  <span>{highlight}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Anti-Hallucination Warnings Callout (if any unclear fields) */}
        {data.unclearOrMissingNotes && data.unclearOrMissingNotes.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200 space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>Anti-Hallucination &amp; Data Verification Notice</span>
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-[11px] pl-1 text-amber-700 dark:text-amber-300">
              {data.unclearOrMissingNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Tabs for Section 7 Table vs Breakdown vs Original Image */}
      <div className="space-y-4">
        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab('details')}
            className={`flex items-center gap-1.5 pb-2.5 px-3 text-xs font-bold border-b-2 transition ${
              activeTab === 'details'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Extracted Bill Information Table</span>
          </button>
          <button
            onClick={() => setActiveTab('breakdown')}
            className={`flex items-center gap-1.5 pb-2.5 px-3 text-xs font-bold border-b-2 transition ${
              activeTab === 'breakdown'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Itemized Charges ({data.breakdownItems?.length || 0})</span>
          </button>
          <button
            onClick={() => setActiveTab('original')}
            className={`flex items-center gap-1.5 pb-2.5 px-3 text-xs font-bold border-b-2 transition ${
              activeTab === 'original'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Original Document</span>
          </button>
        </div>

        {/* Tab 1: Clean, Well-Spaced Bill Information Table (Section 7) */}
        {activeTab === 'details' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/50">
                    <th className="py-3 px-4 font-bold text-slate-600 dark:text-slate-300 w-1/3">
                      Field Name
                    </th>
                    <th className="py-3 px-4 font-bold text-slate-600 dark:text-slate-300">
                      Information on Bill
                    </th>
                    <th className="py-3 px-4 font-bold text-slate-600 dark:text-slate-300 w-16 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Bill Type
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.billType)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.billType, 'Bill Type')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Company Name
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.companyName)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.companyName, 'Company Name')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Consumer Name
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.consumerName)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.consumerName, 'Consumer Name')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Reference Number / Account ID
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.referenceNumber)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.referenceNumber, 'Reference Number')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Billing Period
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.billingPeriod)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.billingPeriod, 'Billing Period')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Issue Date
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.issueDate, true)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.issueDate, 'Issue Date')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30">
                    <td className="py-3 px-4 font-bold text-emerald-800 dark:text-emerald-300">
                      Due Date (Important)
                    </td>
                    <td className="py-3 px-4 font-bold">{renderValueCell(data.dueDate, true)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.dueDate, 'Due Date')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Current Period Charges
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.currentCharges, true)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.currentCharges, 'Current Charges')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Previous Balance / Arrears
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.previousBalance, true)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.previousBalance, 'Previous Balance')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Adjustments &amp; Taxes
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.adjustments)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.adjustments, 'Adjustments')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="bg-emerald-100/40 dark:bg-emerald-950/40 hover:bg-emerald-100/60 font-bold">
                    <td className="py-3.5 px-4 font-extrabold text-emerald-900 dark:text-emerald-200 text-sm">
                      Total Payable Amount
                    </td>
                    <td className="py-3.5 px-4 text-emerald-800 dark:text-emerald-300 font-extrabold text-base">
                      {renderValueCell(data.totalAmount, true)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.totalAmount, 'Total Amount')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Amount After Due Date
                    </td>
                    <td className="py-3 px-4">{renderValueCell(data.amountAfterDueDate, true)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleCopy(data.amountAfterDueDate, 'Amount After Due Date')}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                      Payment Status
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          data.paymentStatus === 'Paid'
                            ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400'
                            : data.paymentStatus === 'Unpaid'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {data.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Itemized Charges Breakdown */}
        {activeTab === 'breakdown' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            {data.breakdownItems && data.breakdownItems.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/50">
                      <th className="py-3 px-4 font-bold text-slate-600 dark:text-slate-300">
                        Item Description
                      </th>
                      <th className="py-3 px-4 font-bold text-slate-600 dark:text-slate-300">
                        Tariff / Note
                      </th>
                      <th className="py-3 px-4 font-bold text-slate-600 dark:text-slate-300 text-right">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                    {data.breakdownItems.map((item, index) => (
                      <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                          {item.item}
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-xs">
                          {item.note || '—'}
                        </td>
                        <td className="py-3 px-4 font-bold text-right text-emerald-600 dark:text-emerald-400 font-mono">
                          {item.amount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-400">
                No individual itemized breakdown lines were printed on this bill.
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Original Document View */}
        {activeTab === 'original' && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-4 flex flex-col items-center justify-center">
            <div className="max-w-2xl w-full rounded-xl overflow-hidden shadow-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <img
                src={bill.imageUrl}
                alt={bill.name}
                className="w-full h-auto object-contain max-h-[600px]"
              />
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Document captured on {new Date(bill.uploadedAt).toLocaleDateString()}
            </p>
          </div>
        )}
      </div>

      {/* Image Zoom Modal */}
      {imageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4">
          <div className="relative flex flex-col max-w-4xl w-full max-h-[90vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between p-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Document Viewer: {bill.name}
                </span>
                <div className="flex items-center gap-1 ml-4 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
                  <button
                    onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
                    className="p-1 hover:text-emerald-600 rounded"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="text-[11px] font-mono px-1 font-semibold">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
                    className="p-1 hover:text-emerald-600 rounded"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <button
                onClick={() => setImageModalOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Image viewport */}
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-100 dark:bg-slate-950">
              <img
                src={bill.imageUrl}
                alt={bill.name}
                style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top center' }}
                className="max-w-full transition-transform duration-200"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
