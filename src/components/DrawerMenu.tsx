import React, { useState } from 'react';
import {
  User,
  Users,
  Settings,
  Bookmark,
  LogOut,
  X,
  Megaphone,
  Lock,
  Moon,
  BookUser,
  QrCode,
  Copy,
  Check,
  Pencil,
} from 'lucide-react';
import { NightIntensity, UserPrivate, UserPublic } from '../types/chat';
import { Avatar } from './Avatar';
import { LemonLogo } from './LemonLogo';

interface DrawerMenuProps {
  isOpen: boolean;
  userPublic: UserPublic | null;
  userPrivate: UserPrivate | null;
  nightIntensity: NightIntensity;
  onClose: () => void;
  onOpenProfile: () => void;
  onOpenContacts: (initialTab?: 'contacts' | 'pin') => void;
  onOpenCreateGroup: () => void;
  onOpenCreateChannel: () => void;
  onOpenSavedMessages: () => void;
  onOpenSecretChat: () => void;
  onOpenSettings: () => void;
  onToggleNightIntensity: () => void;
  onSignOut: () => void;
}

export const DrawerMenu: React.FC<DrawerMenuProps> = ({
  isOpen,
  userPublic,
  userPrivate,
  nightIntensity,
  onClose,
  onOpenProfile,
  onOpenContacts,
  onOpenCreateGroup,
  onOpenCreateChannel,
  onOpenSavedMessages,
  onOpenSecretChat,
  onOpenSettings,
  onToggleNightIntensity,
  onSignOut,
}) => {
  const [copiedPin, setCopiedPin] = useState(false);

  if (!isOpen) return null;

  const pinCode = userPublic?.pin || '--------';
  const statusMsg = userPublic?.statusMessage || 'Tersedia di Lemon Classic Chat';

  const handleCopyPin = () => {
    if (!userPublic?.pin || !navigator.clipboard) return;
    void navigator.clipboard.writeText(userPublic.pin);
    setCopiedPin(true);
    window.setTimeout(() => setCopiedPin(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-40 flex" role="dialog" aria-modal="true" aria-label="Menu samping">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      {/* Slide-out BlackBerry x Telegram Panel */}
      <nav className="relative w-[305px] sm:w-[325px] max-w-[86vw] h-full bg-[#111216] shadow-2xl flex flex-col z-50 border-r border-zinc-800">
        {/* Classic BlackBerry Dark Header with Orange Accent */}
        <div className="bg-[#0A0B0D] border-b-2 border-[#F97316]/60 px-5 pt-4 pb-4 text-white relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <LemonLogo size="sm" />
              <span className="text-sm font-bold tracking-tight text-white truncate">
                Lemon Classic Chat
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup menu"
              className="min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3.5">
            <Avatar
              initials={userPublic?.initials || 'L'}
              color={userPublic?.avatarColor || '#F97316'}
              size="lg"
              className="ring-2 ring-[#F97316]/70"
            />
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold tracking-tight text-white truncate">
                {userPublic?.displayName || 'Pengguna'}
              </p>
              <p className="text-xs text-zinc-400 truncate">
                {userPublic?.username || '@pengguna'}
                {userPrivate?.email ? ` · ${userPrivate.email}` : ''}
              </p>
            </div>
          </div>

          {/* BBM PIN Bar */}
          <div className="mt-3.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#16171B] border border-zinc-800">
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-zinc-400 block">
                PIN BBM Saya
              </span>
              <span className="text-sm font-mono font-bold tracking-widest text-[#FB923C] tabular-nums">
                {pinCode}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleCopyPin}
                title="Salin PIN"
                className="px-2.5 py-1.5 rounded-lg bg-[#F97316]/15 hover:bg-[#F97316]/25 text-[#FB923C] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                {copiedPin ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedPin ? 'Disalin' : 'Salin'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenContacts('pin');
                }}
                title="Lihat Barcode / QR PIN"
                aria-label="Lihat Barcode dan QR PIN"
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#F97316]" />
              </button>
            </div>
          </div>

          {/* BBM Personal Status Row */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenProfile();
            }}
            className="mt-2.5 w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#16171B]/80 hover:bg-[#1E2025] border border-zinc-800/80 text-left transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <span className="text-[11px] text-zinc-400 block">Status BBM</span>
              <p className="text-xs text-zinc-200 truncate">{statusMsg}</p>
            </div>
            <Pencil className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto py-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenProfile();
            }}
            className="w-full flex items-center gap-4 px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <User className="w-5 h-5 text-[#F97316]" />
            <span>Profil & Status BBM</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenContacts('pin');
            }}
            className="w-full flex items-center gap-4 px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <QrCode className="w-5 h-5 text-[#F97316]" />
            <span>Tambah Kontak (PIN / QR)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenContacts('contacts');
            }}
            className="w-full flex items-center gap-4 px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <BookUser className="w-5 h-5 text-[#F97316]" />
            <span>Daftar Kontak BBM</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCreateGroup();
            }}
            className="w-full flex items-center gap-4 px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <Users className="w-5 h-5 text-[#F97316]" />
            <span>Grup Baru</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCreateChannel();
            }}
            className="w-full flex items-center gap-4 px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <Megaphone className="w-5 h-5 text-[#F97316]" />
            <span>Channel Baru</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSavedMessages();
            }}
            className="w-full flex items-center gap-4 px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <Bookmark className="w-5 h-5 text-[#F97316]" />
            <span>Pesan Tersimpan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSecretChat();
            }}
            className="w-full flex items-center justify-between px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-4">
              <Lock className="w-5 h-5 text-zinc-400" />
              <span>Obrolan Rahasia</span>
            </span>
            <span className="text-[11px] text-zinc-400">Belum aktif</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="w-full flex items-center gap-4 px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <Settings className="w-5 h-5 text-[#F97316]" />
            <span>Pengaturan</span>
          </button>

          <div className="my-2 border-t border-zinc-800" />

          {/* Mode Malam Intensity Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={nightIntensity === 'oled'}
            onClick={onToggleNightIntensity}
            className="w-full flex items-center justify-between px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-4">
              <Moon className="w-5 h-5 text-[#F97316]" />
              <span>Mode Malam Pekat</span>
            </span>
            <span
              className={`w-10 h-6 rounded-lg p-0.5 transition-colors flex items-center ${
                nightIntensity === 'oled' ? 'bg-[#F97316]' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md bg-white shadow-xs transition-transform ${
                  nightIntensity === 'oled' ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full flex items-center gap-4 px-5 py-2.5 text-sm font-medium text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            <span>Keluar Akun</span>
          </button>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-zinc-800 bg-[#0A0B0D] flex items-center gap-3 text-xs text-zinc-400">
          <LemonLogo size="sm" />
          <div className="min-w-0">
            <p className="font-semibold text-[#F97316] truncate">Lemon Classic Chat</p>
            <p className="mt-0.5 text-zinc-500 truncate">BBM × Telegram · Firestore</p>
          </div>
        </div>
      </nav>
    </div>
  );
};
