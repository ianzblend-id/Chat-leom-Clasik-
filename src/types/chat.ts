export type MessageStatus = 'sent' | 'read';

export type ChatType = 'direct' | 'saved' | 'group' | 'channel';

export type MessageKind = 'text' | 'sticker' | 'attachment' | 'voice' | 'location' | 'ping';

export type BubbleTheme = 'orange' | 'amber';

export type NightIntensity = 'oled' | 'charcoal';

export type ReactionKey = 'thumb' | 'heart' | 'laugh' | 'fire' | 'pray';

export type ReactionsMap = Record<ReactionKey, string[]>;

export const EMPTY_REACTIONS: ReactionsMap = {
  thumb: [],
  heart: [],
  laugh: [],
  fire: [],
  pray: [],
};

export const REACTION_META: { key: ReactionKey; emoji: string; label: string }[] = [
  { key: 'thumb', emoji: '👍', label: 'Suka' },
  { key: 'heart', emoji: '❤️', label: 'Hati' },
  { key: 'laugh', emoji: '😂', label: 'Tawa' },
  { key: 'fire', emoji: '🔥', label: 'Keren' },
  { key: 'pray', emoji: '🙏', label: 'Terima kasih' },
];

export interface FirestoreTimestampLike {
  toDate: () => Date;
  toMillis: () => number;
}

export interface UserPublic {
  uid: string;
  pin: string;
  displayName: string;
  initials: string;
  avatarColor: string;
  username: string;
  bio: string;
  statusMessage: string;
  isOnline: boolean;
  discoverable: boolean;
  lastSeen: FirestoreTimestampLike | null;
  updatedAt: FirestoreTimestampLike | null;
}

export interface UserPrivate {
  uid: string;
  email: string;
  phone: string;
  bubbleTheme: BubbleTheme;
  nightIntensity: NightIntensity;
  contactUids: string[];
  updatedAt: FirestoreTimestampLike | null;
}

export interface ChatDoc {
  id: string;
  type: ChatType;
  title: string;
  description: string;
  avatarColor: string;
  ownerId: string;
  isPublicChannel: boolean;
  participantIds: string[];
  lastMessageText: string;
  lastMessageSenderId: string;
  lastMessageSenderName: string;
  lastMessageStatus: MessageStatus;
  pinnedMessageId: string;
  pinnedMessageText: string;
  unread0: number;
  unread1: number;
  pinnedBy: string[];
  mutedBy: string[];
  archivedBy: string[];
  typingUid: string;
  typingName: string;
  lastMessageAt: FirestoreTimestampLike | null;
  createdAt: FirestoreTimestampLike | null;
  updatedAt: FirestoreTimestampLike | null;
}

export interface MessageDoc {
  id: string;
  senderId: string;
  senderName: string;
  kind: MessageKind;
  text: string;
  stickerId: string;
  attachmentName: string;
  attachmentSize: string;
  attachmentType: string;
  voiceDuration: number;
  locationLat: number;
  locationLng: number;
  locationAccuracy: number;
  isLiveLocation: boolean;
  liveLocationActive: boolean;
  replyToId: string;
  replyToText: string;
  replyToSenderName: string;
  forwardedFromName: string;
  edited: boolean;
  reactions: ReactionsMap;
  status: MessageStatus;
  createdAt: FirestoreTimestampLike | null;
  updatedAt: FirestoreTimestampLike | null;
}

export interface LocalMediaEntry {
  previewUrl?: string;
  audioUrl?: string;
}

export const AVATAR_COLORS = [
  '#F97316', // Orange
  '#EA580C', // Deep Orange
  '#D97706', // Amber
  '#B45309', // Copper
  '#52525B', // Zinc Gray
  '#3F3F46', // Charcoal
  '#DC2626', // Crimson
  '#78716C', // Warm Stone
];

export function generatePinFromUid(uid: string): string {
  let h1 = 0x811c9dc5;
  for (let i = 0; i < uid.length; i += 1) {
    h1 ^= uid.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193) >>> 0;
  }
  const hex = h1.toString(16).toUpperCase().padStart(8, '0').slice(0, 8);
  return hex;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'L';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const rem = String(s % 60).padStart(2, '0');
  return `${mins}:${rem}`;
}

export function formatTime(ts: FirestoreTimestampLike | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const date = ts.toDate();
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  if (isToday) return `${hours}:${mins}`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();
  if (isYesterday) return 'Kemarin';

  return date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' });
}

export function formatClockOnly(ts: FirestoreTimestampLike | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  const date = ts.toDate();
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatDateDivider(ts: FirestoreTimestampLike | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Hari ini';
  const date = ts.toDate();
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (isToday) return 'Hari ini';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();
  if (isYesterday) return 'Kemarin';

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatLastSeen(
  isOnline: boolean,
  lastSeen: FirestoreTimestampLike | null | undefined
): string {
  if (isOnline) return 'online';
  if (!lastSeen || typeof lastSeen.toDate !== 'function') {
    return 'terakhir terlihat baru saja';
  }
  const date = lastSeen.toDate();
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'terakhir terlihat baru saja';
  if (diffMin < 60) return `terakhir terlihat ${diffMin} menit lalu`;

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  if (isToday) return `terakhir terlihat pukul ${hh}:${mm}`;

  return `terakhir terlihat ${date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  })} ${hh}:${mm}`;
}
