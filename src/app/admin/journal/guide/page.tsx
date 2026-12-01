import { redirect } from 'next/navigation';

export default function LegacyJournalGuideRedirectPage() {
  redirect('/admin/guide');
}
