import React, { useState, useEffect } from 'react';
import {
  X,
  Languages,
  Moon,
  Sun,
  ShieldCheck,
  Trash2,
  Settings,
  Database,
  Cloud,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SupportedLanguage, WritingStyle } from '../types';
import { showToast } from '../utils/alerts';

export const SettingsModal: React.FC = () => {
  const {
    settingsModalOpen,
    setSettingsModalOpen,
    language,
    writingStyle,
    isDarkMode,
    setLanguage,
    setWritingStyle,
    toggleDarkMode,
  } = useApp();

  const [integrations, setIntegrations] = useState<any>(null);

  useEffect(() => {
    if (settingsModalOpen) {
      fetch('/api/status/integrations')
        .then((res) => res.json())
        .then((data) => setIntegrations(data))
        .catch(() => setIntegrations(null));
    }
  }, [settingsModalOpen]);

  if (!settingsModalOpen) return null;

  const handleClearLocalStorage = () => {
    localStorage.removeItem('ai_bill_saved_bills');
    localStorage.removeItem('ai_bill_chats');
    showToast('Local bill cache cleared. Refreshing view...', 'info');
    setTimeout(() => {
      window.location.reload();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2.5 sm:p-4 overflow-y-auto">
      <div className="relative my-auto flex flex-col w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-[4px] bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-4 sm:p-6 space-y-4 sm:space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[3px] bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
              <Settings className="h-3.5 w-3.5" />
            </div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Preferences &amp; Settings
            </h2>
          </div>
          <button
            onClick={() => setSettingsModalOpen(false)}
            className="p-1 rounded-[3px] text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section 1: Mood Changer (Dark Mode / Light Mode) */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
            {isDarkMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span>Mood &amp; Appearance</span>
          </h3>

          <div className="flex items-center justify-between p-3 rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b]">
            <div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {isDarkMode ? 'Dark Mode (Active)' : 'Light Mode (Active)'}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Pure black and white minimalist theme
              </p>
            </div>
            <button
              onClick={toggleDarkMode}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#121214] text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              title="Toggle theme mode"
            >
              {isDarkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{isDarkMode ? 'Switch to Light' : 'Switch to Dark'}</span>
            </button>
          </div>
        </div>

        {/* Section 2: Language & Writing Style */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
            <Languages className="h-3.5 w-3.5" />
            <span>Language &amp; Script Configuration</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Primary Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] p-2 text-xs text-zinc-900 dark:text-zinc-100 focus:border-zinc-500 focus:outline-none"
              >
                <option value="none">Auto-Detect Language</option>
                <option value="en">English (US / UK)</option>
                <option value="ur">Urdu (اردو)</option>
                <option value="ar">Arabic (العربية)</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="es">Spanish (Español)</option>
                <option value="fr">French (Français)</option>
                <option value="de">German (Deutsch)</option>
                <option value="tr">Turkish (Türkçe)</option>
                <option value="zh">Chinese (中文)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Writing Style
              </label>
              <select
                value={writingStyle}
                onChange={(e) => setWritingStyle(e.target.value as WritingStyle)}
                disabled={
                  language === 'en' ||
                  language === 'es' ||
                  language === 'fr' ||
                  language === 'de' ||
                  language === 'tr' ||
                  language === 'zh'
                }
                className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] p-2 text-xs text-zinc-900 dark:text-zinc-100 disabled:opacity-50 focus:border-zinc-500 focus:outline-none"
              >
                <option value="none">Auto Style</option>
                <option value="roman">Roman (Transliteration)</option>
                <option value="native">Native Script</option>
                <option value="standard">Standard</option>
              </select>
            </div>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Note: You can ask the AI directly (e.g., &quot;Reply in Roman Urdu&quot;) and settings adapt automatically.
          </p>
        </div>

        {/* Section 3: Connected Services (Storage & Media) */}
        {integrations && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5" />
              <span>Storage &amp; Media Services</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {/* Local Storage Status */}
              <div className="p-2.5 rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Database className="h-3 w-3 text-emerald-500" />
                    Local Storage
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> Ready
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                  Persistent private storage (No cloud DB)
                </p>
              </div>

              {/* Media Status */}
              <div className="p-2.5 rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Cloud className="h-3 w-3 text-sky-500" />
                    Media Engine
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> Ready
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                  Inline Document Processing
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Section 4: Anti-Hallucination & Document Accuracy */}
        <div className="rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-[#f4f4f5] dark:bg-[#18181b] p-3 space-y-1 text-xs text-zinc-800 dark:text-zinc-200">
          <div className="flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100">
            <ShieldCheck className="h-4 w-4" />
            <span>Anti-Hallucination Guarantee</span>
          </div>
          <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            Missing dates, rates, or smudged numbers are strictly marked as &quot;Not available on bill&quot; or &quot;Unclear&quot;. Mathematical calculations are separated from original document text.
          </p>
        </div>

        {/* Section 4: Data Management */}
        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Clear Cached Bills &amp; Chats
            </p>
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400">Reset local session cache</p>
          </div>
          <button
            onClick={handleClearLocalStorage}
            className="flex items-center gap-1.5 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Cache</span>
          </button>
        </div>
      </div>
    </div>
  );
};
