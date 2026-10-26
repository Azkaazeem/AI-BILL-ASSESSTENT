import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { ChatInterface } from './components/ChatInterface';
import { BillsGridView } from './components/BillsGridView';
import { BillInspectorModal } from './components/BillInspectorModal';
import { BillUploaderModal } from './components/BillUploaderModal';
import { AuthModal } from './components/AuthModal';
import { SettingsPage } from './components/SettingsPage';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlazaBusinessHub } from './components/PlazaBusinessHub';
import { UpgradeBusinessModal } from './components/UpgradeBusinessModal';
import { AdBanner } from './components/AdBanner';

const MainLayout: React.FC = () => {
  const {
    isDarkMode,
    activeBill,
    isInspectorOpen,
    setIsInspectorOpen,
    isUploaderModalOpen,
    setIsUploaderModalOpen,
    currentView,
    authModalOpen,
  } = useApp();

  return (
    <div className={`flex h-[100dvh] w-full flex-col ${isDarkMode ? 'dark bg-[#09090b] text-zinc-100' : 'bg-white text-zinc-900'} overflow-hidden font-sans`}>
      {/* PWA In-App Install Banner */}
      <PWAInstallBanner />

      {/* Top Header */}
      <Header />

      {/* Main Content Area: Sidebar + Chat Stream / Bills Grid / Settings Page / Plaza Hub */}
      <div className="flex flex-1 overflow-hidden">
        {/* Collapsible ChatGPT-style Sidebar */}
        <Sidebar />

        {/* Center Canvas */}
        <main className="flex flex-1 flex-col overflow-hidden relative">
          {currentView === 'bills' ? (
            <BillsGridView />
          ) : currentView === 'settings' ? (
            <SettingsPage />
          ) : currentView === 'business' ? (
            <PlazaBusinessHub />
          ) : (
            <ChatInterface />
          )}

          {/* Sponsored Ad Banner for free users (automatically suppressed for Plaza Pro users) */}
          <AdBanner position="bottom" />
        </main>
      </div>

      {/* Slide-over / Modal Bill Inspector */}
      <BillInspectorModal
        bill={activeBill}
        isOpen={isInspectorOpen}
        onClose={() => setIsInspectorOpen(false)}
      />

      {/* Bill Uploader & Sample Chooser Modal */}
      <BillUploaderModal
        isOpen={isUploaderModalOpen}
        onClose={() => setIsUploaderModalOpen(false)}
      />

      {/* Plaza & Shopkeeper Upgrade Modal */}
      <UpgradeBusinessModal />

      {/* Auth Modal (Log in / Sign up) */}
      {authModalOpen && <AuthModal />}

      {/* Connectivity Status Indicator */}
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
