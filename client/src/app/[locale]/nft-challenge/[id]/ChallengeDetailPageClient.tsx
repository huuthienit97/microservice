"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Navigation } from "@/components/ui/Navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import challengeService, { RegistrationStatus } from "@/lib/challenge.service";
import JoinChallengeForm from "@/components/challenge/JoinChallengeForm";
import SubmissionForm from "@/components/challenge/SubmissionForm";
import SubmissionGallery from "@/components/challenge/SubmissionGallery";
import { useAuth } from "@/contexts/AuthContext";

export function ChallengeDetailPageClient({ params }: { params: Promise<{ locale: string }> }) {
  const t = useTranslations("NftChallengeDetail");
  const routerParams = useParams();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const id = routerParams?.id as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<any>(null);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [registrationStatus, setRegistrationStatus] = useState<RegistrationStatus>({
    isRegistered: false,
    status: null,
    participant: null,
  });
  const [stats, setStats] = useState<any>(null);
  const [statsKey, setStatsKey] = useState(0); // Force re-render key
  const [activeTab, setActiveTab] = useState<"overview" | "rules" | "timeline" | "submissions">("overview");

  // Function to refresh stats and registration status without page reload
  const refreshStats = async () => {
    try {
      const statsResult = await challengeService.getChallengeStats(id);
      setStats(statsResult.data);
      console.log('Stats refreshed after submission');

      // Also refresh registration status
      const newStatus = await challengeService.getRegistrationStatus(id);
      setRegistrationStatus(newStatus);
      console.log('Registration status refreshed after submission');
    } catch (error) {
      console.error('Failed to refresh stats:', error);
    }
  };
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    if (!id) return;

    // Reset registration status when challenge changes
    setRegistrationStatus({
      isRegistered: false,
      status: null,
      participant: null,
    });

    const run = async () => {
      try {
        setLoading(true);

        // Fetch challenge details, stats, and rounds (public endpoints)
        const promises: Promise<any>[] = [
          challengeService.getChallengeById(id, { includeCategory: true, computeStats: true }),
          challengeService.getChallengeStats(id),
        ];

        // Always fetch rounds separately
        promises.push(
          fetch(`http://localhost:7011/api/v1/challenges/${id}/rounds`, {
            headers: {
              'Content-Type': 'application/json',
            },
            cache: 'no-store',
          }).then(res => res.json()).catch((error) => {
            console.error('Rounds fetch error:', error);
            return { success: true, data: [] };
          })
        );

        // Only fetch registration status if user is authenticated
        if (isAuthenticated) {
          promises.push(challengeService.getRegistrationStatus(id));
        }

        const results = await Promise.all(promises);

        // Merge challenge data with rounds
        const challengeData = results[0].data;
        const roundsData = results[2]?.success ? results[2].data : [];
        console.log('Challenge data:', challengeData);
        console.log('Rounds data:', roundsData);
        console.log('Rounds API result:', results[2]);

        const mergedChallenge = {
          ...challengeData,
          rounds: roundsData
        };

        setChallenge(mergedChallenge);
        setStats(results[1].data);
        setStatsKey(prev => prev + 1);

        console.log('Stats loaded:', results[1].data);
        console.log('Submission count:', results[1].data?.overview?.submissionCount);

        // Set registration status if fetched (index 3 when authenticated)
        if (isAuthenticated && results[3]) {
          setRegistrationStatus(results[3]);
        } else if (!isAuthenticated) {
          // Ensure status is reset for non-authenticated users
          setRegistrationStatus({
            isRegistered: false,
            status: null,
            participant: null,
          });
        }
      } catch (e: any) {
        setError(e.message || "Failed to load challenge");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id, isAuthenticated]);

  // Refresh registration status when component gains focus or becomes visible (user comes back from admin)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && isAuthenticated && challenge) {
        challengeService.getRegistrationStatus(id)
          .then(status => {
            console.log('🔄 Refreshed registration status on visibility change:', status);
            setRegistrationStatus(status);
          })
          .catch(error => {
            console.error('Failed to refresh registration status on visibility change:', error);
          });
      }
    };

    const handleFocus = () => {
      if (isAuthenticated && challenge) {
        challengeService.getRegistrationStatus(id)
          .then(status => {
            console.log('🔄 Refreshed registration status on focus:', status);
            setRegistrationStatus(status);
          })
          .catch(error => {
            console.error('Failed to refresh registration status on focus:', error);
          });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [id, isAuthenticated, challenge]);

  const getStatusBadge = (challenge: any) => {
    const now = new Date();

    // If challenge has rounds, use round-based logic
    if (challenge.rounds && challenge.rounds.length > 0) {
      const regStart = new Date(challenge.registrationStartDate || "");
      const regEnd = new Date(challenge.registrationEndDate || "");

      console.log('🔍 getStatusBadge Debug:', {
        now,
        regStart,
        regEnd,
        roundsCount: challenge.rounds.length,
        rounds: challenge.rounds.map((r: any) => ({ name: r.name, status: r.status, startDate: r.startDate, endDate: r.endDate }))
      });

      // Check if any round is currently active for submission
      const activeRound = challenge.rounds.find((round: any) => {
        const roundStart = new Date(round.startDate);
        const roundEnd = new Date(round.endDate);
        return round.status === 'ACTIVE' && now >= roundStart && now <= roundEnd;
      });

      console.log('🔍 Active round check:', {
        activeRound: activeRound ? activeRound.name : null,
        activeRoundStatus: activeRound?.status,
        activeRoundStart: activeRound?.startDate,
        activeRoundEnd: activeRound?.endDate,
        now
      });

      // PRIORITY: If there's an active round, show submission open regardless of registration period
      if (activeRound) {
        console.log('✅ Status: submissionOpen (active round)');
        return { text: t("status.submissionOpen"), color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300" };
      }

      // Otherwise, check challenge-level status
      if (now < regStart) {
        console.log('📅 Status: upcoming (before registration start)');
        return { text: t("status.upcoming"), color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" };
      } else if (now >= regStart && now <= regEnd) {
        console.log('📅 Status: registrationOpen (during registration period)');
        return { text: t("status.registrationOpen"), color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" };
      } else {
        // After registration period - check if in submission period
        const subStart = new Date(challenge.submissionStartDate || challenge.registrationEndDate || "");
        const subEnd = new Date(challenge.submissionEndDate || "");

        console.log('📅 Submission period check:', {
          subStart,
          subEnd,
          now,
          inSubmissionPeriod: now >= subStart && now <= subEnd
        });

        if (now >= subStart && now <= subEnd) {
          console.log('✅ Status: submissionOpen (during submission period)');
          return { text: t("status.submissionOpen"), color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300" };
        }

        // Check if all rounds have ended
        const allRoundsEnded = challenge.rounds.every((round: any) => {
          const roundEnd = new Date(round.endDate);
          return now > roundEnd;
        });
        if (allRoundsEnded) {
          console.log('❌ Status: ended (all rounds ended)');
          return { text: t("status.ended"), color: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300" };
        } else {
          console.log('⏳ Status: registrationClosed (waiting for submission period)');
          return { text: t("status.registrationClosed"), color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300" };
        }
      }
    } else {
      // Original logic for challenges without rounds
      const regStart = new Date(challenge.registrationStartDate || "");
      const regEnd = new Date(challenge.registrationEndDate || "");
      const subStart = new Date(challenge.submissionStartDate || "");
      const subEnd = new Date(challenge.submissionEndDate || "");

      if (now < regStart) {
        return { text: t("status.upcoming"), color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" };
      } else if (now >= regStart && now <= regEnd) {
        return { text: t("status.registrationOpen"), color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" };
      } else if (now >= subStart && now <= subEnd) {
        return { text: t("status.submissionOpen"), color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300" };
      } else if (now > subEnd) {
        return { text: t("status.ended"), color: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300" };
      }
    }

    return { text: t("status.unknown"), color: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300" };
  };

  const getDifficultyStars = (level: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <div
        key={i}
        className={`w-3 h-3 rounded-full ${
          i < level ? 'bg-yellow-400' : 'bg-gray-300 dark:bg-gray-600'
        }`}
      />
    ));
  };

  const handleJoinChallenge = () => {
    // Check if user is authenticated
    if (!isAuthenticated) {
      alert("Vui lòng đăng nhập để tham gia cuộc thi");
      router.push(`/${routerParams.locale}/login`);
      return;
    }

    // Check if user is already registered
    if (registrationStatus.isRegistered) {
      alert("Bạn đã đăng ký tham gia cuộc thi này");
      return;
    }

    // Show join form
    setShowJoinForm(true);
  };

  const handleRegistrationSuccess = async () => {
    // Close join form
    setShowJoinForm(false);

    // Refresh registration status after registration
    try {
      const newStatus = await challengeService.getRegistrationStatus(id);
      setRegistrationStatus(newStatus);
    } catch (error) {
      console.error('Failed to refresh registration status:', error);
    }
  };

  const handleJoinFormCancel = () => {
    setShowJoinForm(false);
  };

  const handleRegistrationSuccessOld = async (paymentUrl?: string) => {
    if (paymentUrl) {
      // Payment required - user will be redirected to payment page
      alert("Đang chuyển đến trang thanh toán...");
    } else {
      // Free contest or registration successful
      alert("Đăng ký thành công!");
    }

    // Always refresh registration status after registration
    try {
      const newStatus = await challengeService.getRegistrationStatus(id);
      setRegistrationStatus(newStatus);
    } catch (error) {
      console.error('Failed to refresh registration status:', error);
    }

    // Close modal if any
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors">
      <Navigation title={t("title")} />

      {/* Join Challenge Form */}
      {showJoinForm && challenge && (
        <JoinChallengeForm
          challengeId={challenge.id}
          challengeTitle={challenge.title}
          onSuccess={handleRegistrationSuccess}
          onCancel={handleJoinFormCancel}
        />
      )}

      {/* Submit Form */}
      {showSubmitForm && challenge && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl">
            <SubmissionForm
              challengeId={challenge.id}
              onSuccess={() => {
                setShowSubmitForm(false);
                // Refresh stats without page reload
                refreshStats();
              }}
              onCancel={() => setShowSubmitForm(false)}
            />
          </div>
        </div>
      )}


      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {t("backToList")}
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
              <div className="animate-pulse">
                <div className="h-64 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600"></div>
                <div className="p-8">
                  <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-6 w-3/4"></div>
                  <div className="flex gap-4">
                    <div className="h-10 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-32"></div>
                    <div className="h-10 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-24"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">{t("error.title")}</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()} className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white transition-colors">
              {t("error.retry")}
            </Button>
          </div>
        )}

        {/* Challenge Content */}
        {!loading && !error && challenge && (
          <div className="space-y-8">
            {/* Hero Section */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
              <div className="relative">
                {challenge.bannerImageUrl ? (
                  <div className="h-64 md:h-80 overflow-hidden">
                    <img
                      src={challenge.bannerImageUrl}
                      alt={challenge.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-64 md:h-80 bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 flex items-center justify-center">
                    <svg className="w-24 h-24 text-purple-300 dark:text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}

                {/* Status Badge */}
                <div className="absolute top-6 left-6 flex flex-col gap-2">
                  {(() => {
                    const statusBadge = getStatusBadge(challenge);
                    return (
                      <>
                        <span className={`px-4 py-2 rounded-full text-sm font-medium ${statusBadge.color} backdrop-blur-sm`}>
                          {statusBadge.text}
                        </span>
                        {registrationStatus.isRegistered && (
                          <span className={`px-4 py-2 rounded-full text-sm font-medium backdrop-blur-sm ${
                            registrationStatus.status === 'PENDING_ADMIN_APPROVAL' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                            registrationStatus.status === 'QUALIFIED' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                            registrationStatus.status === 'SUBMITTED' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                            'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
                          }`}>
                            {registrationStatus.status === 'PENDING_ADMIN_APPROVAL' ? '⏳ Chờ duyệt' :
                             registrationStatus.status === 'QUALIFIED' ? '✅ Đã tham gia' :
                             registrationStatus.status === 'SUBMITTED' ? '📝 Đã nộp bài' :
                             '✓ Đã đăng ký'}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>

                {/* Prize Pool */}
                {challenge.totalPrizePool && challenge.totalPrizePool > 0 && (
                  <div className="absolute top-6 right-6 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 px-4 py-2 rounded-full text-sm font-medium backdrop-blur-sm">
                    ${challenge.totalPrizePool}
                  </div>
                )}
              </div>

              <div className="p-8">
                {/* Title & Category */}
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
                  <div className="flex-1">
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-3">
                      {challenge.title}
                    </h1>
                    {challenge.shortDescription && (
                      <p className="text-xl text-gray-600 dark:text-gray-400 leading-relaxed">
                        {challenge.shortDescription}
                      </p>
                    )}
                  </div>

                  {challenge.category && (
                    <div className="flex-shrink-0">
                      <span
                        className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium text-white"
                        style={{ backgroundColor: challenge.category.color || '#6366f1' }}
                      >
                        {challenge.category.name}
                      </span>
                    </div>
                  )}
                </div>

                {/* Challenge Meta */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                  {/* Difficulty */}
                  <div className="text-center">
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">{t("difficulty.label")}</div>
                    <div className="flex items-center justify-center gap-1">
                      {getDifficultyStars(challenge.difficultyLevel || 1)}
                    </div>
                  </div>

                  {/* Entry Fee */}
                  <div className="text-center">
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">{t("entryFee.label")}</div>
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {challenge.entryFee && challenge.entryFee > 0 ? `$${challenge.entryFee}` : t("entryFee.free")}
                    </div>
                  </div>

                  {/* Participants */}
                  <div className="text-center">
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">{t("participants.label")}</div>
                    <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                      {stats?.overview?.participantCount || 0}
                    </div>
                  </div>

                  {/* Submissions */}
                  <div className="text-center">
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">{t("submissions.label")}</div>
                    <div className="text-lg font-bold text-green-600 dark:text-green-400">
                      {stats?.overview?.submissionCount || 0}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4">
                  {(() => {
                    const statusBadge = getStatusBadge(challenge);

                    // Check if registration is open based on dates, not status badge
                    const now = new Date();
                    const regStart = new Date(challenge.registrationStartDate || "");
                    const regEnd = new Date(challenge.registrationEndDate || "");
                    const registrationIsOpen = now >= regStart && now <= regEnd;

                    const canJoin = registrationIsOpen && !registrationStatus.isRegistered && registrationStatus.status !== 'PENDING_ADMIN_APPROVAL';

                    return (
                      <>
                        {canJoin ? (
                          <Button
                            onClick={handleJoinChallenge}
                            disabled={isJoining}
                            className="flex-1 sm:flex-none bg-green-600 hover:bg-green-700 text-white font-medium px-8 py-3 rounded-xl"
                          >
                            {isJoining ? (
                              <span className="flex items-center gap-2">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                {t("actions.joining")}
                              </span>
                            ) : (
                              t("actions.join")
                            )}
                          </Button>
                        ) : registrationStatus.status === 'PENDING_ADMIN_APPROVAL' ? (
                          <Button
                            disabled
                            className="flex-1 sm:flex-none bg-blue-400 text-white font-medium px-8 py-3 rounded-xl cursor-not-allowed"
                          >
                            {t("actions.pendingApproval")}
                          </Button>
                        ) : registrationStatus.isRegistered ? (
                          <Button
                            disabled
                            className="flex-1 sm:flex-none bg-green-600 text-white font-medium px-8 py-3 rounded-xl cursor-not-allowed"
                          >
                            {t("actions.registered")}
                          </Button>
                        ) : !registrationIsOpen ? (
                          <Button
                            disabled
                            className="flex-1 sm:flex-none bg-gray-300 dark:bg-gray-700 !text-gray-900 dark:text-gray-400 font-medium px-8 py-3 rounded-xl cursor-not-allowed"
                          >
                            {t("actions.registrationClosed")}
                          </Button>
                        ) : (
                          <Button
                            disabled
                            className="flex-1 sm:flex-none bg-gray-300 dark:bg-gray-700 !text-gray-900 dark:text-gray-400 font-medium px-8 py-3 rounded-xl cursor-not-allowed"
                          >
                            {t("actions.unknown")}
                          </Button>
                        )}

                        <Button
                          variant="secondary"
                          className="flex-1 sm:flex-none border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium px-6 py-3 rounded-xl"
                        >
                          {t("actions.favorite")}
                        </Button>

                        <Button
                          variant="secondary"
                          className="flex-1 sm:flex-none border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium px-6 py-3 rounded-xl"
                        >
                          {t("actions.share")}
                        </Button>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
              <div className="border-b border-gray-200 dark:border-gray-600">
                <nav key={statsKey} className="flex space-x-8 px-8 py-4">
                  {[
                    { id: "overview", label: t("tabs.overview"), count: null },
                    { id: "rules", label: t("tabs.rules"), count: null },
                    { id: "timeline", label: t("tabs.timeline"), count: null },
                    { id: "submissions", label: t("tabs.submissions"), count: stats?.overview?.submissionCount || 0 }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id as any);
                        // Refresh stats when switching to submissions tab
                        if (tab.id === 'submissions') {
                          challengeService.getChallengeStats(id).then(result => {
                            if (result.success) {
                              setStats(result.data);
                              setStatsKey(prev => prev + 1); // Force re-render
                              console.log('Stats refreshed for submissions tab:', result.data?.overview?.submissionCount);
                            }
                          }).catch(error => {
                            console.error('Failed to refresh stats:', error);
                          });
                        }
                      }}
                      className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                        activeTab === tab.id
                          ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                          : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      {tab.label}
                      {tab.count !== null && (
                        <span className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full text-xs font-medium">
                          {tab.count}
                        </span>
                      )}
                    </button>
                  ))}
                </nav>
              </div>

              {/* Tab Content */}
              <div className="p-8">
                {activeTab === "overview" && (
                  <div className="space-y-8">
                    {/* Description */}
                    {challenge.description && (
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">{t("overview.description")}</h3>
                        <div className="prose max-w-none">
                          <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                            {challenge.description}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Key Stats */}
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">{t("overview.stats")}</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 text-center border border-blue-100 dark:border-blue-800/30 transition-colors">
                          <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">
                            {stats?.overview?.viewCount || 0}
                          </div>
                          <div className="text-sm text-blue-700 dark:text-blue-300">{t("overview.views")}</div>
                        </div>
                        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-6 text-center border border-green-100 dark:border-green-800/30 transition-colors">
                          <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-2">
                            {stats?.overview?.daysRemaining || 0}
                          </div>
                          <div className="text-sm text-green-700 dark:text-green-300">{t("overview.daysRemaining")}</div>
                        </div>
                        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-6 text-center border border-purple-100 dark:border-purple-800/30 transition-colors">
                          <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-2">
                            {challenge.maxParticipants || "∞"}
                          </div>
                          <div className="text-sm text-purple-700 dark:text-purple-300">{t("overview.maxParticipants")}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "rules" && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">{t("rules.title")}</h3>
                      <div className="prose max-w-none">
                        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700 transition-colors">
                          <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                            {challenge.rulesAndGuidelines || t("rules.noRules")}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "timeline" && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">{t("timeline.title")}</h3>

                    <div className="relative">
                      {/* Timeline Line */}
                      <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-600"></div>

                      <div className="space-y-8">
                        {/* Challenge Level Events */}
                        {[
                          {
                            title: t("timeline.registration"),
                            date: challenge.registrationStartDate,
                            endDate: challenge.registrationEndDate,
                            dotColor: "bg-green-500",
                            color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
                            description: t("timeline.registrationDesc"),
                            type: "challenge"
                          },
                          // Add rounds if they exist
                          ...(challenge.rounds && challenge.rounds.length > 0
                            ? challenge.rounds.map((round: any, roundIndex: number) => ({
                                title: `${t("timeline.round")} ${round.roundNumber}: ${round.name}`,
                                date: round.startDate,
                                endDate: round.endDate,
                                dotColor: round.status === 'ACTIVE' ? "bg-blue-500" : "bg-gray-500",
                                color: round.status === 'ACTIVE'
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
                                  : "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
                                description: `${t("timeline.submissionPeriod")} - ${round.description || t("timeline.roundSubmissionDesc")}`,
                                type: "round",
                                roundData: round
                              }))
                            : [
                                {
                                  title: t("timeline.submission"),
                                  date: challenge.submissionStartDate,
                                  endDate: challenge.submissionEndDate,
                                  dotColor: "bg-blue-500",
                                  color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
                                  description: t("timeline.submissionDesc"),
                                  type: "challenge"
                                }
                              ]
                          ),
                          {
                            title: t("timeline.evaluation"),
                            date: challenge.evaluationEndDate,
                            dotColor: "bg-yellow-500",
                            color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
                            description: t("timeline.evaluationDesc"),
                            type: "challenge"
                          },
                          {
                            title: t("timeline.announcement"),
                            date: challenge.announcementDate,
                            dotColor: "bg-purple-500",
                            color: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
                            description: t("timeline.announcementDesc"),
                            type: "challenge"
                          }
                        ].map((item, index) => (
                          <div key={index} className="relative flex items-start gap-6">
                            {/* Timeline Dot */}
                            <div className="flex-shrink-0 w-16 h-16 bg-white dark:bg-gray-800 border-4 border-gray-200 dark:border-gray-600 rounded-full flex items-center justify-center z-10 shadow-sm">
                              <div className={`w-6 h-6 rounded-full ${item.dotColor}`}></div>
                            </div>

                            {/* Content */}
                            <div className="flex-1 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600 p-6 shadow-sm transition-colors">
                              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                <div className="flex-1">
                                  <h4 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">{item.title}</h4>
                                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">{item.description}</p>
                                  <div className="text-sm text-gray-500 dark:text-gray-400">
                                    <div className="font-medium">
                                      {formatDate(item.date)}
                                    </div>
                                    {item.endDate && (
                                      <div className="mt-1">
                                        {t("timeline.until")} {formatDate(item.endDate)}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex-shrink-0">
                                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${item.color}`}>
                                    {(() => {
                                      const now = new Date();
                                      const startDate = new Date(item.date);
                                      const endDate = item.endDate ? new Date(item.endDate) : null;

                                      if (now < startDate) return t("timeline.upcoming");
                                      if (endDate && now >= startDate && now <= endDate) return t("timeline.ongoing");
                                      if (!endDate && now >= startDate) return t("timeline.past");
                                      if (endDate && now > endDate) return t("timeline.completed");
                                      return t("timeline.pending");
                                    })()}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "submissions" && (
                  <div className="space-y-6">
                    {/* Submit Button for registered users */}
                    {(() => {
                      const statusBadge = getStatusBadge(challenge);
                      const canSubmit = statusBadge.text === t("status.submissionOpen") && registrationStatus.isRegistered;

                      // Debug canSubmit logic
                      console.log('🔍 canSubmit Debug:', {
                        challengeStatus: statusBadge.text,
                        expectedStatus: t("status.submissionOpen"),
                        isRegistered: registrationStatus.isRegistered,
                        registrationStatus: registrationStatus.status,
                        canSubmit
                      });

                      return canSubmit ? (
                        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-semibold text-blue-900 dark:text-blue-100">
                                {t("submissions.submitNow")}
                              </h3>
                              <p className="text-sm text-blue-700 dark:text-blue-300">
                                Thời gian nộp bài đang diễn ra. Hãy nộp bài của bạn!
                              </p>
                            </div>
                            <Button
                              onClick={() => setShowSubmitForm(true)}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2 rounded-lg"
                            >
                              {t("actions.submit")}
                            </Button>
                          </div>
                        </div>
                      ) : null;
                    })()}

                    <SubmissionGallery challengeId={id} />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
