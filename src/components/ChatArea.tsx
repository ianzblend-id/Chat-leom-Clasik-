import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Phone,
  Video,
  MoreVertical,
  Smile,
  Paperclip,
  Mic,
  Send,
  Check,
  CheckCheck,
  Search,
  X,
  Info,
  BellOff,
  Bell,
  Trash2,
  Pin,
  Archive,
  Reply,
  Forward,
  Pencil,
  CornerUpRight,
  FileText,
  Play,
  Pause,
  Square,
  Lock,
  ChevronDown,
  MapPin,
  Navigation,
  ExternalLink,
  Zap,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';
import {
  BubbleTheme,
  ChatDoc,
  LocalMediaEntry,
  MessageDoc,
  REACTION_META,
  ReactionKey,
  UserPublic,
  formatClockOnly,
  formatDateDivider,
  formatDuration,
  formatFileSize,
  formatLastSeen,
} from '../types/chat';
import { Avatar } from './Avatar';
import { LemonLogo } from './LemonLogo';
import { LEMON_STICKERS, LemonSticker } from './Stickers';

interface ChatAreaProps {
  currentUid: string;
  chat: ChatDoc | null;
  peerUser: UserPublic | null;
  messages: MessageDoc[];
  localMedia: Record<string, LocalMediaEntry>;
  bubbleTheme: BubbleTheme;
  activeLiveShare: { chatId: string; messageId: string } | null;
  pingCooldownSec: number;
  onBackMobile: () => void;
  onSendMessage: (
    chatId: string,
    payload: {
      kind: 'text' | 'sticker' | 'attachment' | 'voice' | 'location' | 'ping';
      text: string;
      stickerId?: string;
      attachmentName?: string;
      attachmentSize?: string;
      attachmentType?: string;
      voiceDuration?: number;
      locationLat?: number;
      locationLng?: number;
      locationAccuracy?: number;
      isLiveLocation?: boolean;
      liveLocationActive?: boolean;
      replyTo?: { id: string; text: string; senderName: string } | null;
      localMedia?: LocalMediaEntry;
    }
  ) => Promise<void>;
  onSendPing: (chatId: string) => Promise<void>;
  onStopLiveLocation: (chatId: string, messageId: string) => Promise<void>;
  onEditMessage: (chatId: string, messageId: string, newText: string) => Promise<void>;
  onDeleteMessage: (chatId: string, messageId: string) => Promise<void>;
  onToggleReaction: (chatId: string, message: MessageDoc, key: ReactionKey) => Promise<void>;
  onPinMessage: (chatId: string, message: MessageDoc | null) => Promise<void>;
  onForwardRequest: (message: MessageDoc) => void;
  onTypingChange: (chatId: string, isTyping: boolean) => void;
  onStartCall: (peer: UserPublic | null, chatTitle: string, mode: 'voice' | 'video') => void;
  onOpenChatInfo: (chat: ChatDoc, peer: UserPublic | null) => void;
  onToggleMute: (chat: ChatDoc) => void;
  onTogglePinChat: (chat: ChatDoc) => void;
  onToggleArchiveChat: (chat: ChatDoc) => void;
  onToggleFollowChannel: (chat: ChatDoc) => void;
  onOpenSecretChat: () => void;
  onClearHistory: (chatId: string) => void;
  onShowToast: (message: string) => void;
}

const EMOJI_LIST = [
  '😊', '😂', '❤️', '👍', '🙏', '🎉', '🔥', '😍',
  '🤔', '😅', '🙌', '✨', '☕', '🚀', '👌', '🥳',
  '😎', '🤝', '💡', '📌', '✅', '😢', '😆', '🫶',
  '🍋', '🍊', '⚡', '💬', '🎧', '📷',
];

export const ChatArea: React.FC<ChatAreaProps> = ({
  currentUid,
  chat,
  peerUser,
  messages,
  localMedia,
  bubbleTheme,
  activeLiveShare,
  pingCooldownSec,
  onBackMobile,
  onSendMessage,
  onSendPing,
  onStopLiveLocation,
  onEditMessage,
  onDeleteMessage,
  onToggleReaction,
  onPinMessage,
  onForwardRequest,
  onTypingChange,
  onStartCall,
  onOpenChatInfo,
  onToggleMute,
  onTogglePinChat,
  onToggleArchiveChat,
  onToggleFollowChannel,
  onOpenSecretChat,
  onClearHistory,
  onShowToast,
}) => {
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerTab, setPickerTab] = useState<'emoji' | 'sticker'>('emoji');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [locatingMode, setLocatingMode] = useState<'static' | 'live' | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');

  // Reply, Edit & Active Message Menu state
  const [replyTarget, setReplyTarget] = useState<MessageDoc | null>(null);
  const [editingMsg, setEditingMsg] = useState<MessageDoc | null>(null);
  const [activeActionMsgId, setActiveActionMsgId] = useState<string | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordDurationRef = useRef(0);
  const cancelRecordRef = useRef(false);

  // Audio playback state
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const isTypingActiveRef = useRef(false);

  const isPeerTyping = Boolean(
    chat && chat.typingUid && chat.typingUid !== currentUid
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat?.id, messages.length, isPeerTyping]);

  useEffect(() => {
    setShowMenu(false);
    setShowPicker(false);
    setShowAttachMenu(false);
    setShowInChatSearch(false);
    setInChatQuery('');
    setReplyTarget(null);
    setEditingMsg(null);
    setActiveActionMsgId(null);
    isTypingActiveRef.current = false;
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  }, [chat?.id]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowPicker(false);
      }
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setShowAttachMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = '24px';
    const nextHeight = Math.max(24, Math.min(el.scrollHeight, 120));
    el.style.height = `${nextHeight}px`;
  }, [inputText]);

  const handleTextChange = (val: string) => {
    setInputText(val);
    if (!chat || chat.type === 'saved' || chat.type === 'channel' || editingMsg) return;

    if (val.trim().length > 0) {
      if (!isTypingActiveRef.current) {
        isTypingActiveRef.current = true;
        onTypingChange(chat.id, true);
      }
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = window.setTimeout(() => {
        isTypingActiveRef.current = false;
        onTypingChange(chat.id, false);
      }, 2500);
    } else if (isTypingActiveRef.current) {
      isTypingActiveRef.current = false;
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }
      onTypingChange(chat.id, false);
    }
  };

  const handleSubmit = async () => {
    if (!chat || sending) return;
    const trimmed = inputText.trim();
    if (!trimmed) return;

    setSending(true);
    const currentReply = replyTarget;
    const currentEdit = editingMsg;

    setInputText('');
    setShowPicker(false);
    setReplyTarget(null);
    setEditingMsg(null);

    if (isTypingActiveRef.current) {
      isTypingActiveRef.current = false;
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }
    }

    if (inputRef.current) {
      inputRef.current.style.height = '24px';
    }

    try {
      if (currentEdit) {
        await onEditMessage(chat.id, currentEdit.id, trimmed);
      } else {
        await onSendMessage(chat.id, {
          kind: 'text',
          text: trimmed,
          replyTo: currentReply
            ? {
                id: currentReply.id,
                text: currentReply.text || `[${currentReply.kind}]`,
                senderName: currentReply.senderName,
              }
            : null,
        });
      }
    } catch {
      setInputText(trimmed);
      onShowToast('Gagal mengirim pesan. Periksa koneksi internet Anda.');
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleSendSticker = async (stickerId: string, label: string) => {
    if (!chat || sending) return;
    setShowPicker(false);
    setSending(true);
    try {
      await onSendMessage(chat.id, {
        kind: 'sticker',
        text: `Stiker ${label}`,
        stickerId,
        replyTo: replyTarget
          ? {
              id: replyTarget.id,
              text: replyTarget.text || `[${replyTarget.kind}]`,
              senderName: replyTarget.senderName,
            }
          : null,
      });
      setReplyTarget(null);
    } finally {
      setSending(false);
    }
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !chat) return;

    const isImage = file.type.startsWith('image/');
    const previewUrl = isImage ? URL.createObjectURL(file) : undefined;
    const sizeText = formatFileSize(file.size);

    try {
      await onSendMessage(chat.id, {
        kind: 'attachment',
        text: isImage ? `Foto: ${file.name}` : `Berkas: ${file.name}`,
        attachmentName: file.name.slice(0, 160),
        attachmentSize: sizeText,
        attachmentType: file.type || 'application/octet-stream',
        localMedia: { previewUrl },
        replyTo: replyTarget
          ? {
              id: replyTarget.id,
              text: replyTarget.text || `[${replyTarget.kind}]`,
              senderName: replyTarget.senderName,
            }
          : null,
      });
      setReplyTarget(null);
      onShowToast('Pratinjau lokal dikirim (Firebase Storage belum aktif).');
    } catch {
      onShowToast('Gagal mengirim lampiran.');
    }
  };

  const handleShareLocation = (isLive: boolean) => {
    if (!chat || sending || locatingMode) return;
    setShowAttachMenu(false);

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      onShowToast('Layanan lokasi (Geolocation) tidak tersedia di peramban ini.');
      return;
    }

    setLocatingMode(isLive ? 'live' : 'static');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy = Number.isFinite(pos.coords.accuracy)
          ? Math.min(100000, Math.max(0, Math.round(pos.coords.accuracy)))
          : 0;
        const currentReply = replyTarget;
        try {
          await onSendMessage(chat.id, {
            kind: 'location',
            text: isLive
              ? `Lokasi langsung (${lat.toFixed(5)}, ${lng.toFixed(5)})`
              : `Lokasi saat ini (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
            locationLat: lat,
            locationLng: lng,
            locationAccuracy: accuracy,
            isLiveLocation: isLive,
            liveLocationActive: isLive,
            replyTo: currentReply
              ? {
                  id: currentReply.id,
                  text: currentReply.text || `[${currentReply.kind}]`,
                  senderName: currentReply.senderName,
                }
              : null,
          });
          setReplyTarget(null);
          if (isLive) {
            onShowToast('Berbagi lokasi langsung dimulai (aktif selama tab tetap terbuka).');
          }
        } catch {
          onShowToast('Gagal mengirim lokasi.');
        } finally {
          setLocatingMode(null);
        }
      },
      (err) => {
        setLocatingMode(null);
        if (err.code === 1) {
          onShowToast(
            'Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser Anda untuk Sharelok.'
          );
        } else if (err.code === 2) {
          onShowToast(
            'Posisi lokasi tidak tersedia. Pastikan GPS atau layanan lokasi perangkat aktif.'
          );
        } else if (err.code === 3) {
          onShowToast(
            'Waktu permintaan lokasi habis. Coba lagi di area dengan sinyal lebih baik.'
          );
        } else {
          onShowToast('Gagal mengambil lokasi perangkat Anda.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 5000,
      }
    );
  };

  const handleStartRecording = async () => {
    if (!chat) return;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      onShowToast('Perekam suara belum tersedia di peramban ini.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recordChunksRef.current = [];
      cancelRecordRef.current = false;
      recordDurationRef.current = 0;
      setRecordSeconds(0);
      setIsRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setIsRecording(false);
        if (cancelRecordRef.current) return;

        const duration = Math.max(1, recordDurationRef.current);
        const blob = new Blob(recordChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(blob);

        await onSendMessage(chat.id, {
          kind: 'voice',
          text: `Pesan suara (${formatDuration(duration)})`,
          voiceDuration: duration,
          localMedia: { audioUrl },
          replyTo: replyTarget
            ? {
                id: replyTarget.id,
                text: replyTarget.text || `[${replyTarget.kind}]`,
                senderName: replyTarget.senderName,
              }
            : null,
        });
        setReplyTarget(null);
      };

      recorder.start();
      recordTimerRef.current = window.setInterval(() => {
        recordDurationRef.current += 1;
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      onShowToast('Izin mikrofon ditolak atau tidak tersedia — pesan suara belum aktif.');
    }
  };

  const handleStopRecording = (cancel: boolean) => {
    cancelRecordRef.current = cancel;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      setIsRecording(false);
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
    }
  };

  const handleTogglePlayVoice = (msgId: string, audioUrl?: string) => {
    if (!audioUrl) {
      onShowToast('Audio hanya tersedia pada sesi lokal pengirim (Storage belum aktif).');
      return;
    }

    if (playingMsgId === msgId && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setPlayingMsgId(null);
      return;
    }

    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }

    const audio = new Audio(audioUrl);
    audioPlayerRef.current = audio;
    setPlayingMsgId(msgId);
    audio.onended = () => setPlayingMsgId(null);
    void audio.play().catch(() => {
      setPlayingMsgId(null);
      onShowToast('Gagal memutar pesan suara.');
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleInsertEmoji = (emoji: string) => {
    handleTextChange(inputText + emoji);
    inputRef.current?.focus();
  };

  const scrollToMessage = (msgId: string) => {
    const el = document.getElementById(`msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  if (!chat) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center chat-wallpaper px-6 text-center relative">
        <div className="bg-[#16171B]/95 backdrop-blur-md px-6 py-6 rounded-2xl shadow-xl border border-zinc-800 max-w-sm flex flex-col items-center">
          <LemonLogo size="lg" className="mb-4" />
          <p className="text-base font-semibold text-white">
            Pilih percakapan untuk mulai mengobrol
          </p>
          <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
            Semua chat pribadi, grup, channel, dan Pesan Tersimpan tersinkron secara real-time.
          </p>
          <button
            type="button"
            onClick={onBackMobile}
            className="md:hidden mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Chat</span>
          </button>
        </div>
      </main>
    );
  }

  const isSaved = chat.type === 'saved';
  const isGroup = chat.type === 'group';
  const isChannel = chat.type === 'channel';
  const isParticipant = chat.participantIds.includes(currentUid);
  const canPost = !isChannel || chat.ownerId === currentUid;

  const title = isSaved
    ? 'Pesan Tersimpan'
    : isGroup || isChannel
      ? chat.title
      : peerUser?.displayName || 'Pengguna';

  const initials = isSaved
    ? 'PT'
    : isGroup || isChannel
      ? chat.title.slice(0, 2).toUpperCase()
      : peerUser?.initials || 'LC';

  const avatarColor = isSaved
    ? '#EA580C'
    : isGroup || isChannel
      ? chat.avatarColor || '#F97316'
      : peerUser?.avatarColor || '#F97316';

  const isMuted = chat.mutedBy.includes(currentUid);
  const isPinned = chat.pinnedBy.includes(currentUid);
  const isArchived = chat.archivedBy.includes(currentUid);

  const statusText = isSaved
    ? 'Pesan Tersimpan · Catatan Cloud'
    : isChannel
      ? `Channel · ${chat.participantIds.length} pengikut`
      : isPeerTyping
        ? isGroup && chat.typingName
          ? `${chat.typingName} sedang mengetik...`
          : 'sedang mengetik...'
        : isGroup
          ? `Grup · ${chat.participantIds.length} anggota`
          : peerUser
            ? peerUser.statusMessage
              ? `${formatLastSeen(peerUser.isOnline, peerUser.lastSeen)} · ${peerUser.statusMessage}`
              : formatLastSeen(peerUser.isOnline, peerUser.lastSeen)
            : 'offline';

  const isStatusHighlighted =
    !isSaved &&
    !isChannel &&
    (isPeerTyping || (!isGroup && Boolean(peerUser?.isOnline)));

  const trimmedSearch = inChatQuery.trim().toLowerCase();
  const visibleMessages = trimmedSearch
    ? messages.filter((m) => m.text.toLowerCase().includes(trimmedSearch))
    : messages;

  const outgoingBubbleClasses =
    bubbleTheme === 'amber'
      ? 'bg-[#9A3412] text-white border border-orange-500/25'
      : 'bg-[#C2410C] text-white border border-orange-400/25';

  return (
    <main className="flex-1 flex flex-col h-full min-w-0 relative chat-wallpaper">
      {/* BlackBerry x Telegram Crisp Black Header */}
      <header className="h-[64px] shrink-0 bg-[#0B0C0F] border-b-2 border-[#F97316]/50 px-2 sm:px-4 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Kembali ke daftar chat"
            className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-[#F97316] hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onOpenChatInfo(chat, peerUser)}
            className="flex items-center gap-3 min-w-0 text-left py-1 px-1.5 rounded-xl hover:bg-zinc-800/60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F97316]"
          >
            <Avatar
              initials={initials}
              color={avatarColor}
              size="md"
              chatType={chat.type}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-[15px] font-semibold text-white truncate">
                  {title}
                </h2>
                {isMuted && (
                  <BellOff className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                )}
              </div>
              <p
                className={`text-xs truncate ${
                  isStatusHighlighted
                    ? 'text-[#FB923C] font-medium'
                    : 'text-zinc-400'
                }`}
              >
                {statusText}
              </p>
            </div>
          </button>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-1 shrink-0 relative" ref={menuRef}>
          {isChannel && chat.ownerId !== currentUid && (
            <button
              type="button"
              onClick={() => onToggleFollowChannel(chat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isParticipant
                  ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                  : 'bg-[#F97316] hover:bg-[#EA580C] text-white'
              }`}
            >
              {isParticipant ? 'Mengikuti' : 'Ikuti Channel'}
            </button>
          )}

          {(chat.type === 'direct' || chat.type === 'group') && (
            <button
              type="button"
              disabled={pingCooldownSec > 0 || sending}
              onClick={() => void onSendPing(chat.id)}
              aria-label={
                pingCooldownSec > 0
                  ? `Tunggu ${pingCooldownSec} detik untuk PING lagi`
                  : 'Kirim PING!!!'
              }
              title={
                pingCooldownSec > 0
                  ? `Jeda anti-spam: ${pingCooldownSec} detik`
                  : 'Kirim PING!!! khas BBM'
              }
              className={`h-8.5 px-2.5 rounded-xl text-xs font-black tracking-wider flex items-center gap-1 whitespace-nowrap shrink-0 transition-all ${
                pingCooldownSec > 0
                  ? 'bg-red-950/80 text-red-200 border border-red-700/60 cursor-not-allowed'
                  : 'bg-[#DC2626] hover:bg-[#B91C1C] active:scale-95 text-white border border-red-400/60 shadow-sm cursor-pointer'
              }`}
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>{pingCooldownSec > 0 ? `PING (${pingCooldownSec}d)` : 'PING!!!'}</span>
            </button>
          )}

          {chat.type === 'direct' && (
            <>
              <button
                type="button"
                onClick={() => onStartCall(peerUser, title, 'voice')}
                aria-label="Panggilan suara (tampilan saja)"
                title="Panggilan suara (belum aktif)"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#F97316] hover:bg-[#F97316]/15 transition-colors cursor-pointer"
              >
                <Phone className="w-4.5 h-4.5" />
              </button>
              <button
                type="button"
                onClick={() => onStartCall(peerUser, title, 'video')}
                aria-label="Panggilan video (tampilan saja)"
                title="Panggilan video (belum aktif)"
                className="hidden sm:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-xl text-[#F97316] hover:bg-[#F97316]/15 transition-colors cursor-pointer"
              >
                <Video className="w-4.5 h-4.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowMenu((prev) => !prev)}
            aria-label="Menu lainnya"
            aria-expanded={showMenu}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-[#F97316] hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-12 w-60 rounded-xl bg-[#18191E] shadow-2xl border border-zinc-700 py-1.5 z-30">
              <button
                type="button"
                onClick={() => {
                  setShowInChatSearch(true);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4 text-[#F97316]" />
                <span>Cari di Chat</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenChatInfo(chat, peerUser);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
              >
                <Info className="w-4 h-4 text-[#F97316]" />
                <span>{isGroup ? 'Info Grup & Anggota' : isChannel ? 'Info Channel' : 'Info Kontak'}</span>
              </button>

              {isParticipant && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePinChat(chat);
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                  >
                    <Pin className="w-4 h-4 text-[#F97316]" />
                    <span>{isPinned ? 'Lepas Sematan' : 'Sematkan Chat'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleArchiveChat(chat);
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                  >
                    <Archive className="w-4 h-4 text-[#F97316]" />
                    <span>{isArchived ? 'Keluarkan dari Arsip' : 'Arsipkan Chat'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleMute(chat);
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                  >
                    {isMuted ? (
                      <>
                        <Bell className="w-4 h-4 text-[#F97316]" />
                        <span>Bunyikan Notifikasi</span>
                      </>
                    ) : (
                      <>
                        <BellOff className="w-4 h-4 text-[#F97316]" />
                        <span>Bisukan Notifikasi</span>
                      </>
                    )}
                  </button>
                </>
              )}

              {chat.type === 'direct' && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenSecretChat();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Lock className="w-4 h-4 text-zinc-400" />
                    <span>Obrolan Rahasia</span>
                  </span>
                  <span className="text-[10px] text-zinc-400">Belum aktif</span>
                </button>
              )}

              {canPost && isParticipant && (
                <>
                  <div className="my-1 border-t border-zinc-800" />
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory(chat.id);
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-950/40 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Bersihkan Riwayat</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Pinned Message Banner */}
      {chat.pinnedMessageId && chat.pinnedMessageText && (
        <div className="bg-[#16171B]/95 backdrop-blur-sm border-b border-zinc-800 px-4 py-2 flex items-center justify-between gap-3 z-10">
          <button
            type="button"
            onClick={() => scrollToMessage(chat.pinnedMessageId)}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          >
            <Pin className="w-4 h-4 text-[#F97316] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#FB923C]">
                Pesan Disematkan
              </p>
              <p className="text-xs text-zinc-300 truncate">
                {chat.pinnedMessageText}
              </p>
            </div>
          </button>
          {canPost && isParticipant && (
            <button
              type="button"
              onClick={() => void onPinMessage(chat.id, null)}
              aria-label="Lepas pesan yang disematkan"
              className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* In-chat Search Bar */}
      {showInChatSearch && (
        <div className="bg-[#16171B]/95 backdrop-blur-sm border-b border-zinc-800 px-4 py-2 flex items-center gap-2 z-10">
          <Search className="w-4 h-4 text-[#F97316] shrink-0" />
          <input
            type="text"
            value={inChatQuery}
            onChange={(e) => setInChatQuery(e.target.value)}
            placeholder="Cari pesan dalam percakapan ini..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          {inChatQuery && (
            <span className="text-xs text-zinc-400 tabular-nums">
              {visibleMessages.length} ditemukan
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setShowInChatSearch(false);
              setInChatQuery('');
            }}
            aria-label="Tutup pencarian dalam chat"
            className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Message List */}
      <div
        className="flex-1 overflow-y-auto px-3 sm:px-6 lg:px-10 py-4"
        onClick={() => setActiveActionMsgId(null)}
      >
        <div className="max-w-3xl mx-auto flex flex-col gap-1.5">
          {visibleMessages.length === 0 ? (
            <div className="my-12 mx-auto bg-[#16171B]/90 backdrop-blur-sm border border-zinc-800 px-5 py-3.5 rounded-2xl text-center shadow-sm">
              <p className="text-sm text-zinc-300">
                {trimmedSearch
                  ? 'Tidak ada pesan yang cocok dengan pencarian.'
                  : isSaved
                    ? 'Simpan catatan, tautan, atau pengingat pribadi Anda di sini.'
                    : isChannel
                      ? 'Belum ada postingan di channel ini.'
                      : 'Belum ada pesan. Kirim pesan pertama untuk memulai obrolan!'}
              </p>
            </div>
          ) : (
            visibleMessages.map((msg, index) => {
              const prevMsg = visibleMessages[index - 1];
              const nextMsg = visibleMessages[index + 1];
              const dateLabel = formatDateDivider(msg.createdAt);
              const prevDateLabel = prevMsg ? formatDateDivider(prevMsg.createdAt) : null;
              const nextDateLabel = nextMsg ? formatDateDivider(nextMsg.createdAt) : null;

              const showDateDivider = !prevMsg || prevDateLabel !== dateLabel;
              const isLastInGroup =
                !nextMsg || nextMsg.senderId !== msg.senderId || nextDateLabel !== dateLabel;
              const isMe = !isChannel && msg.senderId === currentUid;
              const canDelete =
                msg.senderId === currentUid ||
                chat.ownerId === currentUid ||
                (chat.type === 'direct' && isParticipant);
              const canEdit = msg.senderId === currentUid && msg.kind === 'text';

              const media = localMedia[msg.id];
              const isPlaying = playingMsgId === msg.id;

              const activeReactions = REACTION_META.filter(
                (r) => (msg.reactions?.[r.key]?.length || 0) > 0
              );

              const showActionMenu = activeActionMsgId === msg.id;

              return (
                <React.Fragment key={msg.id}>
                  {showDateDivider && (
                    <div className="flex justify-center my-3">
                      <span className="px-3.5 py-1 rounded-full text-xs font-medium bg-[#1B1D22]/90 border border-zinc-800 text-zinc-300 select-none">
                        {dateLabel}
                      </span>
                    </div>
                  )}

                  <div
                    id={`msg-${msg.id}`}
                    className={`group flex flex-col ${
                      isChannel
                        ? 'items-start'
                        : isMe
                          ? 'items-end'
                          : 'items-start'
                    } ${isLastInGroup ? 'mb-2' : ''}`}
                  >
                    <div className="relative max-w-[86%] sm:max-w-[74%]">
                      {/* Crisp BlackBerry x Telegram Message Bubble */}
                      <div
                        className={`relative px-3.5 py-2 shadow-sm text-[14.5px] leading-relaxed break-words ${
                          msg.kind === 'sticker'
                            ? 'bg-transparent shadow-none px-1 py-1'
                            : msg.kind === 'ping'
                              ? `bg-[#DC2626] text-white border border-red-400/70 shadow-md shadow-red-950/35 ${
                                  !isMe ? 'ping-shake' : ''
                                } ${
                                  isLastInGroup
                                    ? isMe
                                      ? 'rounded-xl rounded-br-xs'
                                      : 'rounded-xl rounded-bl-xs'
                                    : 'rounded-xl'
                                }`
                              : isMe
                                ? `${outgoingBubbleClasses} ${
                                    isLastInGroup ? 'rounded-xl rounded-br-xs' : 'rounded-xl'
                                  }`
                                : `bg-[#212329] text-zinc-100 border border-zinc-700/60 ${
                                    isLastInGroup ? 'rounded-xl rounded-bl-xs' : 'rounded-xl'
                                  }`
                        }`}
                      >
                        {/* Quick Action Trigger on hover */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveActionMsgId((cur) => (cur === msg.id ? null : msg.id));
                          }}
                          aria-label="Opsi pesan"
                          className={`opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute top-1.5 ${
                            isMe ? '-left-8' : '-right-8'
                          } w-7 h-7 rounded-lg bg-[#18191E] border border-zinc-700 text-zinc-300 hover:text-[#F97316] flex items-center justify-center cursor-pointer`}
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>

                        {/* Group / Channel Author Header */}
                        {((isGroup && !isMe) || isChannel) && (
                          <p className="text-xs font-semibold text-[#FB923C] mb-1">
                            {isChannel ? chat.title : msg.senderName}
                          </p>
                        )}

                        {/* Forwarded Label */}
                        {msg.forwardedFromName && (
                          <p
                            className={`text-[11.5px] flex items-center gap-1 mb-1 ${
                              isMe ? 'text-orange-100/90' : 'text-[#FB923C]'
                            }`}
                          >
                            <CornerUpRight className="w-3 h-3 shrink-0" />
                            <span>Diteruskan dari {msg.forwardedFromName}</span>
                          </p>
                        )}

                        {/* Quoted Reply Block */}
                        {msg.replyToId && (
                          <button
                            type="button"
                            onClick={() => scrollToMessage(msg.replyToId)}
                            className={`w-full text-left mb-1.5 px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                              isMe
                                ? 'bg-black/25 border-orange-300/35'
                                : 'bg-black/30 border-[#F97316]/50'
                            }`}
                          >
                            <p className="text-[11px] font-semibold text-[#FDBA74] truncate">
                              {msg.replyToSenderName}
                            </p>
                            <p className="text-xs text-zinc-200/90 truncate">
                              {msg.replyToText}
                            </p>
                          </button>
                        )}

                        {/* Message Body by Kind */}
                        {msg.kind === 'sticker' ? (
                          <div className="flex flex-col items-start">
                            <LemonSticker stickerId={msg.stickerId} size="lg" />
                          </div>
                        ) : msg.kind === 'attachment' ? (
                          <div className="space-y-2">
                            {media?.previewUrl && (
                              <img
                                src={media.previewUrl}
                                alt={msg.attachmentName}
                                className="max-h-56 rounded-xl object-cover border border-white/10"
                              />
                            )}
                            <div className="flex items-center gap-2.5 bg-black/20 rounded-xl px-3 py-2">
                              <div className="w-9 h-9 rounded-lg bg-[#F97316]/20 text-[#FB923C] flex items-center justify-center shrink-0">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {msg.attachmentName}
                                </p>
                                <p className="text-[11px] opacity-80">
                                  {msg.attachmentSize} · Pratinjau lokal (Storage belum aktif)
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : msg.kind === 'voice' ? (
                          <div className="flex items-center gap-3 min-w-[200px] py-0.5">
                            <button
                              type="button"
                              onClick={() => handleTogglePlayVoice(msg.id, media?.audioUrl)}
                              aria-label={isPlaying ? 'Jeda suara' : 'Putar pesan suara'}
                              className="w-9 h-9 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              {isPlaying ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4 translate-x-[1px]" />
                              )}
                            </button>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-0.5 h-4">
                                {[35, 70, 50, 90, 60, 80, 40, 75, 55, 65, 45, 85].map(
                                  (h, i) => (
                                    <span
                                      key={i}
                                      className="w-1 rounded-full bg-orange-200/75"
                                      style={{ height: `${Math.max(25, h)}%` }}
                                    />
                                  )
                                )}
                              </div>
                              <p className="text-[11px] opacity-85 tabular-nums mt-0.5">
                                {formatDuration(msg.voiceDuration)} ·{' '}
                                {media?.audioUrl ? 'Audio lokal sesi ini' : 'Suara lokal'}
                              </p>
                            </div>
                          </div>
                        ) : msg.kind === 'ping' ? (
                          <div className="flex items-center gap-2 py-0.5 pr-1">
                            <span className="w-7 h-7 rounded-lg bg-black/25 flex items-center justify-center shrink-0">
                              <Zap className="w-4 h-4 fill-current text-white" />
                            </span>
                            <span className="text-[16px] font-black tracking-widest uppercase">
                              PING!!!
                            </span>
                          </div>
                        ) : msg.kind === 'location' ? (
                          <div className="w-64 sm:w-72 space-y-2 py-0.5">
                            {/* Location Status Header */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {msg.isLiveLocation ? (
                                  <span
                                    className={`w-2 h-2 rounded-full shrink-0 ${
                                      msg.liveLocationActive
                                        ? 'bg-emerald-400 animate-pulse'
                                        : 'bg-zinc-400'
                                    }`}
                                  />
                                ) : (
                                  <MapPin className="w-3.5 h-3.5 text-[#FB923C] shrink-0" />
                                )}
                                <span className="text-xs font-bold truncate">
                                  {msg.isLiveLocation
                                    ? msg.liveLocationActive
                                      ? 'Lokasi Langsung · Aktif'
                                      : 'Lokasi Langsung · Berakhir'
                                    : 'Sharelok · Lokasi Saat Ini'}
                                </span>
                              </div>
                              {msg.locationAccuracy > 0 && (
                                <span className="text-[10.5px] font-mono bg-black/30 px-1.5 py-0.5 rounded text-zinc-200 shrink-0">
                                  ± {Math.round(msg.locationAccuracy)} m
                                </span>
                              )}
                            </div>

                            {/* Custom Mini Map Preview SVG */}
                            <div className="relative h-32 w-full rounded-xl overflow-hidden bg-[#0E1015] border border-white/15">
                              <svg
                                viewBox="0 0 280 128"
                                className="w-full h-full block"
                                aria-hidden="true"
                              >
                                <defs>
                                  <pattern
                                    id={`grid-${msg.id}`}
                                    width="24"
                                    height="24"
                                    patternUnits="userSpaceOnUse"
                                  >
                                    <path
                                      d="M 24 0 L 0 0 0 24"
                                      fill="none"
                                      stroke="#27272A"
                                      strokeWidth="0.9"
                                    />
                                  </pattern>
                                </defs>
                                <rect width="280" height="128" fill="#12141A" />
                                <rect width="280" height="128" fill={`url(#grid-${msg.id})`} />
                                {/* Stylized roads */}
                                <path
                                  d="M-10 38 L290 88 M45 -10 L105 138 M190 -10 L155 138 M-10 98 L290 32"
                                  stroke="#2D313B"
                                  strokeWidth="6"
                                  fill="none"
                                  strokeLinecap="round"
                                />
                                <path
                                  d="M-10 38 L290 88 M190 -10 L155 138"
                                  stroke="#F97316"
                                  strokeOpacity="0.35"
                                  strokeWidth="1.5"
                                  strokeDasharray="4 4"
                                  fill="none"
                                />
                                {/* Radar rings around pin */}
                                <circle
                                  cx="140"
                                  cy="60"
                                  r="28"
                                  fill="#F97316"
                                  fillOpacity="0.12"
                                  stroke="#F97316"
                                  strokeOpacity="0.35"
                                  strokeWidth="1"
                                />
                                <circle
                                  cx="140"
                                  cy="60"
                                  r="13"
                                  fill="#F97316"
                                  fillOpacity="0.22"
                                />
                              </svg>

                              {/* Center Pin Marker */}
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-9 h-9 rounded-full bg-[#F97316] border-2 border-white shadow-lg flex items-center justify-center -translate-y-1">
                                  <MapPin className="w-4.5 h-4.5 text-white fill-white/25" />
                                </div>
                              </div>

                              {/* Coordinate Tag */}
                              <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/75 border border-zinc-700/80 text-[10.5px] font-mono text-zinc-100">
                                {msg.locationLat.toFixed(5)}, {msg.locationLng.toFixed(5)}
                              </div>
                            </div>

                            {msg.isLiveLocation && msg.liveLocationActive && (
                              <p className="text-[11px] text-orange-100/85 leading-snug">
                                Posisi diperbarui berkala selama tab pengirim terbuka.
                              </p>
                            )}

                            {/* Google Maps Anchor + Stop Live Action */}
                            <div className="flex items-center gap-2 pt-0.5">
                              <a
                                href={`https://maps.google.com/?q=${msg.locationLat},${msg.locationLng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold text-white transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-[#FB923C]" />
                                <span>Buka di Google Maps</span>
                              </a>
                              {isMe && msg.isLiveLocation && msg.liveLocationActive && (
                                <button
                                  type="button"
                                  onClick={() => void onStopLiveLocation(chat.id, msg.id)}
                                  className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-600 text-xs font-semibold text-[#FB923C] cursor-pointer shrink-0"
                                >
                                  Hentikan
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="whitespace-pre-wrap">{msg.text}</span>
                        )}

                        {/* Timestamp + Edited + BBM D/R Indicator + Checkmarks */}
                        <span
                          className={`inline-flex items-center gap-1.5 float-right ml-2.5 mt-1.5 text-[11px] tabular-nums select-none ${
                            msg.kind === 'sticker'
                              ? 'bg-[#111216]/90 border border-zinc-800 px-2 py-0.5 rounded-lg text-zinc-300'
                              : isMe
                                ? 'text-orange-100/90'
                                : 'text-zinc-400'
                          }`}
                        >
                          {msg.edited && <span>diedit ·</span>}
                          <span>{formatClockOnly(msg.createdAt)}</span>
                          {isMe && (
                            <span
                              title={
                                msg.status === 'read'
                                  ? 'R — Dibaca'
                                  : 'D — Terkirim / Diterima'
                              }
                              aria-label={msg.status === 'read' ? 'Dibaca (R)' : 'Terkirim (D)'}
                              className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-sm font-mono text-[10px] font-bold leading-4 ${
                                msg.status === 'read'
                                  ? 'bg-[#0A0B0D]/75 text-[#FB923C] border border-[#F97316]/60'
                                  : 'bg-black/30 text-orange-100/90 border border-white/20'
                              }`}
                            >
                              <span>{msg.status === 'read' ? 'R' : 'D'}</span>
                              {msg.status === 'read' ? (
                                <CheckCheck className="w-3 h-3 text-[#FB923C]" />
                              ) : (
                                <Check className="w-3 h-3 text-orange-200/80" />
                              )}
                            </span>
                          )}
                        </span>
                      </div>

                      {/* Reactions Row */}
                      {activeReactions.length > 0 && (
                        <div
                          className={`flex flex-wrap gap-1 mt-1 ${
                            isMe ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {activeReactions.map((r) => {
                            const list = msg.reactions?.[r.key] || [];
                            const hasMine = list.includes(currentUid);
                            return (
                              <button
                                key={r.key}
                                type="button"
                                disabled={!isParticipant}
                                onClick={() => void onToggleReaction(chat.id, msg, r.key)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs tabular-nums border transition-colors cursor-pointer ${
                                  hasMine
                                    ? 'bg-[#F97316]/25 border-[#F97316] text-orange-100'
                                    : 'bg-[#1C1D22] border-zinc-700/80 text-zinc-300 hover:border-zinc-500'
                                }`}
                              >
                                <span>{r.emoji}</span>
                                <span>{list.length}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Floating Message Context Menu */}
                      {showActionMenu && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`absolute z-30 mt-1 w-56 rounded-2xl bg-[#1C1D22] border border-zinc-700 shadow-2xl p-1.5 ${
                            isMe ? 'right-0' : 'left-0'
                          }`}
                        >
                          {isParticipant && (
                            <div className="flex items-center justify-between px-2 py-1.5 border-b border-zinc-800 mb-1">
                              {REACTION_META.map((r) => (
                                <button
                                  key={r.key}
                                  type="button"
                                  title={r.label}
                                  onClick={() => {
                                    void onToggleReaction(chat.id, msg, r.key);
                                    setActiveActionMsgId(null);
                                  }}
                                  className="w-8 h-8 rounded-full hover:bg-zinc-800 flex items-center justify-center text-base cursor-pointer"
                                >
                                  {r.emoji}
                                </button>
                              ))}
                            </div>
                          )}

                          {canPost && isParticipant && (
                            <button
                              type="button"
                              onClick={() => {
                                setReplyTarget(msg);
                                setEditingMsg(null);
                                setActiveActionMsgId(null);
                                inputRef.current?.focus();
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                            >
                              <Reply className="w-3.5 h-3.5 text-[#F97316]" />
                              <span>Balas</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onForwardRequest(msg);
                              setActiveActionMsgId(null);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                          >
                            <Forward className="w-3.5 h-3.5 text-[#F97316]" />
                            <span>Teruskan</span>
                          </button>

                          {canPost && isParticipant && (
                            <button
                              type="button"
                              onClick={() => {
                                void onPinMessage(
                                  chat.id,
                                  chat.pinnedMessageId === msg.id ? null : msg
                                );
                                setActiveActionMsgId(null);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                            >
                              <Pin className="w-3.5 h-3.5 text-[#F97316]" />
                              <span>
                                {chat.pinnedMessageId === msg.id
                                  ? 'Lepas Sematan Pesan'
                                  : 'Sematkan Pesan'}
                              </span>
                            </button>
                          )}

                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMsg(msg);
                                setReplyTarget(null);
                                setInputText(msg.text);
                                setActiveActionMsgId(null);
                                inputRef.current?.focus();
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#F97316]" />
                              <span>Edit Pesan</span>
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteMessage(chat.id, msg.id);
                                setActiveActionMsgId(null);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus Pesan</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })
          )}

          {/* Live Peer Typing Indicator Bubble */}
          {isPeerTyping && (
            <div className="flex justify-start mt-1 mb-1.5">
              <div className="bg-[#24262C] border border-zinc-700/40 px-4 py-3 rounded-2xl rounded-bl-xs shadow-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#F97316] typing-dot" />
                <span className="w-2 h-2 rounded-full bg-[#F97316] typing-dot" />
                <span className="w-2 h-2 rounded-full bg-[#F97316] typing-dot" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Bottom Bar: Channel Subscriber View vs Message Composer */}
      {!canPost ? (
        <div className="shrink-0 bg-[#141518] border-t border-zinc-800/90 px-4 py-3 flex items-center justify-center gap-3 z-20">
          {!isParticipant ? (
            <button
              type="button"
              onClick={() => onToggleFollowChannel(chat)}
              className="w-full max-w-md h-11 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold cursor-pointer"
            >
              Ikuti Channel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onToggleMute(chat)}
              className="w-full max-w-md h-11 rounded-xl bg-[#1F2127] hover:bg-[#272A32] text-zinc-200 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              {isMuted ? (
                <>
                  <Bell className="w-4 h-4 text-[#F97316]" />
                  <span>Bunyikan Notifikasi Channel</span>
                </>
              ) : (
                <>
                  <BellOff className="w-4 h-4 text-[#F97316]" />
                  <span>Bisukan Notifikasi Channel</span>
                </>
              )}
            </button>
          )}
        </div>
      ) : (
        <div className="shrink-0 bg-[#141518] border-t border-zinc-800/90 px-2.5 sm:px-4 py-2.5 relative z-20">
          {/* Hidden file input for Photo/File attachment */}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => void handleFilePicked(e)}
          />

          {/* Active Live Location Sharing Banner */}
          {activeLiveShare && activeLiveShare.chatId === chat.id && (
            <div className="max-w-3xl mx-auto mb-2 px-3 py-2 rounded-xl bg-[#1F2127] border border-emerald-500/45 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <p className="text-xs text-zinc-200 truncate">
                  Berbagi lokasi langsung aktif (update berkala selama tab terbuka)
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void onStopLiveLocation(activeLiveShare.chatId, activeLiveShare.messageId)
                }
                className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-[#FB923C] shrink-0 cursor-pointer"
              >
                Hentikan
              </button>
            </div>
          )}

          {/* Geolocation Loading Indicator */}
          {locatingMode && (
            <div className="max-w-3xl mx-auto mb-2 px-3 py-2 rounded-xl bg-[#1F2127] border border-[#F97316]/50 flex items-center gap-2 text-xs text-zinc-200">
              <Loader2 className="w-4 h-4 text-[#F97316] animate-spin shrink-0" />
              <span>
                {locatingMode === 'live'
                  ? 'Mengambil titik awal untuk lokasi langsung...'
                  : 'Mengambil lokasi perangkat Anda...'}
              </span>
            </div>
          )}

          {/* Reply / Edit Context Banner */}
          {(replyTarget || editingMsg) && (
            <div className="max-w-3xl mx-auto mb-2 px-3 py-2 rounded-xl bg-[#1F2127] border border-[#F97316]/50 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#FB923C]">
                  {editingMsg
                    ? 'Mengedit pesan'
                    : `Membalas ${replyTarget?.senderName}`}
                </p>
                <p className="text-xs text-zinc-300 truncate">
                  {editingMsg ? editingMsg.text : replyTarget?.text}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReplyTarget(null);
                  setEditingMsg(null);
                  if (editingMsg) setInputText('');
                }}
                aria-label="Batalkan balas atau edit"
                className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Voice Recording Active Bar */}
          {isRecording ? (
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-3 bg-[#1F2127] border border-[#F97316]/60 rounded-2xl px-4 py-2.5">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-sm font-medium text-white tabular-nums">
                  Merekam pesan suara · {formatDuration(recordSeconds)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStopRecording(true)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => handleStopRecording(false)}
                  className="px-4 py-1.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Kirim Suara</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto flex items-end gap-2 relative" ref={pickerRef}>
              {/* Emoji & Lemon Sticker Picker Popover */}
              {showPicker && (
                <div className="absolute bottom-14 left-0 w-76 bg-[#1C1D22] rounded-2xl shadow-2xl border border-zinc-800 p-3 z-30">
                  <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-zinc-800">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPickerTab('emoji')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          pickerTab === 'emoji'
                            ? 'bg-[#F97316] text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Emoji
                      </button>
                      <button
                        type="button"
                        onClick={() => setPickerTab('sticker')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          pickerTab === 'sticker'
                            ? 'bg-[#F97316] text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Stiker Lemon
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPicker(false)}
                      className="text-zinc-400 hover:text-zinc-200 cursor-pointer"
                      aria-label="Tutup pemilih"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {pickerTab === 'emoji' ? (
                    <div className="grid grid-cols-6 gap-1">
                      {EMOJI_LIST.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleInsertEmoji(emoji)}
                          className="h-9 flex items-center justify-center rounded-lg text-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {LEMON_STICKERS.map((stk) => (
                        <button
                          key={stk.id}
                          type="button"
                          onClick={() => void handleSendSticker(stk.id, stk.label)}
                          className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                          <LemonSticker stickerId={stk.id} size="sm" />
                          <span className="text-[11px] text-zinc-300">
                            {stk.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Emoji & Sticker Trigger */}
              <button
                type="button"
                onClick={() => setShowPicker((prev) => !prev)}
                aria-label="Emoji dan stiker"
                title="Emoji & Stiker"
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer shrink-0 ${
                  showPicker
                    ? 'text-[#F97316] bg-[#F97316]/15'
                    : 'text-zinc-400 hover:text-[#F97316] hover:bg-zinc-800/70'
                }`}
              >
                <Smile className="w-5 h-5" />
              </button>

              {/* Spacious Message Input Box */}
              <div className="flex-1 min-h-[46px] flex items-center bg-[#1F2127] rounded-2xl px-4 py-2.5 border border-zinc-700/70 focus-within:border-[#F97316] focus-within:bg-[#23252C] transition-colors">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={inputText}
                  onChange={(e) => handleTextChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={isChannel ? 'Tulis postingan channel...' : 'Pesan'}
                  aria-label="Ketik pesan"
                  className="w-full min-h-[24px] max-h-[120px] resize-none bg-transparent text-[15px] leading-6 text-zinc-100 placeholder:text-zinc-400 focus:outline-none block"
                />
              </div>

              {/* Attachment Popover (Foto/Berkas, Sharelok, Lokasi Langsung) */}
              <div className="relative shrink-0" ref={attachMenuRef}>
                {showAttachMenu && (
                  <div className="absolute bottom-14 right-0 w-72 bg-[#18191E] rounded-2xl shadow-2xl border border-zinc-700 py-1.5 z-30">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAttachMenu(false);
                        fileInputRef.current?.click();
                      }}
                      className="w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-zinc-800/80 transition-colors cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#F97316]/15 text-[#F97316] flex items-center justify-center shrink-0 mt-0.5">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100">Foto / Berkas</p>
                        <p className="text-[11px] text-zinc-400">
                          Pratinjau lokal (Storage belum aktif)
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareLocation(false)}
                      className="w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-zinc-800/80 transition-colors cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#F97316]/15 text-[#F97316] flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100">
                          Lokasi Saat Ini (Sharelok)
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          Kirim koordinat &amp; buka di Google Maps
                        </p>
                      </div>
                    </button>

                    {!isChannel && (
                      <button
                        type="button"
                        onClick={() => handleShareLocation(true)}
                        className="w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-zinc-800/80 transition-colors cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                          <Navigation className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-100">
                            Lokasi Langsung (Live)
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            Update berkala 15 mnt selama tab terbuka
                          </p>
                        </div>
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowAttachMenu((prev) => !prev)}
                  aria-label="Menu lampiran dan lokasi"
                  aria-expanded={showAttachMenu}
                  title="Lampiran &amp; Sharelok"
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                    showAttachMenu
                      ? 'text-[#F97316] bg-[#F97316]/15'
                      : 'text-zinc-400 hover:text-[#F97316] hover:bg-zinc-800/70'
                  }`}
                >
                  <Paperclip className="w-5 h-5" />
                </button>
              </div>

              {/* Mic -> Orange Send Button */}
              {inputText.trim().length > 0 ? (
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSubmit()}
                  aria-label="Kirim pesan"
                  title="Kirim"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-[#F97316] hover:bg-[#EA580C] active:scale-95 disabled:opacity-60 text-white shadow-md shadow-[#F97316]/25 transition-all cursor-pointer shrink-0"
                >
                  <Send className="w-5 h-5 translate-x-[1px]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleStartRecording()}
                  aria-label="Rekam pesan suara"
                  title="Rekam pesan suara"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-zinc-400 hover:text-[#F97316] hover:bg-zinc-800/70 transition-colors cursor-pointer shrink-0"
                >
                  <Mic className="w-5 h-5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
};
