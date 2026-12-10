'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Sparkles, Loader2, X, User, Building, Mail, Phone, IndianRupee, Calendar, FileText, CheckCircle2, Layers, TrendingUp, Users, Trash2, AlertTriangle, Eye, ChevronDown, Menu, Crown, Bell, Shield, HelpCircle, Search, ArrowUpDown, Edit3, Check, MessageCircle, MessageSquare, Gavel, PhoneCall, Ban, Undo2, Target, Wallet, House, Settings, LogOut } from 'lucide-react';
import { onAuthStateChanged, signOut, updateProfile } from 'firebase/auth';
import { addDoc, collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, getDoc, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { formatAmountWithCurrency, normalizeLanguage, finalReminderNote, msmeApplies, isIndianCurrency, formatTotalsByCurrency, guessDefaultCurrency, getCurrencySymbol, chaseReminders } from '@/lib/reminderRules';
import { auth, db, analytics } from '@/lib/firebase';
import { setUserProperties } from 'firebase/analytics';
import { track, trackOnce } from '@/lib/track';
import FloatingRobot from '@/components/FloatingRobot';
import SeasonalBanner from '@/components/SeasonalBanner';
import AddClientModal from '@/components/AddClientModal';
import InstallAppCard, { InstallAppSettings } from '@/components/InstallAppCard';

function CustomSelectDropdown({ 
  value, 
  options, 
  onChange, 
  icon: Icon 
}: { 
  value: string; 
  options: { label: string; value: string }[]; 
  onChange: (val: string) => void;
  icon?: any;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.value === value) || options[0];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full sm:w-auto px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:border-[#245B92] transition flex items-center justify-between gap-3 cursor-pointer shadow-3xs"
      >
        <div className="flex items-center gap-2 truncate">
          {Icon && <Icon size={14} className="text-slate-400 shrink-0" />}
          <span className="truncate">{selectedOption.label}</span>
        </div>
        <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-48 bg-white border border-slate-100 rounded-2xl shadow-xl overflow-hidden z-50 py-1.5"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full px-4 py-2.5 text-xs font-bold text-left flex items-center justify-between transition cursor-pointer ${
                    isSelected 
                      ? 'bg-[#245B92]/10 text-[#245B92]' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check size={14} className="text-[#245B92] shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  // Phone bottom bar: which tab is highlighted.
  const [mobileTab, setMobileTab] = useState<'home' | 'clients' | 'blink' | 'settings'>('home');
  // Settings: the name clients see on reminders and the reply page.
  const [profileName, setProfileName] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  // Pro: hide the small "Sent with DueBlink" line in reminder emails.
  const [hideBrand, setHideBrand] = useState(false);
  const [brandSaving, setBrandSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [isPro, setIsPro] = useState(false);
  // True the moment someone has ever paid for Pro, and never cleared — lets
  // the UI tell an expired/cancelled subscriber apart from a brand-new
  // visitor, so they see "Renew" instead of being sold Pro from scratch.
  const [wasPro, setWasPro] = useState(false);
  // The actual date Pro is active until (if currently Pro) or ended on (if
  // lapsed) — kept so Billing & Subscription can show a real date instead
  // of just a plan name.
  const [proExpiresAt, setProExpiresAt] = useState<Date | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly' | null>(null);
  const [clients, setClients] = useState<any[]>([]); 
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clientToEdit, setClientToEdit] = useState<any | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'settings'>('overview');

  // ============================================================
  // SEND FROM YOUR GMAIL (Account & Settings)
  // ============================================================
  const [gmail, setGmail] = useState<{ loaded: boolean; available: boolean; connected: boolean; email: string; status: string | null }>({
    loaded: false, available: false, connected: false, email: '', status: null,
  });
  useEffect(() => {
    if (activeTab === 'settings' && !gmail.loaded && user) loadGmailStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, user]);
  const [gmailBusy, setGmailBusy] = useState<'' | 'connect' | 'test' | 'disconnect'>('');
  const [gmailNotice, setGmailNotice] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);

  const gmailFetch = async (path: string, method: 'GET' | 'POST') => {
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) throw new Error('Please log in again.');
    const response = await fetch(path, { method, headers: { Authorization: `Bearer ${idToken}` } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  };

  const loadGmailStatus = async () => {
    try {
      const data = await gmailFetch('/api/gmail/status', 'GET');
      setGmail({ loaded: true, available: !!data.available, connected: !!data.connected, email: data.email || '', status: data.status || null });
    } catch {
      setGmail((g) => ({ ...g, loaded: true }));
    }
  };

  const connectGmail = async () => {
    setGmailBusy('connect');
    setGmailNotice(null);
    try {
      const data = await gmailFetch('/api/gmail/connect', 'POST');
      track('gmail_connect_start');
      window.location.href = data.url;
    } catch (e: any) {
      setGmailNotice({ tone: 'bad', text: e?.message || 'Could not start. Please try again.' });
      setGmailBusy('');
    }
  };

  const testGmail = async () => {
    setGmailBusy('test');
    setGmailNotice(null);
    try {
      const data = await gmailFetch('/api/gmail/test', 'POST');
      setGmailNotice({ tone: 'good', text: `Test email sent to ${data.sentTo}. Check your inbox.` });
    } catch (e: any) {
      setGmailNotice({ tone: 'bad', text: e?.message || 'Could not send the test.' });
      loadGmailStatus();
    } finally {
      setGmailBusy('');
    }
  };

  const disconnectGmail = async () => {
    setGmailBusy('disconnect');
    setGmailNotice(null);
    try {
      await gmailFetch('/api/gmail/disconnect', 'POST');
      track('gmail_disconnect');
      setGmail((g) => ({ ...g, connected: false, email: '', status: null }));
      setGmailNotice({ tone: 'good', text: 'Gmail disconnected. Reminders will go out from DueBlink again.' });
    } catch (e: any) {
      setGmailNotice({ tone: 'bad', text: e?.message || 'Could not disconnect.' });
    } finally {
      setGmailBusy('');
    }
  };

  // Back from Google's screen: open Settings and say how it went.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const result = params.get('gmail');
      if (!result) return;
      setActiveTab('settings');
      const messages: Record<string, { tone: 'good' | 'bad'; text: string }> = {
        connected: { tone: 'good', text: 'Gmail connected. Your automatic reminders will now go from your own Gmail.' },
        cancelled: { tone: 'bad', text: 'Gmail was not connected (you cancelled on Google\u2019s screen).' },
        'no-permission': { tone: 'bad', text: 'Please tick \u201cSend email on your behalf\u201d on Google\u2019s screen, otherwise DueBlink can\u2019t send from your Gmail.' },
        error: { tone: 'bad', text: 'Gmail could not be connected. Please try again.' },
      };
      setGmailNotice(messages[result] || messages.error);
      if (result === 'connected') track('gmail_connected');
      params.delete('gmail');
      const rest = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${rest ? `?${rest}` : ''}`);
    } catch {
      // ignore
    }
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Overdue' | 'Paid'>('All');

  const [expandedClientId, setExpandedClientId] = useState<string | null>(null);
  const [clientToDelete, setClientToDelete] = useState<any | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  // The client just marked as paid, so the banner can offer "Undo".
  const [undoPaidClient, setUndoPaidClient] = useState<any | null>(null);
  const undoPaidTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const [aiTone, setAiTone] = useState('Professional');

  // ============================================================
  // "WHAT KIND OF WORK DO YOU DO?" — asked once, one tap.
  // Saved on the user's account (users/{uid}.userType) and sent to
  // Google Analytics, so we can see which kind of user signs up,
  // adds clients and buys Pro.
  // undefined = still loading, null = not answered yet.
  // ============================================================
  const [userType, setUserType] = useState<string | null | undefined>(undefined);
  const USER_TYPES: { value: string; label: string }[] = [
    { value: 'agency', label: 'Agency / studio' },
    { value: 'consultant', label: 'Consultant / coach' },
    { value: 'interior', label: 'Interior designer / architect' },
    { value: 'freelancer', label: 'Freelancer' },
    { value: 'creator', label: 'Creator / UGC' },
    { value: 'small_business', label: 'Small business / shop' },
    { value: 'tutor', label: 'Tutor / classes' },
    { value: 'other', label: 'Other' },
  ];

  // Labels this user in Google Analytics reports.
  const labelUserTypeInAnalytics = (type: string) => {
    if (!analytics) return;
    analytics
      .then((instance) => {
        if (instance) setUserProperties(instance, { user_type: type });
      })
      .catch(() => {});
  };

  const saveUserType = async (type: string) => {
    setUserType(type); // hide the card straight away
    track('select_user_type', { user_type: type });
    labelUserTypeInAnalytics(type);
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        userType: type,
        userTypeAt: new Date().toISOString(),
      });
    } catch {
      // Not important enough to show an error; it just asks again next visit.
    }
  };
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [reminderNotifs, setReminderNotifs] = useState(true);

  const [robotAction, setRobotAction] = useState<string | null>(null);
  // Pay or Reply links already fetched, per client id.
  const replyLinksRef = useRef<Record<string, string>>({});
  const [robotActionClientId, setRobotActionClientId] = useState<string | null>(null);
  // Goes up on every button press, so the same button works twice in a row.
  const [robotActionNonce, setRobotActionNonce] = useState(0);

  // First-invoice form shown to new users with no clients yet.
  const [firstName, setFirstName] = useState('');
  const [firstAmount, setFirstAmount] = useState('');
  const [firstDueDate, setFirstDueDate] = useState('');
  const [firstSaving, setFirstSaving] = useState(false);
  const [firstError, setFirstError] = useState('');
  // Currency for the first invoice: rupees in India, local currency elsewhere
  // (set after load, so server and browser match). Can be changed in Edit.
  const [firstCurrency, setFirstCurrency] = useState('INR');
  useEffect(() => { setFirstCurrency(guessDefaultCurrency()); }, []);
  const [isRobotProcessing, setIsRobotProcessing] = useState(false);


  useEffect(() => {
    if (clients && clients.length >= 0) {
      localStorage.setItem('dueblink_clients', JSON.stringify(clients));
      window.dispatchEvent(new Event('clients-updated'));
    }
  }, [clients]);

  useEffect(() => {
    const justUpgraded = localStorage.getItem('just_upgraded');
    if (justUpgraded === 'true') {
      localStorage.removeItem('just_upgraded');
      
      const timer = setTimeout(() => {
        setIsPro(true);
        setWasPro(true);
        setRobotAction('welcome_pro');
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [clients]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push('/login');
      } else {
        setUser(currentUser);

        // Google Analytics: a brand-new account (created in the last
        // 30 minutes) reaching the dashboard counts as one sign-up.
        const createdAt = Date.parse(currentUser.metadata?.creationTime || '');
        if (Number.isFinite(createdAt) && Date.now() - createdAt < 30 * 60 * 1000) {
          trackOnce(`signup_${currentUser.uid}`, 'sign_up', {
            method: currentUser.providerData?.[0]?.providerId === 'google.com' ? 'google' : 'email',
          });
        }
        
        if (localStorage.getItem('dueblink_pro_active') === 'true') {
          setIsPro(true);
        }
        // Same idea for wasPro: without this, it defaults to false on every
        // load and only becomes true once the Firestore read below finishes.
        // That gap is what caused "Renew" to flash as "Upgrade to Pro" on
        // slower connections.
        if (localStorage.getItem('dueblink_was_pro') === 'true') {
          setWasPro(true);
        }

        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const data = userDoc.data();
            
            if (data.billingCycle) setBillingCycle(data.billingCycle);
            setHideBrand(data.hideDueBlinkFooter === true);

            // isPro, expiresAt, plan, billingCycle and upgradedAt are all
            // server-controlled fields per Firestore rules — the client is
            // never allowed to write them, on purpose (otherwise anyone
            // could just set themselves to Pro for free). So an expired
            // subscription is only ever detected here for DISPLAY purposes;
            // the database's isPro field itself must be flipped server-side.
            const rawExpiresAt = data.proExpiresAt ? data.proExpiresAt.toDate() : null;
            const isExpired = !!(data.isPro && rawExpiresAt && new Date() > rawExpiresAt);
            const effectivelyPro = !!data.isPro && !isExpired;

            setIsPro(effectivelyPro);
            setProExpiresAt(rawExpiresAt);

            // wasPro is NOT one of the blocked fields, so it's safe to write
            // on its own — just never bundled into the same call as isPro.
            const reallyWasPro = effectivelyPro || isExpired || !!data.wasPro || !!data.cancelledAt;
            setWasPro(reallyWasPro);
            if (reallyWasPro && !data.wasPro) {
              updateDoc(userDocRef, { wasPro: true }).catch(() => {});
            }

            // isPro itself can only be corrected server-side (see
            // check-pro-status route) — the client can detect and display
            // the lapse instantly above, but this is what actually fixes
            // the stored value for next time. Fire-and-forget: the UI
            // already reflects the correct state from isExpired, this
            // call doesn't need to block anything.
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
            }
            if (reallyWasPro) {
              localStorage.setItem('dueblink_was_pro', 'true');
            } else {
              localStorage.removeItem('dueblink_was_pro');
            }

            if (data.aiTone) setAiTone(data.aiTone);

            // What kind of work they do (asked once on the dashboard).
            const savedType = typeof data.userType === 'string' ? data.userType : null;
            setUserType(savedType);
            if (savedType && savedType !== 'skipped') labelUserTypeInAnalytics(savedType);
            if (data.emailNotifs !== undefined) setEmailNotifs(data.emailNotifs);
            if (data.reminderNotifs !== undefined) setReminderNotifs(data.reminderNotifs);
          }
        } catch (err) {
          console.error("Error fetching pro status:", err);
        }

        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'clients'), where('userId', '==', user.uid));
    return onSnapshot(q, (snapshot) => {
      const fetchedClients = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setClients(fetchedClients);
      localStorage.setItem('dueblink_clients', JSON.stringify(fetchedClients));
      window.dispatchEvent(new Event('clients-updated'));
    });
  }, [user]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem('user_authenticated');
      localStorage.removeItem('has_created_account');
      localStorage.removeItem('dueblink_was_pro');
      setUser(null);
      router.push('/');
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleCancelSubscription = async () => {
    if (!user) {
      setErrorMessage("No active user found. Please log in again.");
      setTimeout(() => setErrorMessage(null), 4000);
      return;
    }
    
    try {
      setLoading(true);

      // isPro can only be changed server-side (see the real Firestore
      // rules) — the client used to try to write this directly, which
      // Firestore always rejected. This now goes through an API route
      // that does the same update via the Admin SDK instead.
      const idToken = await user.getIdToken();

      const response = await fetch('/api/cancel-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data?.message || 'Failed to cancel subscription.');
      }

      localStorage.removeItem('dueblink_pro_active');
      
      setIsPro(false);
      setWasPro(true);
      setProExpiresAt(new Date());
      setLoading(false);
      setCancelModalOpen(false);
      
      setSuccessMessage("Your Pro subscription has been successfully cancelled.");
      setTimeout(() => setSuccessMessage(null), 4000);

      router.refresh();
      
    } catch (error: any) {
      console.error("Detailed Cancellation Error:", error);
      setErrorMessage(`Failed to cancel subscription: ${error.message || "Please try again."}`);
      setTimeout(() => setErrorMessage(null), 4000);
      setLoading(false);
    }
  };

  const confirmDeleteClient = async () => {
    if (!clientToDelete) return;
    try {
      await deleteDoc(doc(db, 'clients', clientToDelete.id));
      setClientToDelete(null);
      window.dispatchEvent(new Event('clients-updated'));
    } catch (error) {
      console.error("Error deleting client:", error);
      setErrorMessage("Failed to delete client. Please try again.");
      setTimeout(() => setErrorMessage(null), 4000);
    }
  };

  const totalOutstanding = clients.filter(c => c.status === 'Pending').reduce((acc, c) => acc + Number(c.amount || 0), 0);
  const pendingCount = clients.filter(c => c.status === 'Pending').length;
  const paidCount = clients.filter(c => c.status === 'Paid').length;
  const totalRecovered = clients.filter(c => c.status === 'Paid').reduce((acc, c) => acc + Number(c.amount || 0), 0);

  // Recovered this month = clients marked paid this calendar month (India
  // time). Uses the paid date saved by "Mark paid"; older paid clients have
  // no date, so they count only in the all-time total.
  const thisMonthKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit',
  }).format(new Date());
  const paidThisMonth = clients.filter((c) => {
    if (c.status !== 'Paid' || !c.paidAt) return false;
    const paidDate = new Date(c.paidAt);
    if (isNaN(paidDate.getTime())) return false;
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit',
    }).format(paidDate) === thisMonthKey;
  });
  const recoveredThisMonth = paidThisMonth.reduce((acc, c) => acc + Number(c.amount || 0), 0);
  
  const totalClientsCount = clients.length;
  const recoveryRateValue = totalClientsCount > 0 ? Math.round((paidCount / totalClientsCount) * 100) : 0;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const getUserDisplayName = () => {
    if (user?.displayName) return user.displayName;
    if (user?.email) {
      const parts = user.email.split('@')[0].split(/[-_\.]/);
      return parts.map((p: string) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
    }
    return "there";
  };

  const recommendation = clients.filter(c => c.status === 'Pending').sort((a, b) => Number(a.amount || 0) - Number(b.amount || 0)).pop();

  // Whole calendar days late, counted in India time — the same way Blink
  // and the automatic reminders count. Due today = 0 (not overdue yet);
  // due yesterday = 1. (Before, a client due today showed "1 day overdue".)
  const getDaysOverdue = (dueDate: any): number => {
    if (!dueDate) return 0;

    const dueText = String(dueDate).substring(0, 10);
    const [y, m, d] = dueText.split('-').map(Number);
    if (!y || !m || !d) return 0;

    const todayText = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const [ty, tm, td] = todayText.split('-').map(Number);

    const diffDays = Math.round(
      (Date.UTC(ty, tm - 1, td) - Date.UTC(y, m - 1, d)) / (1000 * 60 * 60 * 24)
    );

    return diffDays > 0 ? diffDays : 0;
  };

  const getRecommendationDaysOverdue = (c: any): number =>
    getDaysOverdue(c?.dueDate);

  // Overdue = unpaid and past its due date (India time).
  const overdueClients = clients.filter(
    (c) => c.status === 'Pending' && getDaysOverdue(c.dueDate) > 0
  );
  const overdueCount = overdueClients.length;
  const totalOverdue = overdueClients.reduce((acc, c) => acc + Number(c.amount || 0), 0);

  // ============================================================
  // TODAY LIST — who to chase today, and how.
  // Unpaid, due today or overdue, and no reminder in the last 2 days.
  // Stage uses the same reminder count as Blink's escalation ladder.
  // ============================================================
  const getLastReminderDaysAgo = (c: any): number | null => {
    const history = Array.isArray(c.reminderHistory) ? c.reminderHistory : [];
    let latest = 0;
    for (const r of history) {
      const raw = r?.sentAt;
      const time =
        raw && typeof raw.toDate === 'function'
          ? raw.toDate().getTime()
          : raw
            ? new Date(raw).getTime()
            : NaN;
      if (Number.isFinite(time) && time > latest) latest = time;
    }
    if (!latest) return null;
    return Math.floor((Date.now() - latest) / (1000 * 60 * 60 * 24));
  };

  const getTodayStage = (c: any, daysOverdue: number) => {
    // A heads-up before the due date doesn't count as a chase.
    const sent = chaseReminders(c.reminderHistory).length;
    if (sent >= 3 || (sent === 2 && daysOverdue >= 21)) {
      return { label: 'Stalled', advice: 'Reminders are not working. Call them or offer to split the payment.' };
    }
    if (sent === 2) {
      return { label: 'Final reminder', advice: 'Two reminders ignored. Send a firm final reminder.' };
    }
    if (sent === 1) {
      return { label: 'Follow-up', advice: 'One reminder sent. Follow up on a different channel and ask for a date.' };
    }
    return {
      label: 'First reminder',
      advice: daysOverdue === 0 ? 'Due today. Send a friendly reminder.' : 'No reminder sent yet. Send a friendly one today.',
    };
  };

  // When the daily reminder job will next email this client, using the
  // same rules as the job: a heads-up 3 days before the due date, first
  // on the due date, follow-up from day 7, final from day 14; each stage
  // once; at least 2 days apart.
  const STAGE_ORDER: Record<string, number> = { before: 1, first: 2, 'follow-up': 3, final: 4 };
  const STAGE_NAMES: Record<string, string> = { before: 'heads-up before the due date', first: 'first reminder', 'follow-up': 'follow-up', final: 'final reminder' };

  const getNextAutoReminder = (c: any): string => {
    if (c.status !== 'Pending') return '';
    if (!(c.automatedReminders === true && c.automationStatus === 'active')) return 'Automatic reminders off';
    if (!c.email) {
      return c.whatsapp || c.phone
        ? 'No email: send reminders from the Today list in one tap'
        : 'Automatic reminders need an email';
    }

    const last = String(c.lastAutomatedReminderStage || '');
    if (last === 'final') return 'All automatic reminders sent';

    // Same pauses as the reminder job: the client said "already paid"
    // or "problem" (waits for you), or promised a date (waits till then).
    if (c.followUpHold === 'paid' || c.followUpHold === 'issue') {
      return 'Paused until you check the client\'s reply';
    }

    const [dy, dm, dd] = String(c.dueDate || '').substring(0, 10).split('-').map(Number);
    if (!dy || !dm || !dd) return '';
    const dueUtc = Date.UTC(dy, dm - 1, dd);
    const DAY = 1000 * 60 * 60 * 24;

    const todayText = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());
    const [ty, tm, td] = todayText.split('-').map(Number);
    const todayUtc = Date.UTC(ty, tm - 1, td);

    const lastSentRaw = c.lastAutomatedReminderSentAt;
    const lastSent =
      lastSentRaw && typeof lastSentRaw.toDate === 'function'
        ? lastSentRaw.toDate()
        : lastSentRaw ? new Date(lastSentRaw) : null;
    let lastSentUtc: number | null = null;
    if (lastSent && !isNaN(lastSent.getTime())) {
      const t = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
      }).format(lastSent).split('-').map(Number);
      lastSentUtc = Date.UTC(t[0], t[1] - 1, t[2]);
    }

    // Promised date: nothing goes out until the day after it.
    let holdUtc: number | null = null;
    if (c.followUpHold === 'promise' && c.holdUntil) {
      const [hy, hm, hd] = String(c.holdUntil).substring(0, 10).split('-').map(Number);
      if (hy && hm && hd) holdUtc = Date.UTC(hy, hm - 1, hd);
    }

    // Look far enough ahead for a promised date a few weeks away.
    for (let i = 0; i <= 90; i++) {
      const dayUtc = todayUtc + i * DAY;
      const daysLate = Math.round((dayUtc - dueUtc) / DAY);
      const stage = daysLate >= 14 ? 'final' : daysLate >= 7 ? 'follow-up' : daysLate >= 0 ? 'first' : daysLate >= -3 && daysLate <= -2 ? 'before' : '';
      if (!stage || STAGE_ORDER[stage] <= (STAGE_ORDER[last] || 0)) continue;
      if (lastSentUtc !== null && (dayUtc - lastSentUtc) / DAY < 2) continue;
      if (holdUtc !== null && dayUtc <= holdUtc) continue;

      const when =
        i === 0 ? 'today' : i === 1 ? 'tomorrow'
        : new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(dayUtc));
      return `Next automatic reminder ${when} (${STAGE_NAMES[stage]})`;
    }
    return '';
  };

  // ============================================================
  // TAP TO SEND — a ready message for each client in the Today list.
  // Opens WhatsApp, SMS or email on the user's own phone with the
  // message filled in, then records it in the client's reminder
  // history, so the stage moves on (first -> follow-up -> final).
  // Works for free users too (no AI needed).
  // ============================================================
  // ============================================================
  // STALLED CLIENTS — reminders were ignored, so more reminders won't help.
  // They get their own "Stalled" card (not the Today list), with no
  // normal reminder buttons, and show up once a week, not every 2 days.
  // ============================================================
  const STALLED_EVERY_DAYS = 7;

  // Days since a saved date (Firestore date or text). null = never.
  const daysSinceDate = (raw: any): number | null => {
    if (!raw) return null;
    const time = typeof raw.toDate === 'function' ? raw.toDate().getTime() : new Date(raw).getTime();
    if (!Number.isFinite(time)) return null;
    return Math.floor((Date.now() - time) / (1000 * 60 * 60 * 24));
  };

  const agoText = (days: number) =>
    days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;

  const isStalledClient = (c: any) => getTodayStage(c, getDaysOverdue(c.dueDate)).label === 'Stalled';

  // The split-payment offer and the formal final notice are sent once
  // each. Returns how many days ago it was sent, or null if not sent yet.
  const getStalledStepSentDays = (c: any, step: 'split' | 'final'): number | null => {
    const history = Array.isArray(c.reminderHistory) ? c.reminderHistory : [];
    let best: number | null = null;
    for (const r of history) {
      const match =
        step === 'final'
          ? r?.kind === 'final_notice' || String(r?.label || '').startsWith('Formal final notice')
          : r?.kind === 'split_offer';
      if (!match) continue;
      const d = daysSinceDate(r?.sentAt);
      if (d !== null && (best === null || d < best)) best = d;
    }
    return best;
  };

  // "Done for this week": hides the client from the Stalled card for 7 days.
  const markStalledDoneThisWeek = async (c: any) => {
    try {
      await updateDoc(doc(db, 'clients', c.id), {
        stalledCheckedAt: new Date().toISOString(),
        activity: arrayUnion({ type: 'stalled_week_done', at: new Date().toISOString() }),
      });
      window.dispatchEvent(new Event('clients-updated'));
    } catch {
      setErrorMessage('Could not update the client. Please try again.');
      setTimeout(() => setErrorMessage(null), 4000);
    }
  };

  // ============================================================
  // CLIENT HISTORY — every step for one client, start to end:
  // added, due date, each reminder (automatic or sent by you), split
  // offer, final notice, calls, "done for this week", written off, paid.
  // ============================================================
  const [historyMsgOpen, setHistoryMsgOpen] = useState<string | null>(null);

  // Saves a small action (like a call) in the client's history.
  const logClientActivity = async (c: any, type: string) => {
    try {
      await updateDoc(doc(db, 'clients', c.id), {
        activity: arrayUnion({ type, at: new Date().toISOString() }),
      });
      window.dispatchEvent(new Event('clients-updated'));
    } catch {
      // Not important enough to show an error.
    }
  };

  const toTime = (raw: any): number | null => {
    if (!raw) return null;
    const t = typeof raw.toDate === 'function' ? raw.toDate().getTime() : new Date(raw).getTime();
    return Number.isFinite(t) ? t : null;
  };

  type HistoryItem = {
    key: string;
    at: number;
    title: string;
    sub?: string;
    message?: string;
    dateOnly?: boolean;
    dot: string;
    done: boolean;
    icon?: 'check' | 'off';
  };

  const getClientHistory = (c: any): HistoryItem[] => {
    const items: HistoryItem[] = [];
    const now = Date.now();
    const name = String(c.name || 'client').trim().split(' ')[0] || 'client';

    const created = toTime(c.createdAt);
    if (created) items.push({ key: 'created', at: created, title: 'Client added to DueBlink', dot: 'bg-[#2BB6A8]', done: true });

    const [dy, dm, dd] = String(c.dueDate || '').substring(0, 10).split('-').map(Number);
    if (dy && dm && dd) {
      const dueAt = new Date(dy, dm - 1, dd, 23, 59).getTime();
      items.push({
        key: 'due',
        at: dueAt,
        title: `Payment due (${formatAmountWithCurrency(c.amount, c.currency)})`,
        dateOnly: true,
        dot: 'bg-amber-600',
        done: dueAt <= now || c.status !== 'Pending',
      });
    }

    const stageName: Record<string, string> = { before: 'heads-up', first: 'first reminder', 'follow-up': 'follow-up', final: 'final reminder' };
    (Array.isArray(c.reminderHistory) ? c.reminderHistory : []).forEach((r: any, i: number) => {
      const at = toTime(r?.sentAt);
      if (!at) return;
      const automatic = r?.type === 'automated';
      const isFinal = r?.kind === 'final_notice' || String(r?.label || '').startsWith('Formal final notice');
      const isSplit = r?.kind === 'split_offer';
      items.push({
        key: `r${i}`,
        at,
        title: r?.label || r?.title || (automatic ? `Automatic ${stageName[r?.stage] || 'reminder'} email sent` : 'Reminder sent'),
        sub: automatic ? (r?.sentVia === 'gmail' ? 'Sent automatically from your Gmail' : 'Sent automatically by DueBlink') : 'Sent by you',
        message: r?.email_body || r?.message || '',
        dot: isFinal ? 'bg-[#0F172A]' : isSplit ? 'bg-orange-600' : 'bg-[#245B92]',
        done: true,
      });
    });

    const activityTitle: Record<string, string> = {
      call: `You tapped Call ${name}`,
      stalled_week_done: 'Marked done for this week (Stalled)',
      written_off: 'Marked as written off',
      written_off_undo: 'Written off undone, back to pending',
      paid: 'Payment received. Marked as paid',
      paid_undo: 'Marked paid by mistake, back to pending',
    };
    const activity = Array.isArray(c.activity) ? c.activity : [];
    activity.forEach((a: any, i: number) => {
      const at = toTime(a?.at);
      if (!at || !activityTitle[a?.type]) return;
      items.push({
        key: `a${i}`,
        at,
        title: activityTitle[a.type],
        dot: a.type === 'paid' ? 'bg-emerald-600' : a.type === 'written_off' ? 'bg-slate-400' : a.type === 'call' ? 'bg-[#245B92]' : 'bg-orange-600',
        done: true,
        icon: a.type === 'written_off' ? 'off' : 'check',
      });
    });

    // Older clients (before history was saved): use the saved dates.
    const paid = toTime(c.paidAt);
    if (c.status === 'Paid' && paid && !activity.some((a: any) => a?.type === 'paid')) {
      items.push({ key: 'paid', at: paid, title: 'Payment received. Marked as paid', dot: 'bg-emerald-600', done: true });
    }
    const off = toTime(c.writtenOffAt);
    if (off && !activity.some((a: any) => a?.type === 'written_off')) {
      items.push({ key: 'off', at: off, title: 'Marked as written off', dot: 'bg-slate-400', done: true, icon: 'off' });
    }

    items.sort((a, b) => a.at - b.at);

    // Still waiting: show the next steps as empty circles at the end.
    if (c.status === 'Pending') {
      const next = getNextAutoReminder(c);
      if (next.startsWith('Next automatic reminder')) {
        items.push({ key: 'next', at: Number.MAX_SAFE_INTEGER - 1, title: next, dot: '', done: false });
      }
      items.push({ key: 'goal', at: Number.MAX_SAFE_INTEGER, title: 'Payment received', dot: '', done: false });
    }

    return items;
  };

  // One line on top of the journey: where this client is now.
  const getHistorySummary = (c: any): { text: string; tone: string } => {
    if (c.status === 'Paid') {
      const paid = toTime(c.paidAt);
      const [dy, dm, dd] = String(c.dueDate || '').substring(0, 10).split('-').map(Number);
      if (paid && dy && dm && dd) {
        const late = Math.floor((paid - new Date(dy, dm - 1, dd, 23, 59).getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return { text: late <= 0 ? 'Paid on time' : `Paid ${late} ${late === 1 ? 'day' : 'days'} after the due date`, tone: 'text-emerald-600' };
      }
      return { text: 'Paid', tone: 'text-emerald-600' };
    }
    if (c.status === 'Written off') return { text: 'Written off', tone: 'text-slate-500' };
    const days = getDaysOverdue(c.dueDate);
    if (days > 0 && isStalledClient(c)) return { text: `Stalled · ${days} days overdue`, tone: 'text-orange-600' };
    if (days > 0) return { text: `Waiting for payment · ${days} ${days === 1 ? 'day' : 'days'} overdue`, tone: 'text-rose-600' };
    return { text: 'Waiting for payment', tone: 'text-amber-600' };
  };

  // Written off: the user has given up on this payment. The client leaves
  // the Today list and the totals; "Undo" puts it back to pending.
  // Phone bottom bar: go to a part of the dashboard, like tabs in an app.
  const goMobile = (tab: 'home' | 'clients' | 'blink' | 'settings') => {
    setMobileMenuOpen(false);
    setMobileTab(tab);
    if (tab === 'settings') {
      setActiveTab('settings');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setActiveTab('overview');
    if (tab === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const id = tab === 'clients' ? 'client-list' : 'ask-blink';
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 80);
  };

  // "Ask Blink" buttons on the dashboard (Pro). Free users see the upgrade popup.
  const askBlink = (action: 'priorities' | 'recommend' | 'overdue' | 'summarize') => {
    if (!isPro) {
      setUpgradeModalOpen(true);
      return;
    }
    setRobotActionClientId(null);
    setRobotAction(action);
    setRobotActionNonce((n) => n + 1);
  };

  useEffect(() => {
    setProfileName(user?.displayName || '');
  }, [user]);

  const saveProfileName = async () => {
    const name = profileName.replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!auth.currentUser || name.length < 2) {
      setProfileNotice('Please enter your name or business name.');
      return;
    }
    setProfileSaving(true);
    setProfileNotice('');
    try {
      await updateProfile(auth.currentUser, { displayName: name });
      await updateDoc(doc(db, 'users', auth.currentUser.uid), { name });
      setProfileName(name);
      setProfileNotice('Saved. Your clients will see this name.');
    } catch {
      setProfileNotice('Could not save. Please try again.');
    } finally {
      setProfileSaving(false);
    }
  };

  // Pro: turn the "Sent with DueBlink" email line on or off.
  const toggleHideBrand = async () => {
    if (!isPro) {
      setUpgradeModalOpen(true);
      return;
    }
    if (!auth.currentUser || brandSaving) return;
    const next = !hideBrand;
    setHideBrand(next);
    setBrandSaving(true);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), { hideDueBlinkFooter: next });
    } catch {
      setHideBrand(!next);
    } finally {
      setBrandSaving(false);
    }
  };

  // Mark paid from anywhere (Today, Stalled, Client replies, client list).
  // Shows a banner with "Undo" for a few seconds, in case of a wrong tap.
  const markClientPaid = async (c: any, extra: Record<string, any> = {}) => {
    try {
      await updateDoc(doc(db, 'clients', c.id), {
        status: 'Paid',
        paidAt: new Date().toISOString(),
        ...extra,
        activity: arrayUnion({ type: 'paid', at: new Date().toISOString() }),
      });
      window.dispatchEvent(new Event('clients-updated'));
      if (undoPaidTimer.current) clearTimeout(undoPaidTimer.current);
      setUndoPaidClient(c);
      setSuccessMessage(`${c.name} marked as paid. Reminders stopped.`);
      undoPaidTimer.current = setTimeout(() => {
        setSuccessMessage(null);
        setUndoPaidClient(null);
      }, 7000);
    } catch {
      setErrorMessage('Could not update the client. Please try again.');
      setTimeout(() => setErrorMessage(null), 4000);
    }
  };

  const undoMarkPaid = async () => {
    const c = undoPaidClient;
    if (!c) return;
    if (undoPaidTimer.current) clearTimeout(undoPaidTimer.current);
    setUndoPaidClient(null);
    setSuccessMessage(null);
    try {
      await updateDoc(doc(db, 'clients', c.id), {
        status: 'Pending',
        paidAt: null,
        activity: arrayUnion({ type: 'paid_undo', at: new Date().toISOString() }),
      });
      window.dispatchEvent(new Event('clients-updated'));
    } catch {
      setErrorMessage('Could not undo. Please try again.');
      setTimeout(() => setErrorMessage(null), 4000);
    }
  };

  const markWrittenOff = async (c: any) => {
    const ok = window.confirm(`Mark ${c.name || 'this client'} as written off? It leaves your Today list and totals. You can undo this from the client list.`);
    if (!ok) return;
    try {
      await updateDoc(doc(db, 'clients', c.id), {
        status: 'Written off',
        writtenOffAt: new Date().toISOString(),
        automatedReminders: false,
        automationStatus: 'off',
        activity: arrayUnion({ type: 'written_off', at: new Date().toISOString() }),
      });
      window.dispatchEvent(new Event('clients-updated'));
    } catch {
      setErrorMessage('Could not update the client. Please try again.');
      setTimeout(() => setErrorMessage(null), 4000);
    }
  };

  const undoWrittenOff = async (c: any) => {
    try {
      await updateDoc(doc(db, 'clients', c.id), {
        status: 'Pending',
        writtenOffAt: null,
        activity: arrayUnion({ type: 'written_off_undo', at: new Date().toISOString() }),
      });
      window.dispatchEvent(new Event('clients-updated'));
    } catch {
      setErrorMessage('Could not update the client. Please try again.');
      setTimeout(() => setErrorMessage(null), 4000);
    }
  };

  // The "You can pay here" line, in the client's language.
  const tapLinkLine = (c: any) => {
    if (!c.paymentLink) return '';
    const label: Record<string, string> = {
      english: 'You can pay here:',
      hinglish: 'Yahan pay kar sakte hain:',
      hindi: 'यहाँ भुगतान कर सकते हैं:',
      marathi: 'येथे पेमेंट करू शकता:',
    };
    return `\n\n${label[normalizeLanguage(c.language)]} ${c.paymentLink}`;
  };

  const buildTapMessage = (c: any, days: number, forceStage?: string) => {
    const stage = forceStage || getTodayStage(c, days).label;
    // Firm final reminder extras (set per client in Add/Edit Client).
    // What the payment is for, e.g. "Website design" (never an invoice number).
    const work = String(c.workDescription || '').replace(/\s+/g, ' ').trim();
    const lateFee = String(c.lateFee || '').trim();
    const msme = msmeApplies(c);
    const language = normalizeLanguage(c.language);
    const firstName = String(c.name || '').trim().split(' ')[0];
    const amount = formatAmountWithCurrency(c.amount, c.currency);
    // "₹25,000 (Website design)" in Hinglish, Hindi and Marathi.
    const amountFor = work ? `${amount} (${work})` : amount;
    // "₹25,000 for Website design" in English.
    const forWork = work ? ` for ${work}` : '';
    const ownerName = String(user?.displayName || '').trim();
    const link = tapLinkLine(c);

    // Deadline 3 days from today, written for the client's language
    // (Marathi with normal 0-9 digits, to match the amount).
    const dateLocale = language === 'hindi' ? 'hi-IN' : language === 'marathi' ? 'mr-IN-u-nu-latn' : 'en-IN';
    const deadline = new Intl.DateTimeFormat(dateLocale, {
      timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long',
    }).format(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000));

    // ---------- Hinglish ----------
    if (language === 'hinglish') {
      const hi = firstName ? `Hi ${firstName}` : 'Hi';
      const late = days <= 0 ? 'aaj due hai' : `ab ${days} din se overdue hai`;
      const sign = ownerName ? `\n\nThanks,\n${ownerName}` : '\n\nThanks!';
      if (stage === 'Stalled') {
        return {
          subject: 'Pending payment ke baare mein baat karein?',
          text: `${hi}, ${amountFor} ke pending payment ke baare mein check karna tha. Agar ek saath dena mushkil ho, toh do hisson mein bhi de sakte hain. Is hafte ek chhoti si call kar lein?${link}${sign}`,
        };
      }
      if (stage === 'Final reminder') {
        const fee = lateFee ? ` Agreement ke hisaab se ${lateFee} late fee lagegi.` : '';
        const msmeLine = msme ? ' Udyam (MSME) registered supplier hone ke naate, MSMED Act, 2006 ke tahat late payment par interest lagta hai.' : '';
        return {
          subject: `Final reminder: ${amount} ka payment overdue`,
          text: `${hi}, ${amountFor} ka payment ${late}, aur pichhle reminders ke baad bhi abhi tak nahi mila hai. Is baare mein yeh mera aakhri message hai. Please ${deadline} tak payment clear kar dijiye. Tab tak payment ya jawab nahi aaya, toh phir call pe baat karte hain, aur aage formal steps lene pad sakte hain.${fee}${msmeLine} Kaam ya amount mein koi problem ho toh reply karke bata dijiye.${link}${sign}`,
        };
      }
      if (stage === 'Follow-up') {
        return {
          subject: `Follow-up: ${amount} ka payment`,
          text: `${hi}, ${amountFor} ka payment ${late}. Kya is hafte clear ho jayega? Nahi toh bas ek date bata dijiye. Agar already bhej diya hai, toh bata dijiye.${link}${sign}`,
        };
      }
      return {
        subject: days <= 0 ? `${amount} ka payment aaj due hai` : `Reminder: ${amount} ka payment`,
        text: `${hi}, umeed hai sab badhiya hai! Bas ek chhota sa reminder: ${amountFor} ka payment ${late}. Ho jaaye toh please bata dijiye. Agar already bhej diya hai, toh bas bata dijiye.${link}${sign}`,
      };
    }

    // ---------- Hindi ----------
    if (language === 'hindi') {
      const hi = firstName ? `नमस्ते ${firstName} जी` : 'नमस्ते';
      const late = days <= 0 ? 'आज देय है' : `अब ${days} दिन से बकाया है`;
      const sign = ownerName ? `\n\nधन्यवाद,\n${ownerName}` : '\n\nधन्यवाद!';
      if (stage === 'Stalled') {
        return {
          subject: 'बकाया भुगतान के बारे में बात करें?',
          text: `${hi}, ${amountFor} के बकाया भुगतान के बारे में पूछना था। अगर एक साथ देना मुश्किल हो, तो दो हिस्सों में भी दे सकते हैं। क्या इस हफ़्ते एक छोटी सी कॉल कर सकते हैं?${link}${sign}`,
        };
      }
      if (stage === 'Final reminder') {
        const fee = lateFee ? ` तय शर्तों के अनुसार ${lateFee} लेट फ़ीस लागू होगी।` : '';
        const msmeLine = msme ? ' Udyam (MSME) पंजीकृत सप्लायर होने के नाते, MSMED Act, 2006 के तहत देर से भुगतान पर ब्याज लगता है।' : '';
        return {
          subject: `अंतिम रिमाइंडर: ${amount} का भुगतान बकाया`,
          text: `${hi}, ${amountFor} का भुगतान ${late}, और पिछले रिमाइंडर के बाद भी अभी तक नहीं मिला है। इस बारे में यह मेरा आख़िरी संदेश है। कृपया ${deadline} तक भुगतान कर दीजिए। तब तक भुगतान या जवाब नहीं मिला, तो फिर फ़ोन पर बात करेंगे, और आगे औपचारिक कदम उठाने पड़ सकते हैं।${fee}${msmeLine} काम या रकम में कोई समस्या हो तो कृपया जवाब देकर बताइए।${link}${sign}`,
        };
      }
      if (stage === 'Follow-up') {
        return {
          subject: `फ़ॉलो-अप: ${amount} का भुगतान`,
          text: `${hi}, ${amountFor} का भुगतान ${late}। क्या इस हफ़्ते भुगतान हो जाएगा? नहीं तो कृपया एक तारीख बता दीजिए। अगर भुगतान भेज दिया है, तो बस बता दीजिए।${link}${sign}`,
        };
      }
      return {
        subject: days <= 0 ? `${amount} का भुगतान आज देय है` : `रिमाइंडर: ${amount} का भुगतान`,
        text: `${hi}, आशा है आप ठीक हैं! बस एक छोटा सा रिमाइंडर: ${amountFor} का भुगतान ${late}। भुगतान हो जाए तो कृपया बता दीजिए। अगर पहले ही भेज दिया है, तो बस बता दीजिए।${link}${sign}`,
      };
    }

    // ---------- Marathi ----------
    if (language === 'marathi') {
      const hi = firstName ? `नमस्कार ${firstName}` : 'नमस्कार';
      const late = days <= 0 ? 'आज देय आहे' : `आता ${days} ${days === 1 ? 'दिवसापासून' : 'दिवसांपासून'} थकित आहे`;
      const sign = ownerName ? `\n\nधन्यवाद,\n${ownerName}` : '\n\nधन्यवाद!';
      if (stage === 'Stalled') {
        return {
          subject: 'थकित पेमेंटबद्दल बोलूया का?',
          text: `${hi}, ${amountFor} च्या थकित पेमेंटबद्दल विचारायचे होते. एकदम पूर्ण रक्कम देणे अवघड असेल, तर दोन भागांतही देऊ शकता. या आठवड्यात एक छोटा कॉल करूया का?${link}${sign}`,
        };
      }
      if (stage === 'Final reminder') {
        const fee = lateFee ? ` ठरल्याप्रमाणे ${lateFee} लेट फी लागू होईल.` : '';
        const msmeLine = msme ? ' Udyam (MSME) नोंदणीकृत पुरवठादार म्हणून, MSMED Act, 2006 नुसार उशिरा पेमेंटवर व्याज लागू होते.' : '';
        return {
          subject: `अंतिम रिमाइंडर: ${amount} चे पेमेंट थकित`,
          text: `${hi}, ${amountFor} चे पेमेंट ${late}, आणि आधीच्या रिमाइंडरनंतरही अजून मिळालेले नाही. याबद्दल हा माझा शेवटचा मेसेज आहे. कृपया ${deadline} पर्यंत पेमेंट करा. तोपर्यंत पेमेंट किंवा उत्तर न मिळाल्यास फोनवर बोलू, आणि पुढे औपचारिक पावले उचलावी लागू शकतात.${fee}${msmeLine} कामात किंवा रकमेत काही अडचण असल्यास कृपया उत्तर देऊन कळवा.${link}${sign}`,
        };
      }
      if (stage === 'Follow-up') {
        return {
          subject: `फॉलो-अप: ${amount} चे पेमेंट`,
          text: `${hi}, ${amountFor} चे पेमेंट ${late}. या आठवड्यात पेमेंट होईल का? नाहीतर कृपया एक तारीख कळवा. पेमेंट आधीच पाठवले असेल, तर फक्त कळवा.${link}${sign}`,
        };
      }
      return {
        subject: days <= 0 ? `${amount} चे पेमेंट आज देय आहे` : `रिमाइंडर: ${amount} चे पेमेंट`,
        text: `${hi}, आशा आहे तुम्ही बरे आहात! फक्त एक छोटेसे रिमाइंडर: ${amountFor} चे पेमेंट ${late}. पेमेंट झाल्यावर कृपया कळवा. आधीच पाठवले असेल, तर फक्त कळवा.${link}${sign}`,
      };
    }

    // ---------- English ----------
    const name = firstName || 'there';
    const late = days <= 0 ? 'due today' : `now ${days} ${days === 1 ? 'day' : 'days'} overdue`;
    const sign = ownerName ? `\n\nThanks,\n${ownerName}` : '\n\nThanks!';

    if (stage === 'Stalled') {
      return {
        subject: 'Can we sort out the pending payment?',
        text: `Hi ${name}, I wanted to check in about the pending payment of ${amount}${forWork}. If paying it all at once is difficult, I'm happy to split it into two parts. Could we have a quick call this week to sort it out?${link}${sign}`,
      };
    }
    if (stage === 'Final reminder') {
      const fee = lateFee ? ` As agreed, a late fee of ${lateFee} applies.` : '';
      const msmeLine = msme ? ' As a Udyam (MSME) registered supplier, delayed payments carry interest under the MSMED Act, 2006.' : '';
      return {
        subject: `Last reminder: ${amount} payment${forWork}`,
        text: `Hi ${name}, this is my last message about the payment of ${amount}${forWork}, which is ${late}. Please clear it by ${deadline}. If I don't hear back by then, I'll give you a call to sort it out, and we may need to take formal next steps.${fee}${msmeLine} If there's an issue with the work or the amount, just reply and let me know.${link}${sign}`,
      };
    }
    if (stage === 'Follow-up') {
      return {
        subject: `Following up on the ${amount} payment${forWork}`,
        text: `Hi ${name}, following up on the payment of ${amount}${forWork}, which is ${late}. Could you clear it this week, or reply with the date I can expect it? If it's already been sent, just let me know.${link}${sign}`,
      };
    }
    return {
      subject: work ? `Payment for ${work}` : days <= 0 ? `Payment of ${amount} due today` : `Reminder: payment of ${amount}`,
      text: `Hi ${name}, hope you're doing well! Just a quick reminder that the payment of ${amount}${forWork} is ${late}. Could you let me know once it's done? If it's already on its way, just ignore this.${link}${sign}`,
    };
  };

  const getClientPhone = (c: any): string => {
    let phone = String(c.whatsapp || c.phone || '').replace(/\D/g, '');
    if (phone.length === 10) phone = `91${phone}`; // 10 digits = Indian number
    return phone;
  };

  // Which button is busy writing an AI message, e.g. "abc123-whatsapp".
  const [tapWriting, setTapWriting] = useState<string | null>(null);

  // Pro users: Blink AI writes a fresh message for this client and stage.
  // Free users (or if the AI fails): the ready-made template above.
  const getAiTapMessage = async (c: any, days: number, channel: 'whatsapp' | 'sms' | 'email', forceStage?: string) => {
    const stage = forceStage || getTodayStage(c, days).label;
    const stageGuide: Record<string, { tone: string; note: string }> = {
      'First reminder': { tone: 'gentle', note: 'This is the FIRST reminder. Friendly, assume they forgot.' },
      'Follow-up': { tone: 'professional', note: 'This is a FOLLOW-UP. One reminder was already sent. Be direct and ask for a payment date.' },
      'Final reminder': { tone: 'firm', note: 'This is the FINAL reminder. Two reminders were ignored. Be firm, give a clear deadline 3 days from today, stay respectful.' },
      'Stalled': { tone: 'professional', note: 'Reminders are being ignored. Do not demand the full amount again. Offer to split the payment, ask what is blocking it, and suggest a short call.' },
    };
    const guide = stageGuide[stage] || stageGuide['First reminder'];

    const idToken = await user?.getIdToken();
    if (!idToken) throw new Error('Not signed in');

    // Earlier messages to this client, so the new one is worded differently.
    const previousReminders = (Array.isArray(c.reminderHistory) ? c.reminderHistory : [])
      .filter((r: any) => r && (r.message || r.email_body))
      .slice(-5)
      .map((r: any) => ({
        email_subject: r.email_subject || '',
        email_body: r.email_body || (r.channel === 'email' ? r.message : '') || '',
        whatsapp_message: r.channel === 'whatsapp' ? r.message || '' : '',
        sms_text: r.channel === 'sms' ? r.message || '' : '',
      }));

    const response = await fetch('/api/generate-reminder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({
        clientName: String(c.name || '').trim(),
        amount: c.amount,
        currency: c.currency,
        daysOverdue: Math.max(0, days),
        // What the payment is for and when it was due (no invoice numbers).
        workDescription: c.workDescription || '',
        dueDate: c.dueDate || '',
        stage: stage === 'Final reminder' ? 'final' : stage === 'Stalled' ? 'stalled' : stage === 'Follow-up' ? 'follow-up' : 'first',
        tone: guide.tone,
        language: normalizeLanguage(c.language),
        variationInstruction: `${guide.note} The payment is ${days <= 0 ? 'due today' : `${days} days overdue`}.${stage === 'Final reminder' ? finalReminderNote(c) : ''}`,
        previousReminders,
      }),
    });
    if (!response.ok) throw new Error('AI message failed');

    const data = await response.json();
    const link = tapLinkLine(c);

    if (channel === 'email') {
      if (!data.email_body) throw new Error('Empty email');
      return { subject: data.email_subject || buildTapMessage(c, days, forceStage).subject, text: `${data.email_body}${link}` };
    }
    const text = channel === 'sms' ? data.sms_text : data.whatsapp_message;
    if (!text) throw new Error('Empty message');
    return { subject: '', text: `${text}${link}` };
  };

  // forceStage: 'Final reminder' sends the formal final notice (from the
  // "What to do next" card), whatever stage the client is at.
  // The client's Pay or Reply link, added to every tap-to-send message.
  // Asked once per client, then remembered. No link (offline, error):
  // the message is sent without it.
  const getReplyLink = async (c: any): Promise<string> => {
    if (replyLinksRef.current[c.id]) return replyLinksRef.current[c.id];
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) return '';
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const response = await fetch('/api/reply-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ clientId: c.id }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const data = await response.json().catch(() => ({}));
      if (response.ok && typeof data.url === 'string') {
        replyLinksRef.current[c.id] = data.url;
        return data.url;
      }
    } catch {
      // no link this time
    }
    return '';
  };

  const replyLinkLine = (c: any, url: string) => {
    const lang = normalizeLanguage(c.language);
    const label =
      lang === 'hindi' ? 'भुगतान करें या एक टैप में जवाब दें'
        : lang === 'marathi' ? 'पेमेंट करा किंवा एका टॅपमध्ये उत्तर द्या'
          : lang === 'hinglish' ? 'Payment karein ya ek tap mein reply karein'
            : 'Pay or reply in one tap';
    return `\n\n${label}: ${url}`;
  };

  const sendTapReminder = async (c: any, channel: 'whatsapp' | 'sms' | 'email', forceStage?: string) => {
    if (tapWriting) return;

    const days = getDaysOverdue(c.dueDate);
    const phone = getClientPhone(c);

    // Open the WhatsApp tab straight away (phones block tabs opened
    // after waiting), then fill in the address once the message is ready.
    const whatsappTab = channel === 'whatsapp' ? window.open('', '_blank') : null;
    if (whatsappTab) whatsappTab.opener = null;

    let message = buildTapMessage(c, days, forceStage);
    let usedAi = false;
    // Ask for the reply link at the same time as the message.
    const replyLinkPromise = getReplyLink(c);

    if (isPro) {
      setTapWriting(`${c.id}-${channel}${forceStage ? '-final' : ''}`);
      try {
        message = await getAiTapMessage(c, days, channel, forceStage);
        usedAi = true;
      } catch {
        // Keep the ready-made template so the user can still send.
      } finally {
        setTapWriting(null);
      }
    }

    const replyLink = await replyLinkPromise;
    const { subject } = message;
    const text = replyLink ? `${message.text.trimEnd()}${replyLinkLine(c, replyLink)}` : message.text;
    track('send_reminder', {
      channel,
      written_by: usedAi ? 'ai' : 'template',
      final_notice: forceStage === 'Final reminder',
    });

    if (channel === 'whatsapp') {
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
      if (whatsappTab) whatsappTab.location.href = url;
      else window.open(url, '_blank', 'noopener,noreferrer');
    } else if (channel === 'sms') {
      // "sms:+number?&body=" works on both Android and iPhone.
      window.location.href = `sms:+${phone}?&body=${encodeURIComponent(text)}`;
    } else {
      window.location.href = `mailto:${String(c.email || '').trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    }

    const channelName = channel === 'whatsapp' ? 'WhatsApp' : channel === 'sms' ? 'SMS' : 'email';
    const kind =
      forceStage === 'Final reminder'
        ? 'final_notice'
        : getTodayStage(c, days).label === 'Stalled'
          ? 'split_offer'
          : 'reminder';

    try {
      await updateDoc(doc(db, 'clients', c.id), {
        reminderHistory: arrayUnion({
          type: 'manual',
          kind,
          channel,
          sentAt: new Date().toISOString(),
          label: kind === 'final_notice'
            ? `Formal final notice sent (${channelName})`
            : kind === 'split_offer'
              ? `Split-payment offer sent (${channelName})`
              : channel === 'whatsapp' ? 'Manual WhatsApp sent' : channel === 'sms' ? 'Manual SMS sent' : 'Manual email sent',
          message: text,
          ...(channel === 'email' ? { email_subject: subject, email_body: text } : {}),
          writtenBy: usedAi ? 'ai' : 'template',
        }),
      });
      window.dispatchEvent(new Event('clients-updated'));
    } catch {
      // If saving fails, the message still opened; the user can send again later.
    }
  };

  // ============================================================
  // PAY OR REPLY — what the client answered on their reply page.
  // ============================================================
  const indiaTodayText = () =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  // true = DueBlink waits: the client said "paid" or "problem" and the
  // owner hasn't acted yet, or the client's promised date hasn't come.
  const isOnHold = (c: any) => {
    if (c.followUpHold === 'paid' || c.followUpHold === 'issue') return true;
    return c.followUpHold === 'promise' && !!c.holdUntil && String(c.holdUntil) >= indiaTodayText();
  };

  const isPromiseMissed = (c: any) =>
    c.followUpHold === 'promise' && !!c.holdUntil && String(c.holdUntil) < indiaTodayText();

  // Answers the owner still needs to see or act on.
  const replyClients = clients.filter(
    (c) =>
      c.status === 'Pending' &&
      (c.followUpHold === 'paid' ||
        c.followUpHold === 'issue' ||
        (c.followUpHold === 'promise' && (!c.clientResponseSeen || isPromiseMissed(c))))
  );

  // "Got it" on a promise keeps the pause; anything else ends it, so
  // reminders (automatic and in Today) carry on as normal.
  const handleReply = async (c: any, keepPromise: boolean) => {
    try {
      await updateDoc(doc(db, 'clients', c.id), keepPromise
        ? { clientResponseSeen: true }
        : { followUpHold: '', holdUntil: null, clientResponseSeen: true });
      window.dispatchEvent(new Event('clients-updated'));
    } catch {
      // Not saved: the card simply stays until the next try.
    }
  };

  const shortDate = (iso: string) => {
    const [y, m, d] = String(iso || '').slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return '';
    return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(Date.UTC(y, m - 1, d)));
  };

  const todayClients = clients
    .filter((c) => {
      if (c.status !== 'Pending' || !c.dueDate) return false;
      const dueText = String(c.dueDate).substring(0, 10);
      const todayText = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
      if (dueText > todayText) return false; // not due yet
      if (isStalledClient(c)) return false; // shown in the Stalled card instead
      if (isOnHold(c)) return false; // the client answered: wait, or see "Client replies"
      const last = getLastReminderDaysAgo(c);
      return last === null || last >= 2;
    })
    .sort((a, b) => getDaysOverdue(b.dueDate) - getDaysOverdue(a.dueDate))
    .slice(0, 5);

  // Stalled card: once a week. A client comes back 7 days after the last
  // message sent to them or after "Done for this week", whichever is later.
  const stalledClients = clients
    .filter((c) => {
      if (c.status !== 'Pending' || !c.dueDate) return false;
      if (getDaysOverdue(c.dueDate) <= 0) return false;
      if (!isStalledClient(c)) return false;
      if (isOnHold(c)) return false;
      const recent = [getLastReminderDaysAgo(c), daysSinceDate(c.stalledCheckedAt)].filter(
        (n): n is number => n !== null
      );
      return recent.length === 0 || Math.min(...recent) >= STALLED_EVERY_DAYS;
    })
    .sort((a, b) => getDaysOverdue(b.dueDate) - getDaysOverdue(a.dueDate));

  const filteredAndSortedClients = clients.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        (c.company && c.company.toLowerCase().includes(searchQuery.toLowerCase())) ||
                        (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (!matchesSearch) return false;

    if (statusFilter === 'All') return true;
    
    const isOverdue = c.status === 'Pending' && getDaysOverdue(c.dueDate) > 0;

    if (statusFilter === 'Paid') return c.status === 'Paid';
    if (statusFilter === 'Pending') return c.status === 'Pending' && !isOverdue;
    if (statusFilter === 'Overdue') return c.status === 'Pending' && isOverdue;

    return true;
  }).sort((a, b) => {
    // Most urgent first: overdue (most days late first), then unpaid by
    // nearest due date, then paid clients last.
    const group = (c: any) =>
      c.status === 'Paid' ? 2 : getDaysOverdue(c.dueDate) > 0 ? 0 : 1;
    const ga = group(a);
    const gb = group(b);
    if (ga !== gb) return ga - gb;
    if (ga === 0) return getDaysOverdue(b.dueDate) - getDaysOverdue(a.dueDate);
    if (ga === 1) return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  // Saves the first late invoice in 3 fields. Email, phone, invoice
  // number and payment link can be added later with Edit.
  const handleAddFirstInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || firstSaving) return;

    if (!firstName.trim() || !firstAmount.trim() || !firstDueDate) {
      setFirstError('Please fill in the client, amount and due date.');
      return;
    }

    setFirstError('');
    setFirstSaving(true);
    try {
      await addDoc(collection(db, 'clients'), {
        userId: user.uid,
        name: firstName.trim(),
        company: '',
        email: '',
        whatsapp: '',
        amount: firstAmount,
        dueDate: firstDueDate,
        workDescription: '',
        paymentLink: '',
        currency: firstCurrency,
        automatedReminders: false,
        automationStatus: 'off',
        status: 'Pending',
        createdAt: serverTimestamp(),
        reminderHistory: [],
      });
      track('add_client', { from: 'first_invoice_form' });
      setFirstName('');
      setFirstAmount('');
      setFirstDueDate('');
      window.dispatchEvent(new Event('clients-updated'));
    } catch (error) {
      console.error('Could not add first invoice:', error);
      setFirstError('Could not save. Please try again.');
    } finally {
      setFirstSaving(false);
    }
  };

  // Premium loading screen: three brand-coloured dots rising and
  // falling in a smooth wave. No images, no spinner.
  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6" suppressHydrationWarning={true}>
      <div className="flex items-end gap-2.5 h-8" suppressHydrationWarning={true}>
        {['#245B92', '#2289A8', '#20B8BE'].map((color, i) => (
          <motion.span
            key={color}
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: color, boxShadow: `0 6px 14px -4px ${color}99` }}
            animate={{ y: [0, -12, 0], scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut', delay: i * 0.16 }}
          />
        ))}
      </div>

      <p className="mt-5 text-sm font-semibold text-slate-400" suppressHydrationWarning={true}>
        Loading your dashboard
      </p>
    </div>
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="min-h-screen bg-white text-[#0F172A] antialiased selection:bg-[#20B8BE]/25 transition-colors duration-150" 
      suppressHydrationWarning={true}
    >
      <AddClientModal 
        isOpen={isModalOpen} 
        onClose={() => { 
          setIsModalOpen(false); 
          setClientToEdit(null); 
        }} 
        user={user}
        isPro={isPro}
        clientToEdit={clientToEdit}
      />
      
      <AnimatePresence>
        {upgradeModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs" suppressHydrationWarning={true}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 text-center space-y-6 relative text-slate-900"
              suppressHydrationWarning={true}
            >
              <motion.button 
                whileHover={{ rotate: 90, scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
                onClick={() => setUpgradeModalOpen(false)} 
                className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-full bg-slate-50 transition-colors"
              >
                <X size={20} />
              </motion.button>

              <div className="w-16 h-16 bg-blue-50 text-[#245B92] rounded-2xl flex items-center justify-center mx-auto shadow-inner" suppressHydrationWarning={true}>
                <Sparkles size={32} />
              </div>

              <div className="space-y-2" suppressHydrationWarning={true}>
                <h3 className="text-xl font-black text-slate-900" suppressHydrationWarning={true}>{wasPro ? 'Renew DueBlink Pro' : 'Upgrade to DueBlink Pro'}</h3>
                <p className="text-sm font-medium text-slate-500 leading-relaxed" suppressHydrationWarning={true}>
                  {wasPro
                    ? <>Your Pro plan has ended. Renew to get <span className="font-bold text-slate-700">automatic follow-ups</span> and the Blink writer back.</>
                    : <>With Pro, DueBlink sends <span className="font-bold text-slate-700">automatic follow-ups</span> (a heads-up 3 days before, then day 0, 7 and 14), and Blink writes each one for the right stage.</>}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2" suppressHydrationWarning={true}>
                <motion.button 
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setUpgradeModalOpen(false)} 
                  className="flex-1 py-3.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shadow-3xs"
                  suppressHydrationWarning={true}
                >
                  Maybe Later
                </motion.button>
                <motion.button 
                  whileHover={{ y: -1, boxShadow: '0 4px 12px rgba(36,91,146,0.25)' }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setUpgradeModalOpen(false);
                    router.push('/pricing');
                  }} 
                  className="flex-1 py-3.5 rounded-xl text-white font-bold text-xs shadow-md transition-shadow cursor-pointer flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                  suppressHydrationWarning={true}
                >
                  {wasPro ? 'Renew Now 🚀' : 'Upgrade Now 🚀'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {cancelModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs" suppressHydrationWarning={true}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 text-center space-y-6"
              suppressHydrationWarning={true}
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto shadow-inner" suppressHydrationWarning={true}>
                <AlertTriangle size={32} />
              </div>

              <div className="space-y-2" suppressHydrationWarning={true}>
                <h3 className="text-xl font-black text-slate-900" suppressHydrationWarning={true}>Cancel Pro Subscription?</h3>
                <p className="text-sm font-medium text-slate-500 leading-relaxed" suppressHydrationWarning={true}>
                  Are you sure you want to cancel? You will lose <span className="font-bold text-slate-700">automatic follow-ups</span> and the Blink writer.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2" suppressHydrationWarning={true}>
                <motion.button 
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setCancelModalOpen(false)} 
                  className="flex-1 py-3.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shadow-3xs"
                  suppressHydrationWarning={true}
                >
                  Keep Pro Plan ✨
                </motion.button>
                <motion.button 
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleCancelSubscription} 
                  disabled={loading}
                  className="flex-1 py-3.5 rounded-xl bg-red-600 text-white font-bold text-xs shadow-md hover:bg-red-700 transition-colors cursor-pointer flex items-center justify-center gap-2"
                  suppressHydrationWarning={true}
                >
                  {loading ? <Loader2 className="animate-spin" size={14} /> : 'Yes, Cancel Plan'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {clientToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs" suppressHydrationWarning={true}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl border border-slate-100 text-center space-y-4"
              suppressHydrationWarning={true}
            >
              <div className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto shadow-inner" suppressHydrationWarning={true}>
                <AlertTriangle size={28} />
              </div>
              <div suppressHydrationWarning={true}>
                <h3 className="text-lg font-black text-slate-900" suppressHydrationWarning={true}>Delete Client</h3>
                <p className="text-xs text-slate-500 mt-1" suppressHydrationWarning={true}>Are you sure you want to delete <span className="font-bold text-slate-700" suppressHydrationWarning={true}>{clientToDelete.name}</span>? This action cannot be undone.</p>
              </div>
              <div className="flex gap-3 pt-2" suppressHydrationWarning={true}>
                <motion.button 
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setClientToDelete(null)} 
                  className="flex-1 py-3 rounded-xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  suppressHydrationWarning={true}
                >
                  Cancel
                </motion.button>
                <motion.button 
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={confirmDeleteClient} 
                  className="flex-1 py-3 rounded-xl bg-red-600 text-white font-bold text-xs shadow-md hover:bg-red-700 transition-colors cursor-pointer"
                  suppressHydrationWarning={true}
                >
                  Yes, Delete
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <FloatingRobot 
        clients={clients}
        isPro={isPro}
        externalAction={robotAction}
        externalActionClientId={robotActionClientId}
        externalActionNonce={robotActionNonce}
        onProcessingChange={setIsRobotProcessing}
        recommendation={recommendation ? { id: recommendation.id, name: recommendation.name, amount: recommendation.amount, currency: recommendation.currency, daysOverdue: getRecommendationDaysOverdue(recommendation) } : null} 
        onOpenAddClient={() => { setClientToEdit(null); setIsModalOpen(true); }}
        hideLauncher
      />

      {/* FLOATING NAVBAR — a glass bar that floats over the page on every screen size */}
      <nav className="sticky top-0 z-50 w-full bg-white border-b border-slate-200/70 shadow-[0_1px_12px_rgba(15,23,42,0.04)]" suppressHydrationWarning={true}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between" suppressHydrationWarning={true}>
          
          <motion.div 
            whileHover={{ scale: 1.02 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="flex items-center justify-start cursor-pointer h-12 sm:h-14 w-[380px] sm:w-[500px] overflow-hidden relative select-none" 
            onClick={() => router.push('/')} 
            suppressHydrationWarning={true}
          >
            <Image src="/logo.png" alt="DueBlink Logo" width={500} height={112} priority className="h-28 w-full max-w-none shrink-0 object-contain object-left" />
          </motion.div>

          <div className="hidden md:flex items-center gap-8" suppressHydrationWarning={true}>
            <div className="flex items-center gap-6 text-sm font-bold text-slate-600" suppressHydrationWarning={true}>
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveTab('overview')} 
                className={`relative py-2 px-3 transition-colors duration-150 cursor-pointer font-bold group ${activeTab === 'overview' ? 'text-[#245B92]' : 'text-slate-600 hover:text-[#245B92]'}`}
                suppressHydrationWarning={true}
              >
                <span suppressHydrationWarning={true}>Dashboard</span>
                {activeTab === 'overview' && (
                  <motion.div layoutId="navIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#245B92] to-[#20B8BE] rounded-full" transition={{ duration: 0.2, ease: "easeOut" }} suppressHydrationWarning={true} />
                )}
              </motion.button>

              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => router.push('/pricing')} 
                className="relative py-2 px-3 transition-colors duration-150 cursor-pointer font-bold text-slate-600 hover:text-[#245B92]"
                suppressHydrationWarning={true}
              >
                <span suppressHydrationWarning={true}>Pricing</span>
              </motion.button>

              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveTab('settings')} 
                className={`relative py-2 px-3 whitespace-nowrap transition-colors duration-150 cursor-pointer font-bold group ${activeTab === 'settings' ? 'text-[#245B92]' : 'text-slate-600 hover:text-[#245B92]'}`}
                suppressHydrationWarning={true}
              >
                <span suppressHydrationWarning={true}>Account & Settings</span>
                {activeTab === 'settings' && (
                  <motion.div layoutId="navIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#245B92] to-[#20B8BE] rounded-full" transition={{ duration: 0.2, ease: "easeOut" }} suppressHydrationWarning={true} />
                )}
              </motion.button>
            </div>

            <div className="flex items-center gap-4" suppressHydrationWarning={true}>
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15 }}
                onClick={handleLogout} 
                className="text-sm font-bold text-slate-600 hover:text-red-600 cursor-pointer transition py-2 px-3 rounded-xl hover:bg-slate-50" 
                suppressHydrationWarning={true}
              >
                Logout
              </motion.button>
            </div>
          </div>

          <div className="hidden items-center" suppressHydrationWarning={true}>
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#245B92]/40"
              aria-label="Toggle Menu"
              suppressHydrationWarning={true}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </motion.button>
          </div>
        </div>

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
                <button onClick={() => { setActiveTab('overview'); setMobileMenuOpen(false); }} className="text-left py-2 px-3 rounded-lg transition font-bold text-slate-700 hover:bg-slate-50">Dashboard</button>
                <button onClick={() => { router.push('/pricing'); setMobileMenuOpen(false); }} className="text-left py-2 px-3 rounded-lg transition font-bold text-slate-700 hover:bg-slate-50">Pricing</button>
                <button onClick={() => { setActiveTab('settings'); setMobileMenuOpen(false); }} className="text-left py-2 px-3 rounded-lg transition font-bold text-slate-700 hover:bg-slate-50">Account & Settings</button>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-col gap-3">
                <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="w-full py-3 text-center font-bold text-red-600 bg-red-50 rounded-xl hover:bg-red-100 transition">Logout</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-32 md:pb-8 space-y-6 sm:space-y-8" suppressHydrationWarning={true}>
        
        <AnimatePresence>
          {successMessage && (
            <motion.div 
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center justify-between shadow-xs"
              suppressHydrationWarning={true}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold">✓</div>
                <p className="text-xs font-bold tracking-wide">{successMessage}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
              {undoPaidClient && (
                <button type="button" onClick={undoMarkPaid} className="text-xs font-bold text-emerald-700 underline underline-offset-2 hover:text-emerald-900 px-2 py-1 cursor-pointer">
                  Undo
                </button>
              )}
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => { setSuccessMessage(null); setUndoPaidClient(null); }} className="text-emerald-500 hover:text-emerald-700 p-1 cursor-pointer">
                <X size={16} />
              </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {errorMessage && (
            <motion.div 
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl flex items-center justify-between shadow-xs"
              suppressHydrationWarning={true}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                  <AlertTriangle size={16} />
                </div>
                <p className="text-xs font-bold tracking-wide">{errorMessage}</p>
              </div>
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setErrorMessage(null)} className="text-red-500 hover:text-red-700 p-1 cursor-pointer">
                <X size={16} />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {activeTab === 'overview' ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-6 sm:space-y-8"
          >
            {/* Pro ends within 3 days: remind them to renew */}
            {isPro && proExpiresAt && proExpiresAt.getTime() - Date.now() <= 3 * 24 * 60 * 60 * 1000 && proExpiresAt.getTime() > Date.now() && (
              <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4" suppressHydrationWarning={true}>
                <div className="space-y-1" suppressHydrationWarning={true}>
                  <h2 className="text-base sm:text-lg font-black text-amber-900" suppressHydrationWarning={true}>
                    Your Pro ends on {proExpiresAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}
                  </h2>
                  <p className="text-xs sm:text-sm text-amber-800 font-medium" suppressHydrationWarning={true}>
                    After that, automatic reminders and Blink stop. Renew now; the new time is added on top, so you lose no days.
                  </p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={() => router.push('/pricing')}
                  className="w-full sm:w-auto shrink-0 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md transition cursor-pointer whitespace-nowrap"
                  style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                  suppressHydrationWarning={true}
                >
                  Renew Pro
                </motion.button>
              </div>
            )}

            {!isPro && clients.length > 0 && (
              <div className="bg-gradient-to-r from-[#245B92] to-[#20B8BE] rounded-3xl p-6 text-white flex flex-col sm:flex-row justify-between items-center shadow-lg gap-4" suppressHydrationWarning={true}>
                <div className="space-y-1 text-center sm:text-left" suppressHydrationWarning={true}>
                  <h2 className="text-lg font-black tracking-tight" suppressHydrationWarning={true}>{wasPro ? 'Your Pro Plan Has Ended' : 'Let DueBlink Follow Up For You'}</h2>
                  <p className="text-xs text-white/90 font-medium" suppressHydrationWarning={true}>
                    {wasPro
                      ? 'Renew to get automatic follow-ups and the Blink writer back.'
                      : 'Pro sends a heads-up 3 days before, then follow-ups on day 0, 7 and 14, and Blink writes each one for the right stage.'}
                  </p>
                </div>
                <motion.button 
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setUpgradeModalOpen(true)}
                  className="bg-white text-slate-900 px-6 py-3 rounded-xl font-bold text-xs shadow-md hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                  suppressHydrationWarning={true}
                >
                  {wasPro ? 'Renew Pro 🚀' : 'Upgrade to Pro 🚀'}
                </motion.button>
              </div>
            )}

            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4" suppressHydrationWarning={true}>
              <div className="space-y-1.5" suppressHydrationWarning={true}>
                <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight" suppressHydrationWarning={true}>
                  {getGreeting()}, {getUserDisplayName().split(' ')[0]} 👋
                  {isPro && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      title="You're on DueBlink Pro. Tap to see your plan."
                      className="ml-2 sm:ml-3 align-middle inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full bg-[#245B92] text-white whitespace-nowrap cursor-pointer hover:opacity-90 transition"
                      suppressHydrationWarning={true}
                    >
                      <Crown size={12} suppressHydrationWarning={true} /> PRO
                    </button>
                  )}
                </h1>
                <p className="text-sm text-slate-500 font-medium" suppressHydrationWarning={true}>
                  Here's what needs your attention today.
                </p>
                
              </div>

            </header>

            {/* NEW USER — add the first late invoice in 3 fields */}
            {clients.length === 0 && (
              <section className="p-5 sm:p-8 bg-white border border-[#2BB6A8]/30 rounded-3xl shadow-xs border-l-8 border-l-[#2BB6A8] space-y-5" suppressHydrationWarning={true}>
                <div className="space-y-1" suppressHydrationWarning={true}>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900" suppressHydrationWarning={true}>Add your first late invoice</h2>
                  <p className="text-sm text-slate-500 font-medium" suppressHydrationWarning={true}>
                    Just 3 details. DueBlink tells you when to follow up and writes the reminder.
                  </p>
                </div>

                <form onSubmit={handleAddFirstInvoice} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end gap-3" suppressHydrationWarning={true}>
                  <div className="space-y-1.5" suppressHydrationWarning={true}>
                    <label className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase" suppressHydrationWarning={true}>Client</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Rahul Mehta"
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#245B92] focus:ring-2 focus:ring-[#245B92]/25 transition text-slate-900"
                      suppressHydrationWarning={true}
                    />
                  </div>
                  <div className="space-y-1.5" suppressHydrationWarning={true}>
                    <label className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase" suppressHydrationWarning={true}>Amount ({getCurrencySymbol(firstCurrency).trim()})</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={firstAmount ? Number(firstAmount).toLocaleString(firstCurrency === 'INR' ? 'en-IN' : 'en-US') : ''}
                      onChange={(e) => setFirstAmount(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="25,000"
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#245B92] focus:ring-2 focus:ring-[#245B92]/25 transition text-slate-900"
                      suppressHydrationWarning={true}
                    />
                  </div>
                  <div className="space-y-1.5" suppressHydrationWarning={true}>
                    <label className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase" suppressHydrationWarning={true}>Due date</label>
                    <input
                      type="date"
                      value={firstDueDate}
                      onChange={(e) => setFirstDueDate(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#245B92] focus:ring-2 focus:ring-[#245B92]/25 transition text-slate-700"
                      suppressHydrationWarning={true}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={firstSaving}
                    className="sm:col-span-3 lg:col-span-1 w-full lg:w-auto py-3.5 lg:py-3 px-6 rounded-xl font-bold text-white text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                    suppressHydrationWarning={true}
                  >
                    {firstSaving ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />}
                    {firstSaving ? 'Saving...' : 'Add invoice'}
                  </button>

                  {firstError && (
                    <p className="sm:col-span-3 lg:col-span-4 text-[11px] font-bold text-red-500" suppressHydrationWarning={true}>{firstError}</p>
                  )}
                </form>

                <p className="text-xs text-slate-400 font-medium" suppressHydrationWarning={true}>
                  Email, WhatsApp number and what it&apos;s for are optional. Add them later with Edit.
                </p>
              </section>
            )}

            {/* FESTIVAL NUDGE — "Clear your dues before Diwali", only during a festival */}
            <SeasonalBanner
              pendingCount={pendingCount}
              pendingText={formatTotalsByCurrency(clients.filter((c) => c.status === 'Pending'))}
              targetId="today-list"
            />

            {/* WHAT KIND OF WORK — asked once, one tap, can be skipped */}
            {userType === null && (
              <motion.section
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="p-5 sm:p-6 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-4"
                suppressHydrationWarning={true}
              >
                <div className="flex items-start justify-between gap-3" suppressHydrationWarning={true}>
                  <div suppressHydrationWarning={true}>
                    <h2 className="text-base font-black text-slate-900" suppressHydrationWarning={true}>What kind of work do you do?</h2>
                    <p className="text-xs text-slate-500 font-medium mt-0.5" suppressHydrationWarning={true}>
                      One tap. It helps DueBlink fit your work.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveUserType('skipped')}
                    className="text-xs font-bold text-slate-400 hover:text-slate-600 transition cursor-pointer whitespace-nowrap"
                    suppressHydrationWarning={true}
                  >
                    Skip
                  </button>
                </div>
                <div className="flex flex-wrap gap-2" suppressHydrationWarning={true}>
                  {USER_TYPES.map((t) => (
                    <motion.button
                      key={t.value}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => saveUserType(t.value)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#245B92] bg-white border border-[#245B92]/20 hover:bg-[#245B92]/5 transition cursor-pointer"
                      suppressHydrationWarning={true}
                    >
                      {t.label}
                    </motion.button>
                  ))}
                </div>
              </motion.section>
            )}

            {/* Install DueBlink like an app (phones only, once they have a client) */}
            {clients.length > 0 && <InstallAppCard />}

            {/* CLIENT REPLIES — answers from the Pay or Reply page */}
            {replyClients.length > 0 && (
              <section className="p-5 sm:p-8 bg-white border border-[#245B92]/20 rounded-3xl shadow-xs border-l-8 border-l-[#245B92] space-y-4" suppressHydrationWarning={true}>
                <div className="flex items-center justify-between gap-3" suppressHydrationWarning={true}>
                  <h2 className="text-[10px] font-black text-[#245B92] uppercase tracking-widest" suppressHydrationWarning={true}>Client replies</h2>
                  <span className="text-[11px] font-bold text-slate-500" suppressHydrationWarning={true}>
                    {replyClients.length} {replyClients.length === 1 ? 'answer' : 'answers'}
                  </span>
                </div>
                <div className="space-y-3" suppressHydrationWarning={true}>
                  {replyClients.map((c) => {
                    const r = c.clientResponse || {};
                    const missed = isPromiseMissed(c);
                    const badge =
                      c.followUpHold === 'paid'
                        ? { text: 'Says already paid', cls: 'bg-amber-50 text-amber-700 border border-amber-200' }
                        : c.followUpHold === 'issue'
                          ? { text: 'Has a problem', cls: 'bg-rose-50 text-rose-600 border border-rose-200' }
                          : missed
                            ? { text: `Promise missed (${shortDate(c.holdUntil)})`, cls: 'bg-orange-50 text-orange-600 border border-orange-200' }
                            : { text: `Will pay on ${shortDate(c.holdUntil)}`, cls: 'bg-teal-50 text-teal-700 border border-teal-200' };
                    const advice =
                      c.followUpHold === 'paid'
                        ? 'Check your bank or UPI app. Reminders are paused until you decide.'
                        : c.followUpHold === 'issue'
                          ? 'Automatic reminders are stopped. A quick call usually sorts this out.'
                          : missed
                            ? 'The date has passed. Reminders have started again; ask for a firm new date.'
                            : 'Reminders are paused until that date. If the money doesn\u2019t come, they start again on their own.';
                    const phone = getClientPhone(c);
                    return (
                      <div key={c.id} className="p-4 sm:p-5 border border-slate-100 bg-slate-50/50 rounded-2xl space-y-3" suppressHydrationWarning={true}>
                        <div className="flex items-center gap-2 flex-wrap" suppressHydrationWarning={true}>
                          <p className="font-bold text-base text-slate-900" suppressHydrationWarning={true}>{c.name}</p>
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${badge.cls}`} suppressHydrationWarning={true}>{badge.text}</span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium" suppressHydrationWarning={true}>
                          {formatAmountWithCurrency(c.amount, c.currency)}{c.workDescription ? ` · ${c.workDescription}` : ''}
                        </p>
                        {r.note && (
                          <p className="text-sm text-slate-700 bg-white border border-slate-100 rounded-xl px-3 py-2" suppressHydrationWarning={true}>
                            &ldquo;{r.note}&rdquo;
                          </p>
                        )}
                        <p className="text-sm text-slate-700 font-medium" suppressHydrationWarning={true}>{advice}</p>
                        <div className="flex flex-wrap gap-2" suppressHydrationWarning={true}>
                          {c.followUpHold === 'paid' && (
                            <>
                              <motion.button
                                whileTap={{ scale: 0.97 }}
                                onClick={() => markClientPaid(c, { followUpHold: '', holdUntil: null, clientResponseSeen: true })}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm hover:opacity-95 transition cursor-pointer"
                                style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                                suppressHydrationWarning={true}
                              >
                                <CheckCircle2 size={14} /> Money received, mark paid
                              </motion.button>
                              <motion.button whileTap={{ scale: 0.97 }} onClick={() => handleReply(c, false)} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition cursor-pointer" suppressHydrationWarning={true}>
                                Not received, resume reminders
                              </motion.button>
                            </>
                          )}
                          {c.followUpHold === 'issue' && (
                            <>
                              {phone && (
                                <a href={`tel:+${phone}`} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-[#245B92] bg-white border border-[#245B92]/20 hover:bg-[#245B92]/5 transition" suppressHydrationWarning={true}>
                                  <PhoneCall size={14} /> Call
                                </a>
                              )}
                              <motion.button whileTap={{ scale: 0.97 }} onClick={() => handleReply(c, false)} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition cursor-pointer" suppressHydrationWarning={true}>
                                Sorted out, resume reminders
                              </motion.button>
                            </>
                          )}
                          {c.followUpHold === 'promise' && (
                            <motion.button whileTap={{ scale: 0.97 }} onClick={() => handleReply(c, !missed)} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition cursor-pointer" suppressHydrationWarning={true}>
                              Got it
                            </motion.button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* TODAY — who to chase today, with the stage, advice and quick actions */}
            {clients.some((c) => c.status === 'Pending') && (
              <section id="today-list" className="scroll-mt-28 p-5 sm:p-8 bg-white border border-[#2BB6A8]/30 rounded-3xl shadow-xs border-l-8 border-l-[#2BB6A8] space-y-4" suppressHydrationWarning={true}>
                <div className="flex items-center justify-between gap-3" suppressHydrationWarning={true}>
                  <h2 className="text-[10px] font-black text-[#2BB6A8] uppercase tracking-widest" suppressHydrationWarning={true}>Today</h2>
                  <span className="text-[11px] font-bold text-slate-500" suppressHydrationWarning={true}>
                    {todayClients.length === 0
                      ? 'All caught up'
                      : `${todayClients.length} ${todayClients.length === 1 ? 'client' : 'clients'} to chase`}
                  </span>
                </div>

                {todayClients.length === 0 ? (
                  <p className="text-sm text-slate-500 font-medium" suppressHydrationWarning={true}>
                    Nobody needs a reminder today. DueBlink will show clients here when they are due.
                  </p>
                ) : (
                  <div className="space-y-3" suppressHydrationWarning={true}>
                    {todayClients.map((c) => {
                      const days = getDaysOverdue(c.dueDate);
                      const stage = getTodayStage(c, days);
                      const lastDays = getLastReminderDaysAgo(c);

                      return (
                        <div
                          key={c.id}
                          className="p-4 sm:p-5 border border-slate-100 bg-slate-50/50 rounded-2xl space-y-3"
                          suppressHydrationWarning={true}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2" suppressHydrationWarning={true}>
                            <div className="space-y-1" suppressHydrationWarning={true}>
                              <div className="flex items-center gap-2 flex-wrap" suppressHydrationWarning={true}>
                                <p className="font-bold text-base text-slate-900" suppressHydrationWarning={true}>{c.name}</p>
                                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                  stage.label === 'Stalled'
                                    ? 'bg-orange-50 text-orange-600 border border-orange-200'
                                    : days > 0
                                      ? 'bg-rose-50 text-rose-600'
                                      : 'bg-amber-50 text-amber-600'
                                }`} suppressHydrationWarning={true}>
                                  {stage.label}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 font-medium" suppressHydrationWarning={true}>
                                {formatAmountWithCurrency(c.amount, c.currency)} · {days === 0 ? 'Due today' : `${days} ${days === 1 ? 'day' : 'days'} overdue`} · {lastDays === null ? 'No reminder sent yet' : (lastDays === 0 ? 'Last reminder today' : `Last reminder ${lastDays} ${lastDays === 1 ? 'day' : 'days'} ago`)}
                              </p>
                            </div>
                          </div>

                          <p className="text-sm text-slate-700 font-medium" suppressHydrationWarning={true}>{stage.advice}</p>

                          {/* Tap to send: a ready message, opened on the user's own phone.
                              WhatsApp is the main action; email and SMS sit beside it. */}
                          {(getClientPhone(c) || c.email) ? (
                            <div className="space-y-2" suppressHydrationWarning={true}>
                              <div className="flex gap-2" suppressHydrationWarning={true}>
                                {getClientPhone(c) && (
                                  <motion.button
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => sendTapReminder(c, 'whatsapp')}
                                    disabled={tapWriting !== null}
                                    className="flex-[1.5] min-w-0 whitespace-nowrap flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs hover:opacity-95 transition cursor-pointer disabled:opacity-70"
                                    style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                                    suppressHydrationWarning={true}
                                  >
                                    {tapWriting === `${c.id}-whatsapp` ? <Loader2 size={14} className="animate-spin" /> : <MessageCircle size={14} />}
                                    {tapWriting === `${c.id}-whatsapp` ? 'Writing…' : <><span className="sm:hidden">WhatsApp</span><span className="hidden sm:inline">Send on WhatsApp</span></>}
                                  </motion.button>
                                )}
                                {c.email && (
                                  <motion.button
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => sendTapReminder(c, 'email')}
                                    disabled={tapWriting !== null}
                                    className={getClientPhone(c) ? 'flex-1 min-w-0 whitespace-nowrap flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl text-xs font-bold text-[#245B92] bg-white border border-[#245B92]/20 hover:bg-[#245B92]/5 transition cursor-pointer' : 'flex-[1.5] min-w-0 whitespace-nowrap flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs hover:opacity-95 transition cursor-pointer disabled:opacity-70'}
                                    style={getClientPhone(c) ? undefined : { background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                                    suppressHydrationWarning={true}
                                  >
                                    {tapWriting === `${c.id}-email` ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                                    {tapWriting === `${c.id}-email` ? 'Writing…' : getClientPhone(c) ? 'Email' : 'Send email'}
                                  </motion.button>
                                )}
                                {getClientPhone(c) && (
                                  <motion.button
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => sendTapReminder(c, 'sms')}
                                    disabled={tapWriting !== null}
                                    className="flex-1 min-w-0 whitespace-nowrap flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl text-xs font-bold text-[#245B92] bg-white border border-[#245B92]/20 hover:bg-[#245B92]/5 transition cursor-pointer"
                                    suppressHydrationWarning={true}
                                  >
                                    {tapWriting === `${c.id}-sms` ? <Loader2 size={14} className="animate-spin" /> : <MessageSquare size={14} />}
                                    {tapWriting === `${c.id}-sms` ? 'Writing…' : 'SMS'}
                                  </motion.button>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 font-medium" suppressHydrationWarning={true}>
                                {isPro ? '✨ Blink writes a fresh message for this stage, with your client\u2019s one-tap reply link.' : 'Ready-made message with your client\u2019s one-tap reply link. Pro: Blink writes a fresh one each time.'}
                              </p>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2" suppressHydrationWarning={true}>
                              <p className="text-xs text-slate-500 font-medium flex-1" suppressHydrationWarning={true}>
                                Add this client&apos;s WhatsApp number or email to send a reminder in one tap.
                              </p>
                              <button
                                type="button"
                                onClick={() => { setClientToEdit(c); setIsModalOpen(true); }}
                                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white hover:opacity-95 transition cursor-pointer"
                                style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                              >
                                <Plus size={14} /> Add WhatsApp or email
                              </button>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100" suppressHydrationWarning={true}>
                            <motion.button
                              whileTap={{ scale: 0.98 }}
                              onClick={() => markClientPaid(c)}
                              className="mt-2 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap text-[#147D75] bg-white border border-[#2BB6A8]/40 hover:bg-[#2BB6A8]/10 transition cursor-pointer"
                              suppressHydrationWarning={true}
                            >
                              <CheckCircle2 size={14} suppressHydrationWarning={true} /> Mark paid
                            </motion.button>
                            {isPro && (
                              <motion.button
                                whileTap={{ scale: 0.98 }}
                                onClick={() => {
                                  setRobotActionClientId(c.id);
                                  setRobotAction('recommend');
                                  setRobotActionNonce((n) => n + 1);
                                }}
                                className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap text-[#245B92] hover:bg-[#245B92]/5 transition cursor-pointer"
                                suppressHydrationWarning={true}
                              >
                                <Sparkles size={14} className="text-[#20B8BE]" suppressHydrationWarning={true} /> Edit with Blink
                              </motion.button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* STALLED — reminders ignored. Own card, no normal reminder buttons, once a week */}
            {stalledClients.length > 0 && (
              <section className="p-5 sm:p-8 bg-white border border-orange-200 rounded-3xl shadow-xs border-l-8 border-l-orange-600 space-y-4" suppressHydrationWarning={true}>
                <div className="flex items-center justify-between gap-3" suppressHydrationWarning={true}>
                  <h2 className="text-[10px] font-black text-orange-600 uppercase tracking-widest" suppressHydrationWarning={true}>Stalled</h2>
                  <span className="text-[11px] font-bold text-slate-500" suppressHydrationWarning={true}>
                    {stalledClients.length} {stalledClients.length === 1 ? 'client' : 'clients'} · shown once a week
                  </span>
                </div>
                <p className="text-sm text-slate-600 font-medium" suppressHydrationWarning={true}>
                  These clients ignored your reminders. More reminders won&apos;t help, so try these steps instead.
                </p>

                <div className="space-y-3" suppressHydrationWarning={true}>
                  {stalledClients.map((c) => {
                    const days = getDaysOverdue(c.dueDate);
                    const lastDays = getLastReminderDaysAgo(c);
                    const phone = getClientPhone(c);
                    const callName = String(c.name || '').trim().split(' ')[0] || 'client';
                    const splitSent = getStalledStepSentDays(c, 'split');
                    const finalSent = getStalledStepSentDays(c, 'final');

                    return (
                      <div
                        key={c.id}
                        className="p-4 sm:p-5 border border-orange-200 bg-orange-50/50 rounded-2xl space-y-4"
                        suppressHydrationWarning={true}
                      >
                        <div className="space-y-1" suppressHydrationWarning={true}>
                          <div className="flex items-center gap-2 flex-wrap" suppressHydrationWarning={true}>
                            <p className="font-bold text-base text-slate-900" suppressHydrationWarning={true}>{c.name}</p>
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase bg-orange-50 text-orange-600 border border-orange-200" suppressHydrationWarning={true}>
                              Stalled
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 font-medium" suppressHydrationWarning={true}>
                            {formatAmountWithCurrency(c.amount, c.currency)} · {days} {days === 1 ? 'day' : 'days'} overdue · {lastDays === null ? 'No reminder sent yet' : `Last message ${agoText(lastDays)}`}
                          </p>
                        </div>

                        <ol className="space-y-4 text-xs text-slate-600 font-medium list-decimal list-inside" suppressHydrationWarning={true}>
                          {/* 1. Call */}
                          <li>
                            <span className="font-bold text-slate-800">Call them.</span>{' '}
                            A call often works when messages don&apos;t. If the person you work with doesn&apos;t pay the invoices, ask for their accounts team.
                            {phone ? (
                              <a href={`tel:+${phone}`} onClick={() => logClientActivity(c, 'call')} className="mt-2 flex w-full sm:w-auto sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#245B92] bg-white border border-[#245B92]/20 hover:bg-[#245B92]/5 transition">
                                <PhoneCall size={14} /> Call {callName}
                              </a>
                            ) : (
                              <span className="block mt-1.5 text-[11px] text-slate-400">Add their number in Edit client to call them.</span>
                            )}
                          </li>

                          {/* 2. Split the payment (sent once) */}
                          <li>
                            <span className="font-bold text-slate-800">Offer to split the payment.</span>{' '}
                            One message asking what&apos;s blocking it and offering to pay in parts.
                            {splitSent !== null ? (
                              <span className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-[#2BB6A8]">
                                <Check size={14} /> Offer sent {agoText(splitSent)}. Give them a few days to reply.
                              </span>
                            ) : (phone || c.email) ? (
                              <div className="mt-2 grid grid-cols-2 sm:flex gap-2">
                                {phone && (
                                  <motion.button
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => sendTapReminder(c, 'whatsapp')}
                                    disabled={tapWriting !== null}
                                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#245B92] bg-white border border-[#245B92]/20 hover:bg-[#245B92]/5 transition cursor-pointer"
                                  >
                                    {tapWriting === `${c.id}-whatsapp` ? <Loader2 size={14} className="animate-spin" /> : <MessageCircle size={14} />}
                                    {tapWriting === `${c.id}-whatsapp` ? 'Writing…' : 'WhatsApp'}
                                  </motion.button>
                                )}
                                {c.email && (
                                  <motion.button
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => sendTapReminder(c, 'email')}
                                    disabled={tapWriting !== null}
                                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#245B92] bg-white border border-[#245B92]/20 hover:bg-[#245B92]/5 transition cursor-pointer"
                                  >
                                    {tapWriting === `${c.id}-email` ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                                    {tapWriting === `${c.id}-email` ? 'Writing…' : 'By email'}
                                  </motion.button>
                                )}
                              </div>
                            ) : (
                              <span className="block mt-1.5 text-[11px] text-slate-400">Add their WhatsApp number or email in Edit client.</span>
                            )}
                          </li>

                          {/* 3. Formal final notice (sent once) */}
                          <li>
                            <span className="font-bold text-slate-800">Send the formal final notice.</span>{' '}
                            Amount, a deadline in 3 days, and the next step (formal recovery). Pause any ongoing work until it&apos;s paid.
                            {finalSent !== null ? (
                              <span className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-[#2BB6A8]">
                                <Check size={14} /> Final notice sent {agoText(finalSent)}.
                              </span>
                            ) : (phone || c.email) ? (
                              <>
                                <div className="mt-2 grid grid-cols-2 sm:flex gap-2">
                                  {phone && (
                                    <motion.button
                                      whileTap={{ scale: 0.97 }}
                                      onClick={() => sendTapReminder(c, 'whatsapp', 'Final reminder')}
                                      disabled={tapWriting !== null}
                                      className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#245B92] bg-white border border-[#245B92]/20 hover:bg-[#245B92]/5 transition cursor-pointer"
                                    >
                                      {tapWriting === `${c.id}-whatsapp-final` ? <Loader2 size={14} className="animate-spin" /> : <Gavel size={14} />}
                                      {tapWriting === `${c.id}-whatsapp-final` ? 'Writing…' : 'WhatsApp'}
                                    </motion.button>
                                  )}
                                  {c.email && (
                                    <motion.button
                                      whileTap={{ scale: 0.97 }}
                                      onClick={() => sendTapReminder(c, 'email', 'Final reminder')}
                                      disabled={tapWriting !== null}
                                      className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#245B92] bg-white border border-[#245B92]/20 hover:bg-[#245B92]/5 transition cursor-pointer"
                                    >
                                      {tapWriting === `${c.id}-email-final` ? <Loader2 size={14} className="animate-spin" /> : <Gavel size={14} />}
                                      {tapWriting === `${c.id}-email-final` ? 'Writing…' : 'By email'}
                                    </motion.button>
                                  )}
                                </div>
                                <span className="block mt-1.5 text-[11px] text-slate-400">
                                  Late fee and MSME lines are added only if you set them in Edit client.
                                </span>
                              </>
                            ) : null}
                            <span className="block mt-2">
                              <span className="font-bold text-slate-800">If it&apos;s still not paid:</span>{' '}
                                  {!isIndianCurrency(c.currency)
                                    ? "A legal notice through a lawyer, a small-claims court, or a collection agency in the client's country."
                                    : msmeApplies(c)
                                      ? 'A legal notice through a lawyer, or a complaint on MSME Samadhaan (samadhaan.msme.gov.in).'
                                      : 'A legal notice through a lawyer, then a recovery case in civil court if needed.'}
                                  {/* Not Udyam registered: tell them it's free, for future invoices */}
                                  {isIndianCurrency(c.currency) && !msmeApplies(c) && (
                                    <span className="block mt-1 text-[11px] text-slate-500">
                                      Tip: Udyam (MSME) registration is free and online for service businesses too (udyamregistration.gov.in). It usually protects only work done after you register, not this invoice.
                                    </span>
                                  )}
                                  <span className="block mt-1 text-[11px] text-slate-400">
                                    Check with a lawyer or CA before taking formal steps. Not legal advice.
                                  </span>
                            </span>
                          </li>

                          {/* 4. Write off */}
                          <li>
                            <span className="font-bold text-slate-800">Or let it go.</span>{' '}
                            Mark it as written off so it stops showing here.
                            <button
                              type="button"
                              onClick={() => markWrittenOff(c)}
                              className="mt-2 flex w-full sm:w-auto sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-500 border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
                            >
                              <Ban size={14} /> Mark as written off
                            </button>
                          </li>
                        </ol>

                        <div className="flex flex-col sm:flex-row gap-2 pt-1" suppressHydrationWarning={true}>
                          <motion.button
                            whileTap={{ scale: 0.98 }}
                            onClick={() => markStalledDoneThisWeek(c)}
                            className="w-full sm:w-auto bg-white text-slate-700 border border-slate-200 px-6 py-3 rounded-xl font-bold text-sm shadow-xs hover:bg-slate-50 flex items-center justify-center gap-2 transition-all cursor-pointer"
                            suppressHydrationWarning={true}
                          >
                            <Check size={14} suppressHydrationWarning={true} /> Done for this week
                          </motion.button>
                          <motion.button
                            whileTap={{ scale: 0.98 }}
                            onClick={() => markClientPaid(c)}
                            className="w-full sm:w-auto text-sm font-bold text-[#147D75] bg-white border border-[#2BB6A8]/40 hover:bg-[#2BB6A8]/10 px-6 py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                            suppressHydrationWarning={true}
                          >
                            <CheckCircle2 size={14} suppressHydrationWarning={true} /> Mark paid
                          </motion.button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ASK BLINK — quick Pro actions (free users see them with a Pro tag) */}
            {clients.some((c) => c.status === 'Pending') && (
              <section id="ask-blink" className="scroll-mt-20 bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3" suppressHydrationWarning={true}>
                <div className="flex items-center justify-between gap-3" suppressHydrationWarning={true}>
                  <p className="flex items-center gap-1.5 text-[10px] font-black text-[#245B92] uppercase tracking-widest" suppressHydrationWarning={true}>
                    <Sparkles size={13} className="text-[#20B8BE]" /> Ask Blink
                  </p>
                  {!isPro && (
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#20B8BE] bg-teal-50 px-2 py-0.5 rounded-full" suppressHydrationWarning={true}>Pro</span>
                  )}
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2" suppressHydrationWarning={true}>
                  {([
                    { id: 'priorities', label: "Today's priorities", sub: 'Who to chase first', Icon: Target },
                    { id: 'recommend', label: 'Write a follow-up', sub: 'For your top client', Icon: Sparkles },
                    { id: 'overdue', label: 'Find overdue', sub: 'Every late payment', Icon: AlertTriangle },
                    { id: 'summarize', label: 'Money summary', sub: 'Owed, late, paid', Icon: Wallet },
                  ] as const).map(({ id, label, sub, Icon }) => (
                    <motion.button
                      key={id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => askBlink(id)}
                      disabled={isRobotProcessing}
                      className="text-left flex items-start gap-2.5 p-3 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-[#245B92]/5 hover:border-[#245B92]/25 transition cursor-pointer disabled:opacity-60"
                      suppressHydrationWarning={true}
                    >
                      <span className="w-8 h-8 shrink-0 rounded-xl bg-gradient-to-br from-[#245B92]/10 to-[#20B8BE]/15 flex items-center justify-center text-[#245B92]">
                        <Icon size={15} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-slate-900 leading-snug">{label}</span>
                        <span className="block text-[11px] text-slate-500 font-medium leading-snug">{sub}</span>
                      </span>
                    </motion.button>
                  ))}
                </div>
              </section>
            )}

            {clients.length > 0 && (
            <section className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6" suppressHydrationWarning={true}>
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} whileHover={{ y: -2 }} className="col-span-2 md:col-span-1 bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xs border-t-4 border-t-[#245B92]" suppressHydrationWarning={true}>
                <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] mb-2" suppressHydrationWarning={true}><Layers size={14} suppressHydrationWarning={true}/> Total Outstanding</div>
                <p className="text-2xl sm:text-3xl font-black text-slate-900 mb-1" suppressHydrationWarning={true}>{formatTotalsByCurrency(clients.filter((c) => c.status === 'Pending'))}</p>
                <p className="text-xs font-medium text-slate-500">Outstanding across {pendingCount} {pendingCount === 1 ? 'invoice' : 'invoices'}.</p>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.05 }} whileHover={{ y: -2 }} className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-xs border-t-4 border-t-[#20B8BE]" suppressHydrationWarning={true}>
                <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] mb-2" suppressHydrationWarning={true}><AlertTriangle size={14} suppressHydrationWarning={true}/> Overdue</div>
                <p className="text-xl sm:text-3xl font-black text-slate-900 mb-1" suppressHydrationWarning={true}>{formatTotalsByCurrency(overdueClients)}</p>
                <p className="text-xs font-medium text-slate-500">{overdueCount === 0 ? 'Nothing overdue right now.' : `${overdueCount} overdue ${overdueCount === 1 ? 'invoice' : 'invoices'}.`}</p>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1 }} whileHover={{ y: -2 }} className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-xs border-t-4 border-t-[#2BB6A8]" suppressHydrationWarning={true}>
                <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] mb-2" suppressHydrationWarning={true}><TrendingUp size={14} suppressHydrationWarning={true}/> Paid this month</div>
                <p className="text-xl sm:text-3xl font-black text-[#2BB6A8] mb-1" suppressHydrationWarning={true}>{formatTotalsByCurrency(paidThisMonth)}</p>
                <p className="text-xs font-medium text-slate-500">{paidCount === 0 ? 'No payments yet.' : `${formatTotalsByCurrency(clients.filter((c) => c.status === 'Paid'))} paid in total.`}</p>
              </motion.div>
            </section>
            )}

            {clients.length > 0 && (
            <section id="client-list" className="scroll-mt-20 bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xs space-y-6" suppressHydrationWarning={true}>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4" suppressHydrationWarning={true}>
                <h3 className="font-black uppercase text-xs tracking-widest text-slate-400" suppressHydrationWarning={true}>Your clients</h3>
                
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-3 top-3 text-slate-400" size={16} />
                    <input 
                      type="text" 
                      placeholder="Search clients..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#245B92] focus:ring-2 focus:ring-[#245B92]/20 transition text-slate-900"
                    />
                  </div>

                  <motion.button 
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => { setClientToEdit(null); setIsModalOpen(true); }} 
                    className="hidden sm:flex items-center justify-center gap-2 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition cursor-pointer" 
                    style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }} 
                    suppressHydrationWarning={true}
                  >
                    <Plus size={16} suppressHydrationWarning={true} /> Add Client
                  </motion.button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-2 border-b border-slate-100 text-xs font-bold [scrollbar-width:none]">
                {(['All', 'Pending', 'Overdue', 'Paid'] as const).map((tab) => {
                  const count = clients.filter(c => {
                    if (tab === 'All') return true;
                    const isOverdue = c.status === 'Pending' && getDaysOverdue(c.dueDate) > 0;
                    if (tab === 'Paid') return c.status === 'Paid';
                    if (tab === 'Pending') return c.status === 'Pending' && !isOverdue;
                    if (tab === 'Overdue') return c.status === 'Pending' && isOverdue;
                    return false;
                  }).length;

                  return (
                    <button
                      key={tab}
                      onClick={() => setStatusFilter(tab)}
                      className={`px-3 sm:px-4 py-2 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 sm:gap-2 ${
                        statusFilter === tab 
                          ? 'bg-[#245B92] text-white shadow-xs' 
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span>{tab}</span>
                      <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${statusFilter === tab ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
              
              <div className="space-y-4" suppressHydrationWarning={true}>
                <AnimatePresence mode="popLayout">
                {filteredAndSortedClients.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="py-16 text-center space-y-4 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 p-6 sm:p-12" 
                    suppressHydrationWarning={true}
                  >
                    <div className="w-16 h-16 bg-teal-50 text-[#20B8BE] rounded-full flex items-center justify-center mx-auto shadow-inner">
                      <Sparkles size={32} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-lg font-black text-slate-900" suppressHydrationWarning={true}>No clients found.</p>
                      <p className="text-xs text-slate-500 max-w-md mx-auto font-medium leading-relaxed" suppressHydrationWarning={true}>
                        {clients.length === 0 ? "Add your first client to start tracking invoices, monitor payments, and unlock your dashboard insights." : "No clients match your search or filter criteria."}
                      </p>
                    </div>
                    {clients.length === 0 && (
                      <motion.button 
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => { setClientToEdit(null); setIsModalOpen(true); }} 
                        className="inline-flex items-center gap-2 text-white px-8 py-3.5 rounded-xl text-xs font-bold shadow-md transition cursor-pointer" 
                        style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                        suppressHydrationWarning={true}
                      >
                        <Plus size={14} suppressHydrationWarning={true} /> Add Your First Client
                      </motion.button>
                    )}
                  </motion.div>
                ) : (
                  filteredAndSortedClients.map((c) => {
                    const daysOverdue = getDaysOverdue(c.dueDate);
                    const isOverdue = daysOverdue > 0 && c.status === 'Pending';

                    const isExpanded = expandedClientId === c.id;

                    // Same escalation logic as the Pro Recovery Assistant's
                    // getEscalationStage: 3+ reminders sent and still unpaid
                    // (or 2 sent and 21+ days overdue) means reminders alone
                    // aren't working — flag it visibly instead of burying
                    // that signal inside the AI panel.
                    const reminderCount = chaseReminders(c.reminderHistory).length;
                    const isWrittenOff = c.status === 'Written off';
                    const isStalled = c.status === 'Pending' && (
                      reminderCount >= 3 || (reminderCount === 2 && daysOverdue >= 21)
                    );

                    return (
                      <motion.div 
                        key={c.id} 
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className={`p-6 border rounded-2xl transition-colors duration-150 space-y-4 ${
                          isStalled
                            ? 'border-orange-200 border-l-4 border-l-orange-400 bg-orange-50/30 hover:bg-orange-50/50'
                            : 'border-slate-100 bg-slate-50/50 hover:bg-[#245B92]/5 hover:border-[#245B92]/30'
                        }`} suppressHydrationWarning={true}>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4" suppressHydrationWarning={true}>
                          <div className="space-y-1" suppressHydrationWarning={true}>
                            <div className="flex items-center gap-3 flex-wrap" suppressHydrationWarning={true}>
                              <p className="font-bold text-base text-slate-900" suppressHydrationWarning={true}>{c.name}</p>
                              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                c.status === 'Paid' 
                                  ? 'bg-emerald-50 text-emerald-600' 
                                  : isWrittenOff
                                    ? 'bg-slate-100 text-slate-500'
                                    : isOverdue 
                                      ? 'bg-rose-50 text-rose-600' 
                                      : 'bg-amber-50 text-amber-600'
                              }`} suppressHydrationWarning={true}>
                                {c.status === 'Paid' ? 'Paid' : isWrittenOff ? 'Written off' : isOverdue ? 'Overdue' : 'Pending'}
                              </span>

                              {isStalled && (
                                <motion.span
                                  initial={{ opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  className="text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase bg-orange-50 text-orange-600 border border-orange-200 flex items-center gap-1"
                                  title="Reminders haven't worked — try a different approach (call, payment plan, or ask what's blocking payment)"
                                  suppressHydrationWarning={true}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                                  Needs Attention
                                </motion.span>
                              )}

                              {c.automatedReminders === true && c.status === 'Pending' && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8F8F8] text-[#159A9F]">
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#20B8BE]" />
                                  Auto Reminder ON
                                </span>
                              )}
                            </div>
                            {(c.company || c.email) && <p className="text-xs text-slate-500 font-medium" suppressHydrationWarning={true}>{c.company || c.email}</p>}
                            {c.status === 'Pending' && (() => {
                              const lastDays = getLastReminderDaysAgo(c);
                              const nextAuto = getNextAutoReminder(c);
                              return (
                                <p className="text-xs text-slate-600 font-medium" suppressHydrationWarning={true}>
                                  <span className="font-bold text-slate-700">{getTodayStage(c, daysOverdue).label}</span>
                                  {' · '}
                                  {lastDays === null ? 'No reminder sent yet' : `Last reminder ${lastDays === 0 ? 'today' : `${lastDays} ${lastDays === 1 ? 'day' : 'days'} ago`}`}
                                  {nextAuto ? ` · ${nextAuto}` : ''}
                                </p>
                              );
                            })()}
                          </div>

                          <div className="flex items-center gap-3 w-full sm:w-auto" suppressHydrationWarning={true}>
                            <motion.button 
                              whileHover={{ y: -1 }}
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setExpandedClientId(isExpanded ? null : c.id)} 
                              className="flex-1 sm:flex-none whitespace-nowrap text-xs font-bold bg-white border border-slate-200 px-4 py-2.5 rounded-xl hover:bg-slate-50 shadow-xs transition-colors cursor-pointer text-slate-700 flex items-center justify-center gap-1.5"
                              suppressHydrationWarning={true}
                            >
                              <Eye size={14} suppressHydrationWarning={true} /> {isExpanded ? 'Hide Details' : 'View'}
                              <ChevronDown size={14} className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`} suppressHydrationWarning={true} />
                            </motion.button>

                            {c.status === 'Pending' ? (
                              <motion.button 
                                whileHover={{ y: -1 }}
                                whileTap={{ scale: 0.96 }}
                                onClick={(e) => { e.stopPropagation(); markClientPaid(c); }} 
                                className="flex-1 sm:flex-none whitespace-nowrap text-xs font-bold text-[#147D75] bg-white border border-[#2BB6A8]/40 hover:bg-[#2BB6A8]/10 px-4 py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5" 
                                suppressHydrationWarning={true}
                              >
                                <CheckCircle2 size={14} suppressHydrationWarning={true} /> Mark Paid
                              </motion.button>
                            ) : isWrittenOff ? (
                              <motion.button
                                whileTap={{ scale: 0.96 }}
                                onClick={(e) => { e.stopPropagation(); undoWrittenOff(c); }}
                                className="flex-1 sm:flex-none text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-4 py-2.5 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                                title="Move back to pending"
                                suppressHydrationWarning={true}
                              >
                                <Undo2 size={14} suppressHydrationWarning={true} /> Undo write-off
                              </motion.button>
                            ) : (
                              <span className="text-[11px] font-bold text-[#2BB6A8] bg-[#2BB6A8]/10 px-4 py-2.5 rounded-xl flex items-center gap-2" suppressHydrationWarning={true}>
                                <CheckCircle2 size={14} suppressHydrationWarning={true} /> Paid
                              </span>
                            )}
                            
                            <motion.button 
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={(e) => { e.stopPropagation(); setClientToEdit(c); setIsModalOpen(true); }} 
                              className="p-2.5 rounded-xl text-slate-400 hover:text-[#245B92] hover:bg-blue-50 transition-colors cursor-pointer"
                              title="Edit Client"
                              suppressHydrationWarning={true}
                            >
                              <Edit3 size={16} suppressHydrationWarning={true} />
                            </motion.button>

                            <motion.button 
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={(e) => { e.stopPropagation(); setClientToDelete(c); }} 
                              className="p-2.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete Client"
                              suppressHydrationWarning={true}
                            >
                              <Trash2 size={16} suppressHydrationWarning={true} />
                            </motion.button>
                          </div>
                        </div>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.15 }}
                              className="overflow-hidden pt-3 border-t border-slate-200/60 space-y-3"
                              suppressHydrationWarning={true}
                            >
                              <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-700 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs" suppressHydrationWarning={true}>
                                <span suppressHydrationWarning={true}>
                                  Amount Due: <strong className="text-slate-900 font-black text-sm ml-1" suppressHydrationWarning={true}>{formatAmountWithCurrency(c.amount, c.currency)}</strong>
                                </span>
                                <span suppressHydrationWarning={true}>
                                  Due Date: <strong className="text-slate-900 ml-1" suppressHydrationWarning={true}>{c.dueDate || 'N/A'}</strong>
                                </span>
                                <span suppressHydrationWarning={true}>
                                  Status: <strong className={c.status === 'Paid' ? 'text-emerald-600' : isWrittenOff ? 'text-slate-500' : isOverdue ? 'text-rose-600' : 'text-amber-600'} suppressHydrationWarning={true}>{c.status === 'Paid' ? 'Paid' : isWrittenOff ? 'Written off' : isOverdue ? `Overdue by ${daysOverdue} days` : 'Pending'}</strong>
                                </span>
                                {c.workDescription && (
                                  <span suppressHydrationWarning={true}>
                                    For: <strong className="text-slate-900 ml-1">{c.workDescription}</strong>
                                  </span>
                                )}
                                {c.paymentLink && (
                                  <span suppressHydrationWarning={true}>
                                    Payment Link: <a href={c.paymentLink} target="_blank" rel="noopener noreferrer" className="text-[#245B92] underline ml-1">{c.paymentLink}</a>
                                  </span>
                                )}
                              </div>

                              {/* History — this client's journey, start to end */}
                              <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-3xs" suppressHydrationWarning={true}>
                                {(() => {
                                  const history = getClientHistory(c);
                                  const summary = getHistorySummary(c);
                                  const doneCount = history.filter((h) => h.done).length;
                                  return (
                                    <>
                                      <div className="flex items-start justify-between gap-3 mb-4">
                                        <div>
                                          <h4 className="text-sm font-black text-slate-900">History</h4>
                                          <p className={`text-[11px] font-bold mt-0.5 ${summary.tone}`}>{summary.text}</p>
                                        </div>
                                        <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap">
                                          {doneCount} {doneCount === 1 ? 'step' : 'steps'} done
                                        </span>
                                      </div>

                                      <ol suppressHydrationWarning={true}>
                                        {history.map((h, i) => {
                                          const msgKey = `${c.id}-${h.key}`;
                                          const nextItem = history[i + 1];
                                          return (
                                            <li key={h.key} className="relative flex gap-3 pb-5 last:pb-0" suppressHydrationWarning={true}>
                                              {nextItem && (
                                                <span
                                                  className={`absolute left-[11px] top-6 bottom-0 w-0.5 ${nextItem.done ? 'bg-[#2BB6A8]' : 'bg-slate-200'}`}
                                                  aria-hidden="true"
                                                />
                                              )}
                                              <span
                                                className={`relative w-6 h-6 shrink-0 rounded-full flex items-center justify-center ${
                                                  h.done ? `${h.dot} text-white shadow-xs` : 'bg-white border-2 border-dashed border-slate-300'
                                                }`}
                                              >
                                                {h.done ? (
                                                  h.icon === 'off' ? <Ban size={12} strokeWidth={3} /> : <Check size={13} strokeWidth={3} />
                                                ) : (
                                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                                                )}
                                              </span>

                                              <div className="min-w-0 pt-0.5">
                                                <p className={`text-xs font-bold ${h.done ? 'text-slate-900' : 'text-slate-400'}`}>{h.title}</p>
                                                {h.done || h.key === 'due' ? (
                                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                                    {new Date(h.at).toLocaleString('en-IN', h.dateOnly
                                                      ? { day: '2-digit', month: 'short', year: 'numeric' }
                                                      : { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
                                                    {!h.done ? ' (upcoming)' : ''}
                                                    {h.sub ? ` · ${h.sub}` : ''}
                                                  </p>
                                                ) : (
                                                  <p className="text-[11px] text-slate-400 mt-0.5">Next step</p>
                                                )}
                                                {h.message ? (
                                                  <>
                                                    <button
                                                      type="button"
                                                      onClick={() => setHistoryMsgOpen(historyMsgOpen === msgKey ? null : msgKey)}
                                                      className="mt-1 text-[11px] font-bold text-[#245B92] hover:underline cursor-pointer"
                                                    >
                                                      {historyMsgOpen === msgKey ? 'Hide message' : 'See message'}
                                                    </button>
                                                    {historyMsgOpen === msgKey && (
                                                      <p className="mt-1.5 p-3 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600 whitespace-pre-line">
                                                        {h.message}
                                                      </p>
                                                    )}
                                                  </>
                                                ) : null}
                                              </div>
                                            </li>
                                          );
                                        })}
                                      </ol>
                                    </>
                                  );
                                })()}
                              </div>

                              {/* Only for clients who still owe money */}
                              {isPro && c.status !== 'Paid' && c.status !== 'Written off' && (
                                <div className="mt-3 flex justify-end" suppressHydrationWarning={true}>
                                  <button 
                                    onClick={() => { setRobotActionClientId(c.id); setRobotAction('recommend'); setRobotActionNonce((n) => n + 1); }} 
                                    className="text-xs font-bold text-[#245B92] bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                                    suppressHydrationWarning={true}
                                  >
                                    <Sparkles size={14} className="text-[#20B8BE]" suppressHydrationWarning={true} /> Write with Blink
                                  </button>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })
                )}
                </AnimatePresence>
              </div>
            </section>
            )}
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="max-w-4xl mx-auto space-y-8"
          >
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Account &amp; Settings</h1>
              <p className="text-sm text-slate-500 font-medium mt-1">Your name, Gmail connection and plan.</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <User className="text-[#245B92]" size={20} />
                <h3 className="text-lg font-black text-slate-900">Profile</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="profile-name" className="text-xs font-bold text-slate-500 uppercase">Your name or business name</label>
                  <div className="flex gap-2">
                    <input
                      id="profile-name"
                      type="text"
                      value={profileName}
                      maxLength={60}
                      onChange={(e) => { setProfileName(e.target.value); setProfileNotice(''); }}
                      placeholder="e.g. Juned from Pixel Studio"
                      className="min-w-0 flex-1 px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-[#245B92] focus:ring-2 focus:ring-[#245B92]/20"
                    />
                    {profileName.trim() !== (user?.displayName || '') && (
                      <button
                        type="button"
                        onClick={saveProfileName}
                        disabled={profileSaving}
                        className="shrink-0 px-4 rounded-xl text-xs font-bold text-white hover:opacity-95 transition cursor-pointer disabled:opacity-60"
                        style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}
                      >
                        {profileSaving ? 'Saving…' : 'Save'}
                      </button>
                    )}
                  </div>
                  <p className={`text-[11px] font-medium ${profileNotice.startsWith('Saved') ? 'text-teal-700' : profileNotice ? 'text-rose-600' : 'text-slate-400'}`}>
                    {profileNotice || 'Shown to your clients on reminders and the reply page.'}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Email Address</label>
                  <input type="email" disabled value={user?.email || ''} className="w-full px-4 py-3 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-600 cursor-not-allowed" />
                </div>
              </div>
            </div>

            {/* SEND FROM YOUR GMAIL */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xs space-y-5" suppressHydrationWarning={true}>
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <Mail className="text-[#245B92]" size={20} />
                <h3 className="text-base sm:text-lg font-black text-slate-900">Send reminders from your Gmail</h3>
                {!isPro && <span className="text-[10px] font-bold text-[#245B92] bg-[#EEF4FA] px-2 py-0.5 rounded-full">PRO</span>}
              </div>
              <p className="text-sm text-slate-600 font-medium leading-relaxed">
                Automatic reminders go from your own Gmail, so clients see an email from you. DueBlink can only send. It never reads your inbox.
                {!isPro && ' Automatic reminders are a Pro feature.'}
              </p>

              {!gmail.loaded ? (
                <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Checking…</div>
              ) : gmail.connected ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-100 rounded-2xl p-4">
                  <div className="min-w-0">
                    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full ${gmail.status === 'active' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'bg-rose-50 text-rose-600 border border-rose-200'}`}>
                      {gmail.status === 'active' ? '\u25CF Connected' : '\u25CF Needs reconnecting'}
                    </span>
                    <p className="text-sm font-bold text-slate-900 mt-1.5 truncate">{gmail.email}</p>
                    {gmail.status !== 'active' && (
                      <p className="text-xs text-rose-600 font-medium mt-1">Google stopped the access. Reminders are going from DueBlink until you reconnect.</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {gmail.status === 'active' ? (
                      <button type="button" onClick={testGmail} disabled={gmailBusy !== ''} className="px-4 py-2 rounded-xl text-xs font-bold text-white hover:opacity-95 transition cursor-pointer disabled:opacity-60" style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}>
                        {gmailBusy === 'test' ? 'Sending…' : 'Send test email'}
                      </button>
                    ) : (
                      <button type="button" onClick={connectGmail} disabled={gmailBusy !== ''} className="px-4 py-2 rounded-xl text-xs font-bold text-white hover:opacity-95 transition cursor-pointer disabled:opacity-60" style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}>
                        {gmailBusy === 'connect' ? 'Opening Google…' : 'Reconnect'}
                      </button>
                    )}
                    <button type="button" onClick={disconnectGmail} disabled={gmailBusy !== ''} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition cursor-pointer disabled:opacity-60">
                      {gmailBusy === 'disconnect' ? 'Disconnecting…' : 'Disconnect'}
                    </button>
                  </div>
                </div>
              ) : !gmail.available ? (
                <p className="text-sm text-slate-500 font-medium">Coming soon. Until then, reminders go out as &ldquo;Your name via DueBlink&rdquo;, and replies reach your email.</p>
              ) : (
                <button
                  type="button"
                  // Gmail is only used by automatic reminders (Pro), so free
                  // users see the upgrade popup instead of connecting.
                  onClick={isPro ? connectGmail : () => setUpgradeModalOpen(true)}
                  disabled={gmailBusy !== ''}
                  className="inline-flex items-center gap-2.5 h-10 px-4 rounded-full border border-[#747775] bg-white text-sm font-semibold text-[#1f1f1f] hover:bg-slate-50 transition cursor-pointer disabled:opacity-60"
                >
                  {gmailBusy === 'connect' ? <Loader2 size={18} className="animate-spin" /> : (
                    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
                  )}
                  Continue with Google
                </button>
              )}

              {gmailNotice && (
                <p className={`text-xs font-bold ${gmailNotice.tone === 'good' ? 'text-teal-700' : 'text-rose-600'}`}>{gmailNotice.text}</p>
              )}
              {/* Free users get no automatic reminders, so this line is Pro-only. */}
              {isPro && !gmail.connected && (
                <p className="text-[11px] text-slate-400 font-medium">Not connected? Reminders still go out as &ldquo;Your name via DueBlink&rdquo;, and replies reach your email.</p>
              )}

              {/* Pro: hide the "Sent with DueBlink" line */}
              <div className="border-t border-slate-100 pt-5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    Hide &ldquo;Sent with DueBlink&rdquo;
                    {!isPro && <span className="text-[10px] font-bold text-[#245B92] bg-[#EEF4FA] px-2 py-0.5 rounded-full">PRO</span>}
                  </p>
                  <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                    Removes the small line at the bottom of your reminder emails, so they look fully yours.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPro && hideBrand}
                  aria-label="Hide Sent with DueBlink in reminder emails"
                  onClick={toggleHideBrand}
                  disabled={brandSaving}
                  className={`relative shrink-0 w-11 h-6 rounded-full transition-colors cursor-pointer disabled:opacity-60 ${isPro && hideBrand ? 'bg-[#20B8BE]' : 'bg-slate-200'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${isPro && hideBrand ? 'translate-x-5' : ''}`} />
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <Crown className="text-amber-500" size={20} />
                <h3 className="text-lg font-black text-slate-900">Billing & Subscription</h3>
              </div>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-400 uppercase">Current Plan</p>
                  <p className="text-xl font-black text-slate-900">{isPro ? 'DueBlink Pro 🚀' : wasPro ? 'Pro Plan Ended' : 'Free Plan'}</p>
                  <p className="text-xs text-slate-500 font-medium">
                    {isPro
                      ? 'Automatic follow-ups, the Blink writer and unlimited AI reminders are on.'
                      : wasPro
                        ? 'Your Pro access has ended. Renew to turn automatic follow-ups back on.'
                        : 'Upgrade to Pro for automatic follow-ups and the Blink writer.'}
                  </p>
                  {isPro && proExpiresAt && (
                    <p className="text-xs font-bold text-slate-700 pt-1">
                      Active until {proExpiresAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                      {billingCycle ? ` · Billed ${billingCycle}` : ''}
                    </p>
                  )}
                  {!isPro && wasPro && proExpiresAt && (
                    <p className="text-xs font-bold text-slate-500 pt-1">
                      Ended {proExpiresAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  )}
                </div>
                {isPro ? (
                  <div className="flex items-center gap-3">
                    <span className="bg-emerald-100 text-emerald-700 font-bold text-xs px-3 py-1.5 rounded-full">Active Pro</span>
                    <motion.button 
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setCancelModalOpen(true)} 
                      className="px-4 py-2 bg-white border border-red-200 text-red-600 rounded-xl font-bold text-xs hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      Cancel Subscription
                    </motion.button>
                  </div>
                ) : (
                  <motion.button 
                    whileHover={{ y: -1, scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => router.push('/pricing')} 
                    className="px-6 py-3 bg-gradient-to-r from-[#245B92] to-[#20B8BE] text-white rounded-xl font-bold text-xs shadow-xs transition-shadow cursor-pointer"
                  >
                    {wasPro ? 'Renew Pro ✨' : 'Upgrade to Pro ✨'}
                  </motion.button>
                )}
              </div>
              
              <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs font-semibold text-slate-500 px-2 gap-2">
                <span>
                  {isPro
                    ? 'Manage Billing: You can cancel anytime before your renewal date.'
                    : wasPro
                      ? 'Renew anytime to pick up right where you left off.'
                      : 'Upgrade anytime — no long-term commitment.'}
                </span>
                <button onClick={() => router.push('/pricing')} className="text-[#245B92] font-bold hover:underline cursor-pointer">
                  View Pricing & Plans →
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <Shield className="text-[#245B92]" size={20} />
                <h3 className="text-lg font-black text-slate-900">Security & Password</h3>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">Password Reset</p>
                <p className="text-xs text-slate-500 mb-4">Send a password reset secure link to your registered email.</p>
                
                <button 
                  onClick={async () => {
                    try {
                      if (!user?.email) {
                        setErrorMessage("No registered email address found.");
                        return;
                      }

                      const response = await fetch("/api/auth/password-reset", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                          email: user.email,
                        }),
                      });

                      const data = await response.json();

                      if (!response.ok || !data.success) {
                        throw new Error(
                          data?.error || "Failed to send password reset email."
                        );
                      }

                      setSuccessMessage(
                        "Password reset email sent! Check your inbox for the reset link."
                      );

                      setTimeout(() => {
                        setSuccessMessage(null);
                      }, 4000);
                    } catch (err) {
                      console.error("Password reset error:", err);
                      setErrorMessage("Failed to send password reset email. Please try again.");
                      setTimeout(() => setErrorMessage(null), 4000);
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Send Reset Email
                </button>

                {successMessage && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 font-bold">
                        ✓
                      </div>

                      <div>
                        <p className="text-sm font-bold text-emerald-700">
                          Password reset email sent!
                        </p>

                        <p className="mt-0.5 text-xs text-emerald-600">
                          Check your inbox for the reset link.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Install as an app: always here, even after the dashboard card is closed */}
            <InstallAppSettings />

            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <HelpCircle className="text-[#245B92]" size={20} />
                <h3 className="text-lg font-black text-slate-900">Help & Support</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-bold">
                <a href="/contact" className="px-5 py-4 rounded-xl bg-slate-50 text-slate-700 hover:bg-slate-100 transition flex items-center justify-between">
                  <span>Contact Support</span>
                  <span className="text-[#245B92]">→</span>
                </a>
                <a href="/#faq" className="px-5 py-4 rounded-xl bg-slate-50 text-slate-700 hover:bg-slate-100 transition flex items-center justify-between">
                  <span>FAQ</span>
                  <span className="text-[#245B92]">→</span>
                </a>
                <a href="/help/automated-reminders" className="px-5 py-4 rounded-xl bg-slate-50 text-slate-700 hover:bg-slate-100 transition flex items-center justify-between">
                  <span>How reminders work</span>
                  <span className="text-[#245B92]">→</span>
                </a>
              </div>
            </div>

            {/* Phones: pricing and logout live here (no top menu on phones) */}
            <div className="md:hidden grid grid-cols-1 gap-3 text-sm font-bold" suppressHydrationWarning={true}>
              <a href="/pricing" className="px-5 py-4 rounded-2xl bg-white border border-slate-200 text-slate-700 flex items-center justify-between">
                <span>Plans &amp; pricing</span>
                <span className="text-[#245B92]">→</span>
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full px-5 py-4 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut size={16} /> Log out
              </button>
            </div>
          </motion.div>
        )}

      </main>

      {/* PHONE BOTTOM BAR — app-style tabs (hidden on computers) */}
      <nav
        className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] select-none"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 6px)' }}
        aria-label="App menu"
        suppressHydrationWarning={true}
      >
        <div className="max-w-md mx-auto grid grid-cols-5 items-end px-2 pt-1.5" suppressHydrationWarning={true}>
          {([
            { id: 'home', label: 'Home', Icon: House },
            { id: 'clients', label: 'Clients', Icon: Users },
            { id: 'add', label: 'Add', Icon: Plus },
            { id: 'blink', label: 'Blink', Icon: Sparkles },
            { id: 'settings', label: 'Settings', Icon: Settings },
          ] as const).map(({ id, label, Icon }) => {
            if (id === 'add') {
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => { setClientToEdit(null); setIsModalOpen(true); }}
                  className="flex flex-col items-center gap-1 pb-1 cursor-pointer [-webkit-tap-highlight-color:transparent]"
                  aria-label="Add client"
                >
                  <span
                    className="-mt-6 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-[#245B92]/30 ring-4 ring-white active:scale-95 transition-transform"
                    style={{ background: 'linear-gradient(135deg, #245B92, #20B8BE)' }}
                  >
                    <Plus size={26} strokeWidth={2.5} />
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">Add client</span>
                </button>
              );
            }
            const active = (id === 'settings' && activeTab === 'settings') || (id !== 'settings' && activeTab !== 'settings' && mobileTab === id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => goMobile(id)}
                className={`relative flex flex-col items-center gap-1 py-2 cursor-pointer transition-colors [-webkit-tap-highlight-color:transparent] ${active ? 'text-[#245B92]' : 'text-slate-400'}`}
                aria-current={active ? 'page' : undefined}
              >
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-gradient-to-r from-[#245B92] to-[#20B8BE]" />}
                <Icon size={21} strokeWidth={active ? 2.4 : 2} />
                <span className="text-[10px] font-bold">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </motion.div>
  );
}