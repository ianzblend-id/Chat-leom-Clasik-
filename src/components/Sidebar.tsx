import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  X,
  Pin,
  VolumeX,
  Check,
  CheckCheck,
  MessageSquarePlus,
  Users,
  Megaphone,
  UserPlus,
  Archive,
  QrCode,
  Plus,
} from 'lucide-react';
import { ChatDoc, MessageDoc, UserPublic, formatTime } from '../types/chat';
import { Avatar } from './Avatar';
import { LemonLogo } from './LemonLogo';

export type ChatFilterTab = 'all' | 'direct' | 'group' | 'channel' | 'archived';

interface SidebarProps {
  currentUid: string;
  chats: ChatDoc[];
  publicChannels: ChatDoc[];
  usersById: Record<string, UserPublic>;
  messagesByChatId: Record<string, MessageDoc[]>;
  activeChatId: string | null;
  searchQuery: string;
  filterTab: ChatFilterTab;
  onFilterTabChange: (tab: ChatFilterTab) => void;
  onSearchChange: (value: string) => void;
  onSelectChat: (chatId: string) => void;
  onStartDirectChat: (peerUid: string) => void;
  onOpenChannel: (channel: ChatDoc) => void;
  onOpenDrawer: () => void;
  onOpenContacts: (initialTab?: 'contacts' | 'pin') => void;
  onOpenCreateGroup: () => void;
  onOpenCreateChannel: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUid,
  chats,
  publicChannels,
  usersById,
  messagesByChatId,
  activeChatId,
  searchQuery,
  filterTab,
  onFilterTabChange,
  onSearchChange,
  onSelectChat,
  onStartDirectChat,
  onOpenChannel,
  onOpenDrawer,
  onOpenContacts,
  onOpenCreateGroup,
  onOpenCreateChannel,
}) => {
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const createMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (createMenuRef.current && !createMenuRef.current.contains(e.target as Node)) {
        setShowCreateMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const query = searchQuery.trim().toLowerCase();

  const getChatMeta = (chat: ChatDoc) => {
    if (chat.type === 'saved') {
      return {
        title: 'Pesan Tersimpan',
        initials: 'PT',
        color: '#EA580C',
        typeLabel: 'Tersimpan',
      };
    }
    if (chat.type === 'group') {
      const words = chat.title.trim().split(/\s+/).filter(Boolean);
      const initials =
        words.length >= 2
          ? (words[0][0] + words[1][0]).toUpperCase()
          : (chat.title.slice(0, 2) || 'GR').toUpperCase();
      return {
        title: chat.title || 'Grup',
        initials,
        color: chat.avatarColor || '#F97316',
        typeLabel: `Grup · ${chat.participantIds.length} anggota`,
      };
    }
    if (chat.type === 'channel') {
      const words = chat.title.trim().split(/\s+/).filter(Boolean);
      const initials =
        words.length >= 2
          ? (words[0][0] + words[1][0]).toUpperCase()
          : (chat.title.slice(0, 2) || 'CH').toUpperCase();
      return {
        title: chat.title || 'Channel',
        initials,
        color: chat.avatarColor || '#F97316',
        typeLabel: `Channel · ${chat.participantIds.length} pengikut`,
      };
    }
    const peerUid = chat.participantIds.find((id) => id !== currentUid) || currentUid;
    const peer = usersById[peerUid];
    return {
      title: peer?.displayName || 'Pengguna',
      initials: peer?.initials || 'LC',
      color: peer?.avatarColor || '#F97316',
      typeLabel: peer?.pin ? `PIN ${peer.pin}` : 'Chat Pribadi',
    };
  };

  const archivedCount = chats.filter((c) => c.archivedBy.includes(currentUid)).length;

  const sortedChats = [...chats].sort((a, b) => {
    const aPinned = a.pinnedBy.includes(currentUid);
    const bPinned = b.pinnedBy.includes(currentUid);
    if (aPinned && !bPinned) return -1;
    if (!aPinned && bPinned) return 1;
    const aTime = a.lastMessageAt?.toMillis?.() ?? a.updatedAt?.toMillis?.() ?? 0;
    const bTime = b.lastMessageAt?.toMillis?.() ?? b.updatedAt?.toMillis?.() ?? 0;
    return bTime - aTime;
  });

  const filteredChats = sortedChats.filter((chat) => {
    const isArchived = chat.archivedBy.includes(currentUid);
    if (!query) {
      if (filterTab === 'archived') return isArchived;
      if (isArchived) return false;
      if (filterTab === 'direct') return chat.type === 'direct' || chat.type === 'saved';
      if (filterTab === 'group') return chat.type === 'group';
      if (filterTab === 'channel') return chat.type === 'channel';
      return true;
    }
    const meta = getChatMeta(chat);
    const matchName = meta.title.toLowerCase().includes(query);
    const matchLast = chat.lastMessageText.toLowerCase().includes(query);
    const matchCachedMsg = (messagesByChatId[chat.id] || []).some((m) =>
      m.text.toLowerCase().includes(query)
    );
    return matchName || matchLast || matchCachedMsg;
  });

  // Global search: discoverable contacts not yet in direct chats (matches Name, Username, or BBM PIN)
  const existingPeerUids = new Set(
    chats
      .filter((c) => c.type === 'direct')
      .map((c) => c.participantIds.find((id) => id !== currentUid))
      .filter(Boolean) as string[]
  );

  const discoveredUsers = query
    ? Object.values(usersById).filter(
        (u) =>
          u.uid !== currentUid &&
          !existingPeerUids.has(u.uid) &&
          (u.displayName.toLowerCase().includes(query) ||
            u.username.toLowerCase().includes(query) ||
            (u.pin && u.pin.toLowerCase().includes(query)))
      )
    : [];

  // Global search / Channel tab: public channels not yet joined
  const joinedChatIds = new Set(chats.map((c) => c.id));
  const discoverableChannels = publicChannels.filter((ch) => {
    if (joinedChatIds.has(ch.id)) return false;
    if (!query) return filterTab === 'channel';
    return (
      ch.title.toLowerCase().includes(query) ||
      ch.description.toLowerCase().includes(query)
    );
  });

  // Global message hits across cached chats
  const messageHits = query
    ? Object.entries(messagesByChatId).flatMap(([chatId, msgs]) => {
        const parentChat = chats.find((c) => c.id === chatId);
        if (!parentChat) return [];
        const meta = getChatMeta(parentChat);
        return msgs
          .filter((m) => m.text.toLowerCase().includes(query))
          .slice(-3)
          .map((m) => ({
            chatId,
            chatTitle: meta.title,
            chatMeta: meta,
            chatType: parentChat.type,
            message: m,
          }));
      })
    : [];

  const tabs: { id: ChatFilterTab; label: string }[] = [
    { id: 'all', label: 'Semua' },
    { id: 'direct', label: 'Pribadi' },
    { id: 'group', label: 'Grup' },
    { id: 'channel', label: 'Channel' },
    { id: 'archived', label: archivedCount > 0 ? `Arsip (${archivedCount})` : 'Arsip' },
  ];

  return (
    <aside className="flex flex-col h-full w-full md:w-[355px] lg:w-[400px] shrink-0 bg-[#111216] border-r border-zinc-800/90 select-none">
      {/* BlackBerry x Telegram Crisp Black Top Bar */}
      <div className="bg-[#0B0C0F] border-b-2 border-[#F97316]/50 px-3 pt-2.5 pb-2.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Buka menu samping"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-[#F97316] hover:bg-zinc-800/70 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F97316]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <LemonLogo size="sm" />
              <span className="text-[15px] font-bold tracking-tight text-white truncate">
                Lemon Classic Chat
              </span>
            </div>
          </div>

          {/* Direct BBM PIN + Telegram Create Actions */}
          <div className="flex items-center gap-1 shrink-0" ref={createMenuRef}>
            <button
              type="button"
              onClick={() => onOpenContacts('pin')}
              aria-label="PIN dan Barcode BBM"
              title="PIN & Barcode BBM"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-[#F97316] hover:bg-zinc-800/70 transition-colors cursor-pointer"
            >
              <QrCode className="w-4.5 h-4.5" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCreateMenu((p) => !p)}
                aria-label="Buat obrolan, grup, atau channel"
                title="Obrolan / Grup / Channel Baru"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-[#F97316]/15 text-[#F97316] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F97316]"
              >
                <MessageSquarePlus className="w-4.5 h-4.5" />
              </button>

              {showCreateMenu && (
                <div className="absolute right-0 top-11 w-56 rounded-xl bg-[#18191E] shadow-2xl border border-zinc-700 py-1.5 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateMenu(false);
                      onOpenContacts('pin');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                  >
                    <QrCode className="w-4 h-4 text-[#F97316]" />
                    <span>Tambah Kontak (PIN / QR)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateMenu(false);
                      onOpenContacts('contacts');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-[#F97316]" />
                    <span>Chat Pribadi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateMenu(false);
                      onOpenCreateGroup();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-[#F97316]" />
                    <span>Buat Grup</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateMenu(false);
                      onOpenCreateChannel();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                  >
                    <Megaphone className="w-4 h-4 text-[#F97316]" />
                    <span>Buat Channel</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Global Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari chat, PIN, grup, channel, pesan..."
            aria-label="Pencarian global"
            className="w-full h-9.5 pl-9 pr-9 rounded-xl bg-[#191B20] text-sm text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-[#F97316] focus:bg-[#141519] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/60 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Folder Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {tabs.map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterTabChange(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F97316] text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contextual Create Banner for Grup / Channel tabs so they are always 1-click testable in preview */}
      {!query && (filterTab === 'group' || filterTab === 'channel') && (
        <div className="px-3 py-2 bg-[#16171B] border-b border-zinc-800/80 flex items-center justify-between gap-2">
          <span className="text-xs text-zinc-400">
            {filterTab === 'group' ? 'Percakapan Grup Real-Time' : 'Saluran Siaran Channel'}
          </span>
          <button
            type="button"
            onClick={filterTab === 'group' ? onOpenCreateGroup : onOpenCreateChannel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{filterTab === 'group' ? 'Buat Grup' : 'Buat Channel'}</span>
          </button>
        </div>
      )}

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/60">
        {filteredChats.length === 0 &&
        discoveredUsers.length === 0 &&
        discoverableChannels.length === 0 &&
        messageHits.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#1A1C21] border border-zinc-800 flex items-center justify-center text-[#F97316] mb-3">
              {filterTab === 'archived' ? (
                <Archive className="w-5 h-5" />
              ) : filterTab === 'group' ? (
                <Users className="w-5 h-5" />
              ) : filterTab === 'channel' ? (
                <Megaphone className="w-5 h-5" />
              ) : (
                <Search className="w-5 h-5" />
              )}
            </div>
            <p className="text-sm font-semibold text-zinc-200">
              {query
                ? 'Hasil tidak ditemukan'
                : filterTab === 'archived'
                  ? 'Belum ada chat yang diarsipkan'
                  : filterTab === 'group'
                    ? 'Belum ada grup obrolan'
                    : filterTab === 'channel'
                      ? 'Belum ada channel tersedia'
                      : 'Belum ada percakapan'}
            </p>
            <p className="text-xs text-zinc-400 mt-1 max-w-xs leading-relaxed">
              {query
                ? 'Coba kata kunci lain untuk nama, PIN BBM, grup, channel, atau isi pesan.'
                : filterTab === 'group'
                  ? 'Buat grup baru dan undang kontak untuk mulai mengobrol bersama secara real-time.'
                  : filterTab === 'channel'
                    ? 'Buat channel siaran Anda sendiri atau ikuti channel publik yang ada.'
                    : 'Tambah kontak dengan PIN BBM atau mulai chat baru.'}
            </p>
            {!query && filterTab === 'group' && (
              <button
                type="button"
                onClick={onOpenCreateGroup}
                className="mt-4 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
              >
                + Buat Grup Baru
              </button>
            )}
            {!query && filterTab === 'channel' && (
              <button
                type="button"
                onClick={onOpenCreateChannel}
                className="mt-4 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
              >
                + Buat Channel Baru
              </button>
            )}
          </div>
        ) : (
          <>
            {filteredChats.map((chat) => {
              const isActive = chat.id === activeChatId;
              const meta = getChatMeta(chat);
              const myIndex = chat.participantIds.indexOf(currentUid);
              const unreadCount =
                chat.type === 'direct'
                  ? myIndex === 0
                    ? chat.unread0
                    : myIndex === 1
                      ? chat.unread1
                      : 0
                  : 0;
              const isMuted = chat.mutedBy.includes(currentUid);
              const isPinned = chat.pinnedBy.includes(currentUid);
              const isTyping = Boolean(chat.typingUid && chat.typingUid !== currentUid);

              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => onSelectChat(chat.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#F97316] ${
                    isActive ? 'bg-[#EA580C] text-white' : 'hover:bg-[#191B20]'
                  }`}
                >
                  <Avatar
                    initials={meta.initials}
                    color={meta.color}
                    size="lg"
                    chatType={chat.type}
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {chat.type === 'group' && (
                          <Users
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-orange-100' : 'text-[#F97316]'
                            }`}
                          />
                        )}
                        {chat.type === 'channel' && (
                          <Megaphone
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-orange-100' : 'text-[#F97316]'
                            }`}
                          />
                        )}
                        <span
                          className={`text-[15px] font-semibold truncate ${
                            isActive ? 'text-white' : 'text-zinc-100'
                          }`}
                        >
                          {meta.title}
                        </span>
                        {isMuted && (
                          <VolumeX
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-orange-100/80' : 'text-zinc-500'
                            }`}
                          />
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {/* BBM D/R + Checkmark status indicator */}
                        {chat.lastMessageSenderId === currentUid &&
                          chat.lastMessageText &&
                          !isTyping && (
                            <span
                              title={
                                chat.lastMessageStatus === 'read'
                                  ? 'R · Dibaca'
                                  : 'D · Terkirim'
                              }
                              className={`inline-flex items-center gap-0.5 text-[10px] font-mono font-bold ${
                                isActive
                                  ? 'text-white'
                                  : chat.lastMessageStatus === 'read'
                                    ? 'text-[#FB923C]'
                                    : 'text-zinc-400'
                              }`}
                            >
                              <span>{chat.lastMessageStatus === 'read' ? 'R' : 'D'}</span>
                              {chat.lastMessageStatus === 'read' ? (
                                <CheckCheck className="w-3 h-3" />
                              ) : (
                                <Check className="w-3 h-3" />
                              )}
                            </span>
                          )}
                        <span
                          className={`text-xs tabular-nums ${
                            isActive ? 'text-orange-100' : 'text-zinc-400'
                          }`}
                        >
                          {formatTime(chat.lastMessageAt)}
                        </span>
                      </div>
                    </div>

                    {/* Clear type descriptor + last message */}
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[13px] truncate ${
                            isTyping
                              ? isActive
                                ? 'text-white font-medium'
                                : 'text-[#FB923C] font-medium'
                              : isActive
                                ? 'text-orange-50/95'
                                : 'text-zinc-400'
                          }`}
                        >
                          {isTyping ? (
                            chat.type === 'group' && chat.typingName
                              ? `${chat.typingName} mengetik...`
                              : 'sedang mengetik...'
                          ) : chat.lastMessageText ? (
                            <>
                              {chat.lastMessageSenderId === currentUid &&
                              chat.type !== 'saved' ? (
                                <span
                                  className={
                                    isActive ? 'text-white font-medium' : 'text-zinc-200'
                                  }
                                >
                                  Anda:{' '}
                                </span>
                              ) : chat.type === 'group' && chat.lastMessageSenderName ? (
                                <span
                                  className={
                                    isActive ? 'text-white font-medium' : 'text-[#FB923C]'
                                  }
                                >
                                  {chat.lastMessageSenderName}:{' '}
                                </span>
                              ) : null}
                              {chat.lastMessageText === 'PING!!!' ? (
                                <span
                                  className={
                                    isActive
                                      ? 'text-white font-black tracking-wide'
                                      : 'text-[#EF4444] font-black tracking-wide'
                                  }
                                >
                                  PING!!!
                                </span>
                              ) : (
                                chat.lastMessageText
                              )}
                            </>
                          ) : (
                            meta.typeLabel
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {(chat.type === 'group' || chat.type === 'channel') && (
                          <span
                            className={`text-[10.5px] font-medium ${
                              isActive ? 'text-orange-100/90' : 'text-zinc-500'
                            }`}
                          >
                            {chat.type === 'group' ? 'Grup' : 'Channel'}
                          </span>
                        )}
                        {unreadCount > 0 ? (
                          <span
                            className={`min-w-[20px] h-5 px-1.5 rounded-lg text-[11px] font-bold tabular-nums flex items-center justify-center ${
                              isActive
                                ? 'bg-white text-[#EA580C]'
                                : isMuted
                                  ? 'bg-zinc-600 text-zinc-100'
                                  : 'bg-[#F97316] text-white'
                            }`}
                          >
                            {unreadCount}
                          </span>
                        ) : (
                          isPinned && (
                            <Pin
                              className={`w-3.5 h-3.5 rotate-45 ${
                                isActive ? 'text-orange-100/80' : 'text-zinc-500'
                              }`}
                            />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Public Channels (Global Search or Channel Tab) */}
            {discoverableChannels.length > 0 && (
              <div className="pt-1">
                <p className="px-4 py-1.5 text-[11px] font-semibold text-[#F97316]">
                  Channel Publik
                </p>
                {discoverableChannels.map((channel) => (
                  <button
                    key={channel.id}
                    type="button"
                    onClick={() => onOpenChannel(channel)}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-[#191B20] transition-colors cursor-pointer"
                  >
                    <Avatar
                      initials={channel.title.slice(0, 2).toUpperCase()}
                      color={channel.avatarColor}
                      size="md"
                      chatType="channel"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-100 truncate">
                        {channel.title}
                      </p>
                      <p className="text-xs text-zinc-400 truncate">
                        Channel · {channel.participantIds.length} pengikut ·{' '}
                        {channel.description || 'Siaran publik'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#F97316] shrink-0">
                      Buka
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Global Search: Registered Users (Matches Name, Username, or PIN) */}
            {discoveredUsers.length > 0 && (
              <div className="pt-1">
                <p className="px-4 py-1.5 text-[11px] font-semibold text-[#F97316]">
                  Kontak BBM Terdaftar
                </p>
                {discoveredUsers.map((user) => (
                  <button
                    key={user.uid}
                    type="button"
                    onClick={() => onStartDirectChat(user.uid)}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-[#191B20] transition-colors cursor-pointer"
                  >
                    <Avatar initials={user.initials} color={user.avatarColor} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-100 truncate">
                        {user.displayName}
                      </p>
                      <p className="text-xs text-zinc-400 truncate font-mono">
                        {user.pin ? `PIN ${user.pin}` : user.username}
                        {user.statusMessage ? ` · ${user.statusMessage}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#F97316] shrink-0">
                      Chat
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Global Search: Matching Messages */}
            {messageHits.length > 0 && (
              <div className="pt-1">
                <p className="px-4 py-1.5 text-[11px] font-semibold text-[#F97316]">
                  Pesan yang Cocok
                </p>
                {messageHits.map(({ chatId, chatTitle, chatMeta, chatType, message }) => (
                  <button
                    key={`${chatId}-${message.id}`}
                    type="button"
                    onClick={() => onSelectChat(chatId)}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-[#191B20] transition-colors cursor-pointer"
                  >
                    <Avatar
                      initials={chatMeta.initials}
                      color={chatMeta.color}
                      size="sm"
                      chatType={chatType}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-zinc-200 truncate">
                          {chatTitle}
                        </p>
                        <span className="text-[11px] text-zinc-500 tabular-nums">
                          {formatTime(message.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        {message.senderName}: {message.text}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
