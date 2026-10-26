import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Paperclip,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  FileText,
  Table,
  Check,
  Copy,
  Loader2,
  X,
  Plus,
  Eye,
  Bot,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sendChatApi, generateSpeechApi } from '../services/api';
import { ChatMessage } from '../types';
import { showToast } from '../utils/alerts';
import { MarkdownView } from './MarkdownView';

export const ChatInterface: React.FC = () => {
  const {
    user,
    activeChat,
    activeChatId,
    activeBill,
    language,
    writingStyle,
    setLanguage,
    setWritingStyle,
    appendMessage,
    setIsInspectorOpen,
    setIsUploaderModalOpen,
    saveNewBill,
    selectBill,
  } = useApp();

  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [attachedMimeType, setAttachedMimeType] = useState<string>('image/jpeg');

  // Speech to text
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  // Audio TTS playback
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Copy indicator
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Speech Recognition setup
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;

      if (language === 'ur') recognition.lang = 'ur-PK';
      else if (language === 'ar') recognition.lang = 'ar-SA';
      else if (language === 'hi') recognition.lang = 'hi-IN';
      else if (language === 'es') recognition.lang = 'es-ES';
      else if (language === 'fr') recognition.lang = 'fr-FR';
      else if (language === 'de') recognition.lang = 'de-DE';
      else if (language === 'tr') recognition.lang = 'tr-TR';
      else if (language === 'zh') recognition.lang = 'zh-CN';
      else recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInputMessage(transcript);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
    } catch {
      setSpeechSupported(false);
    }
  }, [language]);

  // Scroll to bottom on message update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages, isLoading]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [inputMessage]);

  const toggleVoiceRecording = () => {
    if (!speechSupported) {
      showToast('Speech recognition not supported in this browser.', 'warning');
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
      } catch (err) {
        console.warn('Speech recognition error:', err);
      }
    }
  };

  const handleAttachImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAttachedMimeType(file.type);
      const reader = new FileReader();
      reader.onload = (ev) => {
        setAttachedImage(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSendMessage = async (customText?: string) => {
    const text = (customText || inputMessage).trim();
    if ((!text && !attachedImage) || !activeChatId || isLoading) return;

    appendMessage(activeChatId, {
      role: 'user',
      content: text,
      imageAttachment: attachedImage || undefined,
    });

    setInputMessage('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    const currentAttachment = attachedImage;
    const currentMimeType = attachedMimeType;
    setAttachedImage(null);
    setIsLoading(true);

    try {
      const currentHistory = (activeChat?.messages || []).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const allMessages = [
        ...currentHistory,
        { role: 'user' as const, content: text },
      ];

      const response = await sendChatApi(
        allMessages,
        activeBill?.extractedData || null,
        currentAttachment,
        currentMimeType,
        language,
        writingStyle
      );

      appendMessage(activeChatId, {
        role: 'assistant',
        content: response.reply,
      });

      if (response.detectedLanguage && response.detectedLanguage !== language) {
        setLanguage(response.detectedLanguage as any);
      }
      if (response.detectedWritingStyle && response.detectedWritingStyle !== writingStyle) {
        setWritingStyle(response.detectedWritingStyle as any);
      }
    } catch (err: any) {
      console.error('Chat send failed:', err);
      appendMessage(activeChatId, {
        role: 'assistant',
        content: `I could not process the question: ${err.message || 'Please check connection and try again.'}`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 2000);
    showToast('Copied to clipboard', 'success');
  };

  const handlePlayTTS = async (message: ChatMessage) => {
    if (playingAudioId === message.id) {
      audioPlayerRef.current?.pause();
      setPlayingAudioId(null);
      return;
    }

    try {
      setPlayingAudioId(message.id);
      const audioUrl = await generateSpeechApi(message.content);
      if (audioUrl) {
        if (!audioPlayerRef.current) audioPlayerRef.current = new Audio();
        audioPlayerRef.current.src = audioUrl;
        audioPlayerRef.current.onended = () => setPlayingAudioId(null);
        await audioPlayerRef.current.play();
      } else {
        fallbackTTS(message.content);
      }
    } catch {
      fallbackTTS(message.content);
    }
  };

  const fallbackTTS = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.slice(0, 300));
      utterance.onend = () => setPlayingAudioId(null);
      utterance.onerror = () => setPlayingAudioId(null);
      window.speechSynthesis.speak(utterance);
    } else {
      setPlayingAudioId(null);
    }
  };

  const messages = activeChat?.messages || [];
  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-full w-full bg-white dark:bg-[#09090b] transition-colors overflow-hidden">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleAttachImage}
        className="hidden"
      />

      {/* Main Conversation Stream */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="max-w-[720px] mx-auto w-full px-3 sm:px-6 py-4 sm:py-8 space-y-4 sm:space-y-6">
          {/* Clean Greeting State when chat is empty */}
          {!hasMessages ? (
            <div className="py-4 sm:py-8 space-y-4 sm:space-y-6">
              {/* Heading */}
              <div className="space-y-1 text-left">
                <h1 className="text-xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {user ? `Hello, ${user.name}` : 'AI Bill Reader'}
                </h1>
                <p className="text-sm sm:text-lg text-zinc-500 dark:text-zinc-400">
                  Upload any utility bill to extract and explain charges.
                </p>
              </div>

              {/* Upload CTA box */}
              <div
                onClick={() => setIsUploaderModalOpen(true)}
                className="flex items-center justify-between p-3 sm:p-3.5 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b] hover:border-zinc-400 dark:hover:border-zinc-600 transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-[3px] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      Upload Bill Document
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      Drag and drop, take photo, or browse file
                    </p>
                  </div>
                </div>
                <span className="shrink-0 ml-2 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 sm:px-2.5 py-1 text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  Upload
                </span>
              </div>
            </div>
          ) : null}

          {/* Active Messages */}
          {messages.map((message) => {
            const isUser = message.role === 'user';
            const billData = message.billDataSnapshot;

            return (
              <div
                key={message.id}
                className={`flex gap-2 sm:gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {/* Assistant Bot Icon */}
                {!isUser && (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 mt-1">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                )}

                <div
                  className={`flex flex-col ${
                    isUser
                      ? 'max-w-[90%] sm:max-w-[85%] rounded-[4px] bg-[#f4f4f5] dark:bg-[#18181b] text-zinc-900 dark:text-zinc-100 px-3.5 sm:px-4 py-2 sm:py-2.5 border border-zinc-200 dark:border-zinc-800'
                      : 'w-full space-y-2 text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {/* User Attached Image */}
                  {message.imageAttachment && (
                    <div className="mb-2 max-w-xs overflow-hidden rounded-[3px] border border-zinc-200 dark:border-zinc-700">
                      <img
                        src={message.imageAttachment}
                        alt="Attached Bill"
                        className="max-h-48 w-full object-cover"
                      />
                    </div>
                  )}

                  {/* Assistant Embedded Bill Summary Card */}
                  {!isUser && billData && (
                    <div className="rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b] p-3 sm:p-3.5 space-y-2.5">
                      {/* Card Header */}
                      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-700/60 pb-2 flex-wrap gap-1">
                        <div className="flex items-center gap-2">
                          <span className="border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 text-[10px] font-bold rounded-[2px] uppercase">
                            {billData.billType}
                          </span>
                          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            {billData.companyName}
                          </span>
                        </div>
                        <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">
                          {billData.confidenceScore}% Confidence ({billData.clarityStatus})
                        </span>
                      </div>

                      {/* Prominent Amounts Row */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
                        <div>
                          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Total Due</span>
                          <p className="text-base font-bold font-mono text-zinc-900 dark:text-white">
                            {billData.totalAmount}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Due Date</span>
                          <p className="text-xs font-semibold text-zinc-900 dark:text-white mt-0.5">
                            {billData.dueDate}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">After Due</span>
                          <p className="text-xs font-semibold text-zinc-900 dark:text-white mt-0.5">
                            {billData.amountAfterDueDate}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Status</span>
                          <p className="text-xs font-semibold text-zinc-900 dark:text-white mt-0.5">
                            {billData.paymentStatus}
                          </p>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 pt-1 border-t border-zinc-200 dark:border-zinc-700/60">
                        <button
                          onClick={() => setIsInspectorOpen(true)}
                          className="flex items-center gap-1.5 rounded-[3px] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-2.5 py-1 text-xs font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200 transition cursor-pointer"
                        >
                          <Table className="h-3 w-3" />
                          <span>View Full Table</span>
                        </button>
                        <button
                          onClick={() => setIsInspectorOpen(true)}
                          className="flex items-center gap-1 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] px-2 py-1 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Original Bill</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Rendered Markdown Typography */}
                  <MarkdownView content={message.content} />

                  {/* Message Action Footer */}
                  {!isUser && (
                    <div className="flex items-center gap-3 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      <button
                        onClick={() => handleCopyMessage(message.id, message.content)}
                        className="flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 transition cursor-pointer"
                        title="Copy message"
                      >
                        {copiedMsgId === message.id ? (
                          <>
                            <Check className="h-3 w-3 text-zinc-900 dark:text-zinc-100" />
                            <span className="text-zinc-900 dark:text-zinc-100">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handlePlayTTS(message)}
                        className="flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 transition cursor-pointer"
                        title="Read aloud"
                      >
                        {playingAudioId === message.id ? (
                          <>
                            <VolumeX className="h-3 w-3 animate-pulse" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3 w-3" />
                            <span>Listen</span>
                          </>
                        )}
                      </button>

                      <span>•</span>
                      <span>
                        {new Date(message.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex gap-2.5 sm:gap-3 items-center">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                <Bot className="h-3.5 w-3.5" />
              </div>
              <div className="flex items-center gap-2 rounded-[3px] border border-zinc-200 dark:border-zinc-800 bg-[#f4f4f5] dark:bg-[#18181b] px-3 py-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Reading document and verifying charges...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Floating Bottom Prompt Box: 4px rounded, monochrome, no emojis */}
      <div className="shrink-0 w-full px-3 sm:px-6 pb-2.5 sm:pb-3 pt-1">
        <div className="max-w-[720px] mx-auto w-full space-y-1.5 sm:space-y-2">
          {/* Attached image preview */}
          {attachedImage && (
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#f4f4f5] dark:bg-[#18181b] rounded-[3px] border border-zinc-200 dark:border-zinc-800 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={attachedImage}
                  alt="Attachment"
                  className="h-7 w-7 rounded-[2px] object-cover border border-zinc-300 dark:border-zinc-700 shrink-0"
                />
                <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                  Bill image attached
                </span>
              </div>
              <button
                onClick={() => setAttachedImage(null)}
                className="p-1 hover:text-red-500 text-zinc-400 dark:text-zinc-500 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Voice recording live status */}
          {isListening && (
            <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-[3px] border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-zinc-100 animate-pulse">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-zinc-900 dark:bg-white animate-ping" />
                <span className="font-semibold">Listening to speech...</span>
              </div>
              <button
                onClick={toggleVoiceRecording}
                className="text-[11px] font-bold underline cursor-pointer"
              >
                Done
              </button>
            </div>
          )}

          {/* Input Box: 4px rounding */}
          <div className="relative flex items-end gap-1 sm:gap-1.5 rounded-[4px] bg-[#f4f4f5] dark:bg-[#18181b] border border-zinc-200 dark:border-zinc-800 p-1 sm:p-1.5 focus-within:border-zinc-400 dark:focus-within:border-zinc-600 transition">
            {/* (+) Attachment & Bill picker */}
            <button
              type="button"
              onClick={() => setIsUploaderModalOpen(true)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800 transition cursor-pointer"
              title="Add Bill Document"
            >
              <Plus className="h-4 w-4" />
            </button>

            {/* Direct image picker button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800 transition cursor-pointer"
              title="Attach File"
            >
              <Paperclip className="h-4 w-4" />
            </button>

            {/* Auto-resizing textarea */}
            <textarea
              ref={textareaRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening
                  ? 'Listening...'
                  : activeBill
                  ? `Ask about ${activeBill.companyName || 'bill'}...`
                  : 'Ask about bills or charges...'
              }
              rows={1}
              className="flex-1 min-w-0 max-h-36 resize-none bg-transparent py-1.5 px-1 text-xs sm:text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
            />

            {/* Voice Microphone */}
            <button
              type="button"
              onClick={toggleVoiceRecording}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] transition cursor-pointer ${
                isListening
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 animate-pulse'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800'
              }`}
              title="Voice Input"
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            {/* Send Button */}
            <button
              type="button"
              disabled={(!inputMessage.trim() && !attachedImage) || isLoading}
              onClick={() => handleSendMessage()}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] transition ${
                inputMessage.trim() || attachedImage
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 cursor-pointer shadow-xs'
                  : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-600 cursor-not-allowed'
              }`}
              title="Send message"
            >
              <ArrowUp className="h-4 w-4 stroke-[2]" />
            </button>
          </div>

          {/* Footnote */}
          <p className="text-[10px] sm:text-[11px] text-center text-zinc-500 dark:text-zinc-400">
            AI Bill Reader verifies charges directly against document text. Anti-hallucination enabled.
          </p>
        </div>
      </div>
    </div>
  );
};
