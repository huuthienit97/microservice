"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
// Note: Admin layout is provided by route-level layout. Avoid double rendering.
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import challengeService from "@/lib/challenge.service";

export default function CreateChallengePage() {
  const t = useTranslations("Common");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Phase 2: wire API quick-create to test backend quickly
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const formEl = e.currentTarget as HTMLFormElement;
      const formData = new FormData(formEl);
      const title = String(formData.get('title') || '');
      const description = String(formData.get('description') || '');
      await challengeService.quickCreateChallenge({
        title,
        description,
        registrationHours: 24,
        submissionHours: 48,
        evaluationHours: 72,
        announcementDelayHours: 24,
        featured: true,
      });
      window.location.href = "/admin/challenges";
    } catch (e: any) {
      setError(e.message || "Create failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <Card>
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Create Challenge</h1>
          {error && <div className="text-red-600 dark:text-red-400 text-sm">{t("error")}: {error}</div>}
          <div className="grid gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
              <input
                name="title"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea
                name="description"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                rows={6}
                required
              />
            </div>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={submitting}>{submitting ? t("loading") : t("create")}</Button>
            <a href="/admin/challenges" className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 text-sm transition-colors">Cancel</a>
          </div>
        </form>
      </Card>
    </div>
  );
}


