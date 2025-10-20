import { redirect } from 'next/navigation';

// This page only renders when the user
// visits the root URL. We redirect
// to the default locale.
export default function RootPage() {
  redirect('/en');
}
