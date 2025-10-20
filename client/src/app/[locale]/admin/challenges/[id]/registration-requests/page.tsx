import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdminRegistrationRequests } from '@/components/admin/AdminRegistrationRequests';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'AdminRegistrationRequests' });

  return {
    title: t('title'),
    description: t('description'),
  };
}

export default function RegistrationRequestsPage({
  params
}: {
  params: { id: string; locale: string }
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => window.history.back()}
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50 hover:bg-white dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl px-4 py-2 transition-all duration-300 hover:shadow-md"
            >
              ← Back to Challenge
            </button>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-100 bg-clip-text text-transparent">
              Registration Requests
            </h1>
          </div>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Manage participant registration requests for this challenge
          </p>
        </div>

        {/* Content */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-6 hover:shadow-xl transition-all duration-300">
          <AdminRegistrationRequests challengeId={params.id} />
        </div>
      </div>
    </div>
  );
}
