"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
// Admin layout is applied at route level
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FileText, Trophy, Users, ClipboardList, FileCheck } from "lucide-react";
import challengeService from "@/lib/challenge.service";
import RoundList from "@/components/admin/rounds/RoundList";
import ParticipantList from "@/components/admin/participants/ParticipantList";
import { AdminRegistrationRequests } from "@/components/admin/AdminRegistrationRequests";
import SubmissionList from "@/components/admin/submissions/SubmissionList";

export default function AdminChallengeViewPage() {
  const t = useTranslations("AdminChallenges");
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'rounds' | 'participants' | 'registration-requests' | 'submissions'>('details');

  useEffect(() => {
    if (!id) return;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await challengeService.getChallengeById(id, { 
          includeCategory: true,
          includeRounds: true,
          computeStats: true 
        });
        setChallenge(res.data);
      } catch (e: any) {
        setError(e.message || "Failed to load challenge");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  const handleDelete = async () => {
    if (!challenge?.id) return;
    setDeleting(true);
    try {
      await challengeService.deleteChallenge(challenge.id);
      router.push("/admin/challenges");
    } catch (e: any) {
      setError(e.message || "Failed to delete challenge");
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-all duration-300">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
              <div className="text-gray-600 dark:text-gray-300">{t("loading")}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-all duration-300">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
            <div className="text-red-800 dark:text-red-300">
              <div className="font-semibold mb-2">{t("error")}</div>
              <div>{error}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-all duration-300">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-6">
            <div className="text-yellow-800 dark:text-yellow-300">
              <div className="font-semibold mb-2">Challenge Not Found</div>
              <div>The requested challenge could not be found.</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-all duration-300">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header Actions */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => router.push("/admin/challenges")}
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50 hover:bg-white dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
            >
              ← Back to Challenges
            </Button>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-100 bg-clip-text text-transparent">
              Challenge Management
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={() => router.push(`/admin/challenges/${challenge.id}/edit`)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-medium"
            >
              Edit Challenge
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 dark:from-red-500 dark:to-red-600 dark:hover:from-red-600 dark:hover:to-red-700 text-white font-medium"
            >
              Delete
            </Button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl rounded-xl p-1 mb-8 border border-gray-200/50 dark:border-gray-700/50 shadow-lg">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab('details')}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg transition-all duration-300 ${
                activeTab === 'details'
                  ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-md'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-700/50'
              }`}
            >
              <FileText className={`w-4 h-4 transition-colors ${
                activeTab === 'details'
                  ? 'text-blue-500 dark:text-blue-400'
                  : 'text-gray-400 dark:text-gray-500'
              }`} />
              {t("detailsTab")}
            </button>
            <button
              onClick={() => setActiveTab('rounds')}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg transition-all duration-300 ${
                activeTab === 'rounds'
                  ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-md'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-700/50'
              }`}
            >
              <Trophy className={`w-4 h-4 transition-colors ${
                activeTab === 'rounds'
                  ? 'text-blue-500 dark:text-blue-400'
                  : 'text-gray-400 dark:text-gray-500'
              }`} />
              {t("roundsTab")}
            </button>
            <button
              onClick={() => setActiveTab('participants')}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg transition-all duration-300 ${
                activeTab === 'participants'
                  ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-md'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-700/50'
              }`}
            >
              <Users className={`w-4 h-4 transition-colors ${
                activeTab === 'participants'
                  ? 'text-blue-500 dark:text-blue-400'
                  : 'text-gray-400 dark:text-gray-500'
              }`} />
              {t("participantsTab")}
            </button>
            <button
              onClick={() => setActiveTab('registration-requests')}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg transition-all duration-300 ${
                activeTab === 'registration-requests'
                  ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-md'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-700/50'
              }`}
            >
              <ClipboardList className={`w-4 h-4 transition-colors ${
                activeTab === 'registration-requests'
                  ? 'text-blue-500 dark:text-blue-400'
                  : 'text-gray-400 dark:text-gray-500'
              }`} />
              {t("registrationRequestsTab")}
            </button>
            <button
              onClick={() => setActiveTab('submissions')}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg transition-all duration-300 ${
                activeTab === 'submissions'
                  ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-md'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-700/50'
              }`}
            >
              <FileCheck className={`w-4 h-4 transition-colors ${
                activeTab === 'submissions'
                  ? 'text-blue-500 dark:text-blue-400'
                  : 'text-gray-400 dark:text-gray-500'
              }`} />
              {t("submissionsTab")}
            </button>
          </div>
        </div>

      {/* Tab Content */}
      {activeTab === 'details' && (
        /* Challenge Info Cards */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300">
              <div className="p-6">
                <h2 className="text-2xl font-bold mb-6 bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-100 bg-clip-text text-transparent">
                  {challenge.title}
                </h2>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-3 border border-blue-200/50 dark:border-blue-700/50">
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">Status:</span>
                    <span className="ml-2 px-2 py-1 bg-blue-500 text-white rounded-full text-xs font-medium">
                      {challenge.status}
                    </span>
                  </div>
                  <div className="bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg p-3 border border-purple-200/50 dark:border-purple-700/50">
                    <span className="text-purple-600 dark:text-purple-400 font-semibold">Visibility:</span>
                    <span className="ml-2 text-gray-900 dark:text-gray-100 font-medium">{challenge.visibility}</span>
                  </div>
                  <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 rounded-lg p-3 border border-yellow-200/50 dark:border-yellow-700/50">
                    <span className="text-yellow-600 dark:text-yellow-400 font-semibold">Difficulty:</span>
                    <span className="ml-2 text-gray-900 dark:text-gray-100 font-medium">{challenge.difficultyLevel}/5</span>
                  </div>
                  <div className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-3 border border-green-200/50 dark:border-green-700/50">
                    <span className="text-green-600 dark:text-green-400 font-semibold">Featured:</span>
                    <span className="ml-2 text-gray-900 dark:text-gray-100 font-medium">{challenge.featured ? "Yes" : "No"}</span>
                  </div>
                  <div className="bg-gradient-to-r from-indigo-50 to-indigo-100 dark:from-indigo-900/20 dark:to-indigo-800/20 rounded-lg p-3 border border-indigo-200/50 dark:border-indigo-700/50">
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Entry Fee:</span>
                    <span className="ml-2 text-gray-900 dark:text-gray-100 font-medium">${challenge.entryFee || 0}</span>
                  </div>
                  <div className="bg-gradient-to-r from-pink-50 to-pink-100 dark:from-pink-900/20 dark:to-pink-800/20 rounded-lg p-3 border border-pink-200/50 dark:border-pink-700/50">
                    <span className="text-pink-600 dark:text-pink-400 font-semibold">Participants:</span>
                    <span className="ml-2 text-gray-900 dark:text-gray-100 font-medium">{challenge.participantCount || 0}</span>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300">
              <div className="p-6">
                <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full"></div>
                  Description
                </h3>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">{challenge.description}</p>
                {challenge.shortDescription && (
                  <div className="mt-6 p-4 bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-700 rounded-lg border border-slate-200/50 dark:border-slate-600/50">
                    <h4 className="font-semibold mb-2 text-gray-900 dark:text-gray-100">Short Description</h4>
                    <p className="text-gray-600 dark:text-gray-400">{challenge.shortDescription}</p>
                  </div>
                )}
              </div>
            </Card>

            {challenge.rulesAndGuidelines && (
              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300">
                <div className="p-6">
                  <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <div className="w-2 h-2 bg-gradient-to-r from-green-500 to-green-600 rounded-full"></div>
                    Rules & Guidelines
                  </h3>
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg p-4 border border-green-200/50 dark:border-green-700/50">
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">{challenge.rulesAndGuidelines}</p>
                  </div>
                </div>
              </Card>
            )}

            {challenge.judgingCriteria && challenge.judgingCriteria.length > 0 && (
              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300">
                <div className="p-6">
                  <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <div className="w-2 h-2 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full"></div>
                    Judging Criteria
                  </h3>
                  <div className="space-y-4">
                    {challenge.judgingCriteria.map((criteria: any, index: number) => (
                      <div key={index} className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-lg p-4 border border-purple-200/50 dark:border-purple-700/50">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-semibold text-gray-900 dark:text-gray-100">{criteria.name}</h4>
                          <span className="px-2 py-1 bg-purple-500 text-white rounded-full text-xs font-medium">{criteria.weight}%</span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">{criteria.description}</p>
                        <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">Max Score: {criteria.maxScore}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            )}
        </div>

          {/* Sidebar Info */}
          <div className="space-y-6">
            <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300">
              <div className="p-6">
                <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <div className="w-2 h-2 bg-gradient-to-r from-orange-500 to-orange-600 rounded-full"></div>
                  Timeline
                </h3>
                <div className="space-y-4 text-sm">
                  <div className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-lg p-3 border border-orange-200/50 dark:border-orange-700/50">
                    <span className="text-orange-600 dark:text-orange-400 font-semibold">Registration:</span>
                    <div className="mt-1">
                      <div className="text-gray-900 dark:text-gray-100 font-medium">{new Date(challenge.registrationStartDate).toLocaleDateString()}</div>
                      <div className="text-gray-500 dark:text-gray-400">to {new Date(challenge.registrationEndDate).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-3 border border-blue-200/50 dark:border-blue-700/50">
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">Submission:</span>
                    <div className="mt-1">
                      <div className="text-gray-900 dark:text-gray-100 font-medium">{new Date(challenge.submissionStartDate).toLocaleDateString()}</div>
                      <div className="text-gray-500 dark:text-gray-400">to {new Date(challenge.submissionEndDate).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 rounded-lg p-3 border border-green-200/50 dark:border-green-700/50">
                    <span className="text-green-600 dark:text-green-400 font-semibold">Evaluation End:</span>
                    <div className="mt-1 text-gray-900 dark:text-gray-100 font-medium">{new Date(challenge.evaluationEndDate).toLocaleDateString()}</div>
                  </div>
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-3 border border-purple-200/50 dark:border-purple-700/50">
                    <span className="text-purple-600 dark:text-purple-400 font-semibold">Announcement:</span>
                    <div className="mt-1 text-gray-900 dark:text-gray-100 font-medium">{new Date(challenge.announcementDate).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300">
              <div className="p-6">
                <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <div className="w-2 h-2 bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-full"></div>
                  Statistics
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center p-3 bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 rounded-lg border border-cyan-200/50 dark:border-cyan-700/50">
                    <span className="text-cyan-600 dark:text-cyan-400 font-semibold">View Count:</span>
                    <span className="text-gray-900 dark:text-gray-100 font-bold">{challenge.viewCount || 0}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200/50 dark:border-blue-700/50">
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">Participants:</span>
                    <span className="text-gray-900 dark:text-gray-100 font-bold">{challenge.participantCount || 0}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg border border-green-200/50 dark:border-green-700/50">
                    <span className="text-green-600 dark:text-green-400 font-semibold">Submissions:</span>
                    <span className="text-gray-900 dark:text-gray-100 font-bold">{challenge.submissionCount || 0}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 rounded-lg border border-yellow-200/50 dark:border-yellow-700/50">
                    <span className="text-yellow-600 dark:text-yellow-400 font-semibold">Trending Score:</span>
                    <span className="text-gray-900 dark:text-gray-100 font-bold">{challenge.trendingScore || 0}</span>
                  </div>
                </div>
              </div>
            </Card>

            {challenge.searchTags && challenge.searchTags.length > 0 && (
              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300">
                <div className="p-6">
                  <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <div className="w-2 h-2 bg-gradient-to-r from-pink-500 to-pink-600 rounded-full"></div>
                    Tags
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {challenge.searchTags.map((tag: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1.5 bg-gradient-to-r from-pink-100 to-rose-100 dark:from-pink-900/30 dark:to-rose-900/30 text-pink-700 dark:text-pink-300 rounded-full text-sm font-medium border border-pink-200/50 dark:border-pink-700/50 hover:shadow-md transition-all duration-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </Card>
            )}

            <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300">
              <div className="p-6">
                <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <div className="w-2 h-2 bg-gradient-to-r from-slate-500 to-slate-600 rounded-full"></div>
                  Metadata
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-800/50 dark:to-gray-800/50 rounded-lg p-3 border border-slate-200/50 dark:border-slate-600/50">
                    <span className="text-slate-600 dark:text-slate-400 font-semibold">Created:</span>
                    <div className="mt-1 text-gray-900 dark:text-gray-100 font-medium">{new Date(challenge.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="bg-gradient-to-r from-gray-50 to-slate-50 dark:from-gray-800/50 dark:to-slate-800/50 rounded-lg p-3 border border-gray-200/50 dark:border-gray-600/50">
                    <span className="text-gray-600 dark:text-gray-400 font-semibold">Updated:</span>
                    <div className="mt-1 text-gray-900 dark:text-gray-100 font-medium">{new Date(challenge.updatedAt).toLocaleString()}</div>
                  </div>
                  <div className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-800/50 dark:to-slate-700/50 rounded-lg p-3 border border-slate-200/50 dark:border-slate-600/50">
                    <span className="text-slate-600 dark:text-slate-400 font-semibold">Created By:</span>
                    <div className="mt-1 text-gray-900 dark:text-gray-100 font-medium">{challenge.createdBy}</div>
                  </div>
                </div>
              </div>
            </Card>
        </div>
        </div>
      )}

      {/* Round Management Tab */}
      {activeTab === 'rounds' && (
        <div className="max-w-6xl mx-auto">
          <RoundList challengeId={challenge.id} />
        </div>
      )}

      {/* Participant Management Tab */}
      {activeTab === 'participants' && (
        <div className="max-w-6xl mx-auto">
          <ParticipantList challengeId={challenge.id} />
        </div>
      )}

      {/* Registration Requests Tab */}
      {activeTab === 'registration-requests' && (
        <div className="max-w-6xl mx-auto">
          <AdminRegistrationRequests challengeId={challenge.id} />
        </div>
      )}

      {activeTab === 'submissions' && (
        <div className="max-w-6xl mx-auto">
          <SubmissionList challengeId={challenge.id} />
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50">
          <Card>
            <div className="p-6 max-w-md">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">{t("confirmDelete")}</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {t("deleteWarning", { title: challenge.title })}
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? t("loading") : "Delete"}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
      </div>
    </div>
  );
}
