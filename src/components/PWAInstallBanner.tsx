import React, { useState } from 'react';
import { Smartphone, Download, Share, PlusSquare, X, Sparkles } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // If already running inside installed standalone app, hide completely
  if (isInstalled || dismissed) {
    return null;
  }

  // If install prompt is ready (Android/Chrome/Edge) or iOS Safari
  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSModal(true);
    } else {
      await install();
    }
  };

  return (
    <>
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white px-4 py-2.5 shadow-md flex items-center justify-between gap-3 text-xs sm:text-sm z-30 transition-all">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 bg-white/20 backdrop-blur-xs rounded-lg flex-shrink-0 shadow-inner">
            <Smartphone className="w-4 h-4 text-white" />
          </div>
          <div className="truncate">
            <span className="font-bold flex items-center gap-1.5 inline-flex">
              <span>SmartBill App</span>
              <span className="text-[10px] bg-amber-400 text-zinc-900 font-extrabold px-1.5 py-0.2 rounded-full uppercase tracking-wider">
                Free
              </span>
            </span>
            <span className="text-blue-100 ml-2 hidden sm:inline">Install on your phone for instant 1-tap bill scanning & chat</span>
            <span className="text-blue-100 ml-2 sm:hidden">Install 100% Free on phone</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={handleInstallClick}
            className="flex items-center gap-1.5 bg-white text-blue-700 hover:bg-blue-50 font-bold px-3 py-1.5 rounded-lg text-xs shadow-sm active:scale-95 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="p-1 text-white/80 hover:text-white hover:bg-white/10 rounded-md transition cursor-pointer"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* iOS Safari Instruction Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl text-white shadow-sm">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base">Install on iPhone / iPad</h3>
              </div>
              <button
                onClick={() => setShowIOSModal(false)}
                className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs text-zinc-600 dark:text-zinc-300">
              <div className="flex items-start gap-3 p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900/50">
                <div className="p-1.5 bg-blue-600 text-white rounded-lg font-bold text-xs">1</div>
                <div>
                  Tap the <strong className="text-zinc-900 dark:text-white inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline text-blue-600" /></strong> button in your Safari toolbar at the bottom.
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/50">
                <div className="p-1.5 bg-indigo-600 text-white rounded-lg font-bold text-xs">2</div>
                <div>
                  Scroll down and tap <strong className="text-zinc-900 dark:text-white inline-flex items-center gap-1">Add to Home Screen <PlusSquare className="w-3.5 h-3.5 inline text-indigo-600" /></strong>.
                </div>
              </div>

              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>App installs with official SmartBill icon and opens like a full native app!</span>
              </div>
            </div>

            <button
              onClick={() => setShowIOSModal(false)}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 py-2.5 text-xs font-bold text-white transition shadow-sm cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
