import React, { useState } from 'react';
import {
  User,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  signOut,
  reload,
} from 'firebase/auth';
import { Mail, Lock, UserRound, LogOut, RefreshCw, ArrowRight } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { LemonLogo } from './LemonLogo';

interface AuthScreenProps {
  unverifiedUser: User | null;
  onVerifiedRefresh: () => void;
}

function mapAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak sesuai.';
    case 'auth/email-already-in-use':
      return 'Alamat email ini sudah terdaftar. Silakan masuk.';
    case 'auth/weak-password':
      return 'Kata sandi minimal harus 6 karakter.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/popup-closed-by-user':
      return 'Login Google dibatalkan.';
    case 'auth/operation-not-allowed':
      return 'Login Email/Kata Sandi belum diaktifkan di Firebase Console. Aktifkan provider Email/Password di Authentication > Sign-in method, atau gunakan Masuk dengan Google.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Silakan tunggu beberapa saat.';
    default:
      return 'Gagal memproses autentikasi. Silakan coba lagi.';
  }
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  unverifiedUser,
  onVerifiedRefresh,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(mapAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        const cleanName = displayName.trim();
        if (!cleanName) {
          setErrorMsg('Nama lengkap wajib diisi.');
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: cleanName });
        await sendEmailVerification(cred.user);
        setInfoMsg('Tautan verifikasi telah dikirim ke email Anda.');
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(mapAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!auth.currentUser) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await reload(auth.currentUser);
      if (auth.currentUser.emailVerified) {
        onVerifiedRefresh();
      } else {
        setErrorMsg('Email Anda belum terverifikasi. Periksa kotak masuk atau folder spam Anda.');
      }
    } catch {
      setErrorMsg('Gagal memeriksa status verifikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setInfoMsg('Email verifikasi baru telah dikirim.');
    } catch {
      setErrorMsg('Tunggu sebentar sebelum mengirim ulang email verifikasi.');
    } finally {
      setLoading(false);
    }
  };

  // Verification Gate for newly registered Email/Password accounts
  if (unverifiedUser) {
    return (
      <div className="min-h-dvh w-screen chat-wallpaper flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#141518] border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-5">
            <LemonLogo size="lg" />
            <div>
              <h1 className="text-xl font-bold text-white">Verifikasi Email Anda</h1>
              <p className="text-xs text-[#FB923C]">Lemon Classic Chat</p>
            </div>
          </div>
          <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
            Untuk keamanan percakapan real-time, kami telah mengirim tautan verifikasi ke{' '}
            <span className="text-zinc-200 font-medium">{unverifiedUser.email}</span>. Klik tautan tersebut lalu tekan tombol di bawah.
          </p>

          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="mt-4 p-3 rounded-xl bg-[#F97316]/15 border border-[#F97316]/30 text-xs text-orange-200">
              {infoMsg}
            </div>
          )}

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={handleCheckVerification}
              className="w-full h-11 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Saya Sudah Verifikasi</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleResendVerification}
              className="w-full h-11 rounded-xl bg-[#1E2025] hover:bg-[#272A30] text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
            >
              Kirim Ulang Email Verifikasi
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => signOut(auth)}
              className="w-full h-11 rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar atau Masuk dengan Google</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-screen chat-wallpaper flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#111216] border border-zinc-800 border-t-2 border-t-[#F97316] rounded-xl p-6 sm:p-8 shadow-2xl">
        {/* Brand Header */}
        <div className="flex items-center gap-3.5 mb-6">
          <LemonLogo size="lg" />
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Lemon Classic Chat</h1>
            <p className="text-xs text-[#FB923C]">Kolaborasi BBM & Telegram Real-Time</p>
          </div>
        </div>

        {/* Google Login Primary CTA */}
        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleLogin}
          className="w-full h-11 rounded-xl bg-white hover:bg-zinc-100 disabled:opacity-60 text-zinc-900 text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.25 2.69 1.27 6.61l3.66 2.84C5.8 6.84 8.65 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.52-1.14 2.81-2.4 3.68l3.73 2.9c2.18-2.01 3.69-4.97 3.69-8.82z"
            />
            <path
              fill="#FBBC05"
              d="M4.93 14.55A6.97 6.97 0 0 1 4.56 12c0-.89.16-1.74.37-2.55L1.27 6.61A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l3.66-2.84z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.73-2.9c-1.08.72-2.45 1.16-4.2 1.16-3.35 0-6.2-2.26-7.21-5.29l-3.66 2.84C3.25 21.31 7.31 24 12 24z"
            />
          </svg>
          <span>Masuk dengan Google</span>
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 my-5">
          <div className="h-px flex-1 bg-zinc-800" />
          <span className="text-xs text-zinc-500">atau gunakan email</span>
          <div className="h-px flex-1 bg-zinc-800" />
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0D0E11] border border-zinc-800/80 mb-4">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[#F97316] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
            }}
            className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-[#F97316] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Daftar Akun
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200 leading-relaxed">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleEmailSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Nama Lengkap
              </label>
              <div className="relative">
                <UserRound className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Nadia Putri"
                  required
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#1E2025] text-sm text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Alamat Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                required
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#1E2025] text-sm text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                minLength={6}
                required
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#1E2025] text-sm text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-[#F97316] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer mt-2"
          >
            <span>{loading ? 'Memproses...' : mode === 'login' ? 'Masuk dengan Email' : 'Buat Akun'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
};
