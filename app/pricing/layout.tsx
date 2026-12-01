import { pageMetadata } from '@/lib/seo';

// Google title, description and share image for this page.
export const metadata = pageMetadata({
  title: "Pricing – DueBlink | Free and Pro Plans",
  description: "Simple pricing for DueBlink, for agencies, studios and consultants. Start free with AI payment reminders and one-tap client replies, or go Pro for automatic follow-ups, the Blink writer and unlimited reminders. Monthly or yearly.",
  path: "/pricing",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
