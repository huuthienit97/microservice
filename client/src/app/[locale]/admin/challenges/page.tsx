"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
// Note: Admin layout is automatically applied by Next.js route layout. Do not wrap again.
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import challengeService from "@/lib/challenge.service";

interface ChallengeTableItem {
  id: string;
  title: string;
  status: string;
  visibility: string;
  difficultyLevel: number;
  participantCount: number;
  submissionCount: number;
  entryFee: number;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

const STATUS_COLORS = {
  'DRAFT': 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200',
  'PUBLISHED': 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
  'REGISTRATION_OPEN': 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300',
  'REGISTRATION_CLOSED': 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
  'SUBMISSION_OPEN': 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300',
  'SUBMISSION_CLOSED': 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300',
  'EVALUATION': 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-300',
  'COMPLETED': 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300',
  'CANCELLED': 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
  'ARCHIVED': 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200',
};

const VISIBILITY_COLORS = {
  'PUBLIC': 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
  'PRIVATE': 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
  'INVITE_ONLY': 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
};

export default function AdminChallengesPage() {
  const t = useTranslations("AdminChallenges");
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<ChallengeTableItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [limit] = useState(20);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  // Bulk actions
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);


  useEffect(() => {
    loadChallenges();
  }, [page, statusFilter, visibilityFilter, searchQuery]);

  const loadChallenges = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const filters: any = { page, limit };
      if (statusFilter) filters.status = statusFilter;
      if (visibilityFilter) filters.visibility = visibilityFilter;
      if (searchQuery.trim()) filters.search = searchQuery.trim();

      const result = await challengeService.getAdminChallenges(filters);
      setItems((result.data?.challenges || []) as unknown as ChallengeTableItem[]);
      setTotalPages(result.data?.pagination?.totalPages || 0);
      setTotal(result.data?.pagination?.total || 0);
      
      // Reset selections when data changes
      setSelectedIds([]);
      setSelectAll(false);
    } catch (e: any) {
      setError(e.message || "Failed to load challenges");
    } finally {
      setLoading(false);
    }
  };


  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    if (checked) {
      setSelectedIds(items.map(item => item.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectItem = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(selectedId => selectedId !== id));
      setSelectAll(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    
    setBulkDeleting(true);
    try {
      // Delete each selected challenge
      const deletePromises = selectedIds.map(id => challengeService.deleteChallenge(id));
      await Promise.all(deletePromises);
      
      // Reload data
      await loadChallenges();
      setShowBulkDeleteConfirm(false);
    } catch (e: any) {
      setError(e.message || "Failed to delete challenges");
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleQuickStatusChange = async (id: string, newStatus: string) => {
    try {
      await challengeService.updateChallenge(id, { status: newStatus });
      await loadChallenges();
    } catch (e: any) {
      setError(e.message || "Failed to update status");
    }
  };

  const resetFilters = () => {
    setStatusFilter('');
    setVisibilityFilter('');
    setSearchQuery('');
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Enhanced Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="relative">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-100 bg-clip-text text-transparent">
                {t("title")}
              </h1>
              <p className="mt-2 text-lg text-gray-600 dark:text-gray-300">{t("subtitle")}</p>
              <div className="absolute -bottom-2 left-0 w-24 h-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"></div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/challenges/create")}
                className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100"
              >
                {t("quickCreate")}
              </Button>
              <Button
                variant="default"
                onClick={() => router.push("/admin/challenges/create")}
                className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white font-medium px-6"
              >
                {t("createNewChallenge")}
              </Button>
            </div>
          </div>
          
          {/* Stats Overview */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="group bg-white dark:bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl border border-gray-200/50 dark:border-gray-700/50 p-6 transition-all duration-300 hover:scale-105 hover:-translate-y-1">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-blue-500/25 transition-shadow duration-300">
                    <div className="w-4 h-4 bg-white rounded-full"></div>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-300">{t("totalChallenges")}</p>
                  <p className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">{total}</p>
                </div>
              </div>
            </div>

            <div className="group bg-white dark:bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl border border-gray-200/50 dark:border-gray-700/50 p-6 transition-all duration-300 hover:scale-105 hover:-translate-y-1">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 dark:from-green-600 dark:to-emerald-700 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-green-500/25 transition-shadow duration-300">
                    <div className="w-4 h-4 bg-white rounded-full"></div>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors duration-300">{t("published")}</p>
                  <p className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                    {items.filter(c => c.status === 'PUBLISHED').length}
                  </p>
                </div>
              </div>
            </div>

            <div className="group bg-white dark:bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl border border-gray-200/50 dark:border-gray-700/50 p-6 transition-all duration-300 hover:scale-105 hover:-translate-y-1">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-600 dark:from-yellow-600 dark:to-orange-700 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-yellow-500/25 transition-shadow duration-300">
                    <div className="w-4 h-4 bg-white rounded-full"></div>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 group-hover:text-yellow-600 dark:group-hover:text-yellow-400 transition-colors duration-300">{t("draft")}</p>
                  <p className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                    {items.filter(c => c.status === 'DRAFT').length}
                  </p>
                </div>
              </div>
            </div>

            <div className="group bg-white dark:bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl border border-gray-200/50 dark:border-gray-700/50 p-6 transition-all duration-300 hover:scale-105 hover:-translate-y-1">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 dark:from-purple-600 dark:to-indigo-700 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-purple-500/25 transition-shadow duration-300">
                    <div className="w-4 h-4 bg-white rounded-full"></div>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors duration-300">{t("active")}</p>
                  <p className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                    {items.filter(c => ['REGISTRATION_OPEN', 'SUBMISSION_OPEN'].includes(c.status)).length}
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Enhanced Filters & Search */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 mb-6 hover:shadow-xl transition-all duration-300">
          <div className="p-6">
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Search Section */}
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                  Tìm kiếm challenges
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    placeholder="Nhập tên challenge, ID hoặc từ khóa..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent focus:bg-white dark:focus:bg-gray-700 transition-all duration-300 shadow-sm hover:shadow-md"
                  />
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400 dark:text-gray-500 group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400 transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Filter Section */}
              <div className="flex flex-wrap gap-4">
                <div className="min-w-[160px]">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                    Trạng thái
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
                  >
                    <option value="">Tất cả trạng thái</option>
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="REGISTRATION_OPEN">Đăng ký mở</option>
                    <option value="REGISTRATION_CLOSED">Đăng ký đóng</option>
                    <option value="SUBMISSION_OPEN">Nộp bài mở</option>
                    <option value="SUBMISSION_CLOSED">Nộp bài đóng</option>
                    <option value="EVALUATION">Đánh giá</option>
                    <option value="COMPLETED">Hoàn thành</option>
                    <option value="CANCELLED">Hủy bỏ</option>
                    <option value="ARCHIVED">Lưu trữ</option>
                  </select>
                </div>

                <div className="min-w-[140px]">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                    Hiển thị
                  </label>
                  <select
                    value={visibilityFilter}
                    onChange={(e) => setVisibilityFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
                  >
                    <option value="">Tất cả</option>
                    <option value="PUBLIC">Public</option>
                    <option value="PRIVATE">Private</option>
                    <option value="INVITE_ONLY">Invite Only</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <Button
                    variant="secondary"
                    onClick={resetFilters}
                    className="px-6 py-3 bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 hover:from-gray-200 hover:to-gray-300 dark:hover:from-gray-600 dark:hover:to-gray-500 text-gray-700 dark:text-gray-200 border border-gray-300/50 dark:border-gray-600/50 rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
                  >
                    Reset
                  </Button>
                </div>
              </div>
            </div>

            {/* Bulk Actions Bar */}
            {selectedIds.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 dark:text-blue-400 text-xs font-bold">{selectedIds.length}</span>
                      </div>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {selectedIds.length} challenge{selectedIds.length > 1 ? 's' : ''} được chọn
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSelectedIds([]);
                        setSelectAll(false);
                      }}
                      className="text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                    >
                      Bỏ chọn tất cả
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setShowBulkDeleteConfirm(true)}
                      className="bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600"
                    >
                      Xóa đã chọn
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      {/* Error Display */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-md">
          <div className="text-red-800 dark:text-red-300">{error}</div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="text-gray-500 dark:text-gray-400">{t("loading")}...</div>
        </div>
      )}

        {/* Professional Data Table */}
        {!loading && (
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 overflow-hidden hover:shadow-xl transition-all duration-300">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200/50 dark:divide-gray-700/50">
                <thead className="bg-gradient-to-r from-slate-100 via-gray-50 to-slate-100 dark:from-slate-800 dark:via-gray-700 dark:to-slate-800">
                  <tr>
                    <th className="px-6 py-4 text-left">
                      <input
                        type="checkbox"
                        checked={selectAll}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        className="w-4 h-4 text-blue-600 bg-gray-100 dark:bg-gray-600 border-gray-300 dark:border-gray-500 rounded focus:ring-blue-500 dark:focus:ring-blue-400"
                      />
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Challenge Info
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Status & Visibility
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Performance
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Configuration
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Timeline
                    </th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white/50 dark:bg-gray-800/50 divide-y divide-gray-100/50 dark:divide-gray-700/50 backdrop-blur-sm">
                  {items.map((challenge, index) => (
                    <tr key={challenge.id} className="hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-indigo-50/30 dark:hover:from-blue-900/20 dark:hover:to-indigo-900/10 transition-all duration-300 hover:scale-[1.01] hover:shadow-sm">
                      <td className="px-6 py-5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(challenge.id)}
                          onChange={(e) => handleSelectItem(challenge.id, e.target.checked)}
                          className="w-4 h-4 text-blue-600 bg-gray-100 dark:bg-gray-600 border-gray-300 dark:border-gray-500 rounded focus:ring-blue-500 dark:focus:ring-blue-400"
                        />
                      </td>
                      
                      {/* Challenge Info */}
                      <td className="px-6 py-5">
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                              #{index + 1}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate max-w-xs">
                                {challenge.title}
                              </p>
                              {challenge.featured && (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-yellow-400 to-orange-500 text-white">
                                  Featured
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                              ID: {challenge.id.slice(0, 12)}...
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                              Tạo bởi: <span className="font-medium">{challenge.createdBy}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Status & Visibility */}
                      <td className="px-6 py-5">
                        <div className="space-y-2">
                          <select
                            value={challenge.status}
                            onChange={(e) => handleQuickStatusChange(challenge.id, e.target.value)}
                            className={`w-full text-xs px-3 py-2 rounded-lg border-0 font-medium cursor-pointer focus:ring-2 focus:ring-blue-500 ${STATUS_COLORS[challenge.status as keyof typeof STATUS_COLORS] || 'bg-gray-100 text-gray-800'}`}
                          >
                            <option value="DRAFT">Draft</option>
                            <option value="PUBLISHED">Published</option>
                            <option value="REGISTRATION_OPEN">Đăng ký mở</option>
                            <option value="REGISTRATION_CLOSED">Đăng ký đóng</option>
                            <option value="SUBMISSION_OPEN">Nộp bài mở</option>
                            <option value="SUBMISSION_CLOSED">Nộp bài đóng</option>
                            <option value="EVALUATION">Đánh giá</option>
                            <option value="COMPLETED">Hoàn thành</option>
                            <option value="CANCELLED">Hủy bỏ</option>
                            <option value="ARCHIVED">Lưu trữ</option>
                          </select>
                          <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${VISIBILITY_COLORS[challenge.visibility as keyof typeof VISIBILITY_COLORS] || 'bg-gray-100 text-gray-800'}`}>
                            {challenge.visibility === 'PUBLIC' ? 'Public' : 
                             challenge.visibility === 'PRIVATE' ? 'Private' : 
                             'Invite Only'}
                          </span>
                        </div>
                      </td>

                      {/* Performance Metrics */}
                      <td className="px-6 py-5">
                        <div className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                              <div className="w-3 h-3 bg-blue-600 dark:bg-blue-400 rounded-full"></div>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{challenge.participantCount || 0}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">Thí sinh</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                              <div className="w-3 h-3 bg-green-600 dark:bg-green-400 rounded-full"></div>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{challenge.submissionCount || 0}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">Bài nộp</p>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Configuration */}
                      <td className="px-6 py-5">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Phí:</span>
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {challenge.entryFee > 0 ? `$${challenge.entryFee}` : 'Miễn phí'}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Độ khó:</span>
                            <div className="flex items-center">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <div
                                  key={star}
                                  className={`w-2 h-2 rounded-full ${
                                    star <= (challenge.difficultyLevel || 0)
                                      ? 'bg-yellow-400 dark:bg-yellow-500'
                                      : 'bg-gray-300 dark:bg-gray-600'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Timeline */}
                      <td className="px-6 py-5">
                        <div className="space-y-1">
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            <span className="font-medium">Tạo:</span> {new Date(challenge.createdAt).toLocaleDateString('vi-VN')}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            <span className="font-medium">Cập nhật:</span> {new Date(challenge.updatedAt).toLocaleDateString('vi-VN')}
                          </div>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => router.push(`/admin/challenges/${challenge.id}`)}
                            className="inline-flex items-center px-3 py-2 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                            title="Xem chi tiết"
                          >
                            View
                          </button>
                          <button
                            onClick={() => router.push(`/admin/challenges/${challenge.id}/edit`)}
                            className="inline-flex items-center px-3 py-2 text-xs font-medium text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors"
                            title="Chỉnh sửa"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => window.open(`/nft-challenge/${challenge.id}`, '_blank')}
                            className="inline-flex items-center px-3 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                            title="Xem công khai"
                          >
                            Public
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
            </table>
          </div>

            {/* Enhanced Empty State */}
            {!loading && items.length === 0 && (
              <div className="text-center py-16">
                <div className="mx-auto w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full"></div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Chưa có challenge nào
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
                  {searchQuery || statusFilter || visibilityFilter
                    ? 'Không tìm thấy challenge nào phù hợp với bộ lọc hiện tại. Hãy thử điều chỉnh bộ lọc hoặc tạo challenge mới.'
                    : 'Bắt đầu tạo challenge đầu tiên để quản lý các cuộc thi NFT của bạn.'
                  }
                </p>
                <div className="flex items-center justify-center gap-3">
                  {(searchQuery || statusFilter || visibilityFilter) && (
                    <Button
                      variant="secondary"
                      onClick={resetFilters}
                      className="px-6 py-3 bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 hover:from-gray-200 hover:to-gray-300 dark:hover:from-gray-600 dark:hover:to-gray-500 text-gray-700 dark:text-gray-200 border border-gray-300/50 dark:border-gray-600/50 rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
                    >
                      Xóa bộ lọc
                    </Button>
                  )}
                  <Button
                    variant="default"
                    onClick={() => router.push("/admin/challenges/create")}
                    className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                  >
                    ✨ Tạo Challenge Đầu Tiên
                  </Button>
                </div>
              </div>
            )}

            {/* Enhanced Pagination */}
            {!loading && totalPages > 1 && (
              <div className="px-6 py-5 bg-gradient-to-r from-slate-50 via-gray-50 to-slate-50 dark:from-slate-800 dark:via-gray-700 dark:to-slate-800 border-t border-gray-200/50 dark:border-gray-600/50">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-sm text-gray-600 dark:text-gray-300">
                    <span className="font-semibold text-gray-900 dark:text-white">
                      Hiển thị {((page - 1) * limit) + 1} - {Math.min(page * limit, total)}
                    </span>
                    {' '}trong tổng số{' '}
                    <span className="font-semibold text-blue-600 dark:text-blue-400">{total}</span> challenges
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={page <= 1}
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      className="px-4 py-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-300/50 dark:border-gray-600/50 hover:bg-white dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      ← Trước
                    </Button>

                    <div className="flex items-center gap-1">
                      {/* Show page numbers */}
                      {[...Array(Math.min(5, totalPages))].map((_, i) => {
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
                            className={`w-9 h-9 text-sm rounded-xl transition-all duration-300 hover:scale-105 ${
                              page === pageNum
                                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 text-white font-semibold shadow-lg'
                                : 'text-gray-600 dark:text-gray-300 hover:bg-white/80 dark:hover:bg-gray-700/80 backdrop-blur-sm hover:shadow-md'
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
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      className="px-4 py-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-300/50 dark:border-gray-600/50 hover:bg-white dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Tiếp →
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Enhanced Bulk Delete Confirmation Modal */}
        {showBulkDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full mx-4">
              <div className="p-6">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mr-4">
                    <div className="w-6 h-6 bg-red-600 dark:bg-red-400 rounded-full"></div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Xác nhận xóa</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Hành động này không thể hoàn tác</p>
                  </div>
                </div>

                <div className="mb-6">
                  <p className="text-gray-700 dark:text-gray-300 mb-3">
                    Bạn có chắc chắn muốn xóa <span className="font-semibold text-red-600 dark:text-red-400">{selectedIds.length} challenge</span> đã chọn?
                  </p>
                  <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-3">
                    <p className="text-sm text-red-800 dark:text-red-300">
                      <strong>Lưu ý:</strong> Tất cả dữ liệu liên quan bao gồm thí sinh, bài nộp, và kết quả sẽ bị xóa vĩnh viễn.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center justify-end gap-3">
                  <Button
                    variant="secondary"
                    onClick={() => setShowBulkDeleteConfirm(false)}
                    disabled={bulkDeleting}
                    className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                  >
                    Hủy bỏ
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleBulkDelete}
                    disabled={bulkDeleting}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 text-white"
                  >
                    {bulkDeleting ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Đang xóa...
                      </span>
                    ) : (
                      `Xóa ${selectedIds.length} Challenge${selectedIds.length > 1 ? 's' : ''}`
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


