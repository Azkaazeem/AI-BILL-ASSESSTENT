import React from 'react';
import {
  PanelLeft,
  SquarePen,
  Moon,
  Sun,
  User as UserIcon,
  FileText,
  Settings,
  LogIn,
  Building2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SupportedLanguage, WritingStyle } from '../types';

export const Header: React.FC = () => {
  const {
    user,
    language,
    writingStyle,
    isDarkMode,
    isSidebarOpen,
    activeBill,
    setLanguage,
    setWritingStyle,
    toggleDarkMode,
    setIsSidebarOpen,
    setIsInspectorOpen,
    createNewChat,
    setAuthModalOpen,
    setSettingsModalOpen,
    currentView,
    setCurrentView,
  } = useApp();

  const showWritingStyleDropdown =
    language === 'ur' || language === 'ar' || language === 'hi';

  return (
    <header className="sticky top-0 z-30 flex h-12 w-full shrink-0 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b] px-2 sm:px-4 transition-colors">
      {/* Left: Sidebar Toggle, New Chat & Brand Title */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 min-w-0">
        <button
          type="button"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-transparent hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800 transition cursor-pointer"
          title={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          aria-label="Toggle sidebar"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {user && (
          <button
            type="button"
            onClick={() => createNewChat()}
            className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-transparent hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800 transition lg:hidden cursor-pointer"
            title="New chat"
            aria-label="New chat"
          >
            <SquarePen className="h-4 w-4" />
          </button>
        )}

        <div className="flex items-center gap-1.5 ml-0.5 sm:ml-1 min-w-0">
          <span className="font-bold text-xs sm:text-sm tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
            AI Bill Reader
          </span>
        </div>
      </div>

      {/* Center: Active Bill Indicator (Desktop only, logged-in only) */}
      {user && activeBill && (
        <button
          onClick={() => setIsInspectorOpen(true)}
          className="hidden md:flex items-center gap-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 transition rounded-[3px] cursor-pointer"
          title="Inspect full bill table"
        >
          <FileText className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-400" />
          <span className="truncate max-w-[140px]">{activeBill.name}</span>
          <span className="font-mono font-bold text-zinc-900 dark:text-white">
            {activeBill.totalAmount}
          </span>
          <span className="text-[10px] text-zinc-400 dark:text-zinc-400 underline">Table</span>
        </button>
      )}

      {/* Right Controls: Highly responsive for mobile and desktop */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Plaza & Shopkeepers Commercial Hub */}
        <button
          type="button"
          onClick={() => setCurrentView(currentView === 'business' ? 'chat' : 'business')}
          className={`flex items-center gap-1.5 h-8 px-2 sm:px-2.5 rounded-[3px] border text-xs font-semibold transition cursor-pointer ${
            currentView === 'business'
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : user?.plan === 'business'
                ? 'border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
          }`}
          title="Plaza, Shops & Multi-Meter Billing Hub"
        >
          <Building2 className={`h-3.5 w-3.5 ${currentView === 'business' ? 'text-white' : 'text-blue-600 dark:text-blue-400'}`} />
          <span className="hidden md:inline">Plaza Hub</span>
          {user?.plan === 'business' ? (
            <span className="text-[9px] bg-blue-500 text-white font-extrabold px-1.5 py-0.2 rounded-full uppercase tracking-wider">
              Pro
            </span>
          ) : (
            <span className="text-[9px] bg-gradient-to-r from-amber-500 to-yellow-500 text-white font-extrabold px-1.5 py-0.2 rounded-full uppercase tracking-wider shadow-xs">
              Paid
            </span>
          )}
        </button>

        {/* Language Selector */}
        <div className="flex items-center border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-1.5 sm:px-2 py-1 rounded-[3px]">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
            className="bg-transparent text-xs font-medium text-zinc-800 dark:text-zinc-200 outline-none cursor-pointer pr-0.5 max-w-[70px] sm:max-w-none"
            aria-label="Language"
          >
            <option value="none">Auto</option>
            <option value="en">English</option>
            <option value="ur">Urdu (اردو)</option>
            <option value="ar">Arabic (العربية)</option>
            <option value="hi">Hindi (हिन्दी)</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
            <option value="tr">Turkish</option>
            <option value="zh">Chinese</option>
          </select>

          {showWritingStyleDropdown && (
            <select
              value={writingStyle}
              onChange={(e) => setWritingStyle(e.target.value as WritingStyle)}
              className="border-l border-zinc-200 dark:border-zinc-800 pl-1 ml-0.5 bg-transparent text-xs font-medium text-zinc-800 dark:text-zinc-200 outline-none cursor-pointer max-w-[65px] sm:max-w-none"
              aria-label="Writing Style"
            >
              <option value="none">Auto</option>
              <option value="roman">Roman</option>
              <option value="native">Native</option>
            </select>
          )}
        </div>

        {/* Mood Changer (Dark / Light Mode Toggle) - removed from mobile navbar, moved to sidebar */}
        <button
          type="button"
          onClick={toggleDarkMode}
          className="hidden lg:flex h-8 w-8 items-center justify-center rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition cursor-pointer"
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle dark mode"
        >
          {isDarkMode ? <Sun className="h-4 w-4 text-zinc-100" /> : <Moon className="h-4 w-4 text-zinc-800" />}
        </button>

        {/* User Account / Login & Signup controls */}
        {user ? (
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentView('settings')}
              className={`flex items-center gap-1.5 h-8 px-2 sm:px-2.5 rounded-[3px] border text-xs font-medium transition cursor-pointer ${
                currentView === 'settings'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-xs'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
              }`}
              title="User profile & settings"
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="h-4 w-4 rounded-full object-cover shrink-0" />
              ) : (
                <UserIcon className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline max-w-[85px] truncate">{user.name}</span>
            </button>
            <button
              onClick={() => setCurrentView('settings')}
              className={`hidden lg:flex h-8 w-8 items-center justify-center rounded-[3px] border transition cursor-pointer ${
                currentView === 'settings'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-xs'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
              }`}
              title="Settings"
              aria-label="Settings"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          /* Login/signup options completely removed on mobile view as requested */
          <div className="hidden lg:flex items-center gap-1 sm:gap-1.5">
            <button
              onClick={() => setAuthModalOpen(true, 'signin')}
              className="flex items-center gap-1 h-8 px-2 sm:px-2.5 rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition cursor-pointer"
              title="Log in"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="text-xs">Log in</span>
            </button>
            <button
              onClick={() => setAuthModalOpen(true, 'signup')}
              className="inline-flex items-center h-8 px-2.5 rounded-[3px] bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-900 text-xs font-medium transition cursor-pointer"
              title="Sign up"
            >
              Sign up
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
