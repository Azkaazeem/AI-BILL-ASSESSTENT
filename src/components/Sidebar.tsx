import React, { useState } from 'react';
import {
  SquarePen,
  MessageSquare,
  Pin,
  Trash2,
  Edit2,
  Search,
  X,
  Check,
  Settings,
  LogOut,
  User as UserIcon,
  LogIn,
  UserPlus,
  Sun,
  Moon,
  FileText,
  Building2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { confirmDeleteChat, confirmLogout } from '../utils/alerts';
import { AdBanner } from './AdBanner';

export const Sidebar: React.FC = () => {
  const {
    user,
    chatSessions,
    activeChatId,
    isSidebarOpen,
    isDarkMode,
    currentView,
    toggleDarkMode,
    setIsSidebarOpen,
    createNewChat,
    selectChat,
    pinChat,
    renameChat,
    deleteChat,
    setCurrentView,
    setAuthModalOpen,
    setSettingsModalOpen,
    logout,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');

  // Inline rename state
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const handleStartRename = (id: string, currentTitle: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingChatId(id);
    setEditingTitle(currentTitle);
  };

  const handleSaveRename = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (editingTitle.trim()) {
      renameChat(id, editingTitle.trim());
    }
    setEditingChatId(null);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingChatId(null);
  };

  const handleDeleteChatWithConfirm = async (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = await confirmDeleteChat(title);
    if (confirmed) {
      deleteChat(id);
    }
  };

  const handleLogoutWithConfirm = async () => {
    const confirmed = await confirmLogout();
    if (confirmed) {
      logout();
    }
  };

  const closeMobileSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  };

  // Filtered chats based on search (only relevant for logged-in users)
  const filteredChats = chatSessions.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const pinnedChats = filteredChats.filter((c) => c.isPinned);
  const unpinnedChats = filteredChats.filter((c) => !c.isPinned);

  return (
    <>
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-[#f9f9f9] dark:bg-[#121214] border-zinc-200 dark:border-zinc-800 transition-all duration-200 ease-in-out lg:static shrink-0 ${
          isSidebarOpen
            ? 'w-[280px] sm:w-[260px] translate-x-0 border-r opacity-100 shadow-xl lg:shadow-none'
            : '-translate-x-full lg:translate-x-0 w-0 border-r-0 overflow-hidden opacity-0 pointer-events-none'
        }`}
      >
        <div className="w-[280px] sm:w-[260px] flex flex-col h-full overflow-hidden">
          {/* Top Header */}
          <div className="flex items-center justify-between p-2.5 border-b border-zinc-200 dark:border-zinc-800">
            {user ? (
              /* Logged In: 1. New Chat button */
              <button
                onClick={() => {
                  createNewChat();
                  setCurrentView('chat');
                  closeMobileSidebar();
                }}
                className="flex flex-1 items-center justify-between rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <SquarePen className="h-4 w-4" />
                  <span>New chat</span>
                </div>
              </button>
            ) : (
              /* Logged Out: Clean Brand title without New Chat option */
              <div className="flex items-center gap-2 px-1 py-1">
                <span className="font-bold text-xs tracking-tight text-zinc-900 dark:text-zinc-100">
                  AI Bill Reader
                </span>
              </div>
            )}

            {/* Quick mobile mood toggle in sidebar header */}
            <button
              type="button"
              onClick={toggleDarkMode}
              className="p-1.5 ml-1.5 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-[3px] border border-zinc-200 dark:border-zinc-800 lg:hidden cursor-pointer"
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle dark mode"
            >
              {isDarkMode ? <Sun className="h-4 w-4 text-zinc-100" /> : <Moon className="h-4 w-4 text-zinc-800" />}
            </button>

            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-1.5 ml-1 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-[3px] lg:hidden cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Conditional Content based on user login state */}
          {user ? (
            <>
              {/* 2. Search */}
              <div className="px-2.5 pt-2.5">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] py-1.5 pl-8 pr-7 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* 3. My bills (strictly without any count like (3)) */}
              <div className="px-2.5 pt-2">
                <button
                  onClick={() => {
                    setCurrentView('bills');
                    closeMobileSidebar();
                  }}
                  className={`flex w-full items-center gap-2 px-3 py-1.5 rounded-[3px] text-xs font-semibold transition cursor-pointer border ${
                    currentView === 'bills'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-xs'
                      : 'bg-white dark:bg-[#18181b] text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span>My bills</span>
                </button>

                <button
                  onClick={() => {
                    setCurrentView('business');
                    closeMobileSidebar();
                  }}
                  className={`flex w-full items-center justify-between px-3 py-1.5 rounded-[3px] text-xs font-semibold transition cursor-pointer border ${
                    currentView === 'business'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white dark:bg-[#18181b] text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Building2 className={`h-3.5 w-3.5 shrink-0 ${currentView === 'business' ? 'text-white' : 'text-blue-500'}`} />
                    <span>Plaza &amp; Shops Hub</span>
                  </div>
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

                <button
                  onClick={() => {
                    setCurrentView('settings');
                    closeMobileSidebar();
                  }}
                  className={`flex w-full items-center gap-2 px-3 py-1.5 rounded-[3px] text-xs font-semibold transition cursor-pointer border ${
                    currentView === 'settings'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-xs'
                      : 'bg-white dark:bg-[#18181b] text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Settings className="h-3.5 w-3.5 shrink-0" />
                  <span>Settings &amp; Account</span>
                </button>
              </div>

              {/* 4. Pin chats & 5. Recent chats list */}
              <div className="flex-1 overflow-y-auto px-2 py-2 space-y-3">
                {/* 4. Pin chats */}
                <div>
                  <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Pin chats
                  </span>
                  <div className="space-y-0.5 mt-1">
                    {pinnedChats.length === 0 ? (
                      <p className="px-2 py-1 text-[11px] text-zinc-400 dark:text-zinc-500 italic">
                        No pinned chats
                      </p>
                    ) : (
                      pinnedChats.map((chat) => (
                        <div
                          key={chat.id}
                          onClick={() => {
                            selectChat(chat.id);
                            setCurrentView('chat');
                            closeMobileSidebar();
                          }}
                          className={`group relative flex items-center justify-between rounded-[3px] px-2 py-1.5 text-xs cursor-pointer transition ${
                            activeChatId === chat.id && currentView === 'chat'
                              ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-white font-semibold'
                              : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {editingChatId === chat.id ? (
                            <div className="flex flex-1 items-center gap-1">
                              <input
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                className="w-full rounded-[3px] bg-white dark:bg-zinc-900 px-1.5 py-0.5 text-xs text-zinc-900 dark:text-white border border-zinc-400 outline-none"
                                autoFocus
                              />
                              <button
                                onClick={(e) => handleSaveRename(chat.id, e)}
                                className="p-0.5 text-zinc-900 dark:text-zinc-100 cursor-pointer"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                              <button
                                onClick={handleCancelRename}
                                className="p-0.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-1.5 min-w-0 pr-1">
                                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
                                <span className="truncate">{chat.title}</span>
                              </div>
                              {/* Actions */}
                              <div className="flex lg:hidden lg:group-hover:flex items-center gap-0.5 shrink-0">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    pinChat(chat.id, false);
                                  }}
                                  className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                                  title="Unpin"
                                >
                                  <Pin className="h-3 w-3 fill-current" />
                                </button>
                                <button
                                  onClick={(e) => handleStartRename(chat.id, chat.title, e)}
                                  className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                                  title="Rename"
                                >
                                  <Edit2 className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={(e) => handleDeleteChatWithConfirm(chat.id, chat.title, e)}
                                  className="p-1 text-zinc-400 hover:text-red-500 cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* 5. Recent chats */}
                <div>
                  <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Recent chats
                  </span>
                  <div className="space-y-0.5 mt-1">
                    {unpinnedChats.length === 0 ? (
                      <p className="px-2 py-1 text-[11px] text-zinc-400 dark:text-zinc-500 italic">
                        No recent chats
                      </p>
                    ) : (
                      unpinnedChats.map((chat) => (
                        <div
                          key={chat.id}
                          onClick={() => {
                            selectChat(chat.id);
                            setCurrentView('chat');
                            closeMobileSidebar();
                          }}
                          className={`group relative flex items-center justify-between rounded-[3px] px-2 py-1.5 text-xs cursor-pointer transition ${
                            activeChatId === chat.id && currentView === 'chat'
                              ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-white font-semibold'
                              : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {editingChatId === chat.id ? (
                            <div className="flex flex-1 items-center gap-1">
                              <input
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                className="w-full rounded-[3px] bg-white dark:bg-zinc-900 px-1.5 py-0.5 text-xs text-zinc-900 dark:text-white border border-zinc-400 outline-none"
                                autoFocus
                              />
                              <button
                                onClick={(e) => handleSaveRename(chat.id, e)}
                                className="p-0.5 text-zinc-900 dark:text-zinc-100 cursor-pointer"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                              <button
                                onClick={handleCancelRename}
                                className="p-0.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-1.5 min-w-0 pr-1">
                                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
                                <span className="truncate">{chat.title}</span>
                              </div>
                              {/* Actions */}
                              <div className="flex lg:hidden lg:group-hover:flex items-center gap-0.5 shrink-0">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    pinChat(chat.id, true);
                                  }}
                                  className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                                  title="Pin"
                                >
                                  <Pin className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={(e) => handleStartRename(chat.id, chat.title, e)}
                                  className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                                  title="Rename"
                                >
                                  <Edit2 className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={(e) => handleDeleteChatWithConfirm(chat.id, chat.title, e)}
                                  className="p-1 text-zinc-400 hover:text-red-500 cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Logged Out / Unauthenticated State: Strictly NO new chat, NO search, NO recent chats, NO my bills */
            <div className="flex-1 flex flex-col justify-center px-4 py-8 text-center space-y-4">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] text-zinc-700 dark:text-zinc-300 shadow-xs">
                <UserIcon className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Account Required
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Log in or create an account to start new chats, view recent conversations, and save your bills.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  onClick={() => {
                    setAuthModalOpen(true, 'signin');
                    closeMobileSidebar();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] hover:bg-zinc-100 dark:hover:bg-zinc-800 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 transition cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Log in</span>
                </button>

                <button
                  onClick={() => {
                    setAuthModalOpen(true, 'signup');
                    closeMobileSidebar();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 rounded-[3px] bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 py-1.5 text-xs font-semibold transition cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Sign up</span>
                </button>
              </div>
            </div>
          )}

          {/* Sponsored Ad for free users (suppressed for Plaza Pro) */}
          <AdBanner position="sidebar" />

          {/* Theme / Mood Option in Sidebar */}
          <div className="border-t border-zinc-200 dark:border-zinc-800 p-2.5 bg-[#f4f4f5] dark:bg-[#18181b]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isDarkMode ? (
                  <Moon className="h-4 w-4 text-zinc-300" />
                ) : (
                  <Sun className="h-4 w-4 text-zinc-700" />
                )}
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Theme / Mood
                  </span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    {isDarkMode ? 'Dark mode' : 'Light mode'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleDarkMode}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#121214] hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition cursor-pointer shadow-xs"
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label="Toggle theme mode"
              >
                {isDarkMode ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-zinc-200" />
                    <span>Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-zinc-800" />
                    <span>Dark</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* User Profile Card (only shown when logged in) */}
          {user && (
            <div className="border-t border-zinc-200 dark:border-zinc-800 p-3 bg-white dark:bg-[#121214]">
              <div className="flex items-center justify-between">
                <div
                  onClick={() => {
                    setCurrentView('settings');
                    closeMobileSidebar();
                  }}
                  className="flex items-center gap-2 min-w-0 cursor-pointer flex-1"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full overflow-hidden border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                    ) : (
                      <UserIcon className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {user.name}
                    </p>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                      {user.email || user.id}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setSettingsModalOpen(true);
                      closeMobileSidebar();
                    }}
                    className="p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-[3px] cursor-pointer"
                    title="Settings"
                  >
                    <Settings className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={handleLogoutWithConfirm}
                    className="p-1.5 text-zinc-400 hover:text-red-500 rounded-[3px] cursor-pointer"
                    title="Log out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
