import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserProfile,
  SavedBill,
  ChatSession,
  ChatMessage,
  SupportedLanguage,
  WritingStyle,
  ExtractedBillData,
} from '../types';

interface AppContextType {
  user: UserProfile | null;
  savedBills: SavedBill[];
  activeBill: SavedBill | null;
  chatSessions: ChatSession[];
  activeChatId: string | null;
  activeChat: ChatSession | null;
  language: SupportedLanguage;
  writingStyle: WritingStyle;
  isDarkMode: boolean;
  isSidebarOpen: boolean;
  isInspectorOpen: boolean;
  isUploaderModalOpen: boolean;
  authModalOpen: boolean;
  authModalMode: 'signin' | 'signup';
  settingsModalOpen: boolean;
  isUpgradeModalOpen: boolean;
  currentView: 'chat' | 'bills' | 'settings' | 'business';

  // Actions
  setLanguage: (lang: SupportedLanguage) => void;
  setWritingStyle: (style: WritingStyle) => void;
  toggleDarkMode: () => void;
  setIsSidebarOpen: (open: boolean) => void;
  setIsInspectorOpen: (open: boolean) => void;
  setIsUploaderModalOpen: (open: boolean) => void;
  setAuthModalOpen: (open: boolean, mode?: 'signin' | 'signup') => void;
  setSettingsModalOpen: (open: boolean) => void;
  setIsUpgradeModalOpen: (open: boolean) => void;
  setCurrentView: (view: 'chat' | 'bills' | 'settings' | 'business') => void;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<{ success: boolean; error?: string }>;
  upgradeToBusiness: (businessName?: string, trxId?: string) => Promise<{ success: boolean; error?: string }>;
  downgradeToFree: () => Promise<{ success: boolean; error?: string }>;

  // Chat actions
  createNewChat: (bill?: SavedBill) => string;
  selectChat: (chatId: string) => void;
  pinChat: (chatId: string, isPinned: boolean) => void;
  renameChat: (chatId: string, newTitle: string) => void;
  deleteChat: (chatId: string) => void;
  appendMessage: (chatId: string, message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;

  // Bill actions
  saveNewBill: (extractedData: ExtractedBillData, imageUrl: string, name?: string) => SavedBill;
  deleteBill: (billId: string) => void;
  selectBill: (bill: SavedBill | null) => void;

  // Auth actions
  login: (userData: Partial<UserProfile>) => void;
  signup: (userData: Partial<UserProfile>) => void;
  logout: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Purge any anonymous history stored in localStorage right away
  try {
    localStorage.removeItem('ai_bill_saved_bills');
    localStorage.removeItem('ai_bill_chats');
  } catch {}

  // User profile: null if logged out (strictly no guest user/profile)
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('ai_bill_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          !parsed ||
          !parsed.email ||
          parsed.name?.toLowerCase().includes('guest') ||
          parsed.email?.toLowerCase().includes('guest') ||
          parsed.id?.toLowerCase().includes('guest') ||
          parsed.id === 'visitor'
        ) {
          localStorage.removeItem('ai_bill_user');
          return null;
        }
        return parsed;
      }
      return null;
    } catch {
      localStorage.removeItem('ai_bill_user');
      return null;
    }
  });

  const [currentView, setCurrentView] = useState<'chat' | 'bills' | 'settings' | 'business'>('chat');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    try {
      const saved = localStorage.getItem('ai_bill_lang');
      return (saved as SupportedLanguage) || 'none';
    } catch {
      return 'none';
    }
  });

  const [writingStyle, setWritingStyleState] = useState<WritingStyle>(() => {
    try {
      const saved = localStorage.getItem('ai_bill_style');
      return (saved as WritingStyle) || 'none';
    } catch {
      return 'none';
    }
  });

  // Mood changer: Dark mode toggle
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const savedDark = localStorage.getItem('ai_bill_dark');
      if (savedDark !== null) return JSON.parse(savedDark);
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    return typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
  });
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isUploaderModalOpen, setIsUploaderModalOpen] = useState(false);
  const [authModalOpen, setAuthModalState] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const settingsModalOpen = currentView === 'settings';
  const setSettingsModalOpen = (open: boolean) => {
    if (open) {
      setCurrentView('settings');
    } else {
      setCurrentView((prev) => (prev === 'settings' ? 'chat' : prev));
    }
  };

  // Saved bills: ONLY persisted and restored for logged-in users; never for anonymous users
  const [savedBills, setSavedBills] = useState<SavedBill[]>(() => {
    try {
      if (user && user.id) {
        const userSaved = localStorage.getItem(`ai_bill_user_bills_${user.id}`);
        return userSaved ? JSON.parse(userSaved) : [];
      }
      return [];
    } catch {
      return [];
    }
  });

  const [activeBill, setActiveBill] = useState<SavedBill | null>(null);

  // Chat sessions: ONLY persisted and restored for logged-in users; never for anonymous users
  const [chatSessions, setChatSessions] = useState<ChatSession[]>(() => {
    try {
      if (user && user.id) {
        const userChats = localStorage.getItem(`ai_bill_user_chats_${user.id}`);
        if (userChats) return JSON.parse(userChats);
      }
      const initialId = 'chat-' + Date.now();
      return [
        {
          id: initialId,
          userId: user?.id || 'visitor',
          title: 'New chat',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isPinned: false,
          messages: [],
        },
      ];
    } catch {
      return [
        {
          id: 'chat-' + Date.now(),
          userId: 'visitor',
          title: 'New chat',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isPinned: false,
          messages: [],
        },
      ];
    }
  });

  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    return chatSessions[0]?.id || null;
  });

  // Apply dark mode to DOM
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    }
    localStorage.setItem('ai_bill_dark', JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  // Persist user
  useEffect(() => {
    if (user) {
      localStorage.setItem('ai_bill_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('ai_bill_user');
    }
  }, [user]);

  // Persist saved bills ONLY for logged-in user; strictly NEVER maintain anonymous history
  useEffect(() => {
    if (user && user.id) {
      localStorage.setItem(`ai_bill_user_bills_${user.id}`, JSON.stringify(savedBills));
    } else {
      localStorage.removeItem('ai_bill_saved_bills');
    }
  }, [savedBills, user]);

  // Persist chats ONLY for logged-in user; strictly NEVER maintain anonymous history
  useEffect(() => {
    if (user && user.id) {
      localStorage.setItem(`ai_bill_user_chats_${user.id}`, JSON.stringify(chatSessions));
    } else {
      localStorage.removeItem('ai_bill_chats');
    }
  }, [chatSessions, user]);

  const activeChat = chatSessions.find((c) => c.id === activeChatId) || chatSessions[0] || null;

  const setLanguage = (newLang: SupportedLanguage) => {
    setLanguageState(newLang);
    localStorage.setItem('ai_bill_lang', newLang);
    if (
      newLang === 'en' ||
      newLang === 'es' ||
      newLang === 'fr' ||
      newLang === 'de' ||
      newLang === 'tr' ||
      newLang === 'zh'
    ) {
      setWritingStyleState('standard');
      localStorage.setItem('ai_bill_style', 'standard');
    } else if (newLang === 'none') {
      setWritingStyleState('none');
      localStorage.setItem('ai_bill_style', 'none');
    } else if (writingStyle === 'standard' || writingStyle === 'none') {
      setWritingStyleState('roman');
      localStorage.setItem('ai_bill_style', 'roman');
    }
  };

  const setWritingStyle = (newStyle: WritingStyle) => {
    setWritingStyleState(newStyle);
    localStorage.setItem('ai_bill_style', newStyle);
  };

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  const setAuthModalOpen = (open: boolean, mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalState(open);
  };

  // Chat Actions
  const createNewChat = (bill?: SavedBill) => {
    const newChatId = 'chat-' + Date.now();
    const title = bill
      ? `${bill.companyName || bill.billType} Bill Q&A`
      : 'New chat';

    const initialMessages: ChatMessage[] = bill
      ? [
          {
            id: 'msg-' + Date.now(),
            role: 'assistant',
            content: `I have analyzed your **${bill.name}** (${bill.totalAmount}, Due: ${bill.dueDate}).\n\n${bill.extractedData.summaryExplanation}\n\nFeel free to ask any questions about charges, taxes, or payment due dates.`,
            timestamp: new Date().toISOString(),
            billDataSnapshot: bill.extractedData,
            imageAttachment: bill.imageUrl,
          },
        ]
      : [];

    const newSession: ChatSession = {
      id: newChatId,
      userId: user?.id || 'visitor',
      title,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isPinned: false,
      messages: initialMessages,
      associatedBillId: bill?.id,
    };

    setChatSessions((prev) => [newSession, ...prev]);
    setActiveChatId(newChatId);
    setActiveBill(bill || null);
    setCurrentView('chat');
    return newChatId;
  };

  const selectChat = (chatId: string) => {
    setActiveChatId(chatId);
    setCurrentView('chat');
    const chat = chatSessions.find((c) => c.id === chatId);
    if (chat?.associatedBillId) {
      const bill = savedBills.find((b) => b.id === chat.associatedBillId);
      if (bill) setActiveBill(bill);
    }
  };

  const pinChat = (chatId: string, isPinned: boolean) => {
    setChatSessions((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, isPinned } : c))
    );
  };

  const renameChat = (chatId: string, newTitle: string) => {
    setChatSessions((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, title: newTitle.trim() } : c))
    );
  };

  const deleteChat = (chatId: string) => {
    setChatSessions((prev) => {
      const filtered = prev.filter((c) => c.id !== chatId);
      if (activeChatId === chatId) {
        setActiveChatId(filtered[0]?.id || null);
      }
      return filtered;
    });
  };

  const appendMessage = (
    chatId: string,
    message: Omit<ChatMessage, 'id' | 'timestamp'>
  ) => {
    const fullMessage: ChatMessage = {
      ...message,
      id: 'msg-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toISOString(),
    };

    setChatSessions((prev) =>
      prev.map((session) => {
        if (session.id !== chatId) return session;

        // Auto-generate a title from the first user message if still "New chat"
        let updatedTitle = session.title;
        if (session.title === 'New chat' && message.role === 'user') {
          updatedTitle =
            message.content.slice(0, 32).trim() +
            (message.content.length > 32 ? '...' : '');
        }

        return {
          ...session,
          title: updatedTitle,
          updatedAt: new Date().toISOString(),
          messages: [...session.messages, fullMessage],
        };
      })
    );
  };

  // Bill Actions
  const saveNewBill = (
    extractedData: ExtractedBillData,
    imageUrl: string,
    customName?: string
  ) => {
    const billId = 'bill-' + Date.now();
    const billName =
      customName ||
      `${extractedData.companyName || 'Utility'} - ${extractedData.billingPeriod || extractedData.dueDate || 'Current'}`;

    const newBill: SavedBill = {
      id: billId,
      userId: user?.id || 'visitor',
      name: billName,
      uploadedAt: new Date().toISOString(),
      imageUrl,
      billType: extractedData.billType,
      totalAmount: extractedData.totalAmount,
      dueDate: extractedData.dueDate,
      companyName: extractedData.companyName,
      extractedData,
    };

    setSavedBills((prev) => [newBill, ...prev]);
    setActiveBill(newBill);

    // Link to chat
    const chatId = createNewChat(newBill);
    newBill.chatId = chatId;

    return newBill;
  };

  const deleteBill = (billId: string) => {
    setSavedBills((prev) => prev.filter((b) => b.id !== billId));
    if (activeBill?.id === billId) {
      setActiveBill(null);
    }
  };

  const selectBill = (bill: SavedBill | null) => {
    setActiveBill(bill);
    if (bill && bill.chatId) {
      setActiveChatId(bill.chatId);
    }
  };

  // Auth Actions
  const login = (userData: Partial<UserProfile>) => {
    const emailKey = (userData.email || '').trim().toLowerCase();
    let cachedProfile: Partial<UserProfile> | null = null;
    if (emailKey) {
      try {
        const raw = localStorage.getItem(`ai_bill_profile_${emailKey}`);
        if (raw) cachedProfile = JSON.parse(raw);
      } catch {}
    }

    const userId = userData.id || cachedProfile?.id || (emailKey ? 'usr-' + emailKey.replace(/[^a-zA-Z0-9]/g, '') : 'usr-' + Date.now());
    const finalName = userData.name && userData.name !== 'User' && !userData.name.includes('@')
      ? userData.name
      : (cachedProfile?.name || (emailKey ? emailKey.split('@')[0] : 'User'));

    const finalPhone = (userData.phone && userData.phone.trim()) || cachedProfile?.phone || '';
    const finalCountry = (userData.country && userData.country.trim()) || cachedProfile?.country || '';
    const finalAvatar = (userData.avatarUrl && !userData.avatarUrl.includes('api.dicebear.com'))
      ? userData.avatarUrl
      : (cachedProfile?.avatarUrl && !cachedProfile.avatarUrl.includes('api.dicebear.com'))
        ? cachedProfile.avatarUrl
        : (userData.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(finalName)}`);

    const newUser: UserProfile = {
      id: userId,
      name: finalName,
      email: emailKey || userData.email || '',
      phone: finalPhone,
      avatarUrl: finalAvatar,
      password: userData.password || cachedProfile?.password,
      country: finalCountry,
      createdAt: userData.createdAt || cachedProfile?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      preferences: { ...(cachedProfile?.preferences || {}), ...(userData.preferences || {}) },
    };

    setUser(newUser);
    try {
      localStorage.setItem('ai_bill_user', JSON.stringify(newUser));
      if (emailKey) {
        localStorage.setItem(`ai_bill_profile_${emailKey}`, JSON.stringify(newUser));
      }
    } catch {}
    setAuthModalState(false);

    // Sync to backend without wiping populated fields
    fetch('/api/auth/update-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser),
    }).catch(() => {});

    // Restore logged-in user's personal bills & chats
    try {
      const userBills = localStorage.getItem(`ai_bill_user_bills_${userId}`);
      if (userBills) setSavedBills(JSON.parse(userBills));

      // Also restore from server storage if available
      fetch(`/api/db/bills/${userId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data && Array.isArray(data.bills) && data.bills.length > 0) {
            setSavedBills((prev) => (prev.length > 0 ? prev : data.bills));
            try {
              localStorage.setItem(`ai_bill_user_bills_${userId}`, JSON.stringify(data.bills));
            } catch {}
          }
        })
        .catch(() => {});

      const userChats = localStorage.getItem(`ai_bill_user_chats_${userId}`);
      if (userChats) {
        const parsed = JSON.parse(userChats);
        setChatSessions(parsed);
        if (parsed[0]) setActiveChatId(parsed[0].id);
      }
    } catch {}
  };

  const signup = (userData: Partial<UserProfile>) => {
    const emailKey = (userData.email || '').trim().toLowerCase();
    const userId = 'usr-' + (emailKey ? emailKey.replace(/[^a-zA-Z0-9]/g, '') : Date.now());
    const newUser: UserProfile = {
      id: userId,
      name: userData.name || (emailKey ? emailKey.split('@')[0] : 'User'),
      email: emailKey,
      phone: userData.phone || '',
      avatarUrl: userData.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(userData.name || 'User')}`,
      password: userData.password,
      country: userData.country || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      preferences: {},
    };
    setUser(newUser);
    try {
      localStorage.setItem('ai_bill_user', JSON.stringify(newUser));
      if (emailKey) {
        localStorage.setItem(`ai_bill_profile_${emailKey}`, JSON.stringify(newUser));
      }
    } catch {}
    setAuthModalState(false);

    // Sync to backend
    fetch('/api/auth/update-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser),
    }).catch(() => {});
  };

  const updateUserProfile = async (data: Partial<UserProfile>): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: 'User is not logged in.' };
    }
    const updatedUser: UserProfile = {
      ...user,
      ...data,
      updatedAt: new Date().toISOString(),
    };
    setUser(updatedUser);
    try {
      localStorage.setItem('ai_bill_user', JSON.stringify(updatedUser));
      const emailKey = updatedUser.email?.trim().toLowerCase();
      if (emailKey) {
        localStorage.setItem(`ai_bill_profile_${emailKey}`, JSON.stringify(updatedUser));
      }
    } catch {}

    try {
      const res = await fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedUser),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, error: json.error || 'Failed to sync update with server' };
      }
      return { success: true };
    } catch (err: any) {
      // Local state is already updated, network warning
      return { success: true };
    }
  };

  const upgradeToBusiness = async (businessName?: string, trxId?: string) => {
    if (!user) {
      setAuthModalState(true);
      return { success: false, error: 'Please log in or sign up first to activate Business plan.' };
    }

    const bName = businessName || user.businessName || 'Plaza / Commercial Hub';

    try {
      const res = await fetch('/api/auth/upgrade-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          email: user.email,
          plan: 'business',
          businessName: bName,
          transactionId: trxId || 'instant-activation',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('ai_bill_user', JSON.stringify(data.user));
        return { success: true };
      }
    } catch {
      // offline fallback
    }

    const updatedUser: UserProfile = {
      ...user,
      plan: 'business',
      businessName: bName,
    };
    setUser(updatedUser);
    localStorage.setItem('ai_bill_user', JSON.stringify(updatedUser));
    return { success: true };
  };

  const downgradeToFree = async () => {
    if (!user) return { success: false, error: 'Not logged in' };
    try {
      const res = await fetch('/api/auth/upgrade-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          email: user.email,
          plan: 'free',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('ai_bill_user', JSON.stringify(data.user));
        return { success: true };
      }
    } catch {
      // offline fallback
    }

    const updatedUser: UserProfile = { ...user, plan: 'free' };
    setUser(updatedUser);
    localStorage.setItem('ai_bill_user', JSON.stringify(updatedUser));
    return { success: true };
  };

  const logout = () => {
    setUser(null);
    // When logging out, clear bills and chat history completely so anonymous user has zero history
    setSavedBills([]);
    const freshChatId = 'chat-' + Date.now();
    setChatSessions([
      {
        id: freshChatId,
        userId: 'visitor',
        title: 'New chat',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isPinned: false,
        messages: [],
      },
    ]);
    setActiveChatId(freshChatId);
    setActiveBill(null);
    setCurrentView('chat');
    localStorage.removeItem('ai_bill_saved_bills');
    localStorage.removeItem('ai_bill_chats');
    localStorage.removeItem('ai_bill_user');
  };

  return (
    <AppContext.Provider
      value={{
        user,
        savedBills,
        activeBill,
        chatSessions,
        activeChatId,
        activeChat,
        language,
        writingStyle,
        isDarkMode,
        isSidebarOpen,
        isInspectorOpen,
        isUploaderModalOpen,
        authModalOpen,
        authModalMode,
        settingsModalOpen,
        isUpgradeModalOpen,
        currentView,
        setLanguage,
        setWritingStyle,
        toggleDarkMode,
        setIsSidebarOpen,
        setIsInspectorOpen,
        setIsUploaderModalOpen,
        setAuthModalOpen,
        setSettingsModalOpen,
        setIsUpgradeModalOpen,
        setCurrentView,
        createNewChat,
        selectChat,
        pinChat,
        renameChat,
        deleteChat,
        appendMessage,
        saveNewBill,
        deleteBill,
        selectBill,
        login,
        signup,
        updateUserProfile,
        upgradeToBusiness,
        downgradeToFree,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
