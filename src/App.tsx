import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Bell, X, Zap } from 'lucide-react';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from './firebase';
import {
  BubbleTheme,
  ChatDoc,
  EMPTY_REACTIONS,
  LocalMediaEntry,
  MessageDoc,
  NightIntensity,
  ReactionKey,
  ReactionsMap,
  UserPrivate,
  UserPublic,
  generatePinFromUid,
  getInitials,
  pickAvatarColor,
} from './types/chat';
import { AuthScreen } from './components/AuthScreen';
import { ChatFilterTab, Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { DrawerMenu } from './components/DrawerMenu';
import { LemonLogo } from './components/LemonLogo';
import {
  CallPreviewModal,
  ChatInfoModal,
  ContactsModal,
  CreateChannelModal,
  CreateGroupModal,
  ForwardModal,
  ProfileModal,
  SecretChatModal,
  SettingsModal,
} from './components/Modals';

function normalizeChat(raw: Record<string, unknown>, fallbackUid: string): ChatDoc {
  const type = (raw.type as ChatDoc['type']) || 'direct';
  const participantIds = Array.isArray(raw.participantIds)
    ? (raw.participantIds as string[])
    : [fallbackUid];
  return {
    id: String(raw.id || ''),
    type,
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    avatarColor: typeof raw.avatarColor === 'string' ? raw.avatarColor : '#F97316',
    ownerId:
      typeof raw.ownerId === 'string' && raw.ownerId
        ? raw.ownerId
        : participantIds[0] || fallbackUid,
    isPublicChannel: Boolean(raw.isPublicChannel),
    participantIds,
    lastMessageText: typeof raw.lastMessageText === 'string' ? raw.lastMessageText : '',
    lastMessageSenderId:
      typeof raw.lastMessageSenderId === 'string' ? raw.lastMessageSenderId : '',
    lastMessageSenderName:
      typeof raw.lastMessageSenderName === 'string' ? raw.lastMessageSenderName : '',
    lastMessageStatus: raw.lastMessageStatus === 'read' ? 'read' : 'sent',
    pinnedMessageId: typeof raw.pinnedMessageId === 'string' ? raw.pinnedMessageId : '',
    pinnedMessageText:
      typeof raw.pinnedMessageText === 'string' ? raw.pinnedMessageText : '',
    unread0: typeof raw.unread0 === 'number' ? raw.unread0 : 0,
    unread1: typeof raw.unread1 === 'number' ? raw.unread1 : 0,
    pinnedBy: Array.isArray(raw.pinnedBy) ? (raw.pinnedBy as string[]) : [],
    mutedBy: Array.isArray(raw.mutedBy) ? (raw.mutedBy as string[]) : [],
    archivedBy: Array.isArray(raw.archivedBy) ? (raw.archivedBy as string[]) : [],
    typingUid: typeof raw.typingUid === 'string' ? raw.typingUid : '',
    typingName: typeof raw.typingName === 'string' ? raw.typingName : '',
    lastMessageAt: (raw.lastMessageAt as ChatDoc['lastMessageAt']) || null,
    createdAt: (raw.createdAt as ChatDoc['createdAt']) || null,
    updatedAt: (raw.updatedAt as ChatDoc['updatedAt']) || null,
  };
}

function normalizeReactions(raw: unknown): ReactionsMap {
  const rx = (raw && typeof raw === 'object' ? raw : {}) as Partial<ReactionsMap>;
  return {
    thumb: Array.isArray(rx.thumb) ? rx.thumb : [],
    heart: Array.isArray(rx.heart) ? rx.heart : [],
    laugh: Array.isArray(rx.laugh) ? rx.laugh : [],
    fire: Array.isArray(rx.fire) ? rx.fire : [],
    pray: Array.isArray(rx.pray) ? rx.pray : [],
  };
}

function playPingSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const playTone = (start: number, freq: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur);
    };
    playTone(now, 987.77, 0.14);
    playTone(now + 0.16, 1318.51, 0.18);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Browser may block AudioContext prior to user interaction
  }
}

function triggerPingDeviceAlert() {
  playPingSound();
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([180, 90, 180]);
    }
  } catch {
    // Vibration not supported or blocked
  }
}

function normalizeMessage(
  raw: Record<string, unknown>,
  fallbackSenderName: string
): MessageDoc {
  return {
    id: String(raw.id || ''),
    senderId: String(raw.senderId || ''),
    senderName:
      typeof raw.senderName === 'string' && raw.senderName
        ? raw.senderName
        : fallbackSenderName,
    kind: (raw.kind as MessageDoc['kind']) || 'text',
    text: typeof raw.text === 'string' ? raw.text : '',
    stickerId: typeof raw.stickerId === 'string' ? raw.stickerId : '',
    attachmentName: typeof raw.attachmentName === 'string' ? raw.attachmentName : '',
    attachmentSize: typeof raw.attachmentSize === 'string' ? raw.attachmentSize : '',
    attachmentType: typeof raw.attachmentType === 'string' ? raw.attachmentType : '',
    voiceDuration: typeof raw.voiceDuration === 'number' ? raw.voiceDuration : 0,
    locationLat: typeof raw.locationLat === 'number' ? raw.locationLat : 0,
    locationLng: typeof raw.locationLng === 'number' ? raw.locationLng : 0,
    locationAccuracy: typeof raw.locationAccuracy === 'number' ? raw.locationAccuracy : 0,
    isLiveLocation: Boolean(raw.isLiveLocation),
    liveLocationActive: Boolean(raw.liveLocationActive),
    replyToId: typeof raw.replyToId === 'string' ? raw.replyToId : '',
    replyToText: typeof raw.replyToText === 'string' ? raw.replyToText : '',
    replyToSenderName:
      typeof raw.replyToSenderName === 'string' ? raw.replyToSenderName : '',
    forwardedFromName:
      typeof raw.forwardedFromName === 'string' ? raw.forwardedFromName : '',
    edited: Boolean(raw.edited),
    reactions: normalizeReactions(raw.reactions),
    status: raw.status === 'read' ? 'read' : 'sent',
    createdAt: (raw.createdAt as MessageDoc['createdAt']) || null,
    updatedAt:
      (raw.updatedAt as MessageDoc['updatedAt']) ||
      (raw.createdAt as MessageDoc['createdAt']) ||
      null,
  };
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authRefreshTick, setAuthRefreshTick] = useState(0);
  const [profileReady, setProfileReady] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [usersById, setUsersById] = useState<Record<string, UserPublic>>({});
  const [userPrivate, setUserPrivate] = useState<UserPrivate | null>(null);
  const [chats, setChats] = useState<ChatDoc[]>([]);
  const [publicChannels, setPublicChannels] = useState<ChatDoc[]>([]);
  const [messages, setMessages] = useState<MessageDoc[]>([]);
  const [messagesByChatId, setMessagesByChatId] = useState<
    Record<string, MessageDoc[]>
  >({});
  const [localMedia, setLocalMedia] = useState<Record<string, LocalMediaEntry>>({});

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<ChatFilterTab>('all');

  // Drawers & Modals
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [contactsModal, setContactsModal] = useState<{
    isOpen: boolean;
    initialTab: 'contacts' | 'pin';
  }>({ isOpen: false, initialTab: 'contacts' });
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isCreateChannelOpen, setIsCreateChannelOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSecretChatOpen, setIsSecretChatOpen] = useState(false);
  const [forwardTargetMsg, setForwardTargetMsg] = useState<MessageDoc | null>(null);
  const [chatInfoTarget, setChatInfoTarget] = useState<{
    chatId: string;
    peer: UserPublic | null;
  } | null>(null);
  const [callState, setCallState] = useState<{
    contact: UserPublic | null;
    title: string;
    mode: 'voice' | 'video';
  } | null>(null);

  // Live Location & BBM Ping state
  const [activeLiveShare, setActiveLiveShare] = useState<{
    chatId: string;
    messageId: string;
  } | null>(null);
  const [pingCooldownSec, setPingCooldownSec] = useState(0);

  // Toast & In-app notification banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [inAppNotification, setInAppNotification] = useState<{
    chatId: string;
    title: string;
    body: string;
    isPing?: boolean;
  } | null>(null);

  const toastTimeoutRef = useRef<number | null>(null);
  const notifTimeoutRef = useRef<number | null>(null);
  const isMarkingReadRef = useRef(false);
  const legacyChatIdsRef = useRef<Set<string>>(new Set());
  const legacyMsgIdsRef = useRef<Set<string>>(new Set());
  const chatsInitializedRef = useRef(false);
  const lastSeenMsgMillisRef = useRef<Record<string, number>>({});
  const activeChatIdRef = useRef<string | null>(null);
  const activeChatMsgInitRef = useRef<string | null>(null);
  const seenPingIdsRef = useRef<Set<string>>(new Set());
  const liveWatchIdRef = useRef<number | null>(null);
  const liveExpireTimeoutRef = useRef<number | null>(null);
  const liveLastWriteMsRef = useRef<number>(0);
  const activeLiveShareRef = useRef<{ chatId: string; messageId: string } | null>(null);
  const chatsRef = useRef<ChatDoc[]>([]);

  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  useEffect(() => {
    activeLiveShareRef.current = activeLiveShare;
  }, [activeLiveShare]);

  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);

  useEffect(() => {
    if (pingCooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setPingCooldownSec((sec) => (sec <= 1 ? 0 : sec - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pingCooldownSec]);

  if (fatalError) {
    throw fatalError;
  }

  const reportFirestoreError = (
    err: unknown,
    operationType: OperationType,
    path: string | null
  ) => {
    try {
      handleFirestoreError(err, operationType, path);
    } catch (wrapped) {
      setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  const showNotification = (
    chatId: string,
    title: string,
    body: string,
    isPing = false
  ) => {
    setInAppNotification({ chatId, title, body, isPing });
    if (notifTimeoutRef.current) {
      window.clearTimeout(notifTimeoutRef.current);
    }
    notifTimeoutRef.current = window.setTimeout(() => {
      setInAppNotification(null);
    }, 4500);
  };

  const clearLocalLiveWatcher = () => {
    if (
      liveWatchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      'geolocation' in navigator
    ) {
      navigator.geolocation.clearWatch(liveWatchIdRef.current);
      liveWatchIdRef.current = null;
    }
    if (liveExpireTimeoutRef.current !== null) {
      window.clearTimeout(liveExpireTimeoutRef.current);
      liveExpireTimeoutRef.current = null;
    }
    setActiveLiveShare(null);
  };

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
      if (notifTimeoutRef.current) window.clearTimeout(notifTimeoutRef.current);
      if (
        liveWatchIdRef.current !== null &&
        typeof navigator !== 'undefined' &&
        'geolocation' in navigator
      ) {
        navigator.geolocation.clearWatch(liveWatchIdRef.current);
      }
      if (liveExpireTimeoutRef.current !== null) {
        window.clearTimeout(liveExpireTimeoutRef.current);
      }
    };
  }, []);

  // 1. Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        clearLocalLiveWatcher();
        setProfileReady(false);
        setUsersById({});
        setUserPrivate(null);
        setChats([]);
        setPublicChannels([]);
        setMessages([]);
        setMessagesByChatId({});
        setActiveChatId(null);
        setFatalError(null);
        setPingCooldownSec(0);
        chatsInitializedRef.current = false;
        lastSeenMsgMillisRef.current = {};
        activeChatMsgInitRef.current = null;
        seenPingIdsRef.current.clear();
      }
    });
    return unsubscribe;
  }, []);

  const verifiedUid =
    authReady && firebaseUser && firebaseUser.emailVerified ? firebaseUser.uid : null;

  // 2. Bootstrap user public/private documents, BBM PIN directory, Saved Messages, and online presence
  useEffect(() => {
    if (!verifiedUid || !firebaseUser) return;

    let cancelled = false;
    const myPin = generatePinFromUid(verifiedUid);
    const userRef = doc(db, 'users', verifiedUid);
    const pinRef = doc(db, 'pins', myPin);
    const privateRef = doc(db, 'users', verifiedUid, 'private', 'info');
    const savedChatId = `saved_${verifiedUid}`;
    const savedChatRef = doc(db, 'chats', savedChatId);

    const bootstrapUser = async () => {
      try {
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          const fallbackName =
            firebaseUser.displayName?.trim() ||
            firebaseUser.email?.split('@')[0] ||
            'Pengguna';
          const cleanName = fallbackName.slice(0, 80);
          const rawHandle = (firebaseUser.email?.split('@')[0] || cleanName)
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '')
            .slice(0, 24);

          await setDoc(userRef, {
            uid: verifiedUid,
            pin: myPin,
            displayName: cleanName,
            initials: getInitials(cleanName),
            avatarColor: pickAvatarColor(verifiedUid),
            username: `@${rawHandle || 'pengguna'}`,
            bio: 'Pengguna Lemon Classic Chat',
            statusMessage: 'Tersedia di Lemon Classic Chat',
            isOnline: true,
            discoverable: true,
            lastSeen: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const existingData = userSnap.data();
          if (!existingData?.pin) {
            await updateDoc(userRef, {
              pin: myPin,
              statusMessage:
                typeof existingData?.statusMessage === 'string'
                  ? existingData.statusMessage
                  : 'Tersedia di Lemon Classic Chat',
              isOnline: true,
              lastSeen: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(userRef, {
              isOnline: true,
              lastSeen: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        if (!cancelled) reportFirestoreError(err, OperationType.WRITE, `users/${verifiedUid}`);
        return;
      }

      // Ensure O(1) BBM PIN lookup document exists
      try {
        const pinSnap = await getDoc(pinRef);
        if (!pinSnap.exists()) {
          await setDoc(pinRef, {
            pin: myPin,
            uid: verifiedUid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        if (!cancelled) reportFirestoreError(err, OperationType.WRITE, `pins/${myPin}`);
        return;
      }

      try {
        const privSnap = await getDoc(privateRef);
        if (!privSnap.exists()) {
          await setDoc(privateRef, {
            uid: verifiedUid,
            email: (firebaseUser.email || 'user@lemonchat.id').slice(0, 160),
            phone: '',
            bubbleTheme: 'orange',
            nightIntensity: 'oled',
            contactUids: [],
            updatedAt: serverTimestamp(),
          });
        } else {
          const privData = privSnap.data();
          if (!privData?.nightIntensity || !Array.isArray(privData?.contactUids)) {
            await updateDoc(privateRef, {
              nightIntensity: privData?.nightIntensity || 'oled',
              contactUids: Array.isArray(privData?.contactUids) ? privData.contactUids : [],
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        if (!cancelled) {
          reportFirestoreError(err, OperationType.WRITE, `users/${verifiedUid}/private/info`);
        }
        return;
      }

      try {
        const savedSnap = await getDoc(savedChatRef);
        if (!savedSnap.exists()) {
          await setDoc(savedChatRef, {
            id: savedChatId,
            type: 'saved',
            title: '',
            description: '',
            avatarColor: '#EA580C',
            ownerId: verifiedUid,
            isPublicChannel: false,
            participantIds: [verifiedUid],
            lastMessageText: '',
            lastMessageSenderId: '',
            lastMessageSenderName: '',
            lastMessageStatus: 'read',
            pinnedMessageId: '',
            pinnedMessageText: '',
            unread0: 0,
            unread1: 0,
            pinnedBy: [],
            mutedBy: [],
            archivedBy: [],
            typingUid: '',
            typingName: '',
            lastMessageAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (!savedSnap.data()?.ownerId) {
          await updateDoc(savedChatRef, {
            title: '',
            description: '',
            avatarColor: '#EA580C',
            ownerId: verifiedUid,
            isPublicChannel: false,
            lastMessageSenderName: '',
            pinnedMessageId: '',
            pinnedMessageText: '',
            archivedBy: [],
            typingName: '',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        if (!cancelled) reportFirestoreError(err, OperationType.WRITE, `chats/${savedChatId}`);
        return;
      }

      if (!cancelled) {
        setProfileReady(true);
      }
    };

    void bootstrapUser();

    const updatePresence = (online: boolean) => {
      if (!auth.currentUser) return;
      void updateDoc(userRef, {
        isOnline: online,
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Ignore transient offline error on page unload
      });
    };

    const handleVisibility = () => {
      updatePresence(document.visibilityState === 'visible');
    };

    const handleBeforeUnload = () => {
      updatePresence(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [verifiedUid, firebaseUser, authRefreshTick]);

  // 3. Real-time listener: Discoverable Users (/users)
  useEffect(() => {
    if (!verifiedUid || !profileReady) return;
    const path = 'users';
    const q = query(
      collection(db, path),
      where('discoverable', '==', true),
      limit(100)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const map: Record<string, UserPublic> = {};
        snap.forEach((docSnap) => {
          const raw = docSnap.data() as Partial<UserPublic>;
          const uid = raw.uid || docSnap.id;
          map[uid] = {
            uid,
            pin: raw.pin || generatePinFromUid(uid),
            displayName: raw.displayName || 'Pengguna',
            initials: raw.initials || 'L',
            avatarColor: raw.avatarColor || '#F97316',
            username: raw.username || '@pengguna',
            bio: raw.bio || '',
            statusMessage: raw.statusMessage || 'Tersedia di Lemon Classic Chat',
            isOnline: Boolean(raw.isOnline),
            discoverable: Boolean(raw.discoverable),
            lastSeen: raw.lastSeen || null,
            updatedAt: raw.updatedAt || null,
          };
        });
        setUsersById(map);
      },
      (err) => {
        if (auth.currentUser) reportFirestoreError(err, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [verifiedUid, profileReady]);

  // 4. Real-time listener: Own private settings (/users/{uid}/private/info)
  useEffect(() => {
    if (!verifiedUid || !profileReady) return;
    const path = `users/${verifiedUid}/private/info`;
    const unsubscribe = onSnapshot(
      doc(db, 'users', verifiedUid, 'private', 'info'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<UserPrivate>;
          setUserPrivate({
            uid: data.uid || verifiedUid,
            email: data.email || '',
            phone: data.phone || '',
            bubbleTheme: data.bubbleTheme === 'amber' ? 'amber' : 'orange',
            nightIntensity: data.nightIntensity === 'charcoal' ? 'charcoal' : 'oled',
            contactUids: Array.isArray(data.contactUids) ? data.contactUids : [],
            updatedAt: data.updatedAt || null,
          });
        }
      },
      (err) => {
        if (auth.currentUser) reportFirestoreError(err, OperationType.GET, path);
      }
    );
    return unsubscribe;
  }, [verifiedUid, profileReady]);

  // 5. Real-time listener: User's Conversations (/chats)
  useEffect(() => {
    if (!verifiedUid || !profileReady) return;
    const path = 'chats';
    const q = query(
      collection(db, path),
      where('participantIds', 'array-contains', verifiedUid),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const legacyIds = new Set<string>();
        const list: ChatDoc[] = [];
        snap.forEach((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          if (!raw.ownerId) legacyIds.add(docSnap.id);
          list.push(normalizeChat(raw, verifiedUid));
        });
        legacyChatIdsRef.current = legacyIds;
        setChats(list);

        if (!chatsInitializedRef.current) {
          list.forEach((c) => {
            lastSeenMsgMillisRef.current[c.id] = c.lastMessageAt?.toMillis?.() ?? 0;
          });
          chatsInitializedRef.current = true;
        } else {
          list.forEach((c) => {
            const nextMs = c.lastMessageAt?.toMillis?.() ?? 0;
            const prevMs = lastSeenMsgMillisRef.current[c.id] ?? 0;
            if (nextMs > prevMs) {
              lastSeenMsgMillisRef.current[c.id] = nextMs;
              const isMuted = c.mutedBy.includes(verifiedUid);
              const isFromOther =
                c.lastMessageSenderId && c.lastMessageSenderId !== verifiedUid;
              if (
                isFromOther &&
                !isMuted &&
                c.id !== activeChatIdRef.current &&
                c.lastMessageText
              ) {
                const title =
                  c.type === 'group' || c.type === 'channel'
                    ? c.title
                    : c.lastMessageSenderName || 'Pesan Baru';
                const isPing = c.lastMessageText === 'PING!!!';
                if (isPing) {
                  triggerPingDeviceAlert();
                }
                showNotification(c.id, title, c.lastMessageText, isPing);
              }
            }
          });
        }

        setActiveChatId((prev) => {
          if (prev && list.some((c) => c.id === prev)) return prev;
          const direct = list.find((c) => c.type === 'direct');
          return direct?.id || list[0]?.id || null;
        });
      },
      (err) => {
        if (auth.currentUser) reportFirestoreError(err, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [verifiedUid, profileReady]);

  // 6. Real-time listener: Public Channels (/chats where isPublicChannel == true)
  useEffect(() => {
    if (!verifiedUid || !profileReady) return;
    const path = 'chats';
    const q = query(
      collection(db, path),
      where('isPublicChannel', '==', true),
      limit(30)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: ChatDoc[] = [];
        snap.forEach((docSnap) => {
          list.push(normalizeChat(docSnap.data() as Record<string, unknown>, verifiedUid));
        });
        setPublicChannels(list);
      },
      (err) => {
        if (auth.currentUser) reportFirestoreError(err, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [verifiedUid, profileReady]);

  const activeChat = useMemo(() => {
    if (!activeChatId) return null;
    return (
      chats.find((c) => c.id === activeChatId) ||
      publicChannels.find((c) => c.id === activeChatId) ||
      null
    );
  }, [chats, publicChannels, activeChatId]);

  const activeChatExists = Boolean(activeChat);

  // 7. Real-time listener: Messages for activeChatId (/chats/{chatId}/messages)
  useEffect(() => {
    if (!verifiedUid || !profileReady || !activeChatId || !activeChatExists) {
      setMessages([]);
      activeChatMsgInitRef.current = null;
      return;
    }
    const path = `chats/${activeChatId}/messages`;
    const q = query(
      collection(db, 'chats', activeChatId, 'messages'),
      orderBy('createdAt', 'asc'),
      limitToLast(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const legacyIds = new Set<string>();
        const list: MessageDoc[] = [];
        snap.forEach((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          if (!raw.kind || !('locationLat' in raw)) legacyIds.add(docSnap.id);
          const senderId = String(raw.senderId || '');
          const fallbackName = usersById[senderId]?.displayName || 'Pengguna';
          list.push(normalizeMessage(raw, fallbackName));
        });
        legacyMsgIdsRef.current = legacyIds;

        // Detect newly arriving PING!!! messages in the active chat
        if (activeChatMsgInitRef.current !== activeChatId) {
          activeChatMsgInitRef.current = activeChatId;
          list.forEach((m) => {
            if (m.kind === 'ping') seenPingIdsRef.current.add(m.id);
          });
        } else {
          const currentChat = chatsRef.current.find((c) => c.id === activeChatId);
          const isChatMuted = currentChat?.mutedBy.includes(verifiedUid) ?? false;
          list.forEach((m) => {
            if (
              m.kind === 'ping' &&
              m.senderId !== verifiedUid &&
              !seenPingIdsRef.current.has(m.id)
            ) {
              seenPingIdsRef.current.add(m.id);
              if (!isChatMuted) {
                triggerPingDeviceAlert();
                showNotification(
                  activeChatId,
                  m.senderName || 'PING!!!',
                  'Mengirim PING!!! kepada Anda',
                  true
                );
              }
            }
          });
        }

        setMessages(list);
        setMessagesByChatId((prev) => ({
          ...prev,
          [activeChatId]: list,
        }));
      },
      (err) => {
        if (auth.currentUser) reportFirestoreError(err, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [verifiedUid, profileReady, activeChatId, activeChatExists, usersById]);

  // 8. Auto mark incoming messages as 'read' (R) & reset unread count
  useEffect(() => {
    if (!verifiedUid || !activeChat || isMarkingReadRef.current) return;
    if (!activeChat.participantIds.includes(verifiedUid)) return;
    if (activeChat.type === 'channel') return;

    const isViewingChat =
      typeof window !== 'undefined' &&
      (window.innerWidth >= 768 || mobileView === 'chat');
    if (!isViewingChat) return;

    const unreadIncoming = messages.filter(
      (m) => m.senderId !== verifiedUid && m.status === 'sent'
    );
    const myIndex = activeChat.participantIds.indexOf(verifiedUid);
    const myUnreadCount =
      activeChat.type === 'direct'
        ? myIndex === 0
          ? activeChat.unread0
          : myIndex === 1
            ? activeChat.unread1
            : 0
        : 0;

    if (unreadIncoming.length === 0 && myUnreadCount === 0) return;

    isMarkingReadRef.current = true;
    const markRead = async () => {
      try {
        const batch = writeBatch(db);
        unreadIncoming.slice(0, 400).forEach((m) => {
          const msgRef = doc(db, 'chats', activeChat.id, 'messages', m.id);
          if (legacyMsgIdsRef.current.has(m.id)) {
            batch.update(msgRef, {
              senderName: m.senderName,
              kind: m.kind,
              stickerId: m.stickerId,
              attachmentName: m.attachmentName,
              attachmentSize: m.attachmentSize,
              attachmentType: m.attachmentType,
              voiceDuration: m.voiceDuration,
              locationLat: m.locationLat,
              locationLng: m.locationLng,
              locationAccuracy: m.locationAccuracy,
              isLiveLocation: m.isLiveLocation,
              liveLocationActive: m.liveLocationActive,
              replyToId: m.replyToId,
              replyToText: m.replyToText,
              replyToSenderName: m.replyToSenderName,
              forwardedFromName: m.forwardedFromName,
              edited: m.edited,
              reactions: m.reactions,
              status: 'read',
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.update(msgRef, { status: 'read' });
          }
        });

        const chatUpdates: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (legacyChatIdsRef.current.has(activeChat.id)) {
          Object.assign(chatUpdates, {
            title: activeChat.title,
            description: activeChat.description,
            avatarColor: activeChat.avatarColor,
            ownerId: activeChat.ownerId,
            isPublicChannel: activeChat.isPublicChannel,
            lastMessageSenderName: activeChat.lastMessageSenderName,
            pinnedMessageId: activeChat.pinnedMessageId,
            pinnedMessageText: activeChat.pinnedMessageText,
            archivedBy: activeChat.archivedBy,
            typingName: activeChat.typingName,
          });
        }
        if (myIndex === 0) chatUpdates.unread0 = 0;
        if (myIndex === 1) chatUpdates.unread1 = 0;
        if (
          activeChat.lastMessageSenderId !== verifiedUid &&
          activeChat.lastMessageStatus === 'sent'
        ) {
          chatUpdates.lastMessageStatus = 'read';
        }

        batch.update(doc(db, 'chats', activeChat.id), chatUpdates);
        await batch.commit();
      } catch (err) {
        if (auth.currentUser) {
          reportFirestoreError(err, OperationType.UPDATE, `chats/${activeChat.id}`);
        }
      } finally {
        isMarkingReadRef.current = false;
      }
    };

    void markRead();
  }, [verifiedUid, activeChat, messages, mobileView]);

  const buildChatMigrationOverlay = (chat: ChatDoc): Record<string, unknown> => {
    if (!legacyChatIdsRef.current.has(chat.id)) return {};
    return {
      title: chat.title,
      description: chat.description,
      avatarColor: chat.avatarColor,
      ownerId: chat.ownerId,
      isPublicChannel: chat.isPublicChannel,
      lastMessageSenderName: chat.lastMessageSenderName,
      pinnedMessageId: chat.pinnedMessageId,
      pinnedMessageText: chat.pinnedMessageText,
      archivedBy: chat.archivedBy,
      typingName: chat.typingName,
    };
  };

  const buildMsgMigrationOverlay = (msg: MessageDoc): Record<string, unknown> => {
    if (!legacyMsgIdsRef.current.has(msg.id)) return {};
    return {
      senderName: msg.senderName,
      kind: msg.kind,
      stickerId: msg.stickerId,
      attachmentName: msg.attachmentName,
      attachmentSize: msg.attachmentSize,
      attachmentType: msg.attachmentType,
      voiceDuration: msg.voiceDuration,
      locationLat: msg.locationLat,
      locationLng: msg.locationLng,
      locationAccuracy: msg.locationAccuracy,
      isLiveLocation: msg.isLiveLocation,
      liveLocationActive: msg.liveLocationActive,
      replyToId: msg.replyToId,
      replyToText: msg.replyToText,
      replyToSenderName: msg.replyToSenderName,
      forwardedFromName: msg.forwardedFromName,
      edited: msg.edited,
      reactions: msg.reactions,
    };
  };

  const handleSelectChat = (chatId: string) => {
    setActiveChatId(chatId);
    setMobileView('chat');
    setInAppNotification((cur) => (cur?.chatId === chatId ? null : cur));
  };

  const handleOpenChannel = (channel: ChatDoc) => {
    setActiveChatId(channel.id);
    setMobileView('chat');
    setSearchQuery('');
  };

  const handleAddContactByPin = async (
    pin: string
  ): Promise<{ ok: boolean; message: string; peerUid?: string }> => {
    if (!verifiedUid) {
      return { ok: false, message: 'Sesi login belum siap.' };
    }
    const cleanPin = pin.trim().toUpperCase();
    if (!/^[A-F0-9]{8}$/.test(cleanPin)) {
      return {
        ok: false,
        message: 'Format PIN harus 8 karakter heksadesimal (0-9, A-F).',
      };
    }

    try {
      let peerUid: string | null = null;
      const pinSnap = await getDoc(doc(db, 'pins', cleanPin));
      if (pinSnap.exists()) {
        peerUid = (pinSnap.data() as { uid?: string })?.uid || null;
      } else {
        const fallback = Object.values(usersById).find(
          (u) => u.pin === cleanPin || generatePinFromUid(u.uid) === cleanPin
        );
        if (fallback) peerUid = fallback.uid;
      }

      if (!peerUid) {
        return {
          ok: false,
          message: `PIN ${cleanPin} tidak ditemukan. Pastikan teman Anda sudah masuk ke Lemon Classic Chat.`,
        };
      }

      if (peerUid === verifiedUid) {
        return {
          ok: false,
          message: 'Itu adalah PIN BBM Anda sendiri.',
        };
      }

      const existingContacts = userPrivate?.contactUids || [];
      if (!existingContacts.includes(peerUid)) {
        const nextContacts = [peerUid, ...existingContacts].slice(0, 50);
        await updateDoc(doc(db, 'users', verifiedUid, 'private', 'info'), {
          contactUids: nextContacts,
          updatedAt: serverTimestamp(),
        });
      }

      const peerName = usersById[peerUid]?.displayName || `PIN ${cleanPin}`;
      showToast(`${peerName} ditambahkan ke Kontak BBM.`);
      return {
        ok: true,
        message: `${peerName} (${cleanPin}) berhasil ditambahkan ke daftar Kontak BBM Anda.`,
        peerUid,
      };
    } catch (err) {
      reportFirestoreError(err, OperationType.GET, `pins/${cleanPin}`);
      return {
        ok: false,
        message: 'Terjadi kesalahan saat mencari PIN BBM.',
      };
    }
  };

  const handleOpenSavedMessages = async () => {
    if (!verifiedUid) return;
    const savedChatId = `saved_${verifiedUid}`;
    const existing = chats.find((c) => c.id === savedChatId);
    if (!existing) {
      try {
        const savedChatRef = doc(db, 'chats', savedChatId);
        const snap = await getDoc(savedChatRef);
        if (!snap.exists()) {
          await setDoc(savedChatRef, {
            id: savedChatId,
            type: 'saved',
            title: '',
            description: '',
            avatarColor: '#EA580C',
            ownerId: verifiedUid,
            isPublicChannel: false,
            participantIds: [verifiedUid],
            lastMessageText: '',
            lastMessageSenderId: '',
            lastMessageSenderName: '',
            lastMessageStatus: 'read',
            pinnedMessageId: '',
            pinnedMessageText: '',
            unread0: 0,
            unread1: 0,
            pinnedBy: [],
            mutedBy: [],
            archivedBy: [],
            typingUid: '',
            typingName: '',
            lastMessageAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        reportFirestoreError(err, OperationType.WRITE, `chats/${savedChatId}`);
        return;
      }
    }
    setFilterTab('all');
    setActiveChatId(savedChatId);
    setMobileView('chat');
  };

  const handleStartDirectChat = async (peerUid: string) => {
    if (!verifiedUid || peerUid === verifiedUid) return;
    const sortedIds = [verifiedUid, peerUid].sort();
    const chatId = sortedIds.join('_');

    const existing = chats.find((c) => c.id === chatId);
    if (existing) {
      setActiveChatId(chatId);
      setMobileView('chat');
      setSearchQuery('');
      return;
    }

    try {
      const chatRef = doc(db, 'chats', chatId);
      const snap = await getDoc(chatRef);
      if (!snap.exists()) {
        await setDoc(chatRef, {
          id: chatId,
          type: 'direct',
          title: '',
          description: '',
          avatarColor: '#F97316',
          ownerId: verifiedUid,
          isPublicChannel: false,
          participantIds: sortedIds,
          lastMessageText: '',
          lastMessageSenderId: '',
          lastMessageSenderName: '',
          lastMessageStatus: 'read',
          pinnedMessageId: '',
          pinnedMessageText: '',
          unread0: 0,
          unread1: 0,
          pinnedBy: [],
          mutedBy: [],
          archivedBy: [],
          typingUid: '',
          typingName: '',
          lastMessageAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setActiveChatId(chatId);
      setMobileView('chat');
      setSearchQuery('');
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, `chats/${chatId}`);
    }
  };

  const handleCreateGroup = async (
    title: string,
    description: string,
    memberIds: string[]
  ) => {
    if (!verifiedUid) return;
    const chatRef = doc(collection(db, 'chats'));
    const participantIds = Array.from(new Set([verifiedUid, ...memberIds])).slice(0, 25);

    try {
      await setDoc(chatRef, {
        id: chatRef.id,
        type: 'group',
        title: title.slice(0, 80),
        description: description.slice(0, 240),
        avatarColor: pickAvatarColor(chatRef.id),
        ownerId: verifiedUid,
        isPublicChannel: false,
        participantIds,
        lastMessageText: '',
        lastMessageSenderId: '',
        lastMessageSenderName: '',
        lastMessageStatus: 'read',
        pinnedMessageId: '',
        pinnedMessageText: '',
        unread0: 0,
        unread1: 0,
        pinnedBy: [],
        mutedBy: [],
        archivedBy: [],
        typingUid: '',
        typingName: '',
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFilterTab('all');
      setActiveChatId(chatRef.id);
      setMobileView('chat');
      showToast(`Grup "${title}" berhasil dibuat.`);
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `chats/${chatRef.id}`);
    }
  };

  const handleCreateChannel = async (
    title: string,
    description: string,
    isPublic: boolean
  ) => {
    if (!verifiedUid) return;
    const chatRef = doc(collection(db, 'chats'));

    try {
      await setDoc(chatRef, {
        id: chatRef.id,
        type: 'channel',
        title: title.slice(0, 80),
        description: description.slice(0, 240),
        avatarColor: pickAvatarColor(chatRef.id),
        ownerId: verifiedUid,
        isPublicChannel: isPublic,
        participantIds: [verifiedUid],
        lastMessageText: '',
        lastMessageSenderId: '',
        lastMessageSenderName: '',
        lastMessageStatus: 'read',
        pinnedMessageId: '',
        pinnedMessageText: '',
        unread0: 0,
        unread1: 0,
        pinnedBy: [],
        mutedBy: [],
        archivedBy: [],
        typingUid: '',
        typingName: '',
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFilterTab('all');
      setActiveChatId(chatRef.id);
      setMobileView('chat');
      showToast(`Channel "${title}" berhasil dibuat.`);
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `chats/${chatRef.id}`);
    }
  };

  const handleAddGroupMember = async (chat: ChatDoc, newMemberUid: string) => {
    if (!verifiedUid || chat.type !== 'group') return;
    if (chat.participantIds.includes(newMemberUid) || chat.participantIds.length >= 25) {
      return;
    }
    const nextParticipants = [...chat.participantIds, newMemberUid];
    try {
      await updateDoc(doc(db, 'chats', chat.id), {
        ...buildChatMigrationOverlay(chat),
        participantIds: nextParticipants,
        updatedAt: serverTimestamp(),
      });
      showToast('Anggota baru ditambahkan ke grup.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `chats/${chat.id}`);
    }
  };

  const handleToggleFollowChannel = async (chat: ChatDoc) => {
    if (!verifiedUid || chat.type !== 'channel' || chat.ownerId === verifiedUid) return;
    const isFollowing = chat.participantIds.includes(verifiedUid);
    const nextParticipants = isFollowing
      ? chat.participantIds.filter((id) => id !== verifiedUid)
      : [...chat.participantIds, verifiedUid].slice(0, 25);

    if (nextParticipants.length === 0) return;

    try {
      await updateDoc(doc(db, 'chats', chat.id), {
        participantIds: nextParticipants,
        updatedAt: serverTimestamp(),
      });
      showToast(isFollowing ? 'Berhenti mengikuti channel.' : 'Berhasil mengikuti channel.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `chats/${chat.id}`);
    }
  };

  const handleStopLiveLocation = async (chatId: string, messageId: string) => {
    if (
      activeLiveShareRef.current?.chatId === chatId &&
      activeLiveShareRef.current?.messageId === messageId
    ) {
      clearLocalLiveWatcher();
    }
    if (!verifiedUid) return;
    try {
      await updateDoc(doc(db, 'chats', chatId, 'messages', messageId), {
        liveLocationActive: false,
        updatedAt: serverTimestamp(),
      });
      showToast('Berbagi lokasi langsung dihentikan.');
    } catch (err) {
      if (auth.currentUser) {
        reportFirestoreError(
          err,
          OperationType.UPDATE,
          `chats/${chatId}/messages/${messageId}`
        );
      }
    }
  };

  const startLiveLocationWatcher = (chatId: string, messageId: string) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;
    clearLocalLiveWatcher();
    liveLastWriteMsRef.current = Date.now();
    setActiveLiveShare({ chatId, messageId });

    liveWatchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (!auth.currentUser) return;
        const now = Date.now();
        if (now - liveLastWriteMsRef.current < 8000) return;
        liveLastWriteMsRef.current = now;

        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy = Number.isFinite(pos.coords.accuracy)
          ? Math.min(100000, Math.max(0, Math.round(pos.coords.accuracy)))
          : 0;

        void updateDoc(doc(db, 'chats', chatId, 'messages', messageId), {
          locationLat: lat,
          locationLng: lng,
          locationAccuracy: accuracy,
          text: `Lokasi langsung (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
          updatedAt: serverTimestamp(),
        }).catch(() => {
          // Ignore transient network error during periodic live update
        });
      },
      () => {
        // Keep last known position if a temporary GPS read fails
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    liveExpireTimeoutRef.current = window.setTimeout(() => {
      void handleStopLiveLocation(chatId, messageId);
    }, 15 * 60 * 1000);
  };

  const handleSendMessage = async (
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
      forwardedFromName?: string;
      localMedia?: LocalMediaEntry;
    }
  ) => {
    if (!verifiedUid) return;
    const chat =
      chats.find((c) => c.id === chatId) ||
      publicChannels.find((c) => c.id === chatId);
    if (!chat) return;

    const cleanText = payload.text.trim().slice(0, 2000);
    if (!cleanText && payload.kind === 'text') return;

    const myName = (
      usersById[verifiedUid]?.displayName ||
      firebaseUser?.displayName ||
      'Pengguna'
    ).slice(0, 80);

    const msgRef = doc(collection(db, 'chats', chatId, 'messages'));
    const initialStatus =
      chat.type === 'saved' || chat.type === 'channel' ? 'read' : 'sent';
    const myIndex = chat.participantIds.indexOf(verifiedUid);

    if (payload.localMedia) {
      setLocalMedia((prev) => ({
        ...prev,
        [msgRef.id]: payload.localMedia!,
      }));
    }

    const lat =
      typeof payload.locationLat === 'number'
        ? Math.max(-90, Math.min(90, payload.locationLat))
        : 0;
    const lng =
      typeof payload.locationLng === 'number'
        ? Math.max(-180, Math.min(180, payload.locationLng))
        : 0;
    const accuracy =
      typeof payload.locationAccuracy === 'number'
        ? Math.max(0, Math.min(100000, payload.locationAccuracy))
        : 0;
    const isLive = Boolean(payload.isLiveLocation && payload.kind === 'location');
    const isLiveActive = Boolean(isLive && payload.liveLocationActive);

    const batch = writeBatch(db);
    batch.set(msgRef, {
      id: msgRef.id,
      senderId: verifiedUid,
      senderName: myName,
      kind: payload.kind,
      text: cleanText,
      stickerId: (payload.stickerId || '').slice(0, 64),
      attachmentName: (payload.attachmentName || '').slice(0, 160),
      attachmentSize: (payload.attachmentSize || '').slice(0, 40),
      attachmentType: (payload.attachmentType || '').slice(0, 80),
      voiceDuration: Math.min(600, Math.max(0, Math.round(payload.voiceDuration || 0))),
      locationLat: lat,
      locationLng: lng,
      locationAccuracy: accuracy,
      isLiveLocation: isLive,
      liveLocationActive: isLiveActive,
      replyToId: (payload.replyTo?.id || '').slice(0, 128),
      replyToText: (payload.replyTo?.text || '').slice(0, 200),
      replyToSenderName: (payload.replyTo?.senderName || '').slice(0, 80),
      forwardedFromName: (payload.forwardedFromName || '').slice(0, 80),
      edited: false,
      reactions: EMPTY_REACTIONS,
      status: initialStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const chatUpdate: Record<string, unknown> = {
      ...buildChatMigrationOverlay(chat),
      lastMessageText: cleanText.slice(0, 1000),
      lastMessageSenderId: verifiedUid,
      lastMessageSenderName: myName,
      lastMessageStatus: initialStatus,
      lastMessageAt: serverTimestamp(),
      typingUid: '',
      typingName: '',
      updatedAt: serverTimestamp(),
    };

    if (chat.type === 'direct' && chat.participantIds.length === 2) {
      if (myIndex === 0) {
        chatUpdate.unread0 = 0;
        chatUpdate.unread1 = increment(1);
      } else {
        chatUpdate.unread1 = 0;
        chatUpdate.unread0 = increment(1);
      }
    } else {
      chatUpdate.unread0 = 0;
      chatUpdate.unread1 = 0;
    }

    batch.update(doc(db, 'chats', chatId), chatUpdate);

    try {
      const previousLive = activeLiveShareRef.current;
      await batch.commit();
      if (isLive && isLiveActive) {
        if (previousLive) {
          void handleStopLiveLocation(previousLive.chatId, previousLive.messageId);
        }
        startLiveLocationWatcher(chatId, msgRef.id);
      }
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.WRITE,
        `chats/${chatId}/messages/${msgRef.id}`
      );
    }
  };

  const handleSendPing = async (chatId: string) => {
    if (pingCooldownSec > 0) {
      showToast(`Tunggu ${pingCooldownSec} detik sebelum mengirim PING!!! lagi.`);
      return;
    }
    setPingCooldownSec(5);
    await handleSendMessage(chatId, {
      kind: 'ping',
      text: 'PING!!!',
    });
  };

  const handleEditMessage = async (
    chatId: string,
    messageId: string,
    newText: string
  ) => {
    if (!verifiedUid) return;
    const cleanText = newText.trim().slice(0, 2000);
    if (!cleanText) return;
    const targetMsg = messages.find((m) => m.id === messageId);

    try {
      await updateDoc(doc(db, 'chats', chatId, 'messages', messageId), {
        ...(targetMsg ? buildMsgMigrationOverlay(targetMsg) : {}),
        text: cleanText,
        edited: true,
        updatedAt: serverTimestamp(),
      });
      showToast('Pesan diperbarui.');
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.UPDATE,
        `chats/${chatId}/messages/${messageId}`
      );
    }
  };

  const handleDeleteMessage = async (chatId: string, messageId: string) => {
    if (!verifiedUid) return;
    const chat = chats.find((c) => c.id === chatId);
    try {
      await deleteDoc(doc(db, 'chats', chatId, 'messages', messageId));
      if (chat && chat.pinnedMessageId === messageId) {
        await updateDoc(doc(db, 'chats', chatId), {
          ...buildChatMigrationOverlay(chat),
          pinnedMessageId: '',
          pinnedMessageText: '',
          updatedAt: serverTimestamp(),
        });
      }
      showToast('Pesan dihapus.');
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.DELETE,
        `chats/${chatId}/messages/${messageId}`
      );
    }
  };

  const handleToggleReaction = async (
    chatId: string,
    message: MessageDoc,
    key: ReactionKey
  ) => {
    if (!verifiedUid) return;
    const currentList = message.reactions?.[key] || [];
    const hasMine = currentList.includes(verifiedUid);
    const nextList = hasMine
      ? currentList.filter((id) => id !== verifiedUid)
      : [...currentList, verifiedUid].slice(0, 25);

    const nextReactions: ReactionsMap = {
      ...EMPTY_REACTIONS,
      ...message.reactions,
      [key]: nextList,
    };

    try {
      await updateDoc(doc(db, 'chats', chatId, 'messages', message.id), {
        ...buildMsgMigrationOverlay(message),
        reactions: nextReactions,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.UPDATE,
        `chats/${chatId}/messages/${message.id}`
      );
    }
  };

  const handlePinMessage = async (chatId: string, message: MessageDoc | null) => {
    if (!verifiedUid) return;
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) return;
    try {
      await updateDoc(doc(db, 'chats', chatId), {
        ...buildChatMigrationOverlay(chat),
        pinnedMessageId: message ? message.id : '',
        pinnedMessageText: message
          ? (message.text || `[${message.kind}]`).slice(0, 300)
          : '',
        updatedAt: serverTimestamp(),
      });
      showToast(message ? 'Pesan disematkan di atas chat.' : 'Sematan pesan dilepas.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `chats/${chatId}`);
    }
  };

  const handleConfirmForward = async (targetChatId: string, msg: MessageDoc) => {
    await handleSendMessage(targetChatId, {
      kind: msg.kind,
      text: msg.text || `[${msg.kind}]`,
      stickerId: msg.stickerId,
      attachmentName: msg.attachmentName,
      attachmentSize: msg.attachmentSize,
      attachmentType: msg.attachmentType,
      voiceDuration: msg.voiceDuration,
      locationLat: msg.locationLat,
      locationLng: msg.locationLng,
      locationAccuracy: msg.locationAccuracy,
      isLiveLocation: false,
      liveLocationActive: false,
      forwardedFromName: msg.senderName || 'Pengguna',
      localMedia: localMedia[msg.id],
    });
    setActiveChatId(targetChatId);
    setMobileView('chat');
    showToast('Pesan diteruskan.');
  };

  const handleTypingChange = (chatId: string, isTyping: boolean) => {
    if (!verifiedUid) return;
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) return;
    const myName = (
      usersById[verifiedUid]?.displayName ||
      firebaseUser?.displayName ||
      'Pengguna'
    ).slice(0, 80);

    void updateDoc(doc(db, 'chats', chatId), {
      ...buildChatMigrationOverlay(chat),
      typingUid: isTyping ? verifiedUid : '',
      typingName: isTyping ? myName : '',
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Non-critical typing indicator update
    });
  };

  const handleToggleMute = async (chat: ChatDoc) => {
    if (!verifiedUid) return;
    const isMuted = chat.mutedBy.includes(verifiedUid);
    const nextMuted = isMuted
      ? chat.mutedBy.filter((id) => id !== verifiedUid)
      : [...chat.mutedBy, verifiedUid];

    try {
      await updateDoc(doc(db, 'chats', chat.id), {
        ...buildChatMigrationOverlay(chat),
        mutedBy: nextMuted,
        updatedAt: serverTimestamp(),
      });
      showToast(isMuted ? 'Notifikasi diaktifkan.' : 'Notifikasi dibisukan.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `chats/${chat.id}`);
    }
  };

  const handleTogglePinChat = async (chat: ChatDoc) => {
    if (!verifiedUid) return;
    const isPinned = chat.pinnedBy.includes(verifiedUid);
    const nextPinned = isPinned
      ? chat.pinnedBy.filter((id) => id !== verifiedUid)
      : [...chat.pinnedBy, verifiedUid];

    try {
      await updateDoc(doc(db, 'chats', chat.id), {
        ...buildChatMigrationOverlay(chat),
        pinnedBy: nextPinned,
        updatedAt: serverTimestamp(),
      });
      showToast(isPinned ? 'Sematan chat dilepas.' : 'Chat disematkan di atas.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `chats/${chat.id}`);
    }
  };

  const handleToggleArchiveChat = async (chat: ChatDoc) => {
    if (!verifiedUid) return;
    const isArchived = chat.archivedBy.includes(verifiedUid);
    const nextArchived = isArchived
      ? chat.archivedBy.filter((id) => id !== verifiedUid)
      : [...chat.archivedBy, verifiedUid];

    try {
      await updateDoc(doc(db, 'chats', chat.id), {
        ...buildChatMigrationOverlay(chat),
        archivedBy: nextArchived,
        updatedAt: serverTimestamp(),
      });
      showToast(isArchived ? 'Chat dikeluarkan dari arsip.' : 'Chat diarsipkan.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `chats/${chat.id}`);
    }
  };

  const handleClearHistory = async (chatId: string) => {
    if (!verifiedUid) return;
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) return;

    try {
      const snap = await getDocs(
        query(collection(db, 'chats', chatId, 'messages'), limit(200))
      );
      const batch = writeBatch(db);
      snap.forEach((d) => batch.delete(d.ref));
      batch.update(doc(db, 'chats', chatId), {
        ...buildChatMigrationOverlay(chat),
        lastMessageText: '',
        lastMessageSenderId: '',
        lastMessageSenderName: '',
        lastMessageStatus: 'read',
        pinnedMessageId: '',
        pinnedMessageText: '',
        unread0: 0,
        unread1: 0,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast('Riwayat percakapan berhasil dibersihkan.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `chats/${chatId}/messages`);
    }
  };

  const handleSaveProfile = async (data: {
    displayName: string;
    username: string;
    phone: string;
    bio: string;
    statusMessage: string;
    avatarColor: string;
  }) => {
    if (!verifiedUid) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', verifiedUid), {
        displayName: data.displayName,
        initials: getInitials(data.displayName),
        avatarColor: data.avatarColor,
        username: data.username,
        bio: data.bio,
        statusMessage: data.statusMessage,
        discoverable: true,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', verifiedUid, 'private', 'info'), {
        phone: data.phone,
        nightIntensity: userPrivate?.nightIntensity || 'oled',
        contactUids: userPrivate?.contactUids || [],
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast('Profil & Status BBM Anda diperbarui.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
    }
  };

  const handleChangeBubbleTheme = async (theme: BubbleTheme) => {
    if (!verifiedUid) return;
    try {
      await updateDoc(doc(db, 'users', verifiedUid, 'private', 'info'), {
        bubbleTheme: theme,
        nightIntensity: userPrivate?.nightIntensity || 'oled',
        contactUids: userPrivate?.contactUids || [],
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${verifiedUid}/private/info`
      );
    }
  };

  const handleChangeNightIntensity = async (intensity: NightIntensity) => {
    if (!verifiedUid) return;
    try {
      await updateDoc(doc(db, 'users', verifiedUid, 'private', 'info'), {
        nightIntensity: intensity,
        contactUids: userPrivate?.contactUids || [],
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${verifiedUid}/private/info`
      );
    }
  };

  const handleSignOut = async () => {
    if (activeLiveShareRef.current) {
      await handleStopLiveLocation(
        activeLiveShareRef.current.chatId,
        activeLiveShareRef.current.messageId
      ).catch(() => {
        clearLocalLiveWatcher();
      });
    }
    if (verifiedUid) {
      await updateDoc(doc(db, 'users', verifiedUid), {
        isOnline: false,
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Ignore if already offline
      });
    }
    await signOut(auth);
  };

  // Loading gate
  if (!authReady) {
    return (
      <div className="min-h-dvh w-screen bg-[#0A0B0D] flex flex-col items-center justify-center gap-4">
        <LemonLogo size="xl" />
        <div className="w-7 h-7 rounded-full border-2 border-zinc-800 border-t-[#F97316] animate-spin" />
        <p className="text-sm text-zinc-400">Menghubungkan ke Lemon Classic Chat...</p>
      </div>
    );
  }

  // Auth / Email Verification gate
  if (!firebaseUser || !firebaseUser.emailVerified) {
    return (
      <AuthScreen
        unverifiedUser={firebaseUser && !firebaseUser.emailVerified ? firebaseUser : null}
        onVerifiedRefresh={() => setAuthRefreshTick((t) => t + 1)}
      />
    );
  }

  const currentUserPublic = usersById[verifiedUid!] || null;
  const allUsers = Object.values(usersById);

  const activePeerUid =
    activeChat && activeChat.type === 'direct'
      ? activeChat.participantIds.find((id) => id !== verifiedUid) || null
      : null;
  const activePeerUser =
    activeChat?.type === 'saved'
      ? currentUserPublic
      : activePeerUid
        ? usersById[activePeerUid] || null
        : null;

  const bubbleTheme: BubbleTheme = userPrivate?.bubbleTheme || 'orange';
  const nightIntensity: NightIntensity = userPrivate?.nightIntensity || 'oled';

  const chatInfoChat = chatInfoTarget
    ? chats.find((c) => c.id === chatInfoTarget.chatId) ||
      publicChannels.find((c) => c.id === chatInfoTarget.chatId) ||
      null
    : null;

  return (
    <div
      className={`h-dvh w-screen overflow-hidden flex text-zinc-100 ${
        nightIntensity === 'charcoal' ? 'bg-[#111216]' : 'bg-[#060709]'
      }`}
    >
      {/* Left Chat List Sidebar */}
      <div
        className={`${
          mobileView === 'list' ? 'flex w-full' : 'hidden'
        } md:flex md:w-auto h-full shrink-0`}
      >
        <Sidebar
          currentUid={verifiedUid!}
          chats={chats}
          publicChannels={publicChannels}
          usersById={usersById}
          messagesByChatId={messagesByChatId}
          activeChatId={activeChatId}
          searchQuery={searchQuery}
          filterTab={filterTab}
          onFilterTabChange={setFilterTab}
          onSearchChange={setSearchQuery}
          onSelectChat={handleSelectChat}
          onStartDirectChat={(peerUid) => void handleStartDirectChat(peerUid)}
          onOpenChannel={handleOpenChannel}
          onOpenDrawer={() => setIsDrawerOpen(true)}
          onOpenContacts={(initialTab = 'contacts') =>
            setContactsModal({ isOpen: true, initialTab })
          }
          onOpenCreateGroup={() => setIsCreateGroupOpen(true)}
          onOpenCreateChannel={() => setIsCreateChannelOpen(true)}
        />
      </div>

      {/* Main Chat Area */}
      <div
        className={`${
          mobileView === 'chat' ? 'flex w-full' : 'hidden'
        } md:flex flex-1 h-full min-w-0`}
      >
        <ChatArea
          currentUid={verifiedUid!}
          chat={activeChat}
          peerUser={activePeerUser}
          messages={messages}
          localMedia={localMedia}
          bubbleTheme={bubbleTheme}
          activeLiveShare={activeLiveShare}
          pingCooldownSec={pingCooldownSec}
          onBackMobile={() => setMobileView('list')}
          onSendMessage={handleSendMessage}
          onSendPing={handleSendPing}
          onStopLiveLocation={handleStopLiveLocation}
          onEditMessage={handleEditMessage}
          onDeleteMessage={handleDeleteMessage}
          onToggleReaction={handleToggleReaction}
          onPinMessage={handlePinMessage}
          onForwardRequest={(msg) => setForwardTargetMsg(msg)}
          onTypingChange={handleTypingChange}
          onStartCall={(peer, title, mode) =>
            setCallState({ contact: peer, title, mode })
          }
          onOpenChatInfo={(chat, peer) =>
            setChatInfoTarget({ chatId: chat.id, peer })
          }
          onToggleMute={(chat) => void handleToggleMute(chat)}
          onTogglePinChat={(chat) => void handleTogglePinChat(chat)}
          onToggleArchiveChat={(chat) => void handleToggleArchiveChat(chat)}
          onToggleFollowChannel={(chat) => void handleToggleFollowChannel(chat)}
          onOpenSecretChat={() => setIsSecretChatOpen(true)}
          onClearHistory={(chatId) => void handleClearHistory(chatId)}
          onShowToast={showToast}
        />
      </div>

      {/* Hamburger Slide-out Drawer */}
      <DrawerMenu
        isOpen={isDrawerOpen}
        userPublic={currentUserPublic}
        userPrivate={userPrivate}
        nightIntensity={nightIntensity}
        onClose={() => setIsDrawerOpen(false)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenContacts={(initialTab = 'contacts') =>
          setContactsModal({ isOpen: true, initialTab })
        }
        onOpenCreateGroup={() => setIsCreateGroupOpen(true)}
        onOpenCreateChannel={() => setIsCreateChannelOpen(true)}
        onOpenSavedMessages={() => void handleOpenSavedMessages()}
        onOpenSecretChat={() => setIsSecretChatOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onToggleNightIntensity={() =>
          void handleChangeNightIntensity(
            nightIntensity === 'oled' ? 'charcoal' : 'oled'
          )
        }
        onSignOut={() => void handleSignOut()}
      />

      {/* Modals */}
      <ProfileModal
        isOpen={isProfileOpen}
        userPublic={currentUserPublic}
        userPrivate={userPrivate}
        onClose={() => setIsProfileOpen(false)}
        onSave={handleSaveProfile}
      />

      <ContactsModal
        isOpen={contactsModal.isOpen}
        initialTab={contactsModal.initialTab}
        currentUid={verifiedUid!}
        myUser={currentUserPublic}
        contactUids={userPrivate?.contactUids || []}
        users={allUsers}
        onClose={() =>
          setContactsModal((prev) => ({ ...prev, isOpen: false }))
        }
        onStartChat={(peerUid) => void handleStartDirectChat(peerUid)}
        onAddContactByPin={handleAddContactByPin}
      />

      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        currentUid={verifiedUid!}
        users={allUsers}
        onClose={() => setIsCreateGroupOpen(false)}
        onCreateGroup={handleCreateGroup}
      />

      <CreateChannelModal
        isOpen={isCreateChannelOpen}
        onClose={() => setIsCreateChannelOpen(false)}
        onCreateChannel={handleCreateChannel}
      />

      <ForwardModal
        message={forwardTargetMsg}
        currentUid={verifiedUid!}
        chats={chats}
        usersById={usersById}
        onClose={() => setForwardTargetMsg(null)}
        onConfirmForward={handleConfirmForward}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        bubbleTheme={bubbleTheme}
        nightIntensity={nightIntensity}
        onClose={() => setIsSettingsOpen(false)}
        onChangeBubbleTheme={(theme) => void handleChangeBubbleTheme(theme)}
        onChangeNightIntensity={(intensity) =>
          void handleChangeNightIntensity(intensity)
        }
      />

      <ChatInfoModal
        currentUid={verifiedUid!}
        chat={chatInfoChat}
        peerUser={chatInfoTarget?.peer || null}
        usersById={usersById}
        onClose={() => setChatInfoTarget(null)}
        onStartCall={(peer, title, mode) =>
          setCallState({ contact: peer, title, mode })
        }
        onToggleMute={(chat) => void handleToggleMute(chat)}
        onAddGroupMember={handleAddGroupMember}
        onToggleFollowChannel={(chat) => void handleToggleFollowChannel(chat)}
      />

      <CallPreviewModal
        callState={callState}
        onClose={() => setCallState(null)}
      />

      <SecretChatModal
        isOpen={isSecretChatOpen}
        onClose={() => setIsSecretChatOpen(false)}
      />

      {/* Floating In-App Notification Banner */}
      {inAppNotification && (
        <div
          role="status"
          className={`fixed top-4 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-xl shadow-2xl p-3.5 backdrop-blur-md flex items-start gap-3 ${
            inAppNotification.isPing
              ? 'bg-[#1D0B0D]/95 border-2 border-[#DC2626] ping-shake'
              : 'bg-[#111216]/95 border border-[#F97316]/60'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              inAppNotification.isPing
                ? 'bg-[#DC2626] text-white'
                : 'bg-[#F97316]/20 text-[#F97316]'
            }`}
          >
            {inAppNotification.isPing ? (
              <Zap className="w-4 h-4 fill-current" />
            ) : (
              <Bell className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className={`text-xs font-bold truncate ${
                inAppNotification.isPing ? 'text-red-400' : 'text-[#FB923C]'
              }`}
            >
              {inAppNotification.title}
            </p>
            <p
              className={`text-xs truncate mt-0.5 ${
                inAppNotification.isPing
                  ? 'text-white font-extrabold tracking-wide'
                  : 'text-zinc-200'
              }`}
            >
              {inAppNotification.body}
            </p>
            <button
              type="button"
              onClick={() => handleSelectChat(inAppNotification.chatId)}
              className={`mt-1.5 text-xs font-semibold hover:underline cursor-pointer ${
                inAppNotification.isPing ? 'text-red-300' : 'text-[#F97316]'
              }`}
            >
              Buka obrolan
            </button>
          </div>
          <button
            type="button"
            onClick={() => setInAppNotification(null)}
            aria-label="Tutup notifikasi"
            className="p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Subtle Bottom Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#18191E]/95 border border-zinc-700 text-zinc-100 text-xs sm:text-sm font-medium shadow-xl backdrop-blur-sm pointer-events-none text-center max-w-[90vw]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
