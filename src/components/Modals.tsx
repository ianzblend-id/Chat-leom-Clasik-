import React, { useEffect, useState } from 'react';
import {
  X,
  Phone,
  Video,
  PhoneOff,
  MicOff,
  Volume2,
  Search,
  Check,
  Bell,
  BellOff,
  MessageCircle,
  Users,
  Megaphone,
  UserPlus,
  Lock,
  Forward,
  QrCode,
  Copy,
  Camera,
  Hash,
} from 'lucide-react';
import {
  AVATAR_COLORS,
  BubbleTheme,
  ChatDoc,
  MessageDoc,
  NightIntensity,
  UserPrivate,
  UserPublic,
  formatLastSeen,
  getInitials,
} from '../types/chat';
import { Avatar } from './Avatar';
import { PinQrCode } from './PinQrCode';

/* -------------------- Profile & BBM Status Modal -------------------- */
interface ProfileModalProps {
  isOpen: boolean;
  userPublic: UserPublic | null;
  userPrivate: UserPrivate | null;
  onClose: () => void;
  onSave: (data: {
    displayName: string;
    username: string;
    phone: string;
    bio: string;
    statusMessage: string;
    avatarColor: string;
  }) => Promise<void>;
}

const BBM_STATUS_PRESETS = [
  'Tersedia',
  'Lagi sibuk',
  'Sedang rapat',
  'Mendengarkan musik',
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  userPublic,
  userPrivate,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [avatarColor, setAvatarColor] = useState('#F97316');
  const [saving, setSaving] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);

  useEffect(() => {
    if (isOpen && userPublic) {
      setName(userPublic.displayName);
      setUsername(userPublic.username);
      setBio(userPublic.bio);
      setStatusMessage(userPublic.statusMessage || 'Tersedia di Lemon Classic Chat');
      setAvatarColor(userPublic.avatarColor);
      setPhone(userPrivate?.phone || '');
    }
  }, [isOpen, userPublic, userPrivate]);

  if (!isOpen) return null;

  const handleCopyPin = () => {
    if (!userPublic?.pin || !navigator.clipboard) return;
    void navigator.clipboard.writeText(userPublic.pin);
    setCopiedPin(true);
    window.setTimeout(() => setCopiedPin(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanName = name.trim().slice(0, 80) || 'Pengguna';
      const cleanUsername = username.trim().replace(/\s+/g, '').slice(0, 40);
      await onSave({
        displayName: cleanName,
        username: cleanUsername.startsWith('@')
          ? cleanUsername
          : `@${cleanUsername || 'pengguna'}`,
        phone: phone.trim().slice(0, 30),
        bio: bio.trim().slice(0, 200),
        statusMessage: statusMessage.trim().slice(0, 140),
        avatarColor,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Profil Saya">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#111216] rounded-xl shadow-2xl border border-zinc-800 border-t-2 border-t-[#F97316] overflow-hidden z-10 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0B0C0F] border-b border-zinc-800 shrink-0">
          <h3 className="text-base font-bold text-white">Profil & Status BBM</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#0B0C0F] border border-zinc-800">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar initials={getInitials(name || 'L')} color={avatarColor} size="lg" />
              <div className="min-w-0">
                <span className="text-[11px] font-medium text-zinc-400 block">
                  PIN BBM Unik Anda
                </span>
                <span className="text-base font-mono font-bold tracking-widest text-[#FB923C] tabular-nums">
                  {userPublic?.pin || '--------'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyPin}
              className="px-3 py-1.5 rounded-lg bg-[#F97316]/15 hover:bg-[#F97316]/25 text-[#FB923C] text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copiedPin ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPin ? 'Disalin' : 'Salin PIN'}</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-2">
            {AVATAR_COLORS.map((c) => {
              const isSelected = avatarColor === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarColor(c)}
                  aria-label={`Pilih warna avatar ${c}`}
                  className={`w-6 h-6 rounded-lg cursor-pointer transition-transform ${
                    isSelected ? 'scale-115 ring-2 ring-offset-2 ring-[#F97316] ring-offset-[#111216]' : ''
                  } ${
                    c === '#F97316' ? 'bg-[#F97316]' :
                    c === '#EA580C' ? 'bg-[#EA580C]' :
                    c === '#D97706' ? 'bg-[#D97706]' :
                    c === '#B45309' ? 'bg-[#B45309]' :
                    c === '#52525B' ? 'bg-[#52525B]' :
                    c === '#3F3F46' ? 'bg-[#3F3F46]' :
                    c === '#DC2626' ? 'bg-[#DC2626]' :
                    'bg-[#78716C]'
                  }`}
                />
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Pesan Status BBM (Tampil di Kontak & Menu)
            </label>
            <input
              type="text"
              value={statusMessage}
              onChange={(e) => setStatusMessage(e.target.value)}
              placeholder="Tulis status Anda saat ini..."
              maxLength={140}
              className="w-full h-10 px-3.5 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {BBM_STATUS_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setStatusMessage(preset)}
                  className="px-2.5 py-1 rounded-lg bg-[#1A1C21] hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
              className="w-full h-10 px-3.5 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={40}
                className="w-full h-10 px-3.5 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Nomor Telepon (Pribadi)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+62 812-..."
                maxLength={30}
                className="w-full h-10 px-3.5 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 tabular-nums border border-zinc-800 focus:border-[#F97316] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Bio
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={200}
              className="w-full px-3.5 py-2 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 border border-zinc-800 focus:border-[#F97316] focus:outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------- BBM Contacts + PIN & QR Modal -------------------- */
interface ContactsModalProps {
  isOpen: boolean;
  initialTab?: 'contacts' | 'pin';
  currentUid: string;
  myUser: UserPublic | null;
  contactUids: string[];
  users: UserPublic[];
  onClose: () => void;
  onStartChat: (peerUid: string) => void;
  onAddContactByPin: (
    pin: string
  ) => Promise<{ ok: boolean; message: string; peerUid?: string }>;
}

export const ContactsModal: React.FC<ContactsModalProps> = ({
  isOpen,
  initialTab = 'contacts',
  currentUid,
  myUser,
  contactUids,
  users,
  onClose,
  onStartChat,
  onAddContactByPin,
}) => {
  const [tab, setTab] = useState<'contacts' | 'pin'>(initialTab);
  const [filter, setFilter] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pinLoading, setPinLoading] = useState(false);
  const [pinFeedback, setPinFeedback] = useState<{
    ok: boolean;
    message: string;
    peerUid?: string;
  } | null>(null);
  const [copiedMyPin, setCopiedMyPin] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setFilter('');
      setPinInput('');
      setPinFeedback(null);
      setScanNotice(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const q = filter.trim().toLowerCase();
  const otherUsers = users
    .filter((u) => u.uid !== currentUid)
    .filter(
      (u) =>
        !q ||
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.pin && u.pin.toLowerCase().includes(q)) ||
        (u.statusMessage && u.statusMessage.toLowerCase().includes(q))
    );

  const savedPinSet = new Set(contactUids);
  const pinnedContacts = otherUsers.filter((u) => savedPinSet.has(u.uid));
  const directoryContacts = otherUsers.filter((u) => !savedPinSet.has(u.uid));

  const handleCopyMyPin = () => {
    if (!myUser?.pin || !navigator.clipboard) return;
    void navigator.clipboard.writeText(myUser.pin);
    setCopiedMyPin(true);
    window.setTimeout(() => setCopiedMyPin(false), 1800);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pinInput.trim().toUpperCase().replace(/[^A-F0-9]/g, '');
    if (clean.length !== 8) {
      setPinFeedback({
        ok: false,
        message: 'PIN BBM harus terdiri dari 8 karakter heksadesimal (0-9, A-F).',
      });
      return;
    }
    setPinLoading(true);
    setPinFeedback(null);
    try {
      const result = await onAddContactByPin(clean);
      setPinFeedback(result);
      if (result.ok) {
        setPinInput('');
      }
    } finally {
      setPinLoading(false);
    }
  };

  const handleTryCameraScan = () => {
    setScanNotice(
      'Pemindai kamera QR belum aktif di peramban sandbox ini. Salin PIN 8-karakter teman Anda dan masukkan di kolom PIN di bawah.'
    );
  };

  const renderUserRow = (user: UserPublic) => (
    <button
      key={user.uid}
      type="button"
      onClick={() => {
        onStartChat(user.uid);
        onClose();
      }}
      className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[#191B20] transition-colors cursor-pointer"
    >
      <Avatar initials={user.initials} color={user.avatarColor} size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-zinc-100 truncate">
            {user.displayName}
          </p>
          {user.pin && (
            <span className="text-[11px] font-mono font-bold text-[#FB923C] tabular-nums shrink-0">
              {user.pin}
            </span>
          )}
        </div>
        <p className="text-xs text-zinc-300 truncate mt-0.5">
          {user.statusMessage || 'Tersedia di Lemon Classic Chat'}
        </p>
        <p
          className={`text-[11px] truncate mt-0.5 ${
            user.isOnline ? 'text-[#FB923C]' : 'text-zinc-500'
          }`}
        >
          {formatLastSeen(user.isOnline, user.lastSeen)}
        </p>
      </div>
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F97316]/15 text-[#FB923C] text-xs font-semibold shrink-0">
        <MessageCircle className="w-3.5 h-3.5" />
        <span>Chat</span>
      </span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Kontak BBM">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#111216] rounded-xl shadow-2xl border border-zinc-800 border-t-2 border-t-[#F97316] overflow-hidden z-10 flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0B0C0F] border-b border-zinc-800 shrink-0">
          <h3 className="text-base font-bold text-white">
            Kontak & PIN BBM
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs: Kontak BBM vs PIN & Barcode QR */}
        <div className="px-4 pt-3 pb-2 bg-[#0B0C0F] border-b border-zinc-800 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#16171B] border border-zinc-800">
            <button
              type="button"
              onClick={() => setTab('contacts')}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'contacts'
                  ? 'bg-[#F97316] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Kontak BBM ({otherUsers.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('pin')}
              className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'pin'
                  ? 'bg-[#F97316] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Tambah PIN & QR</span>
            </button>
          </div>
        </div>

        {tab === 'contacts' ? (
          <>
            <div className="px-4 py-3 border-b border-zinc-800 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Cari nama, PIN, atau status BBM..."
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/60">
              {otherUsers.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm font-medium text-zinc-200">
                    {q ? 'Kontak tidak ditemukan' : 'Belum ada pengguna lain'}
                  </p>
                  <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                    {q
                      ? 'Coba kata kunci atau PIN BBM lain.'
                      : 'Undang teman dengan PIN BBM Anda di tab Tambah PIN & QR.'}
                  </p>
                </div>
              ) : (
                <>
                  {pinnedContacts.length > 0 && (
                    <div>
                      <p className="px-4 py-1.5 text-[11px] font-semibold text-[#F97316] bg-[#16171B]">
                        Kontak PIN Saya
                      </p>
                      <div className="divide-y divide-zinc-800/60">
                        {pinnedContacts.map(renderUserRow)}
                      </div>
                    </div>
                  )}
                  {directoryContacts.length > 0 && (
                    <div>
                      <p className="px-4 py-1.5 text-[11px] font-semibold text-zinc-400 bg-[#16171B]">
                        Pengguna Terdaftar
                      </p>
                      <div className="divide-y divide-zinc-800/60">
                        {directoryContacts.map(renderUserRow)}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* My BBM PIN & QR/Barcode Card */}
            <div className="flex flex-col items-center text-center bg-[#16171B] border border-zinc-800 rounded-xl p-4">
              <p className="text-xs font-semibold text-zinc-300 mb-3">
                QR & Barcode PIN BBM Anda
              </p>
              <PinQrCode pin={myUser?.pin || '00000000'} size={144} />
              <div className="flex items-center gap-2 mt-3.5 w-full">
                <button
                  type="button"
                  onClick={handleCopyMyPin}
                  className="flex-1 h-9 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedMyPin ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedMyPin ? 'PIN Disalin' : 'Salin PIN Saya'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleTryCameraScan}
                  className="flex-1 h-9 rounded-xl bg-[#1F2127] hover:bg-[#272A32] border border-zinc-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>Pindai QR</span>
                </button>
              </div>
              {scanNotice && (
                <p className="mt-2.5 text-[11.5px] text-[#FB923C] leading-relaxed">
                  {scanNotice}
                </p>
              )}
            </div>

            {/* Add Contact by PIN Form (Real-time Firestore Lookup) */}
            <form onSubmit={(e) => void handlePinSubmit(e)} className="space-y-3">
              <label className="block text-xs font-semibold text-zinc-300">
                Masukkan PIN Teman (8 Karakter)
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Hash className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pinInput}
                    onChange={(e) =>
                      setPinInput(
                        e.target.value.toUpperCase().replace(/[^A-F0-9]/g, '').slice(0, 8)
                      )
                    }
                    placeholder="Contoh: 7A4C9E2B"
                    maxLength={8}
                    className="w-full h-11 pl-9 pr-3 rounded-xl bg-[#1A1C21] text-sm font-mono font-bold tracking-widest text-white placeholder:text-zinc-500 placeholder:font-sans placeholder:tracking-normal border border-zinc-800 focus:border-[#F97316] focus:outline-none tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  disabled={pinLoading}
                  className="h-11 px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  {pinLoading ? 'Mencari...' : 'Tambah'}
                </button>
              </div>

              {pinFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs leading-relaxed ${
                    pinFeedback.ok
                      ? 'bg-[#F97316]/15 border-[#F97316]/50 text-orange-100'
                      : 'bg-rose-950/50 border-rose-800/70 text-rose-200'
                  }`}
                >
                  <p>{pinFeedback.message}</p>
                  {pinFeedback.ok && pinFeedback.peerUid && (
                    <button
                      type="button"
                      onClick={() => {
                        onStartChat(pinFeedback.peerUid!);
                        onClose();
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Mulai Chat Sekarang</span>
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------- Create Group Modal -------------------- */
interface CreateGroupModalProps {
  isOpen: boolean;
  currentUid: string;
  users: UserPublic[];
  onClose: () => void;
  onCreateGroup: (title: string, description: string, memberIds: string[]) => Promise<void>;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  isOpen,
  currentUid,
  users,
  onClose,
  onCreateGroup,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setDescription('');
      setSelectedIds([]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const otherUsers = users.filter((u) => u.uid !== currentUid);

  const toggleMember = (uid: string) => {
    setSelectedIds((prev) =>
      prev.includes(uid)
        ? prev.filter((id) => id !== uid)
        : prev.length < 24
          ? [...prev, uid]
          : prev
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await onCreateGroup(title.trim(), description.trim(), selectedIds);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Buat Grup">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#111216] rounded-xl shadow-2xl border border-zinc-800 border-t-2 border-t-[#F97316] overflow-hidden z-10 flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0B0C0F] border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#F97316]" />
            <h3 className="text-base font-bold text-white">Buat Grup Baru</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Nama Grup
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Komunitas BlackBerry Indonesia"
              maxLength={80}
              required
              autoFocus
              className="w-full h-10 px-3.5 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Deskripsi Singkat (Opsional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Diskusi harian & koordinasi tim"
              maxLength={240}
              className="w-full h-10 px-3.5 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-400 mb-2">
              Tambah Anggota dari Kontak ({selectedIds.length} dipilih)
            </p>
            <div className="max-h-44 overflow-y-auto rounded-xl border border-zinc-800 divide-y divide-zinc-800/70 bg-[#16171B]">
              {otherUsers.length === 0 ? (
                <p className="p-4 text-xs text-zinc-400 text-center">
                  Belum ada kontak lain terdaftar. Anda tetap bisa membuat grup lalu menambahkan anggota nanti.
                </p>
              ) : (
                otherUsers.map((user) => {
                  const checked = selectedIds.includes(user.uid);
                  return (
                    <button
                      key={user.uid}
                      type="button"
                      onClick={() => toggleMember(user.uid)}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#1E2025] cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar initials={user.initials} color={user.avatarColor} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-100 truncate">
                            {user.displayName}
                          </p>
                          <p className="text-xs text-zinc-400 truncate font-mono">
                            {user.pin ? `PIN ${user.pin}` : user.username}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-[#F97316] border-[#F97316] text-white'
                            : 'border-zinc-600'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white cursor-pointer"
            >
              {submitting ? 'Membuat...' : 'Buat Grup'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------- Create Channel Modal -------------------- */
interface CreateChannelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateChannel: (title: string, description: string, isPublic: boolean) => Promise<void>;
}

export const CreateChannelModal: React.FC<CreateChannelModalProps> = ({
  isOpen,
  onClose,
  onCreateChannel,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setDescription('');
      setIsPublic(true);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await onCreateChannel(title.trim(), description.trim(), isPublic);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Buat Channel">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#111216] rounded-xl shadow-2xl border border-zinc-800 border-t-2 border-t-[#F97316] overflow-hidden z-10">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0B0C0F] border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-5 h-5 text-[#F97316]" />
            <h3 className="text-base font-bold text-white">Buat Channel Baru</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Nama Channel
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Info Rilis Lemon Classic"
              maxLength={80}
              required
              autoFocus
              className="w-full h-10 px-3.5 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Deskripsi Channel
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Saluran siaran berita, pembaruan, dan pengumuman..."
              maxLength={240}
              className="w-full px-3.5 py-2 rounded-xl bg-[#1A1C21] text-sm text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-[#F97316] focus:outline-none resize-none"
            />
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isPublic}
            onClick={() => setIsPublic((p) => !p)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#1A1C21] border border-zinc-800 cursor-pointer"
          >
            <div className="text-left">
              <p className="text-sm font-medium text-white">Channel Publik</p>
              <p className="text-xs text-zinc-400">
                Dapat ditemukan & diikuti pengguna lain lewat pencarian
              </p>
            </div>
            <span
              className={`w-10 h-6 rounded-lg p-0.5 transition-colors flex items-center shrink-0 ${
                isPublic ? 'bg-[#F97316]' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md bg-white transition-transform ${
                  isPublic ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white cursor-pointer"
            >
              {submitting ? 'Membuat...' : 'Buat Channel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------- Forward Message Modal -------------------- */
interface ForwardModalProps {
  message: MessageDoc | null;
  currentUid: string;
  chats: ChatDoc[];
  usersById: Record<string, UserPublic>;
  onClose: () => void;
  onConfirmForward: (targetChatId: string, msg: MessageDoc) => Promise<void>;
}

export const ForwardModal: React.FC<ForwardModalProps> = ({
  message,
  currentUid,
  chats,
  usersById,
  onClose,
  onConfirmForward,
}) => {
  if (!message) return null;

  const eligibleChats = chats.filter(
    (c) => c.type !== 'channel' || c.ownerId === currentUid
  );

  const getTitle = (c: ChatDoc) => {
    if (c.type === 'saved') return 'Pesan Tersimpan';
    if (c.type === 'group' || c.type === 'channel') return c.title;
    const peerUid = c.participantIds.find((id) => id !== currentUid) || currentUid;
    return usersById[peerUid]?.displayName || 'Pengguna';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Teruskan Pesan">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-[#111216] rounded-xl shadow-2xl border border-zinc-800 border-t-2 border-t-[#F97316] overflow-hidden z-10 flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0B0C0F] border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Forward className="w-4 h-4 text-[#F97316]" />
            <h3 className="text-base font-bold text-white">Teruskan ke...</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/60">
          {eligibleChats.map((c) => {
            const title = getTitle(c);
            const peerUid = c.participantIds.find((id) => id !== currentUid) || currentUid;
            const peer = usersById[peerUid];
            const color =
              c.type === 'saved'
                ? '#EA580C'
                : c.type === 'direct'
                  ? peer?.avatarColor || '#F97316'
                  : c.avatarColor;
            const initials =
              c.type === 'saved'
                ? 'PT'
                : c.type === 'direct'
                  ? peer?.initials || 'LC'
                  : title.slice(0, 2).toUpperCase();

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  void onConfirmForward(c.id, message);
                  onClose();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[#191B20] transition-colors cursor-pointer"
              >
                <Avatar initials={initials} color={color} size="sm" chatType={c.type} />
                <span className="text-sm font-medium text-zinc-100 truncate flex-1">
                  {title}
                </span>
                <span className="text-xs font-semibold text-[#F97316]">Kirim</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* -------------------- Settings Modal -------------------- */
interface SettingsModalProps {
  isOpen: boolean;
  bubbleTheme: BubbleTheme;
  nightIntensity: NightIntensity;
  onClose: () => void;
  onChangeBubbleTheme: (theme: BubbleTheme) => void;
  onChangeNightIntensity: (intensity: NightIntensity) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  bubbleTheme,
  nightIntensity,
  onClose,
  onChangeBubbleTheme,
  onChangeNightIntensity,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Pengaturan">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#111216] rounded-xl shadow-2xl border border-zinc-800 border-t-2 border-t-[#F97316] overflow-hidden z-10">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0B0C0F] border-b border-zinc-800">
          <h3 className="text-base font-bold text-white">Pengaturan</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <p className="text-sm font-semibold text-white">
              Warna Gelembung Pesan Keluar
            </p>
            <p className="text-xs text-zinc-400 mb-3">
              Tersimpan otomatis di Cloud Firestore
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeBubbleTheme('orange')}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                  bubbleTheme === 'orange'
                    ? 'border-[#F97316] bg-[#C2410C]/35 text-white'
                    : 'border-zinc-800 text-zinc-300 hover:bg-[#1A1C21]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-md bg-[#C2410C] border border-orange-400/50" />
                  <span>Oranye Cerah</span>
                </span>
                {bubbleTheme === 'orange' && <Check className="w-4 h-4 text-[#F97316]" />}
              </button>

              <button
                type="button"
                onClick={() => onChangeBubbleTheme('amber')}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                  bubbleTheme === 'amber'
                    ? 'border-[#F97316] bg-[#9A3412]/40 text-white'
                    : 'border-zinc-800 text-zinc-300 hover:bg-[#1A1C21]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-md bg-[#9A3412] border border-orange-400/40" />
                  <span>Oranye Gelap</span>
                </span>
                {bubbleTheme === 'amber' && <Check className="w-4 h-4 text-[#F97316]" />}
              </button>
            </div>
          </div>

          <div className="border-t border-zinc-800 pt-4">
            <p className="text-sm font-semibold text-white">Mode Malam</p>
            <p className="text-xs text-zinc-400 mb-3">
              Pilih intensitas latar gelap Oranye-Hitam-Abu
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeNightIntensity('oled')}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                  nightIntensity === 'oled'
                    ? 'border-[#F97316] bg-[#1A1C21] text-white'
                    : 'border-zinc-800 text-zinc-300 hover:bg-[#1A1C21]'
                }`}
              >
                <span>Hitam Pekat</span>
                {nightIntensity === 'oled' && <Check className="w-4 h-4 text-[#F97316]" />}
              </button>
              <button
                type="button"
                onClick={() => onChangeNightIntensity('charcoal')}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                  nightIntensity === 'charcoal'
                    ? 'border-[#F97316] bg-[#1A1C21] text-white'
                    : 'border-zinc-800 text-zinc-300 hover:bg-[#1A1C21]'
                }`}
              >
                <span>Abu-Abu Gelap</span>
                {nightIntensity === 'charcoal' && <Check className="w-4 h-4 text-[#F97316]" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------- Chat / Group / Channel Info Modal -------------------- */
interface ChatInfoModalProps {
  currentUid: string;
  chat: ChatDoc | null;
  peerUser: UserPublic | null;
  usersById: Record<string, UserPublic>;
  onClose: () => void;
  onStartCall: (peer: UserPublic | null, title: string, mode: 'voice' | 'video') => void;
  onToggleMute: (chat: ChatDoc) => void;
  onAddGroupMember: (chat: ChatDoc, newMemberUid: string) => Promise<void>;
  onToggleFollowChannel: (chat: ChatDoc) => void;
}

export const ChatInfoModal: React.FC<ChatInfoModalProps> = ({
  currentUid,
  chat,
  peerUser,
  usersById,
  onClose,
  onStartCall,
  onToggleMute,
  onAddGroupMember,
  onToggleFollowChannel,
}) => {
  const [addingMember, setAddingMember] = useState(false);
  const [copiedPeerPin, setCopiedPeerPin] = useState(false);

  useEffect(() => {
    setAddingMember(false);
    setCopiedPeerPin(false);
  }, [chat?.id]);

  if (!chat) return null;

  const isSaved = chat.type === 'saved';
  const isGroup = chat.type === 'group';
  const isChannel = chat.type === 'channel';
  const isMuted = chat.mutedBy.includes(currentUid);
  const isFollowing = chat.participantIds.includes(currentUid);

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

  const color = isSaved
    ? '#EA580C'
    : isGroup || isChannel
      ? chat.avatarColor
      : peerUser?.avatarColor || '#F97316';

  const candidateMembers = Object.values(usersById).filter(
    (u) => !chat.participantIds.includes(u.uid)
  );

  const handleCopyPeerPin = () => {
    if (!peerUser?.pin || !navigator.clipboard) return;
    void navigator.clipboard.writeText(peerUser.pin);
    setCopiedPeerPin(true);
    window.setTimeout(() => setCopiedPeerPin(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Info Percakapan">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#111216] rounded-xl shadow-2xl border border-zinc-800 border-t-2 border-t-[#F97316] overflow-hidden z-10 flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0B0C0F] border-b border-zinc-800 shrink-0">
          <h3 className="text-base font-bold text-white">
            {isGroup ? 'Info Grup' : isChannel ? 'Info Channel' : 'Info Kontak BBM'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          <div className="flex items-center gap-4">
            <Avatar initials={initials} color={color} size="xl" chatType={chat.type} />
            <div className="min-w-0">
              <h4 className="text-lg font-bold text-white truncate">{title}</h4>
              <p className="text-xs text-[#FB923C] mt-0.5">
                {isSaved
                  ? 'Catatan Pribadi Cloud'
                  : isGroup
                    ? `Grup · ${chat.participantIds.length} anggota`
                    : isChannel
                      ? `Channel · ${chat.participantIds.length} pengikut · ${
                          chat.isPublicChannel ? 'Publik' : 'Privat'
                        }`
                      : peerUser
                        ? formatLastSeen(peerUser.isOnline, peerUser.lastSeen)
                        : 'offline'}
              </p>
            </div>
          </div>

          <div className="space-y-3 text-sm border-t border-zinc-800 pt-4">
            {chat.type === 'direct' && peerUser && (
              <>
                {peerUser.pin && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B0C0F] border border-zinc-800">
                    <div>
                      <p className="text-[11px] text-zinc-400">PIN BBM</p>
                      <p className="font-mono font-bold tracking-widest text-[#FB923C] tabular-nums">
                        {peerUser.pin}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPeerPin}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F97316]/15 text-[#FB923C] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedPeerPin ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedPeerPin ? 'Disalin' : 'Salin'}</span>
                    </button>
                  </div>
                )}

                <div>
                  <p className="text-xs text-zinc-400">Status BBM</p>
                  <p className="text-zinc-100 mt-0.5">
                    {peerUser.statusMessage || 'Tersedia di Lemon Classic Chat'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-zinc-400">Username</p>
                  <p className="font-medium text-[#FB923C] mt-0.5">{peerUser.username}</p>
                </div>

                <div>
                  <p className="text-xs text-zinc-400">Bio</p>
                  <p className="text-zinc-200 mt-0.5 leading-relaxed">
                    {peerUser.bio || 'Belum ada bio.'}
                  </p>
                </div>
              </>
            )}

            {(isGroup || isChannel) && (
              <div>
                <p className="text-xs text-zinc-400">Deskripsi</p>
                <p className="text-zinc-200 mt-0.5 leading-relaxed">
                  {chat.description || 'Belum ada deskripsi.'}
                </p>
              </div>
            )}
          </div>

          {isGroup && (
            <div className="border-t border-zinc-800 pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-zinc-300">
                  Anggota Grup ({chat.participantIds.length}/25)
                </p>
                {chat.participantIds.length < 25 && (
                  <button
                    type="button"
                    onClick={() => setAddingMember((a) => !a)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{addingMember ? 'Selesai' : 'Tambah Anggota'}</span>
                  </button>
                )}
              </div>

              {addingMember && (
                <div className="rounded-xl border border-zinc-800 bg-[#16171B] divide-y divide-zinc-800/70 max-h-40 overflow-y-auto">
                  {candidateMembers.length === 0 ? (
                    <p className="p-3 text-xs text-zinc-400 text-center">
                      Semua kontak terdaftar sudah berada di grup ini.
                    </p>
                  ) : (
                    candidateMembers.map((u) => (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => void onAddGroupMember(chat, u.uid)}
                        className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-[#1E2025] cursor-pointer"
                      >
                        <span className="text-xs font-medium text-zinc-100 truncate">
                          {u.displayName} {u.pin ? `(${u.pin})` : ''}
                        </span>
                        <span className="text-xs font-semibold text-[#F97316]">+ Tambah</span>
                      </button>
                    ))
                  )}
                </div>
              )}

              <div className="space-y-2 max-h-44 overflow-y-auto">
                {chat.participantIds.map((uid) => {
                  const member = usersById[uid];
                  return (
                    <div key={uid} className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          initials={member?.initials || 'U'}
                          color={member?.avatarColor || '#F97316'}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-100 truncate">
                            {member?.displayName || 'Pengguna'}{' '}
                            {uid === currentUid && '(Anda)'}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate font-mono">
                            {member?.pin ? `PIN ${member.pin}` : member?.username || ''}
                          </p>
                        </div>
                      </div>
                      {uid === chat.ownerId && (
                        <span className="text-[11px] font-medium text-[#FB923C] shrink-0">
                          Pembuat
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!isSaved && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {chat.type === 'direct' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartCall(peerUser, title, 'voice');
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  <span>Telepon</span>
                </button>
              )}

              {isChannel && chat.ownerId !== currentUid && (
                <button
                  type="button"
                  onClick={() => onToggleFollowChannel(chat)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                    isFollowing
                      ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                      : 'bg-[#F97316] hover:bg-[#EA580C] text-white'
                  }`}
                >
                  {isFollowing ? 'Berhenti Mengikuti' : 'Ikuti Channel'}
                </button>
              )}

              {isFollowing && (
                <button
                  type="button"
                  onClick={() => onToggleMute(chat)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1A1C21] hover:bg-[#23252C] text-zinc-200 text-sm font-medium cursor-pointer"
                >
                  {isMuted ? (
                    <>
                      <Bell className="w-4 h-4 text-[#F97316]" />
                      <span>Bunyikan</span>
                    </>
                  ) : (
                    <>
                      <BellOff className="w-4 h-4 text-[#F97316]" />
                      <span>Bisukan</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------- Call Preview Modal (Explicitly Marked Belum Aktif) -------------------- */
interface CallPreviewModalProps {
  callState: {
    contact: UserPublic | null;
    title: string;
    mode: 'voice' | 'video';
  } | null;
  onClose: () => void;
}

export const CallPreviewModal: React.FC<CallPreviewModalProps> = ({
  callState,
  onClose,
}) => {
  if (!callState) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Pratinjau Panggilan">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xs bg-[#111216] text-white rounded-xl shadow-2xl border border-zinc-800 border-t-2 border-t-[#F97316] p-7 flex flex-col items-center text-center z-10">
        <Avatar
          initials={callState.contact?.initials || getInitials(callState.title)}
          color={callState.contact?.avatarColor || '#F97316'}
          size="xl"
          className="w-20 h-20 text-2xl ring-4 ring-[#F97316]/35"
        />

        <h3 className="text-lg font-semibold mt-4">{callState.title}</h3>
        <p className="text-xs font-semibold text-[#FB923C] mt-1.5">
          {callState.mode === 'video' ? 'Panggilan Video' : 'Panggilan Suara'} · Belum Aktif
        </p>
        <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
          Tampilan antarmuka saja. Panggilan suara/video real-time memerlukan server WebRTC terpisah dan belum diaktifkan.
        </p>

        <div className="flex items-center gap-4 mt-7 opacity-60">
          <div className="w-11 h-11 rounded-xl bg-zinc-800 flex items-center justify-center">
            {callState.mode === 'video' ? (
              <Video className="w-5 h-5" />
            ) : (
              <MicOff className="w-5 h-5" />
            )}
          </div>
          <div className="w-11 h-11 rounded-xl bg-zinc-800 flex items-center justify-center">
            <Volume2 className="w-5 h-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pratinjau panggilan"
          className="mt-5 w-14 h-14 rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        >
          <PhoneOff className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

/* -------------------- Secret Chat Modal (Explicitly Marked Belum Aktif) -------------------- */
interface SecretChatModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecretChatModal: React.FC<SecretChatModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Obrolan Rahasia">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-[#111216] text-white rounded-xl shadow-2xl border border-zinc-800 border-t-2 border-t-[#F97316] p-6 z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F97316]/15 text-[#F97316] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Obrolan Rahasia (E2EE)</h3>
              <p className="text-xs font-medium text-[#FB923C]">Belum Aktif (Tampilan Saja)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-zinc-300 leading-relaxed">
          Fitur Obrolan Rahasia terenkripsi ujung-ke-ujung (E2EE) dengan pengatur waktu hapus otomatis masih berupa tampilan pratinjau dan belum diaktifkan pada versi web ini.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full h-10 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold cursor-pointer"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};
