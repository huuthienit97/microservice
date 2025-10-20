import type { Metadata } from 'next';
import { Locale } from '@/i18n/config';
import { generateStorageMetadata } from './metadata';

interface StorageLayoutProps {
  children: React.ReactNode;
  params: Promise<{
    locale: Locale;
  }>;
}

export async function generateMetadata({ params }: StorageLayoutProps): Promise<Metadata> {
  const { locale } = await params;
  return await generateStorageMetadata(locale);
}

export default function StorageLayout({ children }: StorageLayoutProps) {
  return <>{children}</>;
}
