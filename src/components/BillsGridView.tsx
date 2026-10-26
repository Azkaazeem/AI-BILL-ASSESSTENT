import React from 'react';
import { UploadCloud, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const BillsGridView: React.FC = () => {
  const {
    savedBills,
    selectBill,
    setIsInspectorOpen,
    setIsUploaderModalOpen,
  } = useApp();

  return (
    <div className="flex flex-1 flex-col h-full overflow-hidden bg-white dark:bg-[#09090b]">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-zinc-200 dark:border-zinc-800">
        <h1 className="text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          My bills
        </h1>
        <button
          onClick={() => setIsUploaderModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-900 text-xs font-semibold transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Upload bill</span>
        </button>
      </div>

      {/* Grid Content Area: Strictly ONLY bill images, no text attached to images */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {savedBills.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-[4px] p-6 text-center">
            <button
              onClick={() => setIsUploaderModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-[3px] bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-900 text-xs font-semibold transition cursor-pointer"
            >
              <UploadCloud className="h-4 w-4" />
              <span>Upload bill</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
            {savedBills.map((bill) => (
              <div
                key={bill.id}
                onClick={() => {
                  selectBill(bill);
                  setIsInspectorOpen(true);
                }}
                className="group relative aspect-3/4 rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 overflow-hidden cursor-pointer hover:border-zinc-500 dark:hover:border-zinc-500 hover:shadow-md transition"
              >
                <img
                  src={bill.imageUrl}
                  alt=""
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
