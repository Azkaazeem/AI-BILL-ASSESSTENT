import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  User,
  Mail,
  Lock,
  Phone,
  Camera,
  Languages,
  Moon,
  Sun,
  ShieldCheck,
  Database,
  Cloud,
  CheckCircle2,
  Clock,
  Trash2,
  AlertCircle,
  Volume2,
  VolumeX,
  KeyRound,
  Sparkles,
  HelpCircle,
  FileText,
  Eye,
  EyeOff,
  RefreshCw,
  Edit3,
  X,
  Check,
  Download,
  Smartphone,
  Laptop,
  Building2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SupportedLanguage, WritingStyle, UserProfile } from '../types';
import { showToast } from '../utils/alerts';

const AVATAR_PRESETS = [
  'https://api.dicebear.com/7.x/bottts/svg?seed=Felix',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Bella',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Luna',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Leo',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Max',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Oliver',
];

export const SettingsPage: React.FC = () => {
  const {
    user,
    language,
    writingStyle,
    isDarkMode,
    setLanguage,
    setWritingStyle,
    toggleDarkMode,
    setCurrentView,
    setAuthModalOpen,
    setIsUpgradeModalOpen,
    updateUserProfile,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'account' | 'language' | 'theme' | 'storage' | 'guide'>('account');

  // Verification modal state
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [enteredCode, setEnteredCode] = useState<string>('');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  // Edit profile form state
  const [isEditFormOpen, setIsEditFormOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Voice sample player
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [audioInstance, setAudioInstance] = useState<HTMLAudioElement | null>(null);

  // Live Integrations Status (MongoDB, Cloudinary, Gemini)
  const [integrations, setIntegrations] = useState<any>(null);

  useEffect(() => {
    fetch('/api/status/integrations')
      .then((res) => res.json())
      .then((data) => setIntegrations(data))
      .catch(() => setIntegrations(null));
  }, [activeTab]);

  // Countdown timer for resending code
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setInterval(() => {
      setResendCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCountdown]);

  // Request email verification code when user wants to edit profile
  const handleStartEditProfile = async () => {
    if (!user || !user.email) {
      showToast('Please sign in first to manage your account details.', 'info');
      setAuthModalOpen(true, 'signin');
      return;
    }

    setIsSendingCode(true);
    setVerifyError(null);
    setEnteredCode('');

    try {
      const res = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email }),
      });
      const data = await res.json();
      setIsSendingCode(false);

      if (res.ok && data.success) {
        setResendCountdown(45);
        setIsVerifyModalOpen(true);
        showToast(`Verification code sent to ${user.email}. Please check your inbox.`, 'success');
      } else {
        setVerifyError(data.error || 'Failed to send verification code. Please try again.');
        setIsVerifyModalOpen(true);
      }
    } catch {
      setIsSendingCode(false);
      setVerifyError('Network error while requesting code. Please verify your connection.');
      setIsVerifyModalOpen(true);
    }
  };

  // Verify code entered by user
  const handleVerifyCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setVerifyError(null);

    const cleanInput = enteredCode.trim();
    if (!cleanInput) {
      setVerifyError('Please enter the 6-digit verification code.');
      return;
    }

    if (cleanInput.length !== 6) {
      setVerifyError('Verification code must be exactly 6 digits.');
      return;
    }

    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email, code: cleanInput }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        // Code is correct! Unlock edit modal
        setIsVerifyModalOpen(false);
        setEditName(user?.name || '');
        setEditEmail(user?.email || '');
        setEditPhone(user?.phone || '');
        setEditPassword(user?.password || '');
        setEditAvatarUrl(user?.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user?.name || 'User')}`);
        setIsEditFormOpen(true);
        showToast('Identity confirmed! You can now update your details.', 'success');
      } else {
        setVerifyError(data.error || 'Incorrect code. Please check your email inbox and enter the 6-digit code.');
      }
    } catch {
      setVerifyError('Failed to verify code due to a network error. Please try again.');
    }
  };

  // Resend code to user email
  const handleResendCode = async () => {
    if (resendCountdown > 0) return;
    setVerifyError(null);
    setEnteredCode('');
    setIsSendingCode(true);

    try {
      const res = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email }),
      });
      const data = await res.json();
      setIsSendingCode(false);

      if (res.ok && data.success) {
        setResendCountdown(45);
        showToast(`A fresh verification code has been sent to ${user?.email}`, 'info');
      } else {
        setVerifyError(data.error || 'Failed to resend code. Please try again.');
      }
    } catch {
      setIsSendingCode(false);
      setVerifyError('Failed to resend code due to network error.');
    }
  };

  // Save updated profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      showToast('Name cannot be empty.', 'error');
      return;
    }
    if (!editEmail.trim() || !/\S+@\S+\.\S+/.test(editEmail)) {
      showToast('Please provide a valid email address.', 'error');
      return;
    }

    setIsSavingProfile(true);
    const updatedData: Partial<UserProfile> = {
      name: editName.trim(),
      email: editEmail.trim(),
      phone: editPhone.trim(),
      avatarUrl: editAvatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(editName.trim())}`,
      password: editPassword || undefined,
    };

    const res = await updateUserProfile(updatedData);
    setIsSavingProfile(false);

    if (res.success) {
      setIsEditFormOpen(false);
      showToast('Your account details have been successfully updated!', 'success');
    } else {
      showToast(res.error || 'Failed to update profile.', 'error');
    }
  };

  // Image file upload for profile pic
  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      if (!base64) return;

      // Optimistically show preview
      setEditAvatarUrl(base64);

      // Attempt to upload to Cloudinary via backend
      try {
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64, folder: 'user_avatars' }),
        });
        const uploadData = await uploadRes.json();
        if (uploadData.imageUrl) {
          setEditAvatarUrl(uploadData.imageUrl);
          showToast('Profile photo uploaded successfully!', 'success');
        }
      } catch {
        // Keep base64 data URL
        showToast('Profile photo attached locally.', 'info');
      }
    };
    reader.readAsDataURL(file);
  };

  // Play language voice sample
  const handlePlayVoiceSample = async (langCode: SupportedLanguage) => {
    if (isPlayingVoice) {
      if (audioInstance) {
        audioInstance.pause();
        setAudioInstance(null);
      }
      setIsPlayingVoice(false);
      return;
    }

    const sampleTexts: Record<string, string> = {
      ur: 'آپ کا کل بجلی کا بل بارہ ہزار پانچ سو روپے ہے۔ واجب الادا تاریخ بیس اکتوبر ہے۔',
      en: 'Your total electricity bill is 12,500 rupees. The due date is October 20th.',
      ar: 'إجمالي فاتورة الكهرباء الخاصة بك هو مائتان وخمسون درهماً.',
      hi: 'आपका कुल बिजली बिल बारह हजार पांच सौ रुपये है। देय तिथि बीस अक्टूबर है।',
      es: 'Su factura total de electricidad es de ciento veinte dólares.',
      fr: 'Le montant total de votre facture d\'électricité est de cent vingt euros.',
      de: 'Ihre gesamte Stromrechnung beträgt einhundertzwanzig Euro.',
      tr: 'Toplam elektrik faturanız beş yüz Türk lirasıdır.',
      zh: '您的总电费账单为三百元。',
    };

    const textToSpeak = sampleTexts[langCode] || sampleTexts['en'];
    setIsPlayingVoice(true);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSpeak, voice: 'Kore' }),
      });
      const data = await res.json();

      if (data.audioBase64) {
        const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
        setAudioInstance(audio);
        audio.onended = () => {
          setIsPlayingVoice(false);
          setAudioInstance(null);
        };
        audio.onerror = () => {
          setIsPlayingVoice(false);
          setAudioInstance(null);
        };
        await audio.play();
      } else {
        setIsPlayingVoice(false);
      }
    } catch {
      setIsPlayingVoice(false);
    }
  };

  const handleClearLocalStorage = () => {
    localStorage.removeItem('ai_bill_saved_bills');
    localStorage.removeItem('ai_bill_chats');
    showToast('Local bill cache cleared. Refreshing view...', 'info');
    setTimeout(() => {
      window.location.reload();
    }, 800);
  };

  const userAvatar = user?.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user?.name || 'User')}`;

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100">
      {/* Top Sticky Header */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#121214]/95 backdrop-blur-md px-4 sm:px-8 py-3.5">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentView('chat')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-semibold transition cursor-pointer shadow-xs"
            title="Return to AI Chat"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Chat</span>
            <span className="sm:hidden">Back</span>
          </button>

          <div>
            <h1 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <span>Settings &amp; Account</span>
              <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                سیٹنگز اور ذاتی اکاؤنٹ
              </span>
            </h1>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Manage your personal profile, languages, and app appearance
            </p>
          </div>
        </div>

        {/* Quick Back Button */}
        <button
          onClick={() => setCurrentView('chat')}
          className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 underline cursor-pointer"
        >
          Done
        </button>
      </div>

      {/* Main Container */}
      <div className="max-w-4xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">

        {/* Navigation Tabs for Clean Low-Literacy Access */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('account')}
            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-[4px] text-xs font-bold transition cursor-pointer border ${
              activeTab === 'account'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-xs'
                : 'bg-white dark:bg-[#121214] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <User className="h-4 w-4 shrink-0" />
            <span>1. Account</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('language')}
            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-[4px] text-xs font-bold transition cursor-pointer border ${
              activeTab === 'language'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-xs'
                : 'bg-white dark:bg-[#121214] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Languages className="h-4 w-4 shrink-0" />
            <span>2. Language</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('theme')}
            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-[4px] text-xs font-bold transition cursor-pointer border ${
              activeTab === 'theme'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-xs'
                : 'bg-white dark:bg-[#121214] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            {isDarkMode ? <Moon className="h-4 w-4 shrink-0" /> : <Sun className="h-4 w-4 shrink-0" />}
            <span>3. Appearance</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('storage')}
            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-[4px] text-xs font-bold transition cursor-pointer border ${
              activeTab === 'storage'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-xs'
                : 'bg-white dark:bg-[#121214] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Database className="h-4 w-4 shrink-0" />
            <span>4. Storage &amp; AI</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-[4px] text-xs font-bold transition cursor-pointer border ${
              activeTab === 'guide'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-xs'
                : 'bg-white dark:bg-[#121214] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>5. Easy Guide</span>
          </button>
        </div>

        {/* SECTION 1: USER ACCOUNT */}
        {(activeTab === 'account' || activeTab === undefined) && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-1">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <User className="h-5 w-5" />
                  <span>User Account &amp; Personal Profile</span>
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Manage your name, email, phone, secure password, and profile picture
                </p>
              </div>

              {user && (
                <button
                  type="button"
                  onClick={handleStartEditProfile}
                  disabled={isSendingCode}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-[4px] bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-900 text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  {isSendingCode ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      <span>Sending Code...</span>
                    </>
                  ) : (
                    <>
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit Account</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {user ? (
              <div className="rounded-[6px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] p-5 sm:p-6 shadow-xs space-y-6">
                {/* Profile Top Banner */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 pb-6 border-b border-zinc-100 dark:border-zinc-800/80">
                  <div className="relative group">
                    <img
                      src={userAvatar}
                      alt={user.name}
                      className="h-20 w-20 sm:h-24 sm:w-24 rounded-full border-2 border-zinc-300 dark:border-zinc-700 object-cover bg-zinc-100 dark:bg-zinc-800 shadow-sm"
                    />
                    <button
                      onClick={handleStartEditProfile}
                      className="absolute bottom-0 right-0 p-1.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-md hover:scale-105 transition cursor-pointer"
                      title="Change Profile Picture"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 text-center sm:text-left space-y-1">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                        {user.name}
                      </h3>
                      <span
                        className="inline-flex items-center justify-center p-0.5 rounded-full text-emerald-600 dark:text-emerald-400"
                        title="Verified"
                        aria-label="Verified"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </span>
                    </div>

                    <p className="text-xs text-zinc-600 dark:text-zinc-300 flex items-center justify-center sm:justify-start gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-zinc-400" />
                      <span>{user.email}</span>
                    </p>

                    {user.phone && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center justify-center sm:justify-start gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-zinc-400" />
                        <span>{user.phone}</span>
                      </p>
                    )}

                    <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="px-2 py-0.5 rounded-[3px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                        Account ID: {user.id}
                      </span>
                      <span className="px-2 py-0.5 rounded-[3px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                        Active since: {new Date(user.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Profile Information Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name field */}
                  <div className="p-3.5 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181b]/60 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-zinc-400" />
                      Full Name
                    </span>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                      {user.name}
                    </p>
                  </div>

                  {/* Email field */}
                  <div className="p-3.5 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181b]/60 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-zinc-400" />
                      Email Address
                    </span>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                      {user.email}
                    </p>
                  </div>

                  {/* Phone field */}
                  <div className="p-3.5 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181b]/60 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-zinc-400" />
                      Phone Number
                    </span>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                      {user.phone || 'Not provided'}
                    </p>
                  </div>

                  {/* Password field */}
                  <div className="p-3.5 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181b]/60 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-zinc-400" />
                      Password
                    </span>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-white tracking-widest">
                      ••••••••••••••••
                    </p>
                  </div>
                </div>

                {/* Security Verification Notice */}
                <div className="flex items-start gap-3 p-3.5 rounded-[4px] border border-blue-200 dark:border-blue-900 bg-blue-50/80 dark:bg-blue-950/30 text-xs text-blue-900 dark:text-blue-200">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">
                      Account Protection &amp; Email Verification Enabled
                    </p>
                    <p className="text-[11px] text-blue-800 dark:text-blue-300 leading-relaxed">
                      Whenever you click <strong>Edit Account</strong>, a one-time 6-digit confirmation code is dispatched to <strong>{user.email}</strong>. This prevents unauthorized modifications to your credentials.
                    </p>
                  </div>
                </div>

                {/* Plaza & Shopkeeper Commercial Tier Status Card */}
                <div className={`p-4 rounded-[6px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  user.plan === 'business'
                    ? 'border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40'
                }`}>
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-lg shrink-0 mt-0.5 shadow-sm">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-zinc-900 dark:text-white">
                          {user.plan === 'business' ? '👑 Plaza & Shopkeeper Pro (Active)' : 'Free Tier (Contains Ads)'}
                        </span>
                        {user.plan === 'business' ? (
                          <span className="text-[10px] bg-emerald-600 text-white font-bold px-1.5 py-0.2 rounded uppercase">
                            100% Ad-Free
                          </span>
                        ) : (
                          <span className="text-[10px] bg-gradient-to-r from-amber-500 to-yellow-500 text-white font-extrabold px-1.5 py-0.2 rounded uppercase shadow-xs">
                            Commercial: Rs. 999/mo
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {user.plan === 'business'
                          ? `Registered Business: ${user.businessName || 'Plaza Commercial'}. Multi-meter tracking & 1-tap WhatsApp slips enabled.`
                          : 'Plaza owners & shopkeepers: manage 50+ sub-meters, calculate tenant units, and enjoy a completely ad-free experience.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {user.plan === 'business' ? (
                      <button
                        onClick={() => setCurrentView('business')}
                        className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-[4px] transition cursor-pointer shadow-xs"
                      >
                        Open Plaza Hub
                      </button>
                    ) : (
                      <button
                        onClick={() => setIsUpgradeModalOpen(true)}
                        className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-[4px] transition cursor-pointer shadow-xs"
                      >
                        Upgrade to Plaza Pro
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* When not logged in */
              <div className="rounded-[6px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] p-8 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                  <User className="h-7 w-7" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                    Sign in to Manage Your Account
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    Log in to customize your profile, change email or password, save utility bills, and access your chat conversations.
                  </p>
                </div>
                <div className="pt-2 flex justify-center gap-3">
                  <button
                    onClick={() => setAuthModalOpen(true, 'signin')}
                    className="px-5 py-2.5 rounded-[4px] bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-bold shadow-sm hover:bg-zinc-800 transition cursor-pointer"
                  >
                    Log In with Account
                  </button>
                  <button
                    onClick={() => setAuthModalOpen(true, 'signup')}
                    className="px-5 py-2.5 rounded-[4px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] text-zinc-800 dark:text-zinc-200 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                  >
                    Create Free Account
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION 2: LANGUAGE & SCRIPT SELECTION */}
        {activeTab === 'language' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <Languages className="h-5 w-5" />
                <span>Preferred Language &amp; Speech (زبان اور تلفظ)</span>
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Choose your spoken and written language for bill explanations and audio responses
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { code: 'ur', label: 'اردو (Urdu)', flag: '🇵🇰', desc: 'اردو میں بل کا خلاصہ اور تفصیل' },
                { code: 'en', label: 'English (US / UK)', flag: '🇬🇧', desc: 'Clear utility bill breakdown' },
                { code: 'ar', label: 'العربية (Arabic)', flag: '🇸🇦', desc: 'شرح وتفاصيل الفاتورة' },
                { code: 'hi', label: 'हिन्दी (Hindi)', flag: '🇮🇳', desc: 'बिजली बिल की संपूर्ण जानकारी' },
                { code: 'es', label: 'Español (Spanish)', flag: '🇪🇸', desc: 'Resumen y detalles de la factura' },
                { code: 'fr', label: 'Français (French)', flag: '🇫🇷', desc: 'Explication détaillée de la facture' },
              ].map((item) => (
                <div
                  key={item.code}
                  onClick={() => setLanguage(item.code as SupportedLanguage)}
                  className={`p-4 rounded-[4px] border cursor-pointer transition flex flex-col justify-between ${
                    language === item.code
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900/5 dark:bg-zinc-100/10 shadow-xs'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] hover:border-zinc-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{item.flag}</span>
                    {language === item.code ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3.5 w-3.5" /> Selected
                      </span>
                    ) : (
                      <span className="text-[11px] text-zinc-400">Select</span>
                    )}
                  </div>
                  <div className="mt-3">
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                      {item.label}
                    </h4>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Urdu Writing Style Switcher */}
            {(language === 'ur' || language === 'hi') && (
              <div className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] space-y-2">
                <label className="text-xs font-bold text-zinc-900 dark:text-white block">
                  Urdu / Hindi Writing Style:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setWritingStyle('native')}
                    className={`p-3 rounded-[3px] border text-left cursor-pointer transition ${
                      writingStyle === 'native'
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-800'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <p className="text-xs font-bold">Native Script (اردو رسم الخط)</p>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      اردو الفاظ اصل خط نستعلیق/نسخ میں لکھے جائیں گے
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWritingStyle('roman')}
                    className={`p-3 rounded-[3px] border text-left cursor-pointer transition ${
                      writingStyle === 'roman'
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-800'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <p className="text-xs font-bold">Roman Urdu (English alphabets)</p>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      &quot;Aapka total bill 12,500 rupay hai&quot;
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* Audio Voice Test */}
            <div className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-zinc-900 dark:text-white">
                  Test Voice Audio (آواز سنیں)
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Listen to how AI reads bills aloud for users who prefer listening over reading
                </p>
              </div>
              <button
                type="button"
                onClick={() => handlePlayVoiceSample(language)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold text-zinc-900 dark:text-white transition cursor-pointer"
              >
                {isPlayingVoice ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-red-500 animate-pulse" />
                    <span>Stop Audio</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Listen Sample</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* SECTION 3: THEME & MOOD */}
        {activeTab === 'theme' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                {isDarkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                <span>Mood &amp; Visual Appearance (تھیم اور روشنی)</span>
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Switch between high-contrast light mode and soothing dark mode
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => {
                  if (isDarkMode) toggleDarkMode();
                }}
                className={`p-5 rounded-[4px] border cursor-pointer transition flex flex-col justify-between ${
                  !isDarkMode
                    ? 'border-zinc-900 bg-zinc-100 shadow-sm'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sun className="h-5 w-5 text-amber-500" />
                    <span className="font-bold text-sm text-zinc-900">Light Mode (روشنی)</span>
                  </div>
                  {!isDarkMode && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-900 text-white">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-600 mt-3">
                  Clean crisp white theme optimized for daylight and reading dense numbers on paper bills.
                </p>
              </div>

              <div
                onClick={() => {
                  if (!isDarkMode) toggleDarkMode();
                }}
                className={`p-5 rounded-[4px] border cursor-pointer transition flex flex-col justify-between ${
                  isDarkMode
                    ? 'border-zinc-100 bg-zinc-900 shadow-sm'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Moon className="h-5 w-5 text-indigo-400" />
                    <span className="font-bold text-sm text-zinc-100">Dark Mode (اندھیرا)</span>
                  </div>
                  {isDarkMode && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-900">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mt-3">
                  Deep black and zinc theme designed to protect eyes during nighttime bill checking.
                </p>
              </div>
            </div>

            {/* Anti-Hallucination Shield */}
            <div className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-xs text-zinc-900 dark:text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Zero-Hallucination OCR Guarantee</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Our system never makes up or guesses numbers. Unreadable digits are explicitly tagged as &quot;Unclear&quot; or &quot;Not available on bill&quot; to guarantee 100% financial accuracy for your utility bills.
              </p>
            </div>

            {/* Clear cache */}
            <div className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-zinc-900 dark:text-white">
                  Reset Local Cache
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Clears local session cache and refreshes application data
                </p>
              </div>
              <button
                onClick={handleClearLocalStorage}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                <span>Clear Cache</span>
              </button>
            </div>
          </div>
        )}

        {/* SECTION 4: STORAGE & INTEGRATIONS */}
        {activeTab === 'storage' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <Database className="h-5 w-5" />
                <span>Storage &amp; AI System Status</span>
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Status of your local data storage, document processor, and Gemini AI engine
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* MongoDB Atlas Database */}
              <div className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <Database className="h-4 w-4 text-emerald-500" />
                    MongoDB Database
                  </span>
                  {integrations?.database?.isMongoConnected ? (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Live Connected
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Local Ready
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {integrations?.database?.isMongoConnected
                    ? 'MongoDB Atlas Cloud Cluster is active! All your bills, chats & profiles save directly to MongoDB.'
                    : 'Local storage active. Add MONGODB_URI in your environment to save directly to MongoDB Atlas.'}
                </p>
                <p className="text-[10px] text-zinc-400">
                  {integrations?.database?.billCount ?? 0} bills &bull; {integrations?.database?.chatCount ?? 0} chats stored
                </p>
              </div>

              {/* Cloudinary Media Store */}
              <div className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <Cloud className="h-4 w-4 text-sky-500" />
                    Cloudinary Media
                  </span>
                  {integrations?.media?.status === 'connected' ? (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Live Connected
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Inline Ready
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {integrations?.media?.status === 'connected'
                    ? 'Cloudinary Media Storage is active! All bill photos and avatars upload to your Cloudinary.'
                    : 'Direct image storage active. Add CLOUDINARY credentials in environment to upload to Cloudinary.'}
                </p>
                <p className="text-[10px] text-zinc-400">
                  {integrations?.media?.status === 'connected' ? 'CDN Image Delivery Active' : 'Direct OCR Pipeline Active'}
                </p>
              </div>

              {/* AI Engine Status */}
              <div className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-purple-500" />
                    AI Intelligence Engine
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Connected
                  </span>
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {integrations?.gemini?.model ? `Engine: ${integrations.gemini.model}` : 'Ultra-Fast Multimodal Document AI'}
                </p>
                <p className="text-[10px] text-zinc-400">
                  Multimodal OCR, Audio &amp; Multilingual Instant Reader
                </p>
              </div>
            </div>

            {/* Download & Installation Center */}
            <div className="p-4 rounded-[4px] border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-xs text-blue-950 dark:text-blue-200">
                  <Download className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span>Download &amp; Export Center</span>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] bg-blue-600 text-white">
                  Available
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
                You can download the complete project source code or install AI Bill Reader directly on your mobile phone or PC as an app:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                {/* 1. Download Source Code Archive */}
                <a
                  href="/api/download/project"
                  download="ai-bill-reader-source.tar.gz"
                  className="flex items-center gap-2.5 p-3 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] hover:border-blue-400 dark:hover:border-blue-600 transition group text-left cursor-pointer"
                >
                  <div className="h-8 w-8 rounded-[3px] bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Download className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      Download Full Code (.tar.gz)
                    </div>
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      Click to download the full app codebase
                    </div>
                  </div>
                </a>

                {/* 2. PWA App Install on Mobile / Desktop */}
                <div className="flex items-center gap-2.5 p-3 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214]">
                  <div className="h-8 w-8 rounded-[3px] bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Smartphone className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-zinc-900 dark:text-white">
                      Install as Mobile/PC App
                    </div>
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      Browser Menu &rarr; &quot;Install App&quot; / &quot;Add to Home screen&quot;
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Cloud Setup Guidance Box */}
            <div className="p-4 rounded-[4px] border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/20 space-y-2">
              <div className="flex items-center gap-2 font-bold text-xs text-blue-900 dark:text-blue-200">
                <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>MongoDB &amp; Cloudinary Cloud Integration</span>
              </div>
              <p className="text-[11px] text-blue-800 dark:text-blue-300 leading-relaxed">
                App ke backend mein MongoDB Atlas aur Cloudinary ki full integration tayyar hai. Jab aap apne environment mein <strong>MONGODB_URI</strong> aur <strong>CLOUDINARY</strong> credentials provide karein ge, toh server automatically connect ho kar tamam bills, chats, profiles aur photos seedha aap ke cloud accounts par save karna shuru kar dega!
              </p>
            </div>

            {/* Anti-Hallucination Shield */}
            <div className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-xs text-zinc-900 dark:text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Zero-Hallucination OCR Guarantee</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Our system never makes up or guesses numbers. Unreadable digits are explicitly tagged as &quot;Unclear&quot; or &quot;Not available on bill&quot; to guarantee 100% financial accuracy for your utility bills.
              </p>
            </div>

            {/* Clear cache */}
            <div className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-zinc-900 dark:text-white">
                  Reset Local Cache
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Clears local session cache and re-synchronizes with cloud database
                </p>
              </div>
              <button
                onClick={handleClearLocalStorage}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                <span>Clear Cache</span>
              </button>
            </div>
          </div>
        )}

        {/* SECTION 5: EASY PICTORIAL GUIDE FOR NON-TECHNICAL USERS */}
        {activeTab === 'guide' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <HelpCircle className="h-5 w-5" />
                <span>Easy 3-Step Guide for Utility Bills (آسان رہنما)</span>
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Simple step-by-step visual guidance designed for everyone
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white font-bold text-base border border-zinc-300 dark:border-zinc-700">
                  1
                </div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                  📸 Step 1: Upload or Photo
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Take a clear photo of your electricity, gas, water, or internet bill using your phone camera, or drag and drop an image.
                </p>
                <p className="text-[11px] text-zinc-400 italic">
                  (اپنے بل کی تصویر لیں یا اپلوڈ کریں)
                </p>
              </div>

              <div className="p-5 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white font-bold text-base border border-zinc-300 dark:border-zinc-700">
                  2
                </div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                  🔍 Step 2: Instant Reading
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  The AI instantly reads the total payable amount, due date, consumer number, and surcharge after due date.
                </p>
                <p className="text-[11px] text-zinc-400 italic">
                  (کل رقم، آخری تاریخ، اور صارف نمبر خودکار طور پر ظاہر ہوں گے)
                </p>
              </div>

              <div className="p-5 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white font-bold text-base border border-zinc-300 dark:border-zinc-700">
                  3
                </div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                  🔊 Step 3: Listen Aloud
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Click the speaker button in chat or grid view to hear the bill details read aloud in Urdu or English clearly!
                </p>
                <p className="text-[11px] text-zinc-400 italic">
                  (اسپیکر پر کلک کر کے بل کی تمام تفصیلات باآواز سنیں)
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ---------------- MODAL 1: EMAIL VERIFICATION CODE (SECURITY GATE) ---------------- */}
      {isVerifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 overflow-y-auto">
          <div className="relative my-auto flex flex-col w-full max-w-sm rounded-[4px] bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 sm:p-6 space-y-4">
            {/* Close button */}
            <button
              onClick={() => setIsVerifyModalOpen(false)}
              className="absolute right-3.5 top-3.5 p-1 rounded-[3px] text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Modal Header */}
            <div className="text-center pt-1">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 mb-2">
                <Mail className="h-5 w-5" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                Check Your Email Inbox
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                We sent a 6-digit verification code to:
              </p>
              <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                <Mail className="h-3.5 w-3.5 text-zinc-500" />
                <span className="truncate max-w-[240px]">{user?.email}</span>
              </div>
            </div>

            {/* Instruction Card */}
            <div className="p-3 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181b] space-y-1.5 text-left">
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-blue-500" />
                <span>Next steps:</span>
              </p>
              <ol className="text-xs text-zinc-600 dark:text-zinc-400 space-y-1 list-decimal list-inside pl-0.5">
                <li>Go to your email inbox (e.g. Gmail / Outlook).</li>
                <li>Find the email with subject &quot;Your Verification Code&quot;.</li>
                <li>Type the 6-digit code below to unlock editing.</li>
              </ol>
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500 pt-1">
                Note: Be sure to check your Spam or Junk folder if it does not appear within a minute.
              </p>
            </div>

            {/* Error Message */}
            {verifyError && (
              <div className="flex items-center gap-2 p-2.5 rounded-[3px] border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                <span>{verifyError}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleVerifyCode} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5 text-center">
                  Enter 6-Digit Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={enteredCode}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    setEnteredCode(val);
                    if (val.length === 6) {
                      setVerifyError(null);
                    }
                  }}
                  placeholder="• • • • • •"
                  autoFocus
                  className="w-full text-center tracking-[0.3em] font-mono text-lg font-bold rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] p-2.5 text-zinc-900 dark:text-white focus:border-zinc-900 dark:focus:border-zinc-100 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={enteredCode.length !== 6}
                className="w-full flex items-center justify-center gap-1.5 rounded-[3px] bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 py-2.5 text-xs font-bold transition disabled:opacity-50 cursor-pointer shadow-xs"
              >
                <Check className="h-4 w-4" />
                <span>Verify &amp; Unlock Edit</span>
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendCountdown > 0 || isSendingCode}
                  className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 underline disabled:opacity-50 cursor-pointer"
                >
                  {resendCountdown > 0 ? `Resend code in ${resendCountdown}s` : 'Resend Code'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsVerifyModalOpen(false)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- MODAL 2: EDIT PROFILE FORM ---------------- */}
      {isEditFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 overflow-y-auto">
          <div className="relative my-auto flex flex-col w-full max-w-md rounded-[4px] bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 sm:p-6 space-y-4">
            {/* Close button */}
            <button
              onClick={() => setIsEditFormOpen(false)}
              className="absolute right-3.5 top-3.5 p-1 rounded-[3px] text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <Edit3 className="h-4 w-4" />
                <span>Edit Account Details</span>
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Identity verified. Update your profile information below.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Avatar Selection & Preview */}
              <div className="flex items-center gap-4 p-3 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181b]/70">
                <img
                  src={editAvatarUrl || userAvatar}
                  alt="Avatar Preview"
                  className="h-16 w-16 rounded-full border border-zinc-300 dark:border-zinc-700 object-cover bg-white"
                />
                <div className="flex-1 space-y-2">
                  <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    Profile Picture
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1 px-2.5 py-1 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 transition cursor-pointer">
                      <Camera className="h-3 w-3" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {/* Preset avatar quick picker */}
                  <div className="flex items-center gap-1.5 pt-1">
                    {AVATAR_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setEditAvatarUrl(preset)}
                        className={`h-6 w-6 rounded-full border overflow-hidden hover:scale-110 transition cursor-pointer ${
                          editAvatarUrl === preset ? 'ring-2 ring-zinc-900 dark:ring-zinc-100' : 'border-zinc-300'
                        }`}
                      >
                        <img src={preset} alt="preset" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] text-xs text-zinc-900 dark:text-white focus:border-zinc-900 dark:focus:border-zinc-100 focus:outline-none"
                    placeholder="e.g. Sarah Jenkins"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] text-xs text-zinc-900 dark:text-white focus:border-zinc-900 dark:focus:border-zinc-100 focus:outline-none"
                    placeholder="e.g. sarah.j@example.com"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Phone Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] text-xs text-zinc-900 dark:text-white focus:border-zinc-900 dark:focus:border-zinc-100 focus:outline-none"
                    placeholder="e.g. +92 300 1234567"
                  />
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Update Password (Leave blank to keep existing)
                </label>
                <div className="relative">
                  <Lock className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full pl-9 pr-9 py-2 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] text-xs text-zinc-900 dark:text-white focus:border-zinc-900 dark:focus:border-zinc-100 focus:outline-none"
                    placeholder="Enter new password (optional)"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsEditFormOpen(false)}
                  className="px-3 py-2 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-[3px] bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition disabled:opacity-50 cursor-pointer"
                >
                  {isSavingProfile ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
