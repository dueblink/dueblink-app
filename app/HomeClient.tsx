'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';
import { motion, AnimatePresence, MotionConfig, animate, useReducedMotion } from 'framer-motion';
import { 
  Layers, Users, TrendingUp, Check, Sparkles, Clock, X, Hourglass, CalendarClock,
  Mail, MessageCircle, RefreshCw, Send, Copy, AlertTriangle, Brain, FileSpreadsheet, FileText,
  Target, Clipboard, Zap, Briefcase, HelpCircle, ChevronDown, Activity, Bot, CheckCircle2, ArrowRight, Menu, BarChart3, ChevronRight, ChevronLeft, CheckCircle,
  Languages, Laptop, Building2, Camera, Megaphone, Ruler
} from 'lucide-react';
// IMPORT FIREBASE
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import SiteFooter from '@/components/SiteFooter';
import { doc, getDoc, updateDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { getSeasonalPricing, NORMAL_PRICES, EARLY_OFFER } from '@/lib/seasonalPricing';
import { REMINDER_LANGUAGES } from '@/lib/reminderRules';
import { track } from '@/lib/track';
import dynamic from 'next/dynamic';

// Blink chat on the homepage. Loaded after the page shows, so the big
// chat code never slows down the first view.
const FloatingRobot = dynamic(() => import('@/components/FloatingRobot'), { ssr: false });

// --- SCROLL REVEAL ---
// Wraps any block of content and, as it scrolls into view, fades and
// lifts it in slightly — calm and controlled rather than a flashy
// 3D flip, to match a fintech-adjacent B2B tool's tone.
// Rows for the "Why not my invoicing tool or ChatGPT?" comparison.
// s: 'yes' = does it, 'part' = partly / with effort, 'no' = doesn't.
// only: true = something no invoicing tool or ChatGPT does (gets a badge).
type CompareStatus = 'yes' | 'part' | 'no';
const COMPARISON_ROWS: {
  label: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  only?: boolean;
  us: string;
  tools: { s: CompareStatus; t: string };
  gpt: { s: CompareStatus; t: string };
}[] = [
  {
    label: 'Client answers in one tap',
    sub: 'Pay, promise a date, or report a problem',
    icon: MessageCircle,
    only: true,
    us: 'Yes, from the reminder link',
    tools: { s: 'no', t: 'No' },
    gpt: { s: 'no', t: 'No' },
  },
  {
    label: 'Pauses when the client promises a date',
    sub: 'And starts again if the money doesn\u2019t come',
    icon: Hourglass,
    only: true,
    us: 'Yes, automatically',
    tools: { s: 'no', t: 'No' },
    gpt: { s: 'no', t: 'No' },
  },
  {
    label: 'Follows up on its own',
    sub: 'On the due date, day 3 and day 7',
    icon: CalendarClock,
    us: 'Yes, getting firmer each time',
    tools: { s: 'part', t: 'Some do, with fixed templates' },
    gpt: { s: 'no', t: 'No, you send each one' },
  },
  {
    label: 'Works with bills you already send',
    sub: 'Word, PDF, Canva, WhatsApp, any tool',
    icon: FileText,
    us: 'Yes, made anywhere',
    tools: { s: 'no', t: 'Only bills made in that tool' },
    gpt: { s: 'part', t: 'Only if you paste the details' },
  },
  {
    label: 'Tells you who to chase today',
    sub: 'And how firmly, based on what was sent',
    icon: Target,
    us: 'Yes, every morning',
    tools: { s: 'part', t: 'Not usually' },
    gpt: { s: 'no', t: 'No' },
  },
  {
    label: 'Writes it in the client\u2019s language',
    sub: 'English, Hinglish, Hindi or Marathi',
    icon: Languages,
    us: 'Yes, for the right stage',
    tools: { s: 'part', t: 'Mostly fixed templates' },
    gpt: { s: 'part', t: 'Only if you ask each time' },
  },
];

function stripToDigits(val: string): string {
  const cleaned = val.replace(/[^\d.]/g, '');
  const parts = cleaned.split('.');
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
}

// Formats a clean digit string with thousand separators for display,
// e.g. "25000" -> "25,000", "25000.5" -> "25,000.5".
function formatWithCommas(val: string): string {
  if (!val) return '';
  const [intPart, decPart] = val.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

// Counts a number up from its last value whenever it mounts or changes.
// Used for the stat slides (each slide remounts when it appears) and for the
// live client numbers, which re-animate when Firestore pushes an update.

// Remembers on this browser that the signed-in person can't get the
// early offer (they already had Pro). Then, even before they log in,
// the page doesn't show them ₹99 and switch to another price after login.
const EARLY_OFFER_USED_KEY = 'dueblink_early_offer_used';

function rememberEarlyOffer(signedIn: boolean, eligible: boolean) {
  if (!signedIn) return;
  try {
    if (eligible) localStorage.removeItem(EARLY_OFFER_USED_KEY);
    else localStorage.setItem(EARLY_OFFER_USED_KEY, '1');
  } catch {
    // storage blocked: nothing to remember
  }
}

function earlyOfferUsedOnThisBrowser(): boolean {
  try {
    return localStorage.getItem(EARLY_OFFER_USED_KEY) === '1';
  } catch {
    return false;
  }
}

// Yes / partly / no mark for the comparison section.
function CompareMark({ s, small = false }: { s: CompareStatus; small?: boolean }) {
  const size = small ? 'w-4 h-4' : 'w-6 h-6';
  const icon = small ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5';
  if (s === 'yes') {
    return (
      <span className={`${size} shrink-0 rounded-full flex items-center justify-center text-white`} style={{ background: 'linear-gradient(to bottom right, #245B92, #20B8BE)' }} aria-label="Yes">
        <Check className={icon} strokeWidth={3} />
      </span>
    );
  }
  if (s === 'part') {
    return (
      <span className={`${size} shrink-0 rounded-full flex items-center justify-center bg-amber-50 border border-amber-200 text-amber-600 font-black ${small ? 'text-[10px]' : 'text-xs'}`} aria-label="Partly">
        ~
      </span>
    );
  }
  return (
    <span className={`${size} shrink-0 rounded-full flex items-center justify-center bg-slate-100 text-slate-400`} aria-label="No">
      <X className={icon} strokeWidth={3} />
    </span>
  );
}

export default function LandingPage() {
  // True when the visitor's phone or computer asks for less motion
  // (an accessibility setting). The hero cards then stay still.
  const reduceMotion = useReducedMotion();

  // Hero badge: a common late-payment problem, changing every 3 seconds.
  // The heading below ("Stop chasing clients. Get paid faster.") answers it.
  const HERO_PROBLEMS = [
    'Invoice overdue again?',
    'Client not replying?',
    '"Next week" again?',
    'Awkward follow-ups?',
    'Chasing on WhatsApp?',
  ];
  // One icon per line, same order as HERO_PROBLEMS.
  const HERO_PROBLEM_ICONS = [FileText, Hourglass, CalendarClock, RefreshCw, MessageCircle];
  const [problemIndex, setProblemIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => {
      setProblemIndex((i) => (i + 1) % HERO_PROBLEMS.length);
    }, 3000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);
  const router = useRouter();

  // Every "Create account" button: logs the click for Google Analytics,
  // then opens sign-up. "from" says which button it was.
  const goToSignUp = (from: string) => {
    track('start_free_click', { from });
    router.push('/create-account');
  };
  const pathname = usePathname();

  // Load the next pages quietly in the background (after the landing page
  // has finished loading), so Login, Create account, Pricing and Contact
  // open instantly when clicked.
  useEffect(() => {
    const timer = setTimeout(() => {
      ['/login', '/create-account', '/pricing', '/contact'].forEach((p) => router.prefetch(p));
    }, 1500);
    return () => clearTimeout(timer);
  }, [router]);
    
  // Auth & Pro State
  const [user, setUser] = useState<any>(null);
  const [isPro, setIsPro] = useState(false);
  // Same permanent marker as the dashboard: true once someone has ever paid
  // for Pro, never cleared — so a lapsed subscriber sees "Renew" instead of
  // "Upgrade" on their first stop being the homepage.
  const [wasPro, setWasPro] = useState(false);
  const [myClients, setMyClients] = useState<any[]>([]);
  const [clientsLoaded, setClientsLoaded] = useState(false);
  const [isIndia, setIsIndia] = useState(true);

  // Signed in: get the dashboard ready too.
  useEffect(() => {
    if (user) router.prefetch('/dashboard');
  }, [user, router]);

  useEffect(() => {
    const detectCountry = async () => {
      try {
        const response = await fetch('/api/visitor-country');
        const data = await response.json();

        setIsIndia(data.isIndia);
      } catch (error) {
        console.error('Country detection failed:', error);
        setIsIndia(true);
      }
    };

    detectCountry();
  }, []);

  // Live client data for the signed-in hero panel. Same query the dashboard uses.
  useEffect(() => {
    if (!user?.uid) {
      setMyClients([]);
      setClientsLoaded(false);
      return;
    }
    const q = query(collection(db, 'clients'), where('userId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMyClients(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setClientsLoaded(true);
      },
      () => setClientsLoaded(true)
    );
    return () => unsub();
  }, [user?.uid]);
  const [mounted, setMounted] = useState(false);

  const seasonalPricing = getSeasonalPricing();

  // Early offer (first 20 paying users) — the server decides who
  // qualifies; this only controls what the pricing card shows.
  const [earlyOffer, setEarlyOffer] = useState<{ eligible: boolean; spotsLeft: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const idToken = user ? await user.getIdToken() : null;
        const response = await fetch('/api/early-offer', {
          headers: idToken ? { Authorization: `Bearer ${idToken}` } : {},
        });
        const data = await response.json();
        let eligible = !!data.eligible;
        rememberEarlyOffer(!!user, eligible);
        if (!user && earlyOfferUsedOnThisBrowser()) eligible = false;
        if (!cancelled) setEarlyOffer({ eligible, spotsLeft: Number(data.spotsLeft || 0) });
      } catch {
        if (!cancelled) setEarlyOffer({ eligible: false, spotsLeft: 0 });
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  const showEarlyOffer = isIndia && !!earlyOffer?.eligible && !isPro;

  // Top strip: the early offer only. Never for Pro users or outside India.
  // Only for signed-in users: first-time visitors see the free tool first,
  // not a price, so they don't leave before trying it. Prices are still in
  // the Pricing section and on the Pricing page.
  const showEarlyStrip = !!user && showEarlyOffer && !!earlyOffer && earlyOffer.spotsLeft > 0;
  const showOfferStrip = showEarlyStrip;

  // Sync pro status from localStorage and event listeners
  useEffect(() => {
    setMounted(true);
     
    const checkProStatus = () => {
      const isAuthed = localStorage.getItem('user_authenticated') === 'true' || auth.currentUser !== null;
      if (!isAuthed) {
        setIsPro(false);
        return;
      }

      const isProActive = 
        localStorage.getItem('dueblink_is_pro') === 'true' || 
        localStorage.getItem('dueblink_pro_active') === 'true';
      setIsPro(isProActive);
      // Same idea as isPro above: without this, wasPro defaults to false on
      // every load and only becomes true once the Firestore read (further
      // down) finishes, causing "Renew" to flash as "Upgrade to Pro".
      if (localStorage.getItem('dueblink_was_pro') === 'true') {
        setWasPro(true);
      }
    };
     
    checkProStatus();

    const handleProUpdate = () => {
      checkProStatus();
    };

    window.addEventListener('pro-status-updated', handleProUpdate);
    window.addEventListener('storage', handleProUpdate);

    return () => {
      window.removeEventListener('pro-status-updated', handleProUpdate);
      window.removeEventListener('storage', handleProUpdate);
    };
  }, []);

  // App Tracker Memory State
  const [reminderCount, setReminderCount] = useState<number>(0);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
   
  // Dynamic limit: 15 for logged-in users, 5 for non-logged-in/guests. Unlimited if Pro.
  const maxLimit = isPro ? 999999 : (user ? 15 : 5);
  const limitReached = !isPro && reminderCount >= maxLimit;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  // Interactive local generator variables
  const [clientName, setClientName] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('₹ INR');
  const [workDescription, setWorkDescription] = useState('');
  const [daysOverdue, setDaysOverdue] = useState('7');
  const [tone, setTone] = useState('professional');
  const [language, setLanguage] = useState<string>('english');

  // "Try an example": fills the form with a sample client and generates
  // in one tap, for visitors who don't have a late client in mind yet.
  const generatorFormRef = useRef<HTMLFormElement>(null);
  const [exampleQueued, setExampleQueued] = useState(false);
  // Used once: the button goes away (remembered on this browser).
  const [exampleUsed, setExampleUsed] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem('dueblink_example_used') === '1') setExampleUsed(true);
    } catch {
      // storage blocked: the button just shows
    }
  }, []);
  const tryExample = () => {
    if (isGenerating) return;
    setExampleUsed(true);
    try {
      localStorage.setItem('dueblink_example_used', '1');
    } catch {
      // storage blocked: it still hides for this visit
    }
    setClientName('Rahul Mehta');
    setAmount('25000');
    setCurrency('₹ INR');
    setWorkDescription('Website design');
    setDaysOverdue('7');
    setTone('gentle');
    track('try_example');
    setExampleQueued(true);
  };
  useEffect(() => {
    if (!exampleQueued) return;
    setExampleQueued(false);
    generatorFormRef.current?.requestSubmit();
  }, [exampleQueued]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Cycles through distinct "what the AI is doing" phases while
  // generating, instead of a single static "AI Thinking…" label.
  const [loadingPhaseIndex, setLoadingPhaseIndex] = useState(0);
  const loadingPhrases = [
    'Reading the situation…',
    'Choosing the right tone…',
    clientName ? `Personalizing for ${clientName}…` : 'Personalizing the message…',
    'Polishing the wording…',
    'Almost ready…',
  ];

  useEffect(() => {
    if (!isGenerating) {
      setLoadingPhaseIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setLoadingPhaseIndex((i) => (i + 1) % loadingPhrases.length);
    }, 1100);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGenerating]);

  // Channel-specific loading phases for the results panel — cycles
  // through what's actually being drafted instead of one static
  // "AI is thinking" message the whole time.
  const resultLoadingPhases = [
    { icon: Mail, label: 'Drafting your email…', sub: 'Finding the right subject line and opening.' },
    { icon: MessageCircle, label: 'Writing the WhatsApp message…', sub: 'Keeping it warm and conversational.' },
    { icon: Send, label: 'Checking the details…', sub: 'Amount, work and due date, exactly as you typed them.' },
  ];

  // Micro-interaction state: which field is focused (label lift + focus
  // scale) and which required fields should shake on failed validation.
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [shakeFields, setShakeFields] = useState<string[]>([]);
  const [result, setResult] = useState<{ email_subject: string; email_body: string; whatsapp_message: string; sms_text: string; psychology_note: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'email' | 'whatsapp' | 'sms'>('email');
  const [copied, setCopied] = useState(false);

  // ============================================================
  // Reminder Variation Memory (per-client, persisted)
  // ============================================================
  // Keeps the last 5 generated reminders PER CLIENT NAME, saved to
  // localStorage so uniqueness survives a page refresh — and so
  // switching between clients doesn't leak one client's reminder
  // history into another client's variation context.
  const [reminderHistoryMap, setReminderHistoryMap] = useState<
    Record<
      string,
      Array<{
        email_subject: string;
        email_body: string;
        whatsapp_message: string;
        sms_text: string;
      }>
    >
  >({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem('dueblink_reminder_variations');
      if (raw) setReminderHistoryMap(JSON.parse(raw));
    } catch {
      // Corrupt or missing storage — start fresh, non-fatal.
    }
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');

  const generatorSectionRef = useRef<HTMLDivElement>(null);

  // Page-level scroll progress, used to drive parallax depth on the
  // hero's background blobs (they move slower/faster than the content).
  const pageRef = useRef<HTMLDivElement>(null);

  const [isAtTop, setIsAtTop] = useState(true);
  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  // Close mobile menu on route change or resize
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Effect: Auth listener + separate guest/free usage tracking
  useEffect(() => {
    const loadUsageForUser = async (currentUser: any) => {
      if (!currentUser) {
        // Guest users use the separate 5-reminder counter.
        const savedCount = localStorage.getItem(
          'dueblink_guest_reminders'
        );

        const guestCount = savedCount
          ? parseInt(savedCount, 10)
          : 0;

        setReminderCount(
          Number.isNaN(guestCount) ? 0 : guestCount
        );

        return;
      }

      // Logged-in users NEVER use the guest counter.
      try {
        const userRef = doc(
          db,
          'users',
          currentUser.uid
        );

        const userSnapshot = await getDoc(userRef);

        if (userSnapshot.exists()) {
          const userData = userSnapshot.data();

          const aiRemindersUsed = Number(
            userData.aiRemindersUsed || 0
          );

          setReminderCount(
            Number.isNaN(aiRemindersUsed)
              ? 0
              : aiRemindersUsed
          );

          // Verify the REAL Pro status from Firestore instead of
          // trusting only the cached localStorage flag — this is
          // what makes Pro/expiry show correctly on a fresh visit,
          // not just after having already been to the dashboard.
          // isPro and proExpiresAt are server-controlled fields — the real
          // Firestore rules require them to stay unchanged on any client
          // update, so the client never attempts to write them. A lapsed
          // subscription is only ever detected here for DISPLAY purposes.
          try {
            const rawExpiresAt = userData.proExpiresAt ? userData.proExpiresAt.toDate() : null;
            const isExpired = !!(userData.isPro && rawExpiresAt && new Date() > rawExpiresAt);
            const effectivelyPro = !!userData.isPro && !isExpired;

            setIsPro(effectivelyPro);

            // wasPro isn't restricted by the rules, so it's safe to write on
            // its own — just never bundled into the same call as isPro.
            const reallyWasPro = effectivelyPro || isExpired || !!userData.wasPro || !!userData.cancelledAt;
            setWasPro(reallyWasPro);
            if (reallyWasPro && !userData.wasPro) {
              updateDoc(doc(db, 'users', currentUser.uid), { wasPro: true }).catch(() => {});
            }

            // Fire-and-forget: only the server (Admin SDK) can actually
            // correct isPro in the database — see check-pro-status route.
            if (isExpired) {
              currentUser.getIdToken().then((idToken: string) => {
                fetch('/api/check-pro-status', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                  },
                }).catch(() => {});
              }).catch(() => {});
            }

            if (effectivelyPro) {
              localStorage.setItem('dueblink_pro_active', 'true');
            } else {
              localStorage.removeItem('dueblink_pro_active');
              localStorage.removeItem('dueblink_is_pro');
            }
            if (reallyWasPro) {
              localStorage.setItem('dueblink_was_pro', 'true');
            } else {
              localStorage.removeItem('dueblink_was_pro');
            }
          } catch (proCheckError) {
            console.error('Failed to verify Pro status:', proCheckError);
            // Leave whatever the localStorage-based optimistic
            // value already set — don't downgrade on a transient
            // network/read error.
          }
        } else {
          // New account fallback.
          setReminderCount(0);
        }
      } catch (error) {
        console.error(
          'Failed to load user reminder usage:',
          error
        );

        // NEVER fall back to guest usage.
        setReminderCount(0);
      }
    };

    const checkAuth = () => {
      const currentAuthUser = auth.currentUser;

      setUser(currentAuthUser);

      if (currentAuthUser) {
        localStorage.setItem(
          'user_authenticated',
          'true'
        );

        loadUsageForUser(currentAuthUser);
      } else {
        localStorage.removeItem(
          'user_authenticated'
        );
        localStorage.removeItem(
          'dueblink_is_pro'
        );
        localStorage.removeItem(
          'dueblink_pro_active'
        );

        setIsPro(false);

        loadUsageForUser(null);
      }
    };

    checkAuth();

    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        setUser(currentUser);

        if (currentUser) {
          localStorage.setItem(
            'user_authenticated',
            'true'
        );

          await loadUsageForUser(currentUser);
        } else {
          localStorage.removeItem(
            'user_authenticated'
        );
          localStorage.removeItem(
            'dueblink_is_pro'
        );
          localStorage.removeItem(
            'dueblink_pro_active'
        );
          // Nobody is signed in, so this browser's old "was Pro" memory
          // must not turn the button into "Renew" for a new visitor.
          localStorage.removeItem(
            'dueblink_was_pro'
        );

          setIsPro(false);
          setWasPro(false);

          await loadUsageForUser(null);
        }
      }
    );

    // Monthly reset applies to the guest counter only.
    const currentMonthKey = new Date()
      .toISOString()
      .slice(0, 7);

    const savedMonthKey = localStorage.getItem(
      'dueblink_reminder_month'
    );

    if (savedMonthKey !== currentMonthKey) {
      localStorage.setItem(
        'dueblink_reminder_month',
        currentMonthKey
      );

      localStorage.setItem(
        'dueblink_guest_reminders',
        '0'
      );

      if (!auth.currentUser) {
        setReminderCount(0);
      }
    }

    const handleStorageChange = () => {
      checkAuth();
    };

    window.addEventListener(
      'storage',
      handleStorageChange
    );

    return () => {
      unsubscribe();

      window.removeEventListener(
        'storage',
        handleStorageChange
      );
    };
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem('user_authenticated');
      localStorage.removeItem('dueblink_is_pro');
      localStorage.removeItem('dueblink_pro_active');
      localStorage.removeItem('dueblink_was_pro');
      setUser(null);
      setIsPro(false);
      setWasPro(false);
      router.push('/');
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Effect: Scroll Tracking & Active Section detection with clean boundary checks
  useEffect(() => {
    let ticking = false;

    const updateScrollState = () => {
      setIsAtTop(window.scrollY < 100);

      if (window.scrollY < 200) {
        setActiveSection('');
        ticking = false;
        return;
      }

      const sections = ['dashboard-preview', 'faq'];
      const scrollPosition = window.scrollY + 250;

      let currentActive = '';
      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            currentActive = sectionId;
            break;
          }
        }
      }
      setActiveSection(currentActive);
      ticking = false;
    };

    // Cap the layout-reading work to once per animation frame, no
    // matter how many raw scroll events fire during a fast/momentum
    // scroll — avoids layout thrashing on mobile.
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollState);
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const getStageLabel = () => {
    if (tone === 'gentle') return 'Stage 1 · Gentle Reminder';
    if (tone === 'firm') return 'Stage 3 · Firm Reminder';
    return 'Stage 2 · Professional Follow-Up';
  };

  const handleAssistantCta = () => {
    if (isPro || user) {
      router.push('/dashboard');
    } else {
      router.push('/pricing');
    }
  };

  const handleToneChange = (selectedTone: string) => {
    setTone(selectedTone);
    if (selectedTone === 'gentle') setDaysOverdue('7');
    else if (selectedTone === 'professional') setDaysOverdue('14');
    else if (selectedTone === 'firm') setDaysOverdue('21');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !amount) {
      const missing: string[] = [];
      if (!clientName) missing.push('clientName');
      if (!amount) missing.push('amount');
      setShakeFields(missing);
      window.setTimeout(() => setShakeFields([]), 500);
      return;
    }
    if (limitReached) { handleOpenActionModal(user ? 'Member Limit Reached' : 'Free Limit Reached'); return; }
     
    setIsGenerating(true);
    setResult(null);
    setGenerationError(null);
     
    try {
      const variationStrategies = [
        'Use a fresh conversational opening and a natural human tone.',
        'Use a concise, direct structure with different sentence patterns.',
        'Use a relationship-focused approach while remaining professional.',
        'Use an action-oriented approach that clearly encourages payment.',
        'Use a calm and polished business communication style with fresh wording.',
        'Use a different opening, sentence structure, and call-to-action from previous versions.',
        'Use natural conversational wording and avoid generic AI-style phrases.',
        'Approach the reminder from a different communication angle while keeping all facts accurate.'
      ];

      const variationInstruction =
        variationStrategies[
          Math.floor(Math.random() * variationStrategies.length)
        ];

      const idToken = await auth.currentUser?.getIdToken();

      let guestId = localStorage.getItem('dueblink_guest_id');

      if (!guestId) {
        guestId =
          'guest_' +
          Math.random().toString(36).substring(2) +
          Date.now().toString(36);

        localStorage.setItem('dueblink_guest_id', guestId);
      }

      const clientKey = clientName.trim().toLowerCase();
      const previousReminders = reminderHistoryMap[clientKey] || [];

      const response = await fetch('/api/generate-reminder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({ 
          clientName, 
          amount: formatWithCommas(amount), 
          currency, 
          workDescription: workDescription.trim().slice(0, 120), // what the payment is for 
          daysOverdue, 
          tone,
          language,
          previousReminders,
          variationInstruction,
          guestId,
        }),
      });
        
      const data = await response.json();
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}: ${data.details || data.message || 'Unknown error'}`);
      }

      setResult(data);
      track('generate_reminder', { tone, language, signed_in: Boolean(user) });
      setShowSuccessAnimation(true);

      setTimeout(() => {
        setShowSuccessAnimation(false);
      }, 1100);

      setReminderHistoryMap((prevMap) => {
        const existing = prevMap[clientKey] || [];
        const updated = [
          ...existing,
          {
            email_subject: data.email_subject || '',
            email_body: data.email_body || '',
            whatsapp_message: data.whatsapp_message || '',
            sms_text: data.sms_text || ''
          }
        ].slice(-5);

        const nextMap = { ...prevMap, [clientKey]: updated };

        try {
          localStorage.setItem('dueblink_reminder_variations', JSON.stringify(nextMap));
        } catch {
          // Storage full or unavailable — variation memory just won't persist this time.
        }

        return nextMap;
      });

      if (!isPro) {
        const nextCount = reminderCount + 1;

        setReminderCount(nextCount);

        // Only guests use the localStorage counter.
        // Logged-in users are tracked in Firestore.
        if (!auth.currentUser) {
          localStorage.setItem(
            'dueblink_guest_reminders',
            nextCount.toString()
        );
        }
      }
    } catch (error) {
      console.error("AI GENERATION ERROR:", error);
      setGenerationError("Something went wrong generating your reminder. Please try again in a moment.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (text: string) => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); track('copy_reminder', { channel: activeTab }); };

  // Opens the user's own email app, WhatsApp or SMS app with the
  // generated reminder already filled in. They pick who to send it to.
  const handleSend = (channel: 'email' | 'whatsapp' | 'sms') => {
    if (!result) return;

    if (channel === 'email') {
      window.location.href =
        `mailto:?subject=${encodeURIComponent(result.email_subject)}&body=${encodeURIComponent(result.email_body)}`;
    } else if (channel === 'whatsapp') {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(result.whatsapp_message)}`,
        '_blank',
        'noopener,noreferrer'
      );
    } else {
      // "sms:?&body=" opens the messages app on both Android and iPhone.
      window.location.href = `sms:?&body=${encodeURIComponent(result.sms_text)}`;
    }
  };
  const handleScrollToGenerator = () => { generatorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const handleOpenActionModal = (title: string) => { setModalTitle(title); setIsModalOpen(true); };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    setMobileMenuOpen(false);

    requestAnimationFrame(() => {
      setTimeout(() => {
        if (pathname !== '/') {
          router.push(`/#${id}`);
          return;
        }
        const element = document.getElementById(id);
        if (element) {
          const yOffset = -90;
          const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }, 50);
    });
  };

  return (
    <MotionConfig reducedMotion="user">
    <div ref={pageRef} className="min-h-screen bg-white text-[#0F172A] antialiased selection:bg-[#20B8BE]/20" suppressHydrationWarning={true}>
        
      {/* --- EARLY OFFER STRIP (only while spots are left) --- */}
      {showEarlyStrip && earlyOffer && (
        <button
          type="button"
          onClick={() => scrollToSection('pricing')}
          className="w-full h-9 px-4 flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#245B92] to-[#20B8BE] text-white text-xs sm:text-sm cursor-pointer hover:opacity-95 transition"
          suppressHydrationWarning={true}
        >
          <span aria-hidden="true">🎉</span>
          <span className="truncate">
            <span className="font-bold">Early offer for new users:</span> Pro at ₹{EARLY_OFFER.monthly} for the first month
            {earlyOffer.spotsLeft >= EARLY_OFFER.totalSpots ? (
              <>
                <span className="hidden sm:inline"> · first {EARLY_OFFER.totalSpots} users only</span>
                <span className="sm:hidden"> · first {EARLY_OFFER.totalSpots} only</span>
              </>
            ) : (
              <>
                <span className="hidden sm:inline"> · only {earlyOffer.spotsLeft} of {EARLY_OFFER.totalSpots} {earlyOffer.spotsLeft === 1 ? 'spot' : 'spots'} left</span>
                <span className="sm:hidden"> · {earlyOffer.spotsLeft} {earlyOffer.spotsLeft === 1 ? 'spot' : 'spots'} left</span>
              </>
            )}
          </span>
          <span className="font-bold underline underline-offset-2 whitespace-nowrap">Claim →</span>
        </button>
      )}

      {/* --- GLOBAL STICKY HEADER BAR WITH FEATURES, FAQ, CONTACT, PRICING & INDEPENDENT ACTIVE INDICATORS --- */}
      {/* FLOATING NAVBAR — a glass bar that floats over the page on every screen size */}
      <nav className="sticky top-0 z-50 w-full bg-white border-b border-slate-200/70 shadow-[0_1px_12px_rgba(15,23,42,0.04)]" suppressHydrationWarning={true}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between" suppressHydrationWarning={true}>
            
          {/* LOGO */}
          <motion.div 
            whileHover={{ scale: 1.02 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="flex items-center justify-start cursor-pointer h-12 sm:h-14 w-[380px] sm:w-[500px] overflow-hidden relative select-none" 
            onClick={() => router.push('/')} 
            suppressHydrationWarning={true}
          >
            <Image src="/logo.png" alt="DueBlink Logo" width={500} height={112} priority className="h-28 w-full max-w-none shrink-0 object-contain object-left" />
          </motion.div>

          {/* DESKTOP NAV LINKS & AUTH BUTTONS */}
          <div className="hidden md:flex items-center gap-8" suppressHydrationWarning={true}>
            <div className="flex items-center gap-6 text-sm font-bold" suppressHydrationWarning={true}>
                
              {/* Features Link */}
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => scrollToSection('dashboard-preview')} 
                className={`relative py-2 px-3 transition-colors duration-150 cursor-pointer font-bold group ${activeSection === 'dashboard-preview' && pathname === '/' ? 'text-[#245B92]' : 'text-slate-600 hover:text-[#245B92]'}`}
                suppressHydrationWarning={true}
              >
                <span suppressHydrationWarning={true}>Features</span>
                {activeSection === 'dashboard-preview' && pathname === '/' ? (
                  <motion.div layoutId="navIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#245B92] to-[#20B8BE] rounded-full" transition={{ duration: 0.2, ease: "easeOut" }} suppressHydrationWarning={true} />
                ) : (
                  <span className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-[#245B92] rounded-full transition-all duration-150 group-hover:w-[calc(100%-24px)] group-hover:left-3" />
                )}
              </motion.button>

              {/* FAQ Link */}
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => scrollToSection('faq')} 
                className={`relative py-2 px-3 transition-colors duration-150 cursor-pointer font-bold group ${activeSection === 'faq' && pathname === '/' ? 'text-[#245B92]' : 'text-slate-600 hover:text-[#245B92]'}`}
                suppressHydrationWarning={true}
              >
                <span suppressHydrationWarning={true}>FAQ</span>
                {activeSection === 'faq' && pathname === '/' ? (
                  <motion.div layoutId="navIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#245B92] to-[#20B8BE] rounded-full" transition={{ duration: 0.2, ease: "easeOut" }} suppressHydrationWarning={true} />
                ) : (
                  <span className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-[#245B92] rounded-full transition-all duration-150 group-hover:w-[calc(100%-24px)] group-hover:left-3" />
                )}
              </motion.button>

              {/* Pricing Link */}
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => router.push('/pricing')} 
                className={`relative py-2 px-3 transition-colors duration-150 cursor-pointer font-bold group ${pathname === '/pricing' ? 'text-[#245B92]' : 'text-slate-600 hover:text-[#245B92]'}`}
                suppressHydrationWarning={true}
              >
                <span suppressHydrationWarning={true}>Pricing</span>
                {pathname === '/pricing' ? (
                  <motion.div layoutId="navIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#245B92] to-[#20B8BE] rounded-full" transition={{ duration: 0.2, ease: "easeOut" }} suppressHydrationWarning={true} />
                ) : (
                  <span className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-[#245B92] rounded-full transition-all duration-150 group-hover:w-[calc(100%-24px)] group-hover:left-3" />
                )}
              </motion.button>

              {/* Contact Link */}
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => router.push('/contact')} 
                className={`relative py-2 px-3 transition-colors duration-150 cursor-pointer font-bold group ${pathname === '/contact' ? 'text-[#245B92]' : 'text-slate-600 hover:text-[#245B92]'}`}
                suppressHydrationWarning={true}
              >
                <span suppressHydrationWarning={true}>Contact</span>
                {pathname === '/contact' ? (
                  <motion.div layoutId="navIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#245B92] to-[#20B8BE] rounded-full" transition={{ duration: 0.2, ease: "easeOut" }} suppressHydrationWarning={true} />
                ) : (
                  <span className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-[#245B92] rounded-full transition-all duration-150 group-hover:w-[calc(100%-24px)] group-hover:left-3" />
                )}
              </motion.button>
            </div>

            <div className="flex items-center gap-4" suppressHydrationWarning={true}>
              {pathname === '/login' ? (
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.15 }} onClick={() => goToSignUp('header')} className="text-sm font-bold text-white px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer" style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }} suppressHydrationWarning={true}>Create Account</motion.button>
              ) : !mounted ? (
                <div className="h-9 w-32" suppressHydrationWarning={true} />
              ) : user ? (
                <div className="flex items-center gap-4">
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => router.push('/dashboard')} 
                    className="relative px-4 py-2 text-sm font-bold rounded-xl shadow-xs transition cursor-pointer flex items-center gap-2 text-white hover:opacity-95"
                    style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                    suppressHydrationWarning={true}
                  >
                    Open Dashboard 
                    {isPro && <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px] uppercase font-extrabold tracking-wider ml-1">PRO</span>}
                  </motion.button>
                  <div className="relative group py-2">
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.15 }} className={`flex items-center gap-1.5 text-sm font-bold transition cursor-pointer px-3 py-2 rounded-xl ${pathname === '/account' ? 'bg-[#245B92]/10 text-[#245B92]' : 'text-slate-700 hover:text-[#245B92] hover:bg-slate-50'}`} suppressHydrationWarning={true}>
                      Account <ChevronDown size={14} />
                      {pathname === '/account' && (
                        <div className="absolute bottom-1 left-3 right-3 h-0.5 bg-[#245B92] rounded-full" />
                      )}
                    </motion.button>
                    <div className="absolute right-0 top-full w-40 bg-white border border-slate-100 rounded-2xl shadow-xl py-2 z-50 opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 transition-all duration-200 ease-out">
                      <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer" suppressHydrationWarning={true}>Logout</button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.15 }} onClick={() => router.push('/login')} className={`text-sm font-bold transition cursor-pointer px-3 py-2 rounded-xl ${pathname === '/login' ? 'bg-[#245B92]/10 text-[#245B92]' : 'text-slate-600 hover:text-[#245B92] hover:bg-slate-50'}`} suppressHydrationWarning={true}>Login</motion.button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.15 }} onClick={() => goToSignUp('header')} className="text-sm font-bold text-white px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer" style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }} suppressHydrationWarning={true}>Create Account</motion.button>
                </>
              )}
            </div>
          </div>

          {/* MOBILE HAMBURGER TOGGLE BUTTON */}
        <div className="flex md:hidden items-center">
          <motion.button 
            whileTap={{ scale: 0.9 }}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2E8F]/40"
            aria-label="Toggle Menu"
            suppressHydrationWarning={true}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </motion.button>
        </div>

      </div>

      {/* MOBILE DROPDOWN MENU */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="md:hidden border-t border-slate-100 bg-white px-6 py-6 space-y-4 shadow-lg overflow-hidden"
            suppressHydrationWarning={true}
          >
            <div className="flex flex-col space-y-3 font-bold text-slate-700">
              <button 
                onClick={() => scrollToSection('dashboard-preview')}
                className="text-left py-2 px-3 rounded-lg transition hover:bg-slate-50 font-bold text-[#1E293B]"
              >
                Features
              </button>
              <button 
                onClick={() => scrollToSection('faq')}
                className="text-left py-2 px-3 rounded-lg transition hover:bg-slate-50 font-bold text-[#1E293B]"
              >
                FAQ
              </button>
              <button 
                onClick={() => { router.push('/pricing'); setMobileMenuOpen(false); }}
                className={`text-left py-2 px-3 rounded-lg transition font-bold ${pathname === '/pricing' ? 'bg-slate-50 text-[#1C2E8F]' : 'text-[#1E293B] hover:bg-slate-50'}`}
              >
                Pricing
              </button>
              <button 
                onClick={() => { router.push('/contact'); setMobileMenuOpen(false); }}
                className={`text-left py-2 px-3 rounded-lg transition font-bold ${pathname === '/contact' ? 'bg-slate-50 text-[#1C2E8F]' : 'text-[#1E293B] hover:bg-slate-50'}`}
              >
                Contact
              </button>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col gap-3">
            {user ? (
              <>
                <button 
                  onClick={() => { router.push('/dashboard'); setMobileMenuOpen(false); }}
                  className="w-full py-3 text-center font-bold text-white bg-[#0F172A] rounded-xl shadow-xs hover:bg-[#245B92] transition flex items-center justify-center gap-2"
                >
                  Open Dashboard {isPro && <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px] uppercase font-extrabold tracking-wider">PRO</span>}
                </button>
                <button 
                  onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                  className="w-full py-3 text-center font-bold text-red-600 bg-red-50 rounded-xl hover:bg-red-100 transition"
              >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button 
                  onClick={() => { router.push('/login'); setMobileMenuOpen(false); }}
                  className="w-full py-3 text-center font-bold text-slate-700 bg-slate-50 rounded-xl hover:bg-slate-100 transition"
              >
                  Login
                </button>
                <button 
                  onClick={() => { goToSignUp('mobile_menu'); setMobileMenuOpen(false); }}
                  className="w-full py-3 text-center font-bold text-white rounded-xl shadow-xs transition"
                  style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
              >
                  Create Account
                </button>
              </>
          )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </nav>

    {/* --- SECTION 1: HERO ZONE WITH SMOOTH REVEAL --- */}
<motion.section
  id="hero"
  initial="hidden"
  animate="visible"
  variants={{
    visible: { transition: { staggerChildren: 0.12 } }
  }}
  className={`relative overflow-hidden bg-white pt-12 sm:pt-16 pb-10 sm:pb-12 border-b border-slate-50 px-4 ${showOfferStrip ? 'min-h-[calc(100svh-10.25rem)]' : 'min-h-[calc(100svh-8rem)]'} sm:portrait:min-h-0 flex flex-col justify-center`}
  suppressHydrationWarning={true}
>
  <div
    className="relative z-10 w-full max-w-4xl mx-auto text-center space-y-6 sm:space-y-8"
    suppressHydrationWarning={true}
  >

    {/* PROBLEM BADGE (changes every 3s) */}
    {true && (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex justify-center"
      suppressHydrationWarning={true}
    >
      {/* Gradient border: a 1.5px blue-to-teal ring around a white pill.
          It grows and shrinks smoothly to fit each line. */}
      <motion.span
        layout
        transition={{ layout: { duration: 0.3, ease: "easeOut" } }}
        className="inline-flex rounded-full p-[1.5px] bg-gradient-to-r from-[#245B92] via-[#2A8FB0] to-[#20B8BE] shadow-[0_6px_20px_-6px_rgba(32,184,190,0.45)]"
        style={{ borderRadius: 9999 }}
        suppressHydrationWarning={true}
      >
        <motion.span
          layout="position"
          className="inline-flex items-center gap-2.5 rounded-full bg-white pl-1 pr-4 py-1"
          style={{ borderRadius: 9999 }}
        >
          {/* Icon bubble: gradient circle with a soft inner shine */}
          <span className="relative flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#245B92] to-[#20B8BE] shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_2px_6px_rgba(36,91,146,0.35)] overflow-hidden">
            <span className="absolute inset-x-1 top-0.5 h-1/2 rounded-full bg-white/20 blur-[1px]" aria-hidden="true" />
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={problemIndex}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.5, rotate: -30 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.5, rotate: 30 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="relative flex"
              >
                {(() => {
                  const ProblemIcon = HERO_PROBLEM_ICONS[problemIndex] || FileText;
                  return <ProblemIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" strokeWidth={2.25} aria-hidden="true" />;
                })()}
              </motion.span>
            </AnimatePresence>
          </span>

          <span className="relative flex items-center overflow-hidden h-5 sm:h-6" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={HERO_PROBLEMS[problemIndex]}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -12, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="whitespace-nowrap text-[13px] sm:text-sm font-semibold text-[#0F172A]"
              >
                {HERO_PROBLEMS[problemIndex]}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.span>
      </motion.span>
    </motion.div>
    )}

    {/* HERO HEADING */}
    <motion.h1
      variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="text-[1.9rem] sm:text-5xl lg:text-7xl font-[800] tracking-[-0.025em] text-[#0F172A] uppercase leading-[1.05] sm:leading-[0.98]"
      suppressHydrationWarning={true}
    >
      STOP CHASING CLIENTS.
      <br />

      <span
        className="bg-gradient-to-r from-[#1C2E8F] to-[#2BB6A8] bg-clip-text text-transparent"
        suppressHydrationWarning={true}
      >
        GET PAID FASTER.
      </span>
    </motion.h1>

    {/* DESCRIPTION */}
    <motion.p
      variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="text-[15px] sm:text-xl text-[#475569] font-medium max-w-xl mx-auto leading-relaxed px-2"
      suppressHydrationWarning={true}
    >
      DueBlink tracks who owes you, follows up on time, and tells you what to do when a client goes quiet.
      <br className="hidden sm:block" />
      {" "}For Indian agencies, studios and consultants.
    </motion.p>

    {/* CTA */}
    <motion.div
      variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="pt-2 sm:pt-4 flex flex-col items-center justify-center gap-4 px-4"
      suppressHydrationWarning={true}
    >
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() =>
          (isPro || user)
            ? router.push("/dashboard")
            : router.push("/create-account")
        }
        style={{
          background: "linear-gradient(to right, #245B92, #20B8BE)",
        }}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 hover:opacity-95 text-white font-bold text-base sm:text-lg px-6 sm:px-10 py-3.5 sm:py-4 rounded-2xl transition shadow-md cursor-pointer"
        suppressHydrationWarning={true}
      >
        {isPro ? (
          <>
            Open Dashboard

            <span className="bg-white/20 px-1.5 py-0.5 rounded text-xs uppercase font-extrabold tracking-wider ml-1">
              PRO
            </span>
          </>
        ) : user ? (
          "Open Dashboard"
        ) : (
          "Start tracking my payments"
        )}
      </motion.button>

      {/* Secondary: try the reminder writer first, without an account */}
      {!user && (
        <button
          type="button"
          onClick={handleScrollToGenerator}
          className="text-sm font-bold text-[#245B92] hover:text-[#20B8BE] underline underline-offset-4 transition cursor-pointer"
          suppressHydrationWarning={true}
        >
          or try writing one reminder free
        </button>
      )}

      {/* TRUST POINTS */}
      {!user && (
        <div
          className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-2 sm:gap-8 pt-2 text-xs sm:text-sm font-bold text-[#475569] uppercase tracking-wider"
          suppressHydrationWarning={true}
        >
          <span
            className="flex items-center gap-1.5"
            suppressHydrationWarning={true}
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#2BB6A8]"
              suppressHydrationWarning={true}
            />
            No Credit Card Required
          </span>

          <span
            className="flex items-center gap-1.5"
            suppressHydrationWarning={true}
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#2BB6A8]"
              suppressHydrationWarning={true}
            />
            Free to Start
          </span>

          <span
            className="flex items-center gap-1.5"
            suppressHydrationWarning={true}
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#2BB6A8]"
              suppressHydrationWarning={true}
            />
            Email + WhatsApp
          </span>
        </div>
      )}
  </motion.div>

    {/* HERO PREVIEW — an email and a WhatsApp message DueBlink writes, staggered and
        slightly tilted (no movement), so visitors see the product at a glance */}
    <motion.div
      variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="relative max-w-2xl mx-auto w-full pt-2 sm:pt-4 grid grid-cols-1 sm:grid-cols-2 gap-0 sm:gap-6 text-left 2xl:absolute 2xl:inset-0 2xl:block 2xl:max-w-none 2xl:pt-0 2xl:pointer-events-none"
      suppressHydrationWarning={true}
    >
      {/* Curved dashed arrows from the headline to each card (wide screens only) */}
      <svg aria-hidden="true" className="hidden 2xl:block absolute pointer-events-none" style={{ left: 'calc(50% - 610px)', top: 'calc(44% - 92px)' }} width="150" height="88" viewBox="0 0 150 88" fill="none">
        <defs>
          <marker id="hero-arrow-left" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#20B8BE" />
          </marker>
        </defs>
        <path d="M142 6 C 110 10, 72 26, 58 76" stroke="#20B8BE" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round" markerEnd="url(#hero-arrow-left)" />
      </svg>
      <svg aria-hidden="true" className="hidden 2xl:block absolute pointer-events-none" style={{ left: 'calc(50% + 395px)', top: 'calc(54% - 140px)' }} width="160" height="134" viewBox="0 0 160 134" fill="none">
        <defs>
          <marker id="hero-arrow-right" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#20B8BE" />
          </marker>
        </defs>
        <path d="M8 6 C 70 12, 118 50, 122 120" stroke="#20B8BE" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round" markerEnd="url(#hero-arrow-right)" />
      </svg>

      {/* Email: tilted left, sits a little higher */}
      <motion.div
        style={{ rotate: -2 }}
        animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
        className="relative z-10 mr-10 sm:mr-0 bg-white border border-slate-200 rounded-2xl shadow-md p-3.5 sm:p-4 space-y-2 2xl:absolute 2xl:w-[260px] 2xl:left-[calc(50%-670px)] 2xl:top-[44%]"
        suppressHydrationWarning={true}
      >
        <div className="flex items-center justify-between gap-2" suppressHydrationWarning={true}>
          <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#245B92]" suppressHydrationWarning={true}>
            <Mail className="w-3.5 h-3.5" suppressHydrationWarning={true} /> Email
          </span>
          <span className="text-[10px] font-bold text-[#245B92] bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full" suppressHydrationWarning={true}>
            Ready to send
          </span>
        </div>
        <p className="text-[11px] sm:text-xs font-bold text-[#0F172A]" suppressHydrationWarning={true}>Subject: Payment for the logo design</p>
        <p className="text-xs sm:text-[13px] text-slate-600 font-medium leading-relaxed" suppressHydrationWarning={true}>
          {"Hi Priya, just a quick note that the ₹18,000 for the logo design was due today. Could you let me know when you plan to pay?"}
        </p>
        <p className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400" suppressHydrationWarning={true}>
          <Sparkles className="w-3 h-3 text-[#20B8BE]" suppressHydrationWarning={true} /> Written by DueBlink · Due date
        </p>
      </motion.div>

      {/* WhatsApp: tilted right, sits lower and overlaps on phones */}
      <motion.div
        style={{ rotate: 2 }}
        animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 7, ease: "easeInOut", repeat: Infinity, delay: 1.5 }}
        className="relative z-20 ml-10 sm:ml-0 -mt-3 sm:mt-10 bg-white border border-slate-200 rounded-2xl shadow-md p-3.5 sm:p-4 space-y-2 2xl:absolute 2xl:w-[260px] 2xl:right-[calc(50%-670px)] 2xl:top-[54%] 2xl:mt-0"
        suppressHydrationWarning={true}
      >
        <div className="flex items-center justify-between gap-2" suppressHydrationWarning={true}>
          <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#159A9F]" suppressHydrationWarning={true}>
            <MessageCircle className="w-3.5 h-3.5" suppressHydrationWarning={true} /> WhatsApp
          </span>
          <span className="text-[10px] font-bold text-[#159A9F] bg-teal-50 border border-teal-100 px-2 py-0.5 rounded-full" suppressHydrationWarning={true}>
            Ready to send
          </span>
        </div>
        <p className="text-xs sm:text-[13px] text-slate-700 font-medium leading-relaxed bg-teal-50/50 border border-teal-100/70 rounded-xl rounded-tl-sm px-3 py-2.5" suppressHydrationWarning={true}>
          {"Hi Rahul, the ₹25,000 for the website is now 5 days overdue. When will you be able to pay?"}
        </p>
        <p className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400" suppressHydrationWarning={true}>
          <Sparkles className="w-3 h-3 text-[#20B8BE]" suppressHydrationWarning={true} /> Written by DueBlink · Day 3 follow-up
        </p>
      </motion.div>
    </motion.div>

  </div>
</motion.section>

    {/* --- SECTION 2: EXPLAINER PAIN POINTS WITH PREMIUM ANIMATION --- */}
<motion.section 
  id="late-payments"
  initial={{ opacity: 0, y: 15 }}
  whileInView={{ opacity: 1, y: 0 }}
  viewport={{ once: true, margin: "-50px" }}
  transition={{ duration: 0.3, ease: "easeOut" }}
  className="bg-white py-16 sm:py-20 border-b border-slate-100 px-4"
  suppressHydrationWarning={true}
>
  <div className="max-w-4xl mx-auto text-center space-y-8 sm:space-y-10" suppressHydrationWarning={true}>
     
    <div className="space-y-3" suppressHydrationWarning={true}>
      <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" suppressHydrationWarning={true} />

      <h2
        className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight"
        suppressHydrationWarning={true}
      >
        Late Payments{' '}
        <span
          className="bg-gradient-to-r from-red-600 to-amber-600 bg-clip-text text-transparent"
          suppressHydrationWarning={true}
        >
          Kill Cash Flow.
        </span>
      </h2>

      <p className="text-sm sm:text-base text-slate-500 font-medium max-w-2xl mx-auto px-2" suppressHydrationWarning={true}>
        You finished the work. You delivered the project. You sent the invoice. Now you're wondering...
      </p>
    </div>

    <div
      className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto text-left"
      suppressHydrationWarning={true}
    >
      {[
        "Did I already follow up?", 
        "Which clients haven't paid?", 
        "How much am I still owed?", 
        "What should I do next?"
      ].map((question, qIdx) => (
        <div
          key={qIdx}
          className="flex items-center gap-3.5 bg-white border border-slate-200/85 rounded-2xl p-4 shadow-3xs transition hover:border-amber-300 hover:shadow-xs group"
          suppressHydrationWarning={true}
        >
          <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0 group-hover:bg-amber-100/60 transition" suppressHydrationWarning={true}>
            <AlertTriangle className="w-4 h-4" suppressHydrationWarning={true} />
          </div>
          <span className="text-sm font-semibold text-slate-700 tracking-wide" suppressHydrationWarning={true}>{question}</span>
        </div>
      ))}
    </div>

    <motion.div 
      initial={{ opacity: 0, scale: 0.99 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="max-w-3xl mx-auto border border-slate-100 rounded-3xl p-6 sm:p-8 bg-slate-50/40 space-y-6"
      suppressHydrationWarning={true}
    >
      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest" suppressHydrationWarning={true}>
        Most Agencies and Studios Manage This With:
      </p>
         
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3" suppressHydrationWarning={true}>
        {["Excel", "WhatsApp", "Email", "Memory"].map((tool, i) => (
          <motion.span 
            key={tool}
            whileHover={{ scale: 1.02 }}
            className="px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-3xs text-xs font-bold text-slate-600 flex items-center gap-2 cursor-default"
            suppressHydrationWarning={true}
          >
            {i === 0 && <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" suppressHydrationWarning={true} />}
            {i === 1 && <MessageCircle className="w-3.5 h-3.5 text-slate-400" suppressHydrationWarning={true} />}
            {i === 2 && <Mail className="w-3.5 h-3.5 text-slate-400" suppressHydrationWarning={true} />}
            {i === 3 && <Brain className="w-3.5 h-3.5 text-slate-400" suppressHydrationWarning={true} />}
            {tool}
          </motion.span>
        ))}
      </div>
         
      <div className="space-y-3 pt-4 text-sm font-semibold text-slate-600 border-t border-slate-200/60 max-w-xl mx-auto" suppressHydrationWarning={true}>
        <p className="text-slate-700 font-medium" suppressHydrationWarning={true}>
          Small follow-up mistakes become big cash flow problems.
        </p>
        <p className="text-[#0F172A] font-medium leading-relaxed" suppressHydrationWarning={true}>
          DueBlink keeps every payment organized, every reminder on time, and every client accounted for.
        </p>
      </div>
    </motion.div>
      
  </div>
</motion.section>


    {/* --- SECTION 8: HOW IT WORKS --- */}
    <motion.section 
    id="how-it-works"
    initial={{ opacity: 0, y: 15 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="bg-slate-50/60 py-20 sm:py-24 border-b border-slate-100 px-4"
    suppressHydrationWarning={true}
    >
    <div className="max-w-6xl mx-auto text-center space-y-20 sm:space-y-24" suppressHydrationWarning={true}>
        
      <div className="space-y-12" suppressHydrationWarning={true}>
        <div className="space-y-2" suppressHydrationWarning={true}>
          <Zap className="w-10 h-10 text-[#20B8BE] mx-auto fill-[#20B8BE]" suppressHydrationWarning={true} />
          <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight" suppressHydrationWarning={true}>How It Works</h2>
          <p className="text-sm sm:text-base text-slate-400 font-medium" suppressHydrationWarning={true}>Three simple steps from invoice to paid.</p>
        </div>

        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={{
          visible: { transition: { staggerChildren: 0.05 } }
        }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-5xl mx-auto pt-2"
          suppressHydrationWarning={true}
        >
          {[
        { icon: <Users className="w-5 h-5 text-white" suppressHydrationWarning={true} />, step: "01", label: "Add the invoice", desc: "Client, amount and due date. Works with invoices you already send, made anywhere." },
        { icon: <Sparkles className="w-5 h-5 text-white" suppressHydrationWarning={true} />, step: "02", label: "Send the reminder", desc: "DueBlink writes it. Send by WhatsApp or email in one tap." },
        { icon: <Target className="w-5 h-5 text-white" suppressHydrationWarning={true} />, step: "03", label: "DueBlink follows up", desc: "Follow-ups go out on the due date, day 3 and day 7, firmer each time. Your client can reply in one tap: pay, or promise a date. Still no reply? DueBlink tells you the next step." }
          ].map((item, idx) => (
        <motion.div 
          key={idx}
          variants={{
            hidden: { opacity: 0, y: 10 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } }
          }}
          whileHover={{ y: -2 }}
          className="bg-white border border-slate-100 p-8 rounded-3xl shadow-3xs text-center flex flex-col items-center space-y-4 hover:border-blue-100 transition-all duration-150"
          suppressHydrationWarning={true}
        >
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-2 shadow-3xs" style={{ background: 'linear-gradient(135deg, #245B92, #20B8BE)' }} suppressHydrationWarning={true}>
            {item.icon}
          </div>
          <div className="text-[11px] font-black text-slate-400 tracking-widest uppercase" suppressHydrationWarning={true}>{item.step}</div>
          <h4 className="text-base sm:text-lg font-black text-[#0F172A] uppercase" suppressHydrationWarning={true}>{item.label}</h4>
          <p className="text-sm text-slate-500 font-medium leading-relaxed" suppressHydrationWarning={true}>{item.desc}</p>
        </motion.div>
          ))}
        </motion.div>

        <div className="pt-2 text-center px-4" suppressHydrationWarning={true}>
          <span className="text-xs font-bold text-slate-500 bg-slate-50 border border-slate-200/60 px-4 py-2 rounded-full uppercase tracking-wider shadow-3xs inline-block">
        ⚡ Takes less than 2 minutes to send your first reminder.
          </span>

        </div>
      </div>
  </div>
  </motion.section>

    {/* --- SECTION 4: WORKSPACE DASHBOARD VIEW WITH ANIMATION --- */}
    <motion.section 
    id="dashboard-preview"
    initial={{ opacity: 0 }}
    whileInView={{ opacity: 1 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.3 }}
    className="bg-slate-50/40 py-16 sm:py-20 border-b border-slate-100 px-4"
    suppressHydrationWarning={true}
    >
    <div className="max-w-6xl mx-auto text-center space-y-10" suppressHydrationWarning={true}>
      <div className="space-y-2" suppressHydrationWarning={true}>
        <BarChart3 className="w-8 h-8 text-[#245B92] mx-auto mb-1" suppressHydrationWarning={true} />
        <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight" suppressHydrationWarning={true}>Everything You Need to Recover Payments</h2>
        <p className="text-sm sm:text-base text-slate-500 font-medium max-w-xl mx-auto px-2" suppressHydrationWarning={true}>Track clients, generate reminders, monitor payments, and recover money faster—all from one dashboard.</p>
      </div>

      <div className="max-w-5xl mx-auto space-y-6" suppressHydrationWarning={true}>
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={{
          visible: { transition: { staggerChildren: 0.05 } }
          }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left"
          suppressHydrationWarning={true}
      >
          {[
        { label: "Total Outstanding", val: "₹40,000", note: "Across 2 invoices.", border: "#245B92", color: "#0F172A", icon: <Layers className="w-3.5 h-3.5 text-slate-400" suppressHydrationWarning={true} /> },
        { label: "Overdue", val: "₹25,000", note: "1 overdue invoice.", border: "#20B8BE", color: "#0F172A", icon: <AlertTriangle className="w-3.5 h-3.5 text-slate-400" suppressHydrationWarning={true} /> },
        { label: "Recovered This Month", val: "₹45,000", note: "1 invoice paid.", border: "#2BB6A8", color: "#2BB6A8", icon: <TrendingUp className="w-3.5 h-3.5 text-slate-400" suppressHydrationWarning={true} /> }
          ].map((stat, i) => (
        <motion.div 
          key={i}
          variants={{
            hidden: { opacity: 0, y: 10 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } }
          }}
          style={{ borderTop: `4px solid ${stat.border}` }} 
          className="bg-white border-x border-b border-slate-200/80 rounded-2xl p-6 shadow-3xs"
          suppressHydrationWarning={true}
      >
          <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-wider text-[10px] mb-1" suppressHydrationWarning={true}>
            {stat.icon} {stat.label}
          </div>
          <p className="text-3xl font-black tracking-tight" style={{ color: stat.color }} suppressHydrationWarning={true}>{stat.val}</p>
          <p className="text-xs font-medium text-slate-500 mt-1" suppressHydrationWarning={true}>{stat.note}</p>
        </motion.div>
          ))}
      </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.3, delay: 0.1, ease: "easeOut" }}
          className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-3xs text-left overflow-x-auto"
          suppressHydrationWarning={true}
      >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-4" suppressHydrationWarning={true}>
        <h3 className="text-sm font-bold text-slate-800 tracking-tight" suppressHydrationWarning={true}>Client List</h3>
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => user ? router.push('/dashboard') : handleScrollToGenerator()} 
          style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }} 
          className="text-xs font-bold text-white px-3.5 py-2 rounded-lg flex items-center justify-center gap-2 hover:opacity-95 transition cursor-pointer shadow-3xs"
          suppressHydrationWarning={true}
      >
          <Sparkles className="w-3.5 h-3.5" suppressHydrationWarning={true} /> 
          <span>{user ? 'Open Dashboard' : 'Try it free'}</span>
        </motion.button>
        </div>
             
        {/* Same client cards as the real dashboard */}
        <div className="space-y-3 min-w-[260px]" suppressHydrationWarning={true}>
        {[
          { name: "ABC Agency", status: "Pending", badge: "bg-amber-50 text-amber-600", auto: true, info: "₹15,000 · First reminder · Due in 5 days" },
          { name: "Growthify Solutions", status: "Overdue", badge: "bg-rose-50 text-rose-600", auto: true, info: "₹25,000 · Follow-up · Last reminder 3 days ago" },
          { name: "BrightLabs", status: "Paid", badge: "bg-emerald-50 text-emerald-600", auto: false, info: "₹45,000 · Paid this month" }
        ].map((client, cIdx) => (
          <div key={cIdx} className="p-4 sm:p-5 border border-slate-100 bg-slate-50/50 rounded-2xl space-y-1" suppressHydrationWarning={true}>
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap" suppressHydrationWarning={true}>
              <p className="font-bold text-sm sm:text-base text-slate-900" suppressHydrationWarning={true}>{client.name}</p>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${client.badge}`} suppressHydrationWarning={true}>{client.status}</span>
              {client.auto && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8F8F8] text-[#159A9F]" suppressHydrationWarning={true}>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#20B8BE]" /> Auto Reminder ON
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 font-medium" suppressHydrationWarning={true}>{client.info}</p>
          </div>
        ))}
        </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 text-center text-xs font-bold text-slate-500" suppressHydrationWarning={true}>
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-center gap-2" suppressHydrationWarning={true}><Check className="w-4 h-4 text-teal-500" suppressHydrationWarning={true} /> No spreadsheets.</div>
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-center gap-2" suppressHydrationWarning={true}><Check className="w-4 h-4 text-teal-500" suppressHydrationWarning={true} /> No confusion.</div>
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-center gap-2" suppressHydrationWarning={true}><Check className="w-4 h-4 text-teal-500" suppressHydrationWarning={true} /> No forgotten follow-ups.</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-left" suppressHydrationWarning={true}>
        {[
          { title: "Automatic reminders (Pro)", desc: "Sent on the due date, day 3 and day 7.", icon: <Clock className="w-4 h-4 text-[#245B92]" suppressHydrationWarning={true} /> },
          { title: "Blink writer (Pro)", desc: "Writes each follow-up for the right stage. Shorter, softer or in Hindi in one tap.", icon: <Bot className="w-4 h-4 text-[#245B92]" suppressHydrationWarning={true} /> },
          { title: "Paid in one click (Pro)", desc: "Mark a payment as paid straight from your email.", icon: <CheckCircle className="w-4 h-4 text-[#245B92]" suppressHydrationWarning={true} /> },
          { title: "Client answers in one tap", desc: "Pay, promise a date, or report a problem. Reminders pause on their own.", icon: <MessageCircle className="w-4 h-4 text-[#245B92]" suppressHydrationWarning={true} /> },
          { title: "Today list", desc: "Who to follow up today, and how firmly.", icon: <CalendarClock className="w-4 h-4 text-[#245B92]" suppressHydrationWarning={true} /> },
          { title: "When clients go quiet", desc: "A clear plan: call, split the payment, or send a final notice.", icon: <Hourglass className="w-4 h-4 text-[#245B92]" suppressHydrationWarning={true} /> }
        ].map((point, pIdx) => (
          <div key={pIdx} className="bg-white border border-slate-200/60 rounded-xl p-4 flex items-start gap-3" suppressHydrationWarning={true}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#245B92]/10" suppressHydrationWarning={true}>{point.icon}</div>
            <div className="space-y-0.5" suppressHydrationWarning={true}>
              <p className="text-sm font-bold text-[#0F172A]" suppressHydrationWarning={true}>{point.title}</p>
              <p className="text-xs text-slate-500 font-medium leading-relaxed" suppressHydrationWarning={true}>{point.desc}</p>
            </div>
          </div>
        ))}
            </div>
        </motion.div>
      </div>
  </div>
  </motion.section>

    {/* --- SECTION 7: REAL REMINDER EXAMPLES WITH PREMIUM ANIMATION --- */}
    <motion.section 
    id="reminder-examples"
    initial={{ opacity: 0, y: 15 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="bg-[#FAFBFD] py-16 sm:py-20 border-b border-slate-100 px-4"
    suppressHydrationWarning={true}
    >
    <div className="max-w-6xl mx-auto text-center space-y-10 sm:space-y-12" suppressHydrationWarning={true}>
      <div className="space-y-2.5" suppressHydrationWarning={true}>
        <div className="flex justify-center select-none" suppressHydrationWarning={true}><Clipboard className="w-10 h-10 text-slate-600" suppressHydrationWarning={true} /></div>
        <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight" suppressHydrationWarning={true}>Real Reminder Examples</h2>
        <p className="text-sm text-slate-500 font-medium px-2" suppressHydrationWarning={true}>Each follow-up gets a little firmer, in English, Hinglish, Hindi or Marathi.</p>
      </div>

      <motion.div 
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-50px" }}
        variants={{
          visible: { transition: { staggerChildren: 0.05 } }
        }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-5xl mx-auto"
       suppressHydrationWarning={true}
      >
      {/* CARD 1: GENTLE */}
      <motion.div 
        variants={{
          hidden: { opacity: 0, y: 10 },
          visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } }
        }}
        whileHover={{ y: -2 }}
        className="bg-white border border-slate-200/80 rounded-2xl shadow-3xs overflow-hidden flex flex-col justify-between"
        suppressHydrationWarning={true}
      >
        <div style={{ height: '4px', background: '#2BB6A8' }} suppressHydrationWarning={true} />
        <div className="p-6 space-y-4 flex-1 flex flex-col justify-between" suppressHydrationWarning={true}>
          <div suppressHydrationWarning={true}>
            <div className="flex items-center justify-between gap-2 mb-4" suppressHydrationWarning={true}>
              <span className="text-[10px] font-bold text-[#147D75] bg-[#E6F7F5] px-2.5 py-1 rounded-md uppercase tracking-wider" suppressHydrationWarning={true}>Friendly</span>
              <span className="text-[11px] font-semibold text-slate-500" suppressHydrationWarning={true}>Due today · Email</span>
            </div>
            <h4 className="text-base font-black text-slate-800 mb-3" suppressHydrationWarning={true}>Rahul Mehta</h4>
            <div className="rounded-xl bg-[#F8FAFC] p-4 font-sans text-[13px] sm:text-[13.5px] text-slate-600 space-y-3 leading-relaxed border border-slate-100/60" suppressHydrationWarning={true}>
              <p suppressHydrationWarning={true}>Hi Rahul,</p>
              <p suppressHydrationWarning={true}>Quick reminder that the ₹25,000 payment for the website design is due today.</p>
              <p suppressHydrationWarning={true}>Could you let me know when it will be paid? Thanks!</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* CARD 2: PROFESSIONAL */}
      <motion.div 
        variants={{
          hidden: { opacity: 0, y: 10 },
          visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } }
        }}
        whileHover={{ y: -2 }}
        className="bg-white border border-slate-200/80 rounded-2xl shadow-3xs overflow-hidden flex flex-col justify-between"
        suppressHydrationWarning={true}
      >
        <div style={{ height: '4px', background: '#245B92' }} suppressHydrationWarning={true} />
        <div className="p-6 space-y-4 flex-1 flex flex-col justify-between" suppressHydrationWarning={true}>
          <div suppressHydrationWarning={true}>
            <div className="flex items-center justify-between gap-2 mb-4" suppressHydrationWarning={true}>
              <span className="text-[10px] font-bold text-[#1E4A75] bg-[#EEF4FA] px-2.5 py-1 rounded-md uppercase tracking-wider" suppressHydrationWarning={true}>Follow-up</span>
              <span className="text-[11px] font-semibold text-slate-500" suppressHydrationWarning={true}>3 days overdue · WhatsApp</span>
            </div>
            <h4 className="text-base font-black text-slate-800 mb-3" suppressHydrationWarning={true}>Priya Sharma <span className="text-xs font-bold text-slate-500">(Hinglish)</span></h4>
            <div className="rounded-xl bg-[#F8FAFC] p-4 font-sans text-[13px] sm:text-[13.5px] text-slate-600 space-y-3 leading-relaxed border border-slate-100/60" suppressHydrationWarning={true}>
              <p suppressHydrationWarning={true}>Hi Priya,</p>
              <p suppressHydrationWarning={true}>Social media ka ₹18,500 payment 3 din se pending hai.</p>
              <p suppressHydrationWarning={true}>Payment kab tak ho payega? Ek date bata dijiye, thanks!</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* CARD 3: FIRM */}
      <motion.div 
        variants={{
          hidden: { opacity: 0, y: 10 },
          visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } }
        }}
        whileHover={{ y: -2 }}
        className="bg-white border border-slate-200/80 rounded-2xl shadow-3xs overflow-hidden flex flex-col justify-between"
        suppressHydrationWarning={true}
      >
        <div style={{ height: '4px', background: '#FF6A5A' }} suppressHydrationWarning={true} />
        <div className="p-6 space-y-4 flex-1 flex flex-col justify-between" suppressHydrationWarning={true}>
          <div suppressHydrationWarning={true}>
            <div className="flex items-center justify-between gap-2 mb-4" suppressHydrationWarning={true}>
              <span className="text-[10px] font-bold text-[#C24133] bg-[#FFF0EF] px-2.5 py-1 rounded-md uppercase tracking-wider" suppressHydrationWarning={true}>Final</span>
              <span className="text-[11px] font-semibold text-slate-500" suppressHydrationWarning={true}>7 days overdue · Email</span>
            </div>
            <h4 className="text-base font-black text-slate-800 mb-3" suppressHydrationWarning={true}>Amit Verma</h4>
            <div className="rounded-xl bg-[#F8FAFC] p-4 font-sans text-[13px] sm:text-[13.5px] text-slate-600 space-y-3 leading-relaxed border border-slate-100/60" suppressHydrationWarning={true}>
              <p suppressHydrationWarning={true}>Hi Amit,</p>
              <p suppressHydrationWarning={true}>The ₹40,000 payment for the logo and branding is now 7 days overdue, after two reminders.</p>
              <p className="font-bold text-[#99261A] bg-[#FFE4E2] p-2 rounded-lg text-[13px]" suppressHydrationWarning={true}>Please pay within 3 days, by Friday.</p>
              <p suppressHydrationWarning={true}>{"If I don't hear back by then, I'll move to formal recovery, which may include a legal notice."}</p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  </div>
  </motion.section>


    {/* --- SECTION 5: SPLIT APP GENERATOR CONSOLE WITH ANIMATION --- */}
    <motion.section 
    id="reminder-generator"
    ref={generatorSectionRef}
    initial={{ opacity: 0, y: 15 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="bg-white pt-10 sm:pt-12 pb-16 sm:pb-20 scroll-mt-24 px-4"
    suppressHydrationWarning={true}
    >
    <div className="max-w-7xl mx-auto text-center space-y-10" suppressHydrationWarning={true}>
      <div className="space-y-2" suppressHydrationWarning={true}>
        <Sparkles className="w-8 h-8 text-[#20B8BE] mx-auto mb-1" suppressHydrationWarning={true} />
        <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight" suppressHydrationWarning={true}>
          {isPro ? 'Generate AI Reminders — Pro Unlimited' : user ? 'Generate AI Reminders — 15 Free Every Month' : 'Try It: Write One Reminder Free'}
        </h2>
        <p className="text-sm text-slate-500 font-medium max-w-xl mx-auto px-2" suppressHydrationWarning={true}>Create professional Email & WhatsApp payment reminders in seconds.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start max-w-6xl mx-auto text-left" suppressHydrationWarning={true}>
         
      {/* Left Form */}
      <motion.div 
        initial={{ opacity: 0, x: -10 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xl p-6 space-y-6 flex flex-col justify-between"
        suppressHydrationWarning={true}
    >
        <div suppressHydrationWarning={true}>
          {limitReached ? (
          <div className="bg-gradient-to-b from-slate-900 to-[#1E293B] text-white border border-slate-800 rounded-2xl p-6 sm:p-8 text-center space-y-6 my-auto shadow-2xl relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-32 h-32 bg-[#20B8BE]/10 rounded-full blur-2xl pointer-events-none" />
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#245B92] to-[#20B8BE] flex items-center justify-center mx-auto shadow-md">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#20B8BE] bg-[#20B8BE]/10 px-3 py-1 rounded-full">
               {user ? 'Monthly Limit Reached' : 'Free Trial Limit Reached'}
            </span>
            <h4 className="text-lg font-black tracking-tight text-white pt-2">
               {user ? 'You have used all 15 free reminders this month.' : "You've used all 5 free AI reminders."}
            </h4>
            <p className="text-xs text-slate-300 font-medium leading-relaxed">
               {user ? 'Your reminders automatically refill every month. Want unlimited reminders and automatic follow-ups right now?' : "Create a free account to unlock 15 monthly free reminders or upgrade to Pro for unlimited AI generation."}
            </p>
          </div>
          <div className="space-y-3 pt-2">
            <button 
              onClick={() => router.push('/pricing')}
              className="w-full py-3.5 bg-gradient-to-r from-[#245B92] to-[#20B8BE] text-white font-bold rounded-xl text-xs hover:opacity-95 transition cursor-pointer shadow-md flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <Zap className="w-4 h-4" /> Upgrade to Pro
            </button>
            {!user && (
              <button 
                onClick={() => goToSignUp('generator_limit')}
                className="w-full py-3 bg-slate-800 text-slate-200 font-bold rounded-xl text-xs hover:bg-slate-700 transition cursor-pointer border border-slate-700"
              >
                Create Free Account
              </button>
            )}
          </div>
          </div>
               ) : (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4 mb-4" suppressHydrationWarning={true}>
              <div suppressHydrationWarning={true}>
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-1.5" suppressHydrationWarning={true}><Sparkles className="w-4 h-4 text-[#2BB6A8]" suppressHydrationWarning={true} /> Generate Your Reminder</h3>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5" suppressHydrationWarning={true}>
                  {isPro ? 'Pro Plan — Unlimited Generations' : user ? `${reminderCount}/15 Used (Monthly Refill)` : `${reminderCount}/5 Free Reminders Used`}
                </p>
              </div>
              <span className="self-start sm:self-center text-[10px] font-bold text-teal-700 bg-teal-50 border border-teal-100 px-2.5 py-1 rounded-full" suppressHydrationWarning={true}>{getStageLabel()}</span>
            </div>

            {/* No client in mind? One tap fills a sample and generates.
                Shown once: hidden after it's used or after any reminder is generated. */}
            {!exampleUsed && reminderCount === 0 && (
            <button
              type="button"
              onClick={tryExample}
              disabled={isGenerating}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-[#20B8BE]/40 bg-teal-50 text-xs font-bold text-teal-700 hover:bg-teal-100 transition cursor-pointer disabled:opacity-60"
              suppressHydrationWarning={true}
            >
              <Sparkles className="w-3.5 h-3.5" suppressHydrationWarning={true} />
              No client in mind? Try an example
            </button>
            )}

            <form ref={generatorFormRef} onSubmit={handleGenerate} className="space-y-4" suppressHydrationWarning={true}>
              <div suppressHydrationWarning={true}>
                <motion.label
                  animate={{ color: focusedField === 'clientName' ? '#20B8BE' : '#334155', y: focusedField === 'clientName' ? -1 : 0 }}
                  transition={{ duration: 0.15 }}
                  className="block text-xs font-bold mb-1.5"
                >
                  Client Name *
                </motion.label>
                <div className="relative" suppressHydrationWarning={true}>
                  <motion.input
                    type="text"
                    required
                    placeholder="e.g. ABC Agency"
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    onFocus={() => setFocusedField('clientName')}
                    onBlur={() => setFocusedField((f) => (f === 'clientName' ? null : f))}
                    whileFocus={{ scale: 1.012 }}
                    animate={{ x: shakeFields.includes('clientName') ? [0, -6, 6, -4, 4, 0] : 0 }}
                    transition={{ duration: 0.4 }}
                    className={`w-full text-sm px-3.5 py-2.5 pr-9 bg-white border rounded-lg outline-none transition-colors duration-150 focus:border-[#20B8BE] focus:ring-2 focus:ring-[#20B8BE]/20 ${shakeFields.includes('clientName') ? 'border-red-300 ring-2 ring-red-100' : 'border-slate-200'}`}
                    suppressHydrationWarning={true}
                  />
                  <AnimatePresence>
                    {clientName && focusedField !== 'clientName' && !shakeFields.includes('clientName') && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.5 }}
                        transition={{ duration: 0.2 }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none"
                      >
                        <CheckCircle className="w-4 h-4" suppressHydrationWarning={true} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3" suppressHydrationWarning={true}>
                <div suppressHydrationWarning={true}>
              <motion.label
                animate={{ color: focusedField === 'currency' ? '#20B8BE' : '#334155', y: focusedField === 'currency' ? -1 : 0 }}
                transition={{ duration: 0.15 }}
                className="block text-xs font-bold mb-1.5"
              >
                Currency
              </motion.label>
              <motion.select
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                onFocus={() => setFocusedField('currency')}
                onBlur={() => setFocusedField((f) => (f === 'currency' ? null : f))}
                whileFocus={{ scale: 1.012 }}
                transition={{ duration: 0.15 }}
                className="w-full text-sm px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg outline-none transition-colors duration-150 focus:border-[#20B8BE] focus:ring-2 focus:ring-[#20B8BE]/20 appearance-none"
                suppressHydrationWarning={true}
              >
                <option value="₹ INR" suppressHydrationWarning={true}>₹ INR</option><option value="$ USD" suppressHydrationWarning={true}>$ USD</option><option value="€ EUR" suppressHydrationWarning={true}>€ EUR</option>
              </motion.select>
                </div>
                <div suppressHydrationWarning={true}>
              <motion.label
                animate={{ color: focusedField === 'amount' ? '#20B8BE' : '#334155', y: focusedField === 'amount' ? -1 : 0 }}
                transition={{ duration: 0.15 }}
                className="block text-xs font-bold mb-1.5"
              >
                Amount Due *
              </motion.label>
              <div className="relative" suppressHydrationWarning={true}>
                <motion.input
                  type="text"
                  inputMode="decimal"
                  required
                  placeholder="25,000"
                  value={formatWithCommas(amount)}
                  onChange={e => setAmount(stripToDigits(e.target.value))}
                  onFocus={() => setFocusedField('amount')}
                  onBlur={() => setFocusedField((f) => (f === 'amount' ? null : f))}
                  whileFocus={{ scale: 1.012 }}
                  animate={{ x: shakeFields.includes('amount') ? [0, -6, 6, -4, 4, 0] : 0 }}
                  transition={{ duration: 0.4 }}
                  className={`w-full text-sm px-3.5 py-2.5 pr-9 bg-white border rounded-lg outline-none transition-colors duration-150 focus:border-[#20B8BE] focus:ring-2 focus:ring-[#20B8BE]/20 placeholder:text-slate-300 ${shakeFields.includes('amount') ? 'border-red-300 ring-2 ring-red-100' : 'border-slate-200'}`}
                  suppressHydrationWarning={true}
                />
                <AnimatePresence>
                  {amount && focusedField !== 'amount' && !shakeFields.includes('amount') && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.5 }}
                      transition={{ duration: 0.2 }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none"
                    >
                      <CheckCircle className="w-4 h-4" suppressHydrationWarning={true} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3" suppressHydrationWarning={true}>
                <div suppressHydrationWarning={true}>
              <motion.label
                animate={{ color: focusedField === 'daysOverdue' ? '#20B8BE' : '#334155', y: focusedField === 'daysOverdue' ? -1 : 0 }}
                transition={{ duration: 0.15 }}
                className="block text-xs font-bold mb-1.5"
              >
                Days Overdue
              </motion.label>
              <motion.input
                type="number"
                value={daysOverdue}
                onChange={e => setDaysOverdue(e.target.value)}
                onFocus={() => setFocusedField('daysOverdue')}
                onBlur={() => setFocusedField((f) => (f === 'daysOverdue' ? null : f))}
                whileFocus={{ scale: 1.012 }}
                transition={{ duration: 0.15 }}
                className="w-full text-sm px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg outline-none transition-colors duration-150 focus:border-[#20B8BE] focus:ring-2 focus:ring-[#20B8BE]/20"
                suppressHydrationWarning={true}
              />
              </div>
                <div suppressHydrationWarning={true}>
              <motion.label
                animate={{ color: focusedField === 'workDescription' ? '#20B8BE' : '#334155', y: focusedField === 'workDescription' ? -1 : 0 }}
                transition={{ duration: 0.15 }}
                className="block text-xs font-bold mb-1.5"
              >
                Payment for
              </motion.label>
              <motion.input
                type="text"
                placeholder="e.g. Website design"
                maxLength={120}
                value={workDescription}
                onChange={e => setWorkDescription(e.target.value)}
                onFocus={() => setFocusedField('workDescription')}
                onBlur={() => setFocusedField((f) => (f === 'workDescription' ? null : f))}
                whileFocus={{ scale: 1.012 }}
                transition={{ duration: 0.15 }}
                className="w-full text-sm px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg outline-none transition-colors duration-150 focus:border-[#20B8BE] focus:ring-2 focus:ring-[#20B8BE]/20 placeholder:text-slate-300"
                suppressHydrationWarning={true}
              />
              </div>
              </div>
              <div suppressHydrationWarning={true}>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" suppressHydrationWarning={true}>Tone</label>
                <div className="relative grid grid-cols-3 border border-slate-200 rounded-lg overflow-hidden text-center text-xs font-bold h-10" suppressHydrationWarning={true}>
              {['gentle', 'professional', 'firm'].map((t) => (
                <button key={t} type="button" onClick={() => handleToneChange(t)} className={`relative z-10 capitalize h-full cursor-pointer transition-colors duration-150 ${tone === t ? 'text-white' : 'text-slate-500'}`} suppressHydrationWarning={true}>
                  {tone === t && (
                    <motion.div
                      layoutId="landing-tone-pill"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      className="absolute inset-0 -z-10 bg-[#0F172A]"
                    />
                  )}
                  {t}
                </button>
              ))}
                </div>
              </div>
              <div suppressHydrationWarning={true}>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" suppressHydrationWarning={true}>Language</label>
                <div className="relative grid grid-cols-4 border border-slate-200 rounded-lg overflow-hidden text-center text-xs font-bold h-10" suppressHydrationWarning={true}>
              {REMINDER_LANGUAGES.map((l) => (
                <button key={l.id} type="button" onClick={() => setLanguage(l.id)} aria-pressed={language === l.id} className={`relative z-10 h-full cursor-pointer transition-colors duration-150 ${language === l.id ? 'text-white' : 'text-slate-500'}`} suppressHydrationWarning={true}>
                  {language === l.id && (
                    <motion.div
                      layoutId="landing-language-pill"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      className="absolute inset-0 -z-10 bg-[#0F172A]"
                    />
                  )}
                  {/* Short label so all four fit on a phone: "हिंदी (Hindi)" -> "हिंदी" */}
                  {l.label.split(' (')[0]}
                </button>
              ))}
                </div>
              </div>
              <motion.button 
                whileHover={!isGenerating ? { scale: 1.02 } : {}}
                whileTap={!isGenerating ? { scale: 0.98 } : {}}
                type="submit" 
                disabled={isGenerating || limitReached} 
                style={{ background: 'linear-gradient(to right, #7D9BBB, #5FA8A6)' }} 
                className="relative overflow-hidden w-full text-white font-bold text-xs uppercase tracking-wider py-3 sm:py-3.5 rounded-lg transition-opacity flex items-center justify-center gap-2 cursor-pointer mt-4"
              >
                {isGenerating && (
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <motion.span
                    animate={isGenerating ? { rotate: 360 } : { rotate: 0 }}
                    transition={isGenerating ? { repeat: Infinity, duration: 1, ease: 'linear' } : { duration: 0.2 }}
                    className="flex"
                  >
                    {isGenerating ? <RefreshCw className="w-4 h-4" suppressHydrationWarning={true} /> : <Sparkles className="w-4 h-4" suppressHydrationWarning={true} />}
                  </motion.span>
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={isGenerating ? `loading-${loadingPhaseIndex}` : 'idle'}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                    >
                      {isGenerating ? loadingPhrases[loadingPhaseIndex] : 'Generate Reminder'}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </motion.button>
            </form>
          </div>
               )}
      </div>
      </motion.div>

      {/* Right Result Window */}
      <motion.div 
        initial={{ opacity: 0, x: 10 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xl flex flex-col justify-between"
        suppressHydrationWarning={true}
    >
        <div className="space-y-4 h-full flex flex-col justify-start" suppressHydrationWarning={true}>
          <div suppressHydrationWarning={true}>
            <h3 className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-2" suppressHydrationWarning={true}><Brain className="w-4 h-4 text-[#1C2E8F]" suppressHydrationWarning={true} /> AI Generated Reminders</h3>
            <p className="text-xs text-slate-400 font-semibold mt-1" suppressHydrationWarning={true}>Email • WhatsApp</p>
          </div>
              
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 sm:p-6 flex-1 flex flex-col items-center justify-center text-center w-full min-h-[400px]" suppressHydrationWarning={true}>
            {isGenerating ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }} 
                animate={{ opacity: 1, scale: 1 }} 
                exit={{ opacity: 0, scale: 0.95 }} 
                className="py-12 flex flex-col items-center justify-center space-y-5 w-full"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`icon-${loadingPhaseIndex % resultLoadingPhases.length}`}
                    initial={{ opacity: 0, scale: 0.7, rotate: -8 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.7, rotate: 8 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    className="w-14 h-14 bg-gradient-to-br from-[#1C2E8F]/10 to-[#20B8BE]/10 text-[#1C2E8F] rounded-2xl flex items-center justify-center shadow-inner mx-auto"
                  >
                    {(() => {
                      const CurrentIcon = resultLoadingPhases[loadingPhaseIndex % resultLoadingPhases.length].icon;
                      return <CurrentIcon className="w-7 h-7" />;
                    })()}
                  </motion.div>
                </AnimatePresence>

                <div className="space-y-1 min-h-[34px]">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={`label-${loadingPhaseIndex % resultLoadingPhases.length}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.25 }}
                      className="text-xs font-black text-slate-900 uppercase tracking-widest"
                    >
                      {resultLoadingPhases[loadingPhaseIndex % resultLoadingPhases.length].label}
                    </motion.p>
                  </AnimatePresence>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={`sub-${loadingPhaseIndex % resultLoadingPhases.length}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25, delay: 0.05 }}
                      className="text-[11px] text-slate-500 font-medium"
                    >
                      {resultLoadingPhases[loadingPhaseIndex % resultLoadingPhases.length].sub}
                    </motion.p>
                  </AnimatePresence>
                </div>

                <div className="flex items-center gap-1.5">
                  {resultLoadingPhases.map((_, i) => (
                    <motion.div
                      key={i}
                      className="h-1.5 rounded-full bg-[#1C2E8F]"
                      animate={{
                        width: i === loadingPhaseIndex % resultLoadingPhases.length ? 18 : 6,
                        opacity: i === loadingPhaseIndex % resultLoadingPhases.length ? 1 : 0.25,
                      }}
                      transition={{ duration: 0.3 }}
                    />
                  ))}
                </div>
              </motion.div>
            ) : showSuccessAnimation ? (
              <motion.div
                key="success"
                initial={{
                  opacity: 0,
                  scale: 0.94,
                  y: 8
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0
                }}
                exit={{
                  opacity: 0,
                  scale: 1.02,
                  y: -6
                }}
                transition={{
                  duration: 0.45,
                  ease: [0.22, 1, 0.36, 1]
                }}
                className="relative mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-slate-50 to-blue-50/70 p-8 sm:p-10 text-center shadow-sm w-full"
              >
                {/* Animated light sweep */}
                <motion.div
                  initial={{
                    x: "-120%",
                    opacity: 0
                  }}
                  animate={{
                    x: "120%",
                    opacity: [0, 0.55, 0]
                  }}
                  transition={{
                    duration: 1,
                    ease: "easeInOut"
                  }}
                  className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent skew-x-[-18deg] pointer-events-none"
                />

                {/* Sparkle burst */}
                {[
                  { x: -58, y: -32, r: 18, d: 0.05 },
                  { x: 58, y: -30, r: -18, d: 0.12 },
                  { x: -70, y: 22, r: -12, d: 0.18 },
                  { x: 70, y: 24, r: 14, d: 0.22 },
                  { x: 0, y: -58, r: 0, d: 0.08 }
                ].map((spark, index) => (
                  <motion.div
                    key={index}
                    initial={{
                      opacity: 0,
                      scale: 0,
                      x: 0,
                      y: 0,
                      rotate: 0
                    }}
                    animate={{
                      opacity: [0, 1, 0],
                      scale: [0, 1, 0.7],
                      x: spark.x,
                      y: spark.y,
                      rotate: spark.r
                    }}
                    transition={{
                      duration: 0.85,
                      delay: spark.d,
                      ease: "easeOut"
                    }}
                    className="absolute left-1/2 top-[46%] text-[#2BB6A8] pointer-events-none"
                  >
                    <Sparkles size={index === 4 ? 18 : 13} />
                  </motion.div>
                ))}

                {/* Success icon */}
                <motion.div
                  initial={{
                    scale: 0,
                    rotate: -25
                  }}
                  animate={{
                    scale: [0, 1.12, 1],
                    rotate: [-25, 8, 0]
                  }}
                  transition={{
                    duration: 0.6,
                    ease: [0.34, 1.56, 0.64, 1]
                  }}
                  className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1C2E8F] to-[#2BB6A8] text-white shadow-lg"
                >
                  <CheckCircle2 className="h-8 w-8" />
                </motion.div>

                <motion.div
                  initial={{
                    opacity: 0,
                    y: 8
                  }}
                  animate={{
                    opacity: 1,
                    y: 0
                  }}
                  transition={{
                    delay: 0.22,
                    duration: 0.35
                  }}
                  className="relative"
                >
                  <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#1C2E8F]">
                    Blink AI
                  </p>

                  <h3 className="mt-1 text-lg sm:text-xl font-black text-slate-900">
                    Recovery Reminder Ready
                  </h3>

                  <p className="mt-1.5 text-xs sm:text-sm font-medium text-slate-500">
                    Fresh email and WhatsApp reminders generated.
                  </p>
                </motion.div>
              </motion.div>
            ) : result ? (
              <motion.div 
          key={result.email_subject}
          initial={{ opacity: 0, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full space-y-4 text-left"
          suppressHydrationWarning={true}
        >
          <div className="flex flex-wrap gap-2 border-b pb-2 mb-4 items-center justify-between" suppressHydrationWarning={true}>
            <div className="flex flex-wrap gap-1 sm:gap-2">
              {[
                { id: 'email', label: 'Email' },
                { id: 'whatsapp', label: 'WhatsApp' }
              ].map((tab) => (
                <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wider transition cursor-pointer shadow-3xs ${activeTab === tab.id ? 'bg-[#1C2E8F] text-white ring-2 ring-[#1C2E8F]/20 scale-102' : 'bg-slate-200 text-slate-600 hover:bg-slate-350'}`}
                suppressHydrationWarning={true}
                >
                {tab.label}
                </button>
              ))}
            </div>
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="text-[10px] font-bold text-[#245B92] hover:underline cursor-pointer flex items-center gap-1 disabled:opacity-50 mt-1 sm:mt-0"
            >
              <RefreshCw className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`} /> 
              {isGenerating ? 'Rewriting...' : 'Regenerate'}
            </button>
          </div>
                 
          <div className="bg-white p-4 rounded-lg border border-slate-100 text-xs text-slate-700 h-64 overflow-y-auto whitespace-pre-line font-mono leading-relaxed" suppressHydrationWarning={true}>
              {activeTab === 'email' && `Subject: ${result.email_subject}\n\n${result.email_body}`}
              {activeTab === 'whatsapp' && result.whatsapp_message}
              {activeTab === 'sms' && result.sms_text}
          </div>

          <div className="flex gap-2" suppressHydrationWarning={true}>
          <button 
            onClick={() => handleCopy(activeTab === 'email' ? `${result.email_subject}\n\n${result.email_body}` : activeTab === 'whatsapp' ? result.whatsapp_message : result.sms_text)}
            className="flex-1 py-2.5 bg-[#2BB6A8] text-white font-bold rounded-lg text-xs hover:opacity-90 transition cursor-pointer flex items-center justify-center gap-2"
            suppressHydrationWarning={true}
        >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" /> Copied to Clipboard
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copy
              </>
          )}
          </button>

          {(
            <button
              onClick={() => handleSend(activeTab)}
              className="flex-1 py-2.5 bg-[#245B92] text-white font-bold rounded-lg text-xs hover:opacity-90 transition cursor-pointer flex items-center justify-center gap-2"
              suppressHydrationWarning={true}
            >
              {activeTab === 'email' && (<><Mail className="w-3.5 h-3.5" /> Send email</>)}
              {activeTab === 'whatsapp' && (<><MessageCircle className="w-3.5 h-3.5" /> Send on WhatsApp</>)}
              {activeTab === 'sms' && (<><Send className="w-3.5 h-3.5" /> Send SMS</>)}
            </button>
          )}
          </div>
              </motion.div>
            ) : generationError ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="my-auto py-12 flex flex-col items-center text-center"
                suppressHydrationWarning={true}
              >
                <div className="w-11 h-11 rounded-full bg-red-50 border border-red-100 flex items-center justify-center text-red-500 mb-3" suppressHydrationWarning={true}>
                  <AlertTriangle className="w-5 h-5" suppressHydrationWarning={true} />
                </div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide" suppressHydrationWarning={true}>Couldn't generate that reminder</h4>
                <p className="text-xs font-medium text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed" suppressHydrationWarning={true}>{generationError}</p>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={(e) => handleGenerate(e as unknown as React.FormEvent)}
                  className="mt-4 text-xs font-bold text-white px-4 py-2 rounded-lg bg-[#1C2E8F] hover:bg-[#1C2E8F]/90 transition-colors cursor-pointer"
                >
                  Try Again
                </motion.button>
              </motion.div>
            ) : (
              <div className="my-auto py-12" suppressHydrationWarning={true}>
       <div style={{ background: 'linear-gradient(to bottom right, #245B92, #20B8BE)' }} className="w-11 h-11 rounded-full flex items-center justify-center text-white mb-3 shadow-xs mx-auto" suppressHydrationWarning={true}><Sparkles className="w-4 h-4 text-white/90" suppressHydrationWarning={true} /></div>
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide" suppressHydrationWarning={true}>Your AI-generated reminder will appear here.</h4>
          <p className="text-xs font-medium text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed" suppressHydrationWarning={true}>Generate a reminder to see both Email and WhatsApp versions instantly.</p>
          </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  </div>
  </motion.section>

    {/* --- WHO IT'S FOR (AFTER THE EXAMPLES) --- */}
    <motion.section 
    id="built-for"
    initial={{ opacity: 0, y: 15 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="bg-slate-50/50 py-16 sm:py-20 border-b border-slate-100 px-4"
    suppressHydrationWarning={true}
    >
    <div className="max-w-6xl mx-auto text-center space-y-10" suppressHydrationWarning={true}>
      <div className="space-y-2" suppressHydrationWarning={true}>
        <div className="flex justify-center select-none" suppressHydrationWarning={true}>
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#245B92]" suppressHydrationWarning={true}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" suppressHydrationWarning={true} />
          <circle cx="9" cy="7" r="4" suppressHydrationWarning={true} />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" suppressHydrationWarning={true} />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" suppressHydrationWarning={true} />
        </svg>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight" suppressHydrationWarning={true}>Built For</h2>
        <p className="text-sm sm:text-base text-slate-500 font-medium" suppressHydrationWarning={true}>For teams that do project or monthly work for business clients.</p>
      </div>

      <motion.div 
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-50px" }}
        variants={{
        visible: { transition: { staggerChildren: 0.03 } }
        }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 max-w-5xl mx-auto pt-2 text-left"
        suppressHydrationWarning={true}
      >
        {[
        { label: "Agencies & studios", desc: "Many clients, monthly bills, and no one to chase them.", icon: <Building2 className="w-5 h-5 text-[#245B92]" suppressHydrationWarning={true} /> },
        { label: "Marketing & social media", desc: "Monthly retainers that keep slipping by a few weeks.", icon: <Megaphone className="w-5 h-5 text-[#245B92]" suppressHydrationWarning={true} /> },
        { label: "Web & app developers", desc: "Project payments split into milestones.", icon: <Laptop className="w-5 h-5 text-[#245B92]" suppressHydrationWarning={true} /> },
        { label: "Consultants", desc: "Monthly retainers and project fees from business clients.", icon: <Users className="w-5 h-5 text-[#245B92]" suppressHydrationWarning={true} /> },
        { label: "Video editors & photographers", desc: "Final files delivered, payment still pending.", icon: <Camera className="w-5 h-5 text-[#245B92]" suppressHydrationWarning={true} /> },
        { label: "Interior designers & architects", desc: "Big milestone payments that keep getting pushed.", icon: <Ruler className="w-5 h-5 text-[#245B92]" suppressHydrationWarning={true} /> }
        ].map((persona, pIdx) => (
        <motion.div 
          key={pIdx}
          variants={{
            hidden: { opacity: 0, scale: 0.95 },
            visible: { opacity: 1, scale: 1, transition: { duration: 0.2 } }
          }}
          whileHover={{ y: -2 }}
          className="p-5 bg-white border border-slate-200 rounded-2xl shadow-3xs flex items-start gap-4 transition-colors hover:border-[#245B92]/30 cursor-default"
          suppressHydrationWarning={true}
        >
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#245B92]/10" suppressHydrationWarning={true}>
            {persona.icon}
          </div>
          <div className="space-y-1" suppressHydrationWarning={true}>
            <p className="text-sm sm:text-base font-bold text-[#0F172A]" suppressHydrationWarning={true}>{persona.label}</p>
            <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed" suppressHydrationWarning={true}>{persona.desc}</p>
          </div>
        </motion.div>
        ))}
      </motion.div>
  </div>
    </motion.section>

    {/* --- COMPARISON: DUEBLINK VS INVOICING TOOLS VS CHATGPT ---
         Computers: DueBlink is a raised column in the middle of the table.
         Phones: one card per feature (no sideways scrolling). */}
    <section id="comparison" className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50/70 to-white py-16 sm:py-24 border-b border-slate-100 px-4" suppressHydrationWarning={true}>
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[42rem] max-w-full rounded-full bg-gradient-to-r from-[#245B92]/10 to-[#20B8BE]/10 blur-3xl" aria-hidden="true" />
      <div className="relative max-w-5xl mx-auto space-y-10 sm:space-y-12" suppressHydrationWarning={true}>
        <div className="space-y-2 text-center" suppressHydrationWarning={true}>
          <Layers className="w-8 h-8 text-[#245B92] mx-auto mb-1" suppressHydrationWarning={true} />
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2BB6A8]" suppressHydrationWarning={true}>DueBlink vs invoicing tools vs ChatGPT</p>
          <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight" suppressHydrationWarning={true}>
            More Than an Invoice Tool.{' '}
            <span className="bg-gradient-to-r from-[#1C2E8F] to-[#2BB6A8] bg-clip-text text-transparent" suppressHydrationWarning={true}>
              Smarter Than ChatGPT.
            </span>
          </h2>
          <p className="text-sm sm:text-base text-slate-500 font-medium max-w-2xl mx-auto px-2" suppressHydrationWarning={true}>
            Writing a reminder is the easy part. DueBlink keeps following up, lets the client answer in one tap, and knows when to wait.
          </p>
        </div>

        {/* PHONES: one card per feature */}
        <div className="sm:hidden space-y-3" suppressHydrationWarning={true}>
          {COMPARISON_ROWS.map((row, rIdx) => {
            const Icon = row.icon;
            return (
              <motion.div
                key={rIdx}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.3, delay: rIdx * 0.04 }}
                className={`bg-white rounded-2xl p-4 space-y-3 ${row.only ? 'border-2 border-[#20B8BE]/40 shadow-md' : 'border border-slate-200 shadow-3xs'}`}
                suppressHydrationWarning={true}
              >
                <div className="flex items-start gap-3" suppressHydrationWarning={true}>
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#245B92]/10 to-[#20B8BE]/15 flex items-center justify-center shrink-0" suppressHydrationWarning={true}>
                    <Icon className="w-4 h-4 text-[#245B92]" />
                  </div>
                  <div className="min-w-0" suppressHydrationWarning={true}>
                    <p className="text-sm font-black text-[#0F172A] leading-snug" suppressHydrationWarning={true}>{row.label}</p>
                    {row.sub && <p className="text-[11px] text-slate-500 font-medium mt-0.5" suppressHydrationWarning={true}>{row.sub}</p>}
                    {row.only && (
                      <span className="inline-block mt-1.5 text-[9px] font-black uppercase tracking-wider text-white px-2 py-0.5 rounded-full" style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }} suppressHydrationWarning={true}>Only DueBlink</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-teal-50/60 border border-teal-100 px-3 py-2" suppressHydrationWarning={true}>
                  <CompareMark s="yes" />
                  <p className="text-xs" suppressHydrationWarning={true}><span className="font-black text-[#245B92]">DueBlink:</span> <span className="font-bold text-[#147D75]">{row.us}</span></p>
                </div>
                <div className="grid grid-cols-2 gap-2" suppressHydrationWarning={true}>
                  <div className="flex items-start gap-1.5 rounded-xl bg-slate-50 px-2.5 py-2" suppressHydrationWarning={true}>
                    <CompareMark s={row.tools.s} small />
                    <p className="text-[11px] text-slate-500 font-medium leading-snug" suppressHydrationWarning={true}><span className="block font-bold text-slate-600">Invoicing tools</span>{row.tools.t}</p>
                  </div>
                  <div className="flex items-start gap-1.5 rounded-xl bg-slate-50 px-2.5 py-2" suppressHydrationWarning={true}>
                    <CompareMark s={row.gpt.s} small />
                    <p className="text-[11px] text-slate-500 font-medium leading-snug" suppressHydrationWarning={true}><span className="block font-bold text-slate-600">ChatGPT</span>{row.gpt.t}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* COMPUTERS: table with DueBlink as a raised middle column */}
        <div className="hidden sm:block relative" suppressHydrationWarning={true}>
          {/* The raised DueBlink column, drawn behind its cells */}
          <div
            className="pointer-events-none absolute -top-3 -bottom-3 rounded-3xl bg-white shadow-[0_20px_50px_-12px_rgba(36,91,146,0.28)] p-[2px]"
            style={{ left: '36%', width: '24%', background: 'linear-gradient(to bottom, #245B92, #20B8BE)' }}
            aria-hidden="true"
          >
            <div className="h-full w-full rounded-[22px] bg-gradient-to-b from-white to-teal-50/50" />
          </div>

          <div className="relative grid grid-cols-[36%_24%_20%_20%]" role="table" aria-label="DueBlink compared with invoicing tools and ChatGPT" suppressHydrationWarning={true}>
            {/* Header */}
            <div className="p-4" role="columnheader" suppressHydrationWarning={true} />
            <div className="pt-6 pb-4 px-3 text-center" role="columnheader" suppressHydrationWarning={true}>
              <span className="inline-block text-[9px] font-black uppercase tracking-wider text-white px-2.5 py-1 rounded-full mb-2" style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}>Built for this</span>
              <p className="text-lg font-black bg-gradient-to-r from-[#245B92] to-[#20B8BE] bg-clip-text text-transparent" suppressHydrationWarning={true}>DueBlink</p>
            </div>
            <div className="pt-6 pb-4 px-3 text-center flex flex-col items-center justify-end" role="columnheader" suppressHydrationWarning={true}>
              <FileSpreadsheet className="w-5 h-5 text-slate-400 mb-1.5" />
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-500" suppressHydrationWarning={true}>Invoicing tools</p>
            </div>
            <div className="pt-6 pb-4 px-3 text-center flex flex-col items-center justify-end" role="columnheader" suppressHydrationWarning={true}>
              <Bot className="w-5 h-5 text-slate-400 mb-1.5" />
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-500" suppressHydrationWarning={true}>ChatGPT</p>
            </div>

            {/* Rows */}
            {COMPARISON_ROWS.map((row, rIdx) => {
              const Icon = row.icon;
              const line = rIdx < COMPARISON_ROWS.length - 1 ? 'border-b border-slate-100' : '';
              return (
                <React.Fragment key={rIdx}>
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.3, delay: rIdx * 0.05 }}
                    className={`flex items-start gap-3 py-4 pr-4 ${line}`}
                    role="rowheader"
                    suppressHydrationWarning={true}
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#245B92]/10 to-[#20B8BE]/15 flex items-center justify-center shrink-0" suppressHydrationWarning={true}>
                      <Icon className="w-4 h-4 text-[#245B92]" />
                    </div>
                    <div className="min-w-0" suppressHydrationWarning={true}>
                      <p className="text-sm font-black text-[#0F172A] leading-snug" suppressHydrationWarning={true}>
                        {row.label}
                        {row.only && (
                          <span className="ml-2 align-middle inline-block text-[9px] font-black uppercase tracking-wider text-[#147D75] bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded-full" suppressHydrationWarning={true}>Only DueBlink</span>
                        )}
                      </p>
                      {row.sub && <p className="text-xs text-slate-500 font-medium mt-0.5" suppressHydrationWarning={true}>{row.sub}</p>}
                    </div>
                  </motion.div>
                  <div className={`flex flex-col items-center justify-center gap-1.5 px-3 py-4 text-center ${line} border-teal-100/70`} role="cell" suppressHydrationWarning={true}>
                    <CompareMark s="yes" />
                    <p className="text-xs font-bold text-[#147D75] leading-snug" suppressHydrationWarning={true}>{row.us}</p>
                  </div>
                  <div className={`flex flex-col items-center justify-center gap-1.5 px-3 py-4 text-center ${line}`} role="cell" suppressHydrationWarning={true}>
                    <CompareMark s={row.tools.s} />
                    <p className="text-xs font-medium text-slate-500 leading-snug" suppressHydrationWarning={true}>{row.tools.t}</p>
                  </div>
                  <div className={`flex flex-col items-center justify-center gap-1.5 px-3 py-4 text-center ${line}`} role="cell" suppressHydrationWarning={true}>
                    <CompareMark s={row.gpt.s} />
                    <p className="text-xs font-medium text-slate-500 leading-snug" suppressHydrationWarning={true}>{row.gpt.t}</p>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Key */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-semibold text-slate-500" suppressHydrationWarning={true}>
          <span className="inline-flex items-center gap-1.5"><CompareMark s="yes" small /> Does it</span>
          <span className="inline-flex items-center gap-1.5"><CompareMark s="part" small /> Partly, or with extra effort</span>
          <span className="inline-flex items-center gap-1.5"><CompareMark s="no" small /> Doesn&apos;t</span>
        </div>
      </div>
    </section>

    {/* --- PRICING SECTION WITH PREMIUM ANIMATION --- */}
    <motion.section 
    id="pricing"
    initial={{ opacity: 0, y: 15 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="bg-white py-20 sm:py-24 border-b border-slate-100 px-4"
    suppressHydrationWarning={true}
    >
    <div className="max-w-5xl mx-auto text-center space-y-12" suppressHydrationWarning={true}>
      <div className="space-y-4" suppressHydrationWarning={true}>
        <div className="mx-auto w-12 h-12 flex items-center justify-center" suppressHydrationWarning={true}>
          <Sparkles className="w-8 h-8 text-[#20B8BE]" suppressHydrationWarning={true} />
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight" suppressHydrationWarning={true}>Simple Pricing</h2>
        <p className="text-slate-500 font-medium" suppressHydrationWarning={true}>Choose the plan that fits your business.</p>
      </div>

      {isPro ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-xl mx-auto bg-gradient-to-br from-slate-900 to-[#1E293B] p-8 sm:p-12 rounded-3xl border border-slate-800 text-white text-center space-y-6 shadow-2xl"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#245B92] to-[#20B8BE] flex items-center justify-center mx-auto shadow-md">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-black tracking-tight">Your Pro Plan is Active</h3>
            <p className="text-xs text-slate-300 font-medium">You have full access to automatic follow-ups, unlimited AI reminders and the Blink writer.</p>
        </div>
        <button 
          onClick={() => router.push('/dashboard')}
          className="w-full py-3 sm:py-4 rounded-xl text-white font-bold bg-gradient-to-r from-[#245B92] to-[#20B8BE] hover:opacity-95 transition cursor-pointer text-sm shadow-md"
        >
          Open Dashboard
        </button>
        </motion.div>
      ) : (
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={{
            visible: { transition: { staggerChildren: 0.1 } }
          }}
          className="grid md:grid-cols-2 gap-8 text-left items-stretch"
          suppressHydrationWarning={true}
        >
          {/* Free Plan */}
          <motion.div 
            variants={{
          hidden: { opacity: 0, scale: 0.99 },
          visible: { opacity: 1, scale: 1, transition: { duration: 0.3, ease: "easeOut" } }
            }}
            className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-3xs flex flex-col justify-between"
            suppressHydrationWarning={true}
          >
            <div>
          <h3 className="font-black text-lg" suppressHydrationWarning={true}>Free</h3>
          <p className="text-slate-400 text-sm mb-6" suppressHydrationWarning={true}>Start recovering payments</p>
          <div className="text-5xl font-black mb-8" suppressHydrationWarning={true}>₹0</div>
          <ul className="space-y-4 mb-8" suppressHydrationWarning={true}>
            {["15 AI reminders every month", "Track every pending payment", "Today list: who to follow up", "Send on WhatsApp or email in one tap", "Client replies in one tap: pay or promise a date", "English, Hinglish, Hindi or Marathi"].map(text => (
              <li key={text} className="flex items-center gap-3 font-semibold text-slate-700 text-sm" suppressHydrationWarning={true}>
                <div className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center shrink-0" suppressHydrationWarning={true}>
              <Check className="w-3 h-3 text-slate-400" strokeWidth={4} suppressHydrationWarning={true} />
                </div>
                {text}
              </li>
            ))}
          </ul>
            </div>
            <button 
          onClick={() => router.push(user ? '/dashboard' : '/create-account')} 
          className="w-full py-3 sm:py-4 rounded-xl border border-slate-200 font-bold hover:bg-slate-50 transition cursor-pointer text-sm"
          suppressHydrationWarning={true}
            >
          {user ? 'Current Plan' : 'Start Free'}
            </button>
          </motion.div>

          {/* Pro Plan */}
          <motion.div 
            variants={{
          hidden: { opacity: 0, scale: 0.99 },
          visible: { opacity: 1, scale: 1, transition: { duration: 0.3, ease: "easeOut" } }
            }}
            whileHover={{ scale: 1.01 }}
            className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-[#20B8BE] shadow-xl relative flex flex-col justify-between"
            suppressHydrationWarning={true}
          >
            <div>
          <h3 className="font-black text-lg" suppressHydrationWarning={true}>Pro</h3>
          <p className="text-slate-400 text-sm mb-6" suppressHydrationWarning={true}>Everything you need to recover payments faster.</p>
            
          <div
            className="text-4xl sm:text-5xl font-black mb-1"
            suppressHydrationWarning={true}
          >
            {isIndia && (showEarlyOffer || seasonalPricing) && (
              <span className="text-xl sm:text-2xl text-slate-300 line-through mr-2">
                ₹{NORMAL_PRICES.monthly}
              </span>
            )}

            {isIndia ? (
              showEarlyOffer
                ? `₹${EARLY_OFFER.monthly}`
                : seasonalPricing
                  ? `₹${seasonalPricing.monthlyPrice.toLocaleString('en-IN')}`
                  : `₹${NORMAL_PRICES.monthly}`
            ) : (
              '$9'
            )}

            <span
              className="text-xs sm:text-sm font-bold text-slate-400"
              suppressHydrationWarning={true}
            >
              {showEarlyOffer ? ' first month' : ' / month'}
            </span>
          </div>

          <p
            className="text-xs font-bold text-slate-400 mb-2"
            suppressHydrationWarning={true}
          >
            {isIndia ? (
              showEarlyOffer ? (
                `Then ₹${NORMAL_PRICES.monthly}/month · or ₹${EARLY_OFFER.yearly.toLocaleString('en-IN')} for the first year`
              ) : seasonalPricing ? (
                <>
                  <span className="line-through text-slate-300 mr-1">
                    ₹{NORMAL_PRICES.yearly.toLocaleString('en-IN')}
                  </span>
                  or ₹{seasonalPricing.yearlyPrice.toLocaleString('en-IN')} / year
                </>
              ) : (
                `or ₹${NORMAL_PRICES.yearly.toLocaleString('en-IN')} / year`
              )
            ) : (
              'or $89 / year'
            )}
          </p>

          <p className="text-[11px] text-slate-400 font-medium mb-8">
            {isIndia ? (
              showEarlyOffer ? (
                <span className="text-[#20B8BE] font-bold">
                  Early offer for first-time Pro users · first {EARLY_OFFER.totalSpots} · {earlyOffer?.spotsLeft} {earlyOffer?.spotsLeft === 1 ? 'spot' : 'spots'} left
                </span>
              ) : seasonalPricing ? (
                <span className="text-[#20B8BE] font-bold">
                  {seasonalPricing.name} • Limited time
                </span>
              ) : (
                'Cancel anytime • Secure payments'
              )
            ) : (
              'Cancel anytime • Secure payments'
            )}
          </p>

          <ul className="space-y-4 mb-8" suppressHydrationWarning={true}>
            {[
              "Automatic follow-ups on day 0, 3 and 7",
              "Blink writes each follow-up for the right stage",
              "One-tap edits: shorter, softer, in Hindi",
              "Mark paid in one click from your email",
              "Unlimited AI reminders"
            ].map(text => (
              <li key={text} className="flex items-center gap-3 font-semibold text-slate-700 text-sm" suppressHydrationWarning={true}>
                <div className="w-5 h-5 rounded-full bg-gradient-to-r from-[#245B92] to-[#20B8BE] flex items-center justify-center shrink-0" suppressHydrationWarning={true}>
              <Check className="w-3 h-3 text-white" strokeWidth={4} suppressHydrationWarning={true} />
                </div>
                {text}
              </li>
            ))}
          </ul>
            </div>
            <button 
          onClick={() => router.push('/pricing')} 
          className="w-full py-3 sm:py-4 rounded-xl text-white font-bold bg-gradient-to-r from-[#245B92] to-[#20B8BE] hover:opacity-95 transition cursor-pointer text-sm shadow-3xs"
          suppressHydrationWarning={true}
            >
          Upgrade to Pro
            </button>
          </motion.div>
      </motion.div>
    )}
  </div>
  </motion.section>

    {/* --- FAQ SECTION WITH PREMIUM ANIMATION --- */}
    <motion.section 
    id="faq"
    initial={{ opacity: 0, y: 15 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="bg-slate-50 py-20 sm:py-24 border-b border-slate-100 px-4 scroll-mt-24"
    suppressHydrationWarning={true}
    >
    <div className="max-w-4xl mx-auto text-center space-y-20 sm:space-y-24" suppressHydrationWarning={true}>
        
      <div className="space-y-12" suppressHydrationWarning={true}>
        <div className="space-y-2" suppressHydrationWarning={true}>
          <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight" suppressHydrationWarning={true}>Frequently Asked Questions</h2>
          <p className="text-sm text-slate-500 font-medium max-w-xl mx-auto px-2" suppressHydrationWarning={true}>Common questions about DueBlink.</p>
        </div>

        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={{
          visible: { transition: { staggerChildren: 0.03 } }
        }}
          className="space-y-4 max-w-3xl mx-auto text-left"
          suppressHydrationWarning={true}
        >
          {[
        { q: "Do I need an account?", a: "No. You can try the reminder generator right away. A free account gives you the dashboard and 15 free AI reminders every month, refilled automatically." },
        { q: "How is it different from ChatGPT?", a: "ChatGPT writes one message and forgets. DueBlink remembers every invoice and every follow-up, tells you who to chase today, and makes each reminder a little firmer when a client stays quiet." },
        { q: "What does my client see?", a: "Your normal reminder, plus a short link. It opens a simple page with the amount, a Pay now button (if you added a payment link), and three one-tap answers: I'll pay on a date, I've already paid, or there's a problem. You get an email straight away, and reminders pause until the promised date." },
        { q: "What happens after day 7?", a: "After 3 reminders, more emails rarely help and can annoy a good client. So DueBlink stops emailing and moves them to \"Stalled\" on your dashboard. Once a week it shows you the next step: call them, offer to split the payment, or send a formal final notice with the MSME interest rule. If the client later promises a date and misses it, follow-ups start again." },
        { q: "Does it work with WhatsApp?", a: "Yes. Tap \"Send on WhatsApp\" and WhatsApp opens on your phone with the reminder ready, sent from your own number. DueBlink never sends WhatsApp messages by itself." },
        { q: "Does it work in other languages and currencies?", a: "Yes. Pick English, Hinglish, Hindi or Marathi for each client, and set their currency (₹, $, €, £, AED and more). Your totals are kept separate per currency." },
        { q: "How long until I get paid?", a: "It depends on your client, and DueBlink can't guarantee payment. What it does is make sure every follow-up goes out on time and in the right tone, so your invoices don't get forgotten." },
        { q: "Is it secure?", a: "Yes. DueBlink never accesses your bank account or payment processor. We only store the invoice and client details you enter." }
          ].map((faq, index) => (
        <motion.div 
          key={index}
          variants={{
            hidden: { opacity: 0, y: 10 },
            visible: { opacity: 1, y: 0 }
          }}
          className="border-b border-slate-200/60 pb-4"
          suppressHydrationWarning={true}
        >
          <button 
            onClick={() => toggleFaq(index)} 
            className="w-full flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base text-[#0F172A] hover:text-[#245B92] transition-colors cursor-pointer py-2"
            suppressHydrationWarning={true}
          >
            <span className="flex items-center gap-3" suppressHydrationWarning={true}>
              <div className="w-5 flex items-center justify-center shrink-0" suppressHydrationWarning={true}>
            <HelpCircle className="w-4 h-4 text-[#20B8BE]" suppressHydrationWarning={true} />
              </div>
              {faq.q}
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${openFaq === index ? 'rotate-180' : ''}`} suppressHydrationWarning={true} />
          </button>
               
          <motion.div
            initial={false}
            animate={{ height: openFaq === index ? "auto" : 0, opacity: openFaq === index ? 1 : 0 }}
            className="overflow-hidden"
            suppressHydrationWarning={true}
          >
            <p className="pt-2 pb-2 text-sm sm:text-[15px] text-[#334155] font-medium leading-relaxed" suppressHydrationWarning={true}>
              {faq.a}
            </p>
          </motion.div>
        </motion.div>
          ))}
        </motion.div>
      </div>
  </div>
  </motion.section>

    {/* --- FINAL CTA CONVERSION CONTAINER WITH PREMIUM ANIMATION --- */}
    <motion.section 
    id="final-cta"
    initial={{ opacity: 0, scale: 0.99 }}
    whileInView={{ opacity: 1, scale: 1 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="bg-white py-20 sm:py-24 px-4"
    suppressHydrationWarning={true}
    >
    <div className="max-w-4xl mx-auto" suppressHydrationWarning={true}>
      <div className="bg-gradient-to-br from-[#245B92] to-[#20B8BE] rounded-[32px] p-6 sm:p-12 text-center text-white relative shadow-lg overflow-hidden" suppressHydrationWarning={true}>
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-6 sm:mb-8" suppressHydrationWarning={true}>
          {isPro ? 'Welcome Back! Your Pro Features Are Ready.' : user ? 'Welcome Back. Ready to Recover More Payments?' : 'Stop Chasing Clients. Get Paid Faster.'}
        </h2>
          
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
        visible: { transition: { staggerChildren: 0.05 } }
          }}
          className="grid grid-cols-1 md:grid-cols-3 gap-3 max-w-3xl mx-auto mb-8"
          suppressHydrationWarning={true}
      >
          {["Know who owes you money", "Never miss a follow-up", "Recover payments faster"].map((text, i) => (
        <motion.div 
          key={text}
          variants={{
            hidden: { opacity: 0, y: 5 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.2 } }
          }}
          className="bg-white/10 backdrop-blur-xs border border-white/20 p-3 sm:p-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2"
          suppressHydrationWarning={true}
      >
          <Check className="w-4 h-4 shrink-0" suppressHydrationWarning={true} />
          {text}
        </motion.div>
          ))}
        </motion.div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <motion.button 
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => user ? router.push('/dashboard') : router.push('/create-account')} 
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white text-[#245B92] px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl font-black text-sm hover:bg-slate-50 transition cursor-pointer shadow-xs"
        suppressHydrationWarning={true}
          >
        <Zap className="w-4 h-4" suppressHydrationWarning={true} /> 
        {user ? 'Open Dashboard' : 'Start tracking my payments'}
          </motion.button>
            
          {user && !isPro && (
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => router.push('/pricing')} 
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0F172A] text-white px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl font-black text-sm hover:bg-slate-900 transition cursor-pointer border border-white/20 shadow-xs"
          suppressHydrationWarning={true}
        >
          <Sparkles className="w-4 h-4 text-[#20B8BE]" suppressHydrationWarning={true} /> 
          {wasPro ? 'Renew Pro' : 'Upgrade to Pro'}
        </motion.button>
          )}
        </div>
          
        {!user && (
          <p className="mt-3 text-xs font-medium text-white/80" suppressHydrationWarning={true}>Free to start • Add your first client in 2 minutes.</p>
        )}
      </div>
  </div>
  </motion.section>

    {/* --- GLOBAL FOOTER WITH ANIMATION --- */}
    <SiteFooter />

    {/* --- PREMIUM INTERCEPT MODAL WITH SPRING ANIMATION --- */}
    <AnimatePresence>
    {isModalOpen && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" suppressHydrationWarning={true}>
        <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" 
        onClick={() => setIsModalOpen(false)}
        suppressHydrationWarning={true}
       />
        <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.15, ease: "easeOut" }}
        className="relative bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 text-center space-y-4"
        suppressHydrationWarning={true}
        >
        <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors" suppressHydrationWarning={true}>
          <X className="w-5 h-5" suppressHydrationWarning={true} />
        </button>
        <h3 className="text-lg font-black text-[#0F172A] uppercase tracking-tight" suppressHydrationWarning={true}>{modalTitle}</h3>
        <p className="text-xs text-slate-600 font-medium">
          {user ? 'You have reached your 15 monthly free reminders. Upgrade to Pro for unlimited AI generation.' : 'You have used your 5 free guest reminders. Create a free account for 15 monthly reminders or upgrade to Pro.'}
        </p>
        <div className="space-y-2 pt-2">
          <button 
        onClick={() => { setIsModalOpen(false); router.push('/pricing'); }} 
        style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }} 
        className="w-full py-3 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition hover:opacity-90 shadow-3xs cursor-pointer flex items-center justify-center gap-2" 
        suppressHydrationWarning={true}
          >
        <Zap className="w-4 h-4" /> Upgrade to Pro
          </button>
          {!user && (
          <button 
            onClick={() => { setIsModalOpen(false); goToSignUp('limit_popup'); }} 
           className="w-full py-3 bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition hover:bg-slate-200 cursor-pointer" 
           suppressHydrationWarning={true}
          >
            Create Account Free
          </button>
          )}
        </div>
        </motion.div>
      </div>
    )}
    </AnimatePresence>

    {/* --- SMART SCROLL BUTTON (TOP <-> BOTTOM) --- */}
    <button
    onClick={() => {
      if (isAtTop) {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }}
      className="fixed bottom-6 right-6 z-[90] bg-[#0F172A] text-white p-3 rounded-full shadow-lg hover:bg-[#245B92] hover:scale-105 transition-all duration-150 cursor-pointer border border-white/10"
      aria-label="Toggle scroll position"
      suppressHydrationWarning={true}
    >
      <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${isAtTop ? '' : 'rotate-180'}`} suppressHydrationWarning={true} />
    </button>

    <FloatingRobot />


</div>
    </MotionConfig>
  );
}