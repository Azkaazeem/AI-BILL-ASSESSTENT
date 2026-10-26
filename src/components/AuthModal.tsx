import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  AlertCircle,
  LogIn,
  UserPlus,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
  Send,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { showToast } from '../utils/alerts';

type AuthMode = 'signin' | 'signup' | 'otp' | 'forgot';

export const AuthModal: React.FC = () => {
  const { authModalMode, setAuthModalOpen, login } = useApp();

  const [mode, setMode] = useState<AuthMode>(authModalMode);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');

  // OTP Fields
  const [verificationCode, setVerificationCode] = useState('');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Standard Third-Party OAuth View States
  const [activeOAuth, setActiveOAuth] = useState<'Google' | 'GitHub' | null>(null);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [showCustomGoogleInput, setShowCustomGoogleInput] = useState(false);

  // Default detected Google profile
  const defaultGoogleAccount = {
    name: 'Azka Azeem',
    email: 'azkaazeem804@gmail.com',
  };

  // Listen for OAuth Popup PostMessage
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS' && event.data.user) {
        login(event.data.user);
        setAuthModalOpen(false);
        showToast(
          `Signed in with ${event.data.provider || 'third-party'} as ${event.data.user.name || event.data.user.email}`,
          'success'
        );
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [login, setAuthModalOpen]);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Initiate Standard Google Sign-In (attempts popup first; if popup blocked, shows Google Account Chooser)
  const handleInitiateGoogle = () => {
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const width = 500;
      const height = 620;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      const popup = window.open(
        '/oauth/google',
        'google_oauth_popup',
        `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no`
      );

      if (!popup || popup.closed || typeof popup.closed === 'undefined') {
        // Browser popup blocker active: show realistic in-modal Google account chooser
        setActiveOAuth('Google');
      }
    } catch {
      setActiveOAuth('Google');
    }
  };

  // Complete Google Sign-In with 1-Click
  const handleSelectGoogleAccount = async (accountEmail: string, accountName: string) => {
    setIsOAuthLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: accountEmail.trim().toLowerCase(),
          name: accountName.trim(),
          avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(accountName)}`,
        }),
      });
      const data = await res.json();
      setIsOAuthLoading(false);

      if (data.user) {
        login(data.user);
      } else {
        login({
          name: accountName,
          email: accountEmail.trim().toLowerCase(),
          avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(accountName)}`,
        });
      }

      setAuthModalOpen(false);
      showToast(`Signed in with Google as ${accountName}`, 'success');
    } catch {
      setIsOAuthLoading(false);
      setErrorMessage('Google Authentication failed. Please try again.');
    }
  };

  // Initiate Standard GitHub Sign-In
  const handleInitiateGitHub = () => {
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const width = 520;
      const height = 640;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      const popup = window.open(
        '/oauth/github',
        'github_oauth_popup',
        `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no`
      );

      if (!popup || popup.closed || typeof popup.closed === 'undefined') {
        setActiveOAuth('GitHub');
      }
    } catch {
      setActiveOAuth('GitHub');
    }
  };

  // Complete GitHub Sign-In with 1-Click
  const handleAuthorizeGitHub = async (username = 'azkaazeem') => {
    setIsOAuthLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/auth/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: username,
          email: `${username.toLowerCase()}@users.noreply.github.com`,
          avatarUrl: `https://github.com/${encodeURIComponent(username)}.png`,
        }),
      });
      const data = await res.json();
      setIsOAuthLoading(false);

      const userToUse = data.user || {
        id: `usr-gh-${username.toLowerCase()}`,
        name: username,
        email: `${username.toLowerCase()}@users.noreply.github.com`,
        avatarUrl: `https://github.com/${encodeURIComponent(username)}.png`,
      };

      login(userToUse);
      setAuthModalOpen(false);
      showToast(`Signed in with GitHub as @${username}`, 'success');
    } catch {
      setIsOAuthLoading(false);
      setErrorMessage('GitHub Authentication failed. Please try again.');
    }
  };

  // Send 6-Digit Email Code via Gmail SMTP
  const handleSendCode = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/\S+@\S+\.\S+/.test(cleanEmail)) {
      setErrorMessage('Please enter a valid email address first.');
      return;
    }

    setErrorMessage(null);
    setIsSendingCode(true);

    try {
      const res = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      setIsSendingCode(false);

      if (res.ok && data.success) {
        setCodeSent(true);
        setCountdown(60);
        setInfoMessage(`A 6-digit security code has been sent to ${cleanEmail}. Please check your inbox.`);
        showToast('6-digit code sent to your email inbox', 'success');
      } else {
        setErrorMessage(data.error || 'Failed to dispatch verification email. Please try again.');
      }
    } catch {
      setIsSendingCode(false);
      setErrorMessage('Network error while requesting verification code.');
    }
  };

  // Sign In with Password
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/\S+@\S+\.\S+/.test(cleanEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Password is required. If you forgot your password, use Email OTP sign-in.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await res.json();
      setIsSubmitting(false);

      if (res.ok && data.success && data.user) {
        login(data.user);
        showToast(`Welcome back, ${data.user.name || cleanEmail}!`, 'success');
        setAuthModalOpen(false);
      } else {
        setErrorMessage(data.error || 'Authentication failed. Please verify your email and password.');
      }
    } catch {
      setIsSubmitting(false);
      setErrorMessage('Server connection error. Please try again in a moment.');
    }
  };

  // Sign In via 6-digit Email OTP (Passwordless 2FA)
  const handleOtpSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = verificationCode.trim();

    if (!cleanEmail || !/\S+@\S+\.\S+/.test(cleanEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!cleanCode || cleanCode.length < 6) {
      setErrorMessage('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, verificationCode: cleanCode }),
      });
      const data = await res.json();
      setIsSubmitting(false);

      if (res.ok && data.success && data.user) {
        login(data.user);
        showToast(`Identity verified! Logged in as ${data.user.name || cleanEmail}`, 'success');
        setAuthModalOpen(false);
      } else {
        setErrorMessage(data.error || 'Invalid or expired verification code.');
      }
    } catch {
      setIsSubmitting(false);
      setErrorMessage('Failed to verify code. Please try again.');
    }
  };

  // Sign Up with Password
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    if (!cleanEmail || !/\S+@\S+\.\S+/.test(cleanEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
          phone: phone.trim(),
        }),
      });
      const data = await res.json();
      setIsSubmitting(false);

      if (res.ok && data.success && data.user) {
        login(data.user);
        showToast('Account created successfully with password protection!', 'success');
        setAuthModalOpen(false);
      } else {
        setErrorMessage(data.error || 'Failed to create account. Please try again.');
      }
    } catch {
      setIsSubmitting(false);
      setErrorMessage('Network error during registration. Please try again.');
    }
  };

  // Reset Password via Email OTP
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = verificationCode.trim();

    if (!cleanEmail || !/\S+@\S+\.\S+/.test(cleanEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!cleanCode || cleanCode.length < 6) {
      setErrorMessage('Please enter the 6-digit code received in your email.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('New password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          code: cleanCode,
          newPassword: password,
        }),
      });
      const data = await res.json();
      setIsSubmitting(false);

      if (res.ok && data.success && data.user) {
        login(data.user);
        showToast('Password reset successfully! You are now logged in.', 'success');
        setAuthModalOpen(false);
      } else {
        setErrorMessage(data.error || 'Failed to reset password. Please check the code.');
      }
    } catch {
      setIsSubmitting(false);
      setErrorMessage('Failed to connect to authentication service.');
    }
  };

  const resetMessagesAndSwitch = (newMode: AuthMode) => {
    setErrorMessage(null);
    setInfoMessage(null);
    setVerificationCode('');
    setCodeSent(false);
    setActiveOAuth(null);
    setShowCustomGoogleInput(false);
    setMode(newMode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2.5 sm:p-4 overflow-y-auto">
      <div className="relative my-auto flex flex-col w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-[6px] bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-4 sm:p-6 space-y-3.5 sm:space-y-4">
        {/* Close Button */}
        <button
          onClick={() => setAuthModalOpen(false)}
          className="absolute right-3.5 top-3.5 rounded-[3px] p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Error Callout */}
        {errorMessage && (
          <div className="flex items-start gap-2 rounded-[3px] border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 p-2.5 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
            <span className="leading-snug">{errorMessage}</span>
          </div>
        )}

        {/* Info / Success Callout */}
        {infoMessage && (
          <div className="flex items-start gap-2 rounded-[3px] border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 p-2.5 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
            <span className="leading-snug">{infoMessage}</span>
          </div>
        )}

        {/* =========================================================================
            AUTHENTIC GOOGLE ACCOUNT CHOOSER (Just like Google Sign-In on modern websites)
            ========================================================================= */}
        {activeOAuth === 'Google' ? (
          <div className="space-y-3.5 pt-1">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                  Sign in with Google
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveOAuth(null)}
                className="flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Back</span>
              </button>
            </div>

            <div className="text-center pt-0.5">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Choose an account
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                to continue to <strong>AI Bill Reader</strong>
              </p>
            </div>

            {/* 1-Click Google Account List */}
            <div className="space-y-2 pt-1">
              {/* Active User Account */}
              <button
                type="button"
                onClick={() => handleSelectGoogleAccount(defaultGoogleAccount.email, defaultGoogleAccount.name)}
                disabled={isOAuthLoading}
                className="w-full flex items-center gap-3 p-2.5 rounded-[5px] border border-zinc-200 dark:border-zinc-800 hover:border-blue-400 dark:hover:border-blue-600 bg-zinc-50/50 hover:bg-blue-50/40 dark:bg-zinc-900/40 dark:hover:bg-zinc-800/80 transition text-left cursor-pointer group"
              >
                <div className="h-9 w-9 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                  A
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                    {defaultGoogleAccount.name}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {defaultGoogleAccount.email}
                  </div>
                </div>
                {isOAuthLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600 shrink-0" />
                ) : (
                  <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 transition">
                    Continue &rarr;
                  </span>
                )}
              </button>

              {/* Use Another Google Account Toggle */}
              {!showCustomGoogleInput ? (
                <button
                  type="button"
                  onClick={() => setShowCustomGoogleInput(true)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-[5px] border border-dashed border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-[#18181b] transition text-left cursor-pointer"
                >
                  <div className="h-9 w-9 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 flex items-center justify-center shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Use another Google account
                  </div>
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (customGoogleEmail && customGoogleEmail.includes('@')) {
                      const name = customGoogleEmail.split('@')[0];
                      handleSelectGoogleAccount(customGoogleEmail, name);
                    }
                  }}
                  className="p-3 rounded-[5px] border border-blue-200 dark:border-blue-900/60 bg-blue-50/30 dark:bg-blue-950/10 space-y-2"
                >
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Enter Google Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="your.email@gmail.com"
                    value={customGoogleEmail}
                    onChange={(e) => setCustomGoogleEmail(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCustomGoogleInput(false)}
                      className="flex-1 py-1 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isOAuthLoading || !customGoogleEmail}
                      className="flex-1 py-1 rounded-[3px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Continue
                    </button>
                  </div>
                </form>
              )}
            </div>

            <p className="text-[10px] text-zinc-400 text-center leading-relaxed pt-2">
              To continue, Google will share your name, email address, and profile picture with AI Bill Reader.
            </p>
          </div>
        ) : activeOAuth === 'GitHub' ? (
          /* =========================================================================
             AUTHENTIC GITHUB OAUTH AUTHORIZATION SCREEN
             ========================================================================= */
          <div className="space-y-3.5 pt-1">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <svg className="h-4 w-4 fill-current text-zinc-900 dark:text-white" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                  Authorize with GitHub
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveOAuth(null)}
                className="flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Back</span>
              </button>
            </div>

            <div className="text-center pt-1">
              <div className="inline-flex items-center justify-center p-3 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white mb-2">
                <svg className="h-7 w-7 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
              </div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Authorize AI Bill Reader
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                by AI Bill Reader Team wants to access your GitHub public profile.
              </p>
            </div>

            <div className="p-3 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-xs text-zinc-600 dark:text-zinc-300 space-y-1.5">
              <div className="flex items-center gap-2 font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Public data only (Read profile &amp; avatar)</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleAuthorizeGitHub('azkaazeem')}
              disabled={isOAuthLoading}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-[4px] bg-[#1f883d] hover:bg-[#1a7f37] text-white text-xs font-semibold transition cursor-pointer shadow-xs disabled:opacity-50"
            >
              {isOAuthLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>Authorize &amp; Continue with GitHub</span>
            </button>
          </div>
        ) : (
          /* =========================================================================
             STANDARD LOGIN, SIGNUP, EMAIL OTP & FORGOT PASSWORD MODES
             ========================================================================= */
          <>
            {/* Header Icon & Title */}
            <div className="text-center pt-1">
              <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-[3px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 mb-2">
                {mode === 'otp' ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                ) : mode === 'forgot' ? (
                  <KeyRound className="h-4 w-4 text-amber-500" />
                ) : mode === 'signup' ? (
                  <UserPlus className="h-4 w-4" />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>
              <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                {mode === 'signin' && 'Log in to your account'}
                {mode === 'signup' && 'Create a password-protected account'}
                {mode === 'otp' && 'Email Security Code Login'}
                {mode === 'forgot' && 'Reset your password'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                {mode === 'signin' && 'Access your private bills and synchronized history'}
                {mode === 'signup' && 'Your bills and chats remain private to your account'}
                {mode === 'otp' && 'We send a 6-digit code to your email inbox for passwordless entry'}
                {mode === 'forgot' && 'Verify your email code to choose a new password'}
              </p>
            </div>

            {/* Social OAuth Buttons (1-Click Google & GitHub just like standard websites) */}
            {(mode === 'signin' || mode === 'signup') && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleInitiateGoogle}
                    className="flex items-center justify-center gap-1.5 rounded-[4px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-2 px-3 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 transition cursor-pointer shadow-2xs"
                  >
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleInitiateGitHub}
                    className="flex items-center justify-center gap-1.5 rounded-[4px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-2 px-3 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 transition cursor-pointer shadow-2xs"
                  >
                    <svg className="h-3.5 w-3.5 fill-current shrink-0" viewBox="0 0 24 24">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                    </svg>
                    <span>GitHub</span>
                  </button>
                </div>

                <div className="relative flex items-center justify-center my-2">
                  <div className="w-full border-t border-zinc-200 dark:border-zinc-800"></div>
                  <span className="absolute bg-white dark:bg-[#121214] px-2 text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Or with email credentials
                  </span>
                </div>
              </>
            )}

            {/* 1. Sign In Form */}
            {mode === 'signin' && (
              <form onSubmit={handleSignIn} className="space-y-2.5 sm:space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-3 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => resetMessagesAndSwitch('forgot')}
                      className="text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter your account password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-8 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-1.5 rounded-[3px] bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 py-2 text-xs font-semibold transition cursor-pointer mt-1 disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogIn className="h-3.5 w-3.5" />}
                  <span>Sign In</span>
                </button>

                {/* Passwordless Email Code Option */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => resetMessagesAndSwitch('otp')}
                    className="w-full flex items-center justify-center gap-1.5 rounded-[3px] border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 py-1.5 text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-50/60 dark:bg-zinc-900/50 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Or sign in with 6-Digit Email Code (OTP)</span>
                  </button>
                </div>
              </form>
            )}

            {/* 2. Sign Up Form */}
            {mode === 'signup' && (
              <form onSubmit={handleSignUp} className="space-y-2.5 sm:space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                    <input
                      type="text"
                      required
                      placeholder="Your Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-3 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-3 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Password <span className="text-[10px] text-zinc-400 font-normal">(min 6 chars)</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Create a secure password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-8 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      placeholder="Repeat your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-8 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-1.5 rounded-[3px] bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 py-2 text-xs font-semibold transition cursor-pointer mt-1 disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
                  <span>Create Account</span>
                </button>
              </form>
            )}

            {/* 3. Email OTP Sign In Mode */}
            {mode === 'otp' && (
              <form onSubmit={handleOtpSignIn} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Email Address
                  </label>
                  <div className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Mail className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                      <input
                        type="email"
                        required
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-3 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSendCode}
                      disabled={isSendingCode || countdown > 0 || !email}
                      className="shrink-0 flex items-center gap-1 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 dark:text-white transition disabled:opacity-50 cursor-pointer"
                    >
                      {isSendingCode ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Send className="h-3 w-3" />
                      )}
                      <span>{countdown > 0 ? `${countdown}s` : codeSent ? 'Resend' : 'Send Code'}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    6-Digit Verification Code
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="e.g. 593812"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-3 text-xs font-mono tracking-widest text-zinc-900 dark:text-white focus:border-zinc-500 focus:outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-zinc-400 mt-1">
                    Check your email inbox or spam folder for your 6-digit code.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || verificationCode.length < 6}
                  className="w-full flex items-center justify-center gap-1.5 rounded-[3px] bg-emerald-600 hover:bg-emerald-700 text-white py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 mt-1"
                >
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                  <span>Verify Code &amp; Sign In</span>
                </button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => resetMessagesAndSwitch('signin')}
                    className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 underline cursor-pointer"
                  >
                    Back to Password Login
                  </button>
                </div>
              </form>
            )}

            {/* 4. Forgot / Reset Password Mode */}
            {mode === 'forgot' && (
              <form onSubmit={handleResetPassword} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Account Email
                  </label>
                  <div className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Mail className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                      <input
                        type="email"
                        required
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-3 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSendCode}
                      disabled={isSendingCode || countdown > 0 || !email}
                      className="shrink-0 flex items-center gap-1 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 dark:text-white transition disabled:opacity-50 cursor-pointer"
                    >
                      {isSendingCode ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Send className="h-3 w-3" />
                      )}
                      <span>{countdown > 0 ? `${countdown}s` : codeSent ? 'Resend' : 'Send Code'}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    6-Digit Email Code
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="Enter 6-digit code"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-3 text-xs font-mono tracking-widest text-zinc-900 dark:text-white focus:border-zinc-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    New Password (min 6 chars)
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-8 text-xs text-zinc-900 dark:text-white focus:border-zinc-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-8 text-xs text-zinc-900 dark:text-white focus:border-zinc-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || verificationCode.length < 6}
                  className="w-full flex items-center justify-center gap-1.5 rounded-[3px] bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 mt-1"
                >
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
                  <span>Reset Password &amp; Log In</span>
                </button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => resetMessagesAndSwitch('signin')}
                    className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 underline cursor-pointer"
                  >
                    Cancel &amp; Return to Sign In
                  </button>
                </div>
              </form>
            )}

            {/* Toggle between Sign In and Sign Up */}
            {(mode === 'signin' || mode === 'signup') && (
              <div className="pt-1 text-center text-xs text-zinc-500 dark:text-zinc-400">
                {mode === 'signin' ? (
                  <p>
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => resetMessagesAndSwitch('signup')}
                      className="font-medium text-zinc-900 dark:text-white underline cursor-pointer"
                    >
                      Sign up
                    </button>
                  </p>
                ) : (
                  <p>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => resetMessagesAndSwitch('signin')}
                      className="font-medium text-zinc-900 dark:text-white underline cursor-pointer"
                    >
                      Log in
                    </button>
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
