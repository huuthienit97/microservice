"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Navigation } from "@/components/ui/Navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import challengeService, { ChallengeListItem } from "@/lib/challenge.service";

export function NftChallengePageClient({ params }: { params: Promise<{ locale: string }> }) {
  const t = useTranslations("NftChallenge");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<ChallengeListItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "registrationStartDate" | "participantCount" | "totalPrizePool">("createdAt");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const fetchData = useMemo(
    () =>
      async () => {
        try {
          setLoading(true);
          setError(null);

          const filters: any = {
            page,
            limit: 12,
            sortBy,
            sortOrder: "desc",
            status: "PUBLISHED",
            visibility: "PUBLIC"
          };

          if (search.trim()) filters.search = search.trim();
          if (selectedCategory) filters.categoryId = selectedCategory;
          if (selectedDifficulty) filters.difficultyLevel = parseInt(selectedDifficulty);

          const result = await challengeService.getPublicChallenges(filters);

          setItems(result.data?.challenges || []);
          setTotalPages(result.data?.pagination?.totalPages || 0);
          setTotal(result.data?.pagination?.total || 0);
        } catch (e: any) {
          setError(e.message || "Failed to load challenges");
        } finally {
          setLoading(false);
        }
      },
    [page, search, selectedCategory, selectedDifficulty, sortBy]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onSearch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    await fetchData();
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setSelectedDifficulty("");
    setSortBy("createdAt");
    setPage(1);
  };

  const getStatusBadge = (challenge: ChallengeListItem) => {
    const now = new Date();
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
    return { text: t("status.unknown"), color: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300" };
  };

  const getDifficultyStars = (level: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <div
        key={i}
        className={`w-2 h-2 rounded-full ${
          i < level ? 'bg-yellow-400' : 'bg-gray-300 dark:bg-gray-600'
        }`}
      />
    ));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      <Navigation title={t("title")} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 text-purple-700 dark:text-purple-300 text-sm font-medium mb-4">
            <div className="w-2 h-2 bg-purple-500 rounded-full mr-2 animate-pulse"></div>
            {t("hero.explore")}
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            NFT <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">Challenge</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-8 max-w-3xl mx-auto">
            {t("hero.description")}
          </p>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-2xl mx-auto mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">{total}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">{t("stats.totalChallenges")}</div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-2">
                {items.filter(c => getStatusBadge(c).text === t("status.registrationOpen")).length}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">{t("stats.registrationOpen")}</div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
              <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-2">
                {items.reduce((sum, c) => sum + (c.participantCount || 0), 0)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">{t("stats.participants")}</div>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 mb-8">
          <div className="p-6">
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Search Section */}
              <div className="flex-1">
                <form onSubmit={onSearch} className="flex gap-3">
                  <div className="flex-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t("search.placeholder")}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
                    />
                  </div>
                  <Button type="submit" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-xl">
                    {t("search.button")}
                  </Button>
                </form>
              </div>

              {/* Filters Section */}
              <div className="flex flex-wrap gap-4">
                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                >
                  <option value="">{t("filters.allDifficulty")}</option>
                  <option value="1">{t("filters.easy")} (1 sao)</option>
                  <option value="2">{t("filters.quiteEasy")} (2 sao)</option>
                  <option value="3">{t("filters.medium")} (3 sao)</option>
                  <option value="4">{t("filters.hard")} (4 sao)</option>
                  <option value="5">{t("filters.veryHard")} (5 sao)</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                >
                  <option value="createdAt">{t("sort.newest")}</option>
                  <option value="registrationStartDate">{t("sort.upcoming")}</option>
                  <option value="participantCount">{t("sort.mostParticipants")}</option>
                  <option value="totalPrizePool">{t("sort.highestPrize")}</option>
                </select>

                {/* View Mode Toggle */}
                <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-xl p-1">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-2 rounded-lg transition-colors ${
                      viewMode === "grid" ? "bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                    }`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-2 rounded-lg transition-colors ${
                      viewMode === "list" ? "bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                    }`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                    </svg>
                  </button>
                </div>

                {(search || selectedCategory || selectedDifficulty || sortBy !== "createdAt") && (
                  <Button
                    onClick={resetFilters}
                    variant="secondary"
                    className="px-4 py-3 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl"
                  >
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="animate-pulse">
                  <div className="h-48 bg-gray-200 dark:bg-gray-700"></div>
                  <div className="p-6">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-3"></div>
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded mb-4 w-3/4"></div>
                    <div className="flex justify-between mb-4">
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                    </div>
                    <div className="flex justify-between">
                      <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                      <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">{t("error.title")}</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <Button onClick={() => fetchData()} className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white">
              {t("error.retry")}
            </Button>
          </div>
        )}

        {/* Challenge Cards */}
        {!loading && !error && (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {items.map((challenge) => {
                  const statusBadge = getStatusBadge(challenge);
                  return (
                    <div key={challenge.id} className="group bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden hover:shadow-xl hover:border-blue-200 dark:hover:border-blue-700 transition-all duration-300 transform hover:-translate-y-1">
                      {/* Challenge Image */}
                      <div className="relative h-48 overflow-hidden">
                        {challenge.bannerImageUrl ? (
                          <img
                            src={challenge.bannerImageUrl}
                            alt={challenge.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 flex items-center justify-center">
                            <svg className="w-16 h-16 text-purple-300 dark:text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}

                        {/* Status Badge */}
                        <div className="absolute top-4 left-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusBadge.color}`}>
                            {statusBadge.text}
                          </span>
                        </div>

                        {/* Prize Pool */}
                        {challenge.totalPrizePool && challenge.totalPrizePool > 0 && (
                          <div className="absolute top-4 right-4 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 px-3 py-1 rounded-full text-xs font-medium">
                            ${challenge.totalPrizePool}
                          </div>
                        )}

                        {/* Category */}
                        {challenge.category && (
                          <div className="absolute bottom-4 left-4">
                            <span
                              className="px-3 py-1 rounded-full text-xs font-medium text-white"
                              style={{ backgroundColor: challenge.category.color || '#6366f1' }}
                            >
                              {challenge.category.name}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Challenge Content */}
                      <div className="p-6">
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {challenge.title}
                          </h3>
                          {challenge.featured && (
                            <div className="flex-shrink-0 ml-2">
                              <div className="w-6 h-6 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
                                <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                              </div>
                            </div>
                          )}
                        </div>

                        {challenge.shortDescription && (
                          <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-3 mb-4">
                            {challenge.shortDescription}
                          </p>
                        )}

                        {/* Difficulty & Entry Fee */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500 dark:text-gray-400">{t("challenge.difficulty")}:</span>
                            <div className="flex items-center gap-1">
                              {getDifficultyStars(challenge.difficultyLevel || 1)}
                            </div>
                          </div>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {challenge.entryFee && challenge.entryFee > 0 ? `$${challenge.entryFee}` : t("challenge.free")}
                          </div>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-4 mb-6">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{challenge.participantCount || 0}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">{t("challenge.participants")}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-green-600 dark:text-green-400">{challenge.submissionCount || 0}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">{t("challenge.submissions")}</div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-3">
                          <a
                            href={`/nft-challenge/${challenge.id}`}
                            className="flex-1 text-center px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-xl font-medium transition-colors"
                          >
                            {t("challenge.viewDetails")}
                          </a>
                          {statusBadge.text === t("status.registrationOpen") ? (
                            <Button size="sm" className="bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-white rounded-xl px-4">
                              {t("challenge.join")}
                            </Button>
                          ) : statusBadge.text === t("status.submissionOpen") ? (
                            <Button size="sm" className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-xl px-4">
                              {t("challenge.submit")}
                            </Button>
                          ) : (
                            <Button size="sm" variant="secondary" disabled className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl px-4">
                              {statusBadge.text === t("status.upcoming") ? t("challenge.comingSoon") : t("challenge.closed")}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* List View */
              <div className="space-y-6">
                {items.map((challenge) => {
                  const statusBadge = getStatusBadge(challenge);
                  return (
                    <div key={challenge.id} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden hover:shadow-lg hover:border-blue-200 dark:hover:border-blue-700 transition-all duration-300">
                      <div className="flex">
                        {/* Challenge Image */}
                        <div className="w-48 h-32 flex-shrink-0">
                          {challenge.bannerImageUrl ? (
                            <img
                              src={challenge.bannerImageUrl}
                              alt={challenge.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 flex items-center justify-center">
                              <svg className="w-8 h-8 text-purple-300 dark:text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </div>

                        {/* Challenge Content */}
                        <div className="flex-1 p-6">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                                  {challenge.title}
                                </h3>
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusBadge.color}`}>
                                  {statusBadge.text}
                                </span>
                                {challenge.category && (
                                  <span
                                    className="px-3 py-1 rounded-full text-xs font-medium text-white"
                                    style={{ backgroundColor: challenge.category.color || '#6366f1' }}
                                  >
                                    {challenge.category.name}
                                  </span>
                                )}
                              </div>

                              {challenge.shortDescription && (
                                <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-2 mb-3">
                                  {challenge.shortDescription}
                                </p>
                              )}

                              <div className="flex items-center gap-6 text-sm text-gray-500 dark:text-gray-400">
                                <div className="flex items-center gap-2">
                                  <span>{t("challenge.difficulty")}:</span>
                                  <div className="flex items-center gap-1">
                                    {getDifficultyStars(challenge.difficultyLevel || 1)}
                                  </div>
                                </div>
                                <span>{t("challenge.participants")}: {challenge.participantCount || 0}</span>
                                <span>{t("challenge.submissions")}: {challenge.submissionCount || 0}</span>
                                <span>{challenge.entryFee && challenge.entryFee > 0 ? `$${challenge.entryFee}` : t("challenge.free")}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 ml-6">
                              <a
                                href={`/nft-challenge/${challenge.id}`}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-xl font-medium transition-colors"
                              >
                                {t("challenge.viewDetails")}
                              </a>
                              {statusBadge.text === t("status.registrationOpen") ? (
                                <Button size="sm" className="bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-white rounded-xl">
                                  {t("challenge.join")}
                                </Button>
                              ) : statusBadge.text === t("status.submissionOpen") ? (
                                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-xl">
                                  {t("challenge.submit")}
                                </Button>
                              ) : (
                                <Button size="sm" variant="secondary" disabled className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl">
                                  {statusBadge.text === t("status.upcoming") ? t("challenge.comingSoon") : t("challenge.closed")}
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Empty State */}
            {items.length === 0 && (
              <div className="text-center py-16">
                <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-12 h-12 text-gray-400 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  {t("empty.title")}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  {search || selectedDifficulty || sortBy !== "createdAt"
                    ? t("empty.filterMessage")
                    : t("empty.noChallenges")
                  }
                </p>
                {(search || selectedDifficulty || sortBy !== "createdAt") && (
                  <Button onClick={resetFilters} className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white">
                    {t("empty.clearFilters")}
                  </Button>
                )}
              </div>
            )}
          </>
        )}

        {/* Enhanced Pagination */}
        {!loading && !error && totalPages > 1 && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 mt-12">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {t("pagination.showing", { current: page, total: totalPages })}
                {total > 0 && (
                  <span className="ml-2">
                    ({t("pagination.totalChallenges", { total })})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage(1)}
                  className="rounded-xl px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  {t("pagination.first")}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-xl px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  {t("pagination.previous")}
                </Button>

                {/* Page Numbers */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }

                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                          page === pageNum
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-xl px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  {t("pagination.next")}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage(totalPages)}
                  className="rounded-xl px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  {t("pagination.last")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
