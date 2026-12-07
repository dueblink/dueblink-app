'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { Mail } from 'lucide-react';
import { track } from '@/lib/track';

// ============================================================
// SITE FOOTER (same on every page)
// ============================================================
// Used on the pricing, contact and help pages. Change links here
// once and every page that uses <SiteFooter /> updates.
// ============================================================

export default function SiteFooter() {
  return (
      <motion.footer 
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.3 }}
      className="bg-white border-t border-slate-200"
      suppressHydrationWarning={true}
      >
      <div className="max-w-7xl mx-auto px-6 pt-16 pb-10" suppressHydrationWarning={true}>

        <div className="grid grid-cols-2 md:grid-cols-7 gap-x-6 gap-y-10 md:gap-x-8" suppressHydrationWarning={true}>

          <div className="col-span-2 flex flex-col gap-4" suppressHydrationWarning={true}>
            <div className="h-16 sm:h-20 w-[220px] sm:w-[260px] -ml-2 flex items-center justify-start" suppressHydrationWarning={true}>
              <Image src="/logo.png" alt="DueBlink Logo" width={260} height={88} className="h-full w-full object-contain object-left" />
            </div>
            <p className="text-xs font-medium text-slate-500 leading-relaxed max-w-[240px]" suppressHydrationWarning={true}>
              Know who owes you money. Know exactly what to do next.
            </p>
            <a href="mailto:support@dueblink.com" className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>
              <Mail size={13} />
              support@dueblink.com
            </a>
          </div>

          <div className="flex flex-col gap-3" suppressHydrationWarning={true}>
            <p className="text-xs font-black text-[#0F172A]" suppressHydrationWarning={true}>Product</p>
            <a href="/#dashboard-preview" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Features</a>
            <a href="/help/automated-reminders" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Automatic reminders</a>
            <a href="/#how-it-works" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>How it works</a>
            <a href="/pricing" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Pricing</a>
          </div>

          <div className="flex flex-col gap-3" suppressHydrationWarning={true}>
            <p className="text-xs font-black text-[#0F172A]" suppressHydrationWarning={true}>Resources</p>
            <a href="/#reminder-examples" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Reminder examples</a>
            <a href="/#faq" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>FAQ</a>
            <a href="/about" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>About DueBlink</a>
            <a href="/contact" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Contact us</a>
          </div>

          <div className="flex flex-col gap-3" suppressHydrationWarning={true}>
            <p className="text-xs font-black text-[#0F172A]" suppressHydrationWarning={true}>Free Tools</p>
            <a href="/tools/invoice-due-date-calculator" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Invoice due date calculator</a>
            <a href="/tools/whatsapp-payment-reminder" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>WhatsApp payment reminders</a>
            <a href="/tools/payment-reminder-email-templates" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Payment reminder emails</a>
            <a href="/tools/late-payment-interest-calculator" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Late payment interest calculator</a>
          </div>

          <div className="flex flex-col gap-3" suppressHydrationWarning={true}>
            <p className="text-xs font-black text-[#0F172A]" suppressHydrationWarning={true}>Account</p>
            <a href="/login" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Login</a>
            <a href="/create-account" onClick={() => track('start_free_click', { from: 'footer' })} className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Create account</a>
            <a href="/dashboard" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Dashboard</a>
          </div>

          <div className="flex flex-col gap-3" suppressHydrationWarning={true}>
            <p className="text-xs font-black text-[#0F172A]" suppressHydrationWarning={true}>Legal</p>
            <a href="/privacy" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Privacy policy</a>
            <a href="/terms" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Terms of service</a>
            <a href="/refund-policy" className="text-xs font-medium text-slate-500 hover:text-[#245B92] transition-colors w-fit" suppressHydrationWarning={true}>Refund policy</a>
          </div>

        </div>

        <div className="mt-14 pt-6 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-between gap-4" suppressHydrationWarning={true}>
          <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-xs font-medium text-slate-400" suppressHydrationWarning={true}>
            <span suppressHydrationWarning={true}>© 2026 DueBlink. All rights reserved.</span>
            <span className="hidden sm:inline text-slate-300" aria-hidden="true">·</span>
            <span suppressHydrationWarning={true}>
              Designed &amp; built by{' '}
              <a
                href="https://junedkazi.in"
                target="_blank"
                rel="noopener"
                className="font-semibold text-slate-500 border-b border-current hover:text-[#245B92] transition-colors"
              >
                Juned Kazi
              </a>
              <svg width="16" height="11" viewBox="0 0 16 11" role="img" aria-label="India" className="inline-block rounded-[2px] ring-1 ring-slate-200 align-[-1px] ml-1.5"><rect width="16" height="3.67" fill="#FF9933"/><rect y="3.67" width="16" height="3.66" fill="#FFFFFF"/><rect y="7.33" width="16" height="3.67" fill="#138808"/><circle cx="8" cy="5.5" r="1.2" fill="none" stroke="#000080" strokeWidth="0.5"/></svg>
            </span>
          </div>
          <span className="text-xs font-medium text-slate-400 text-center sm:text-right" suppressHydrationWarning={true}>Built for anyone who&apos;s waiting to get paid.</span>
        </div>

      </div>
      </motion.footer>
  );
}
