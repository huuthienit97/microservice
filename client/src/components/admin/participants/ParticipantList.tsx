"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import challengeService from "@/lib/challenge.service";
import ParticipantEditModal from "./ParticipantEditModal";

interface Participant {
  id: string;
  userId: string;
  registrationDate: string;
  submissionStatus: string;
  entryFeePaid: boolean;
  paymentRequired: boolean;
  totalScore: number | null;
  currentRound: number;
  isEliminated: boolean;
  notes: string | null;
  submissions?: any[];
  results?: any[];
}

interface ParticipantListProps {
  challengeId: string;
}

const statusColors = {
  REGISTERED: "bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200",
  PAYMENT_PENDING: "bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-200",
  QUALIFIED: "bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200",
  SUBMITTED: "bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-200",
  ELIMINATED: "bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200",
  WINNER: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200",
  DISQUALIFIED: "bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200",
};

const statusLabels = {
  REGISTERED: "Đã đăng ký",
  PAYMENT_PENDING: "Chờ thanh toán",
  QUALIFIED: "Đã đủ điều kiện",
  SUBMITTED: "Đã nộp bài",
  ELIMINATED: "Bị loại",
  WINNER: "Chiến thắng",
  DISQUALIFIED: "Bị disqualified",
};

export default function ParticipantList({ challengeId }: ParticipantListProps) {
  const t = useTranslations('AdminParticipants.list');
  const tStats = useTranslations('AdminParticipants.list.stats');
  const tTable = useTranslations('AdminParticipants.list.table');
  const tStatus = useTranslations('AdminParticipants.list.status');
  const tPayment = useTranslations('AdminParticipants.list.payment');
  const tFilters = useTranslations('AdminParticipants.list.filters');
  const tEmpty = useTranslations('AdminParticipants.list.empty');
  const tPagination = useTranslations('AdminParticipants.list.pagination');
  const tConfirm = useTranslations('AdminParticipants.list.confirm');
  const tErrors = useTranslations('AdminParticipants.list.errors');
  const tBulk = useTranslations('AdminParticipants.list.bulk');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  
  // Filters and pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [sortBy, setSortBy] = useState("registrationDate");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  
  // Edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingParticipantId, setEditingParticipantId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [challengeId, page, search, statusFilter, paymentFilter, sortBy, sortOrder]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [participantsRes, statsRes] = await Promise.all([
        challengeService.getParticipants(challengeId, {
          page,
          limit: 20,
          search,
          status: statusFilter || undefined,
          paymentStatus: paymentFilter as any || undefined,
          sortBy,
          sortOrder,
          includeSubmissions: true,
          includeResults: true,
          includeUserDetails: true,
        }),
        challengeService.getParticipantStats(challengeId),
      ]);

      if (participantsRes.success) {
        setParticipants(participantsRes.data.participants);
        setTotalPages(participantsRes.data.pagination.totalPages);
      } else {
        setError(participantsRes.message || "Failed to load participants");
      }

      if (statsRes.success) {
        setStats(statsRes.data);
      }
    } catch (error: any) {
      setError(error.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectParticipant = (participantId: string) => {
    setSelectedParticipants(prev => 
      prev.includes(participantId) 
        ? prev.filter(id => id !== participantId)
        : [...prev, participantId]
    );
  };

  const handleSelectAll = () => {
    if (selectedParticipants.length === participants.length) {
      setSelectedParticipants([]);
    } else {
      setSelectedParticipants(participants.map(p => p.id));
    }
  };

  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (selectedParticipants.length === 0) return;

    try {
      const result = await challengeService.bulkUpdateParticipants(challengeId, selectedParticipants, {
        submissionStatus: newStatus,
      });

      if (result.success) {
        setSelectedParticipants([]);
        fetchData();
        alert(tConfirm('bulkUpdate', { count: selectedParticipants.length }));
      } else {
        alert(result.message || "Có lỗi xảy ra khi cập nhật");
      }
    } catch (error: any) {
      alert(error.message || "Có lỗi xảy ra");
    }
  };

  const handleRemoveParticipant = async (participantId: string) => {
    if (!confirm(tConfirm('delete'))) return;

    try {
      const result = await challengeService.removeParticipant(challengeId, participantId);
      
      if (result.success) {
        fetchData();
        alert(tConfirm('deleteSuccess'));
      } else {
        alert(result.message || tErrors('deleteFailed'));
      }
    } catch (error: any) {
      alert(error.message || "Có lỗi xảy ra");
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      const result = await challengeService.exportParticipants(challengeId, format);
      
      if (result.success) {
        const blob = new Blob([format === 'csv' ? result.data : JSON.stringify(result.data, null, 2)], {
          type: format === 'csv' ? 'text/csv' : 'application/json',
        });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `participants-${challengeId}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        alert(result.message || tConfirm('exportError'));
      }
    } catch (error: any) {
      alert(error.message || "Có lỗi xảy ra");
    }
  };

  if (loading && participants.length === 0) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600 mb-4">{error}</div>
        <Button onClick={fetchData} className="bg-blue-600 hover:bg-blue-700 text-white">
          {tErrors('retry')}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Overview */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="group bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 hover:-translate-y-1 p-6">
            <div className="bg-gradient-to-br from-blue-400 to-blue-600 dark:from-blue-500 dark:to-blue-700 w-12 h-12 rounded-xl flex items-center justify-center mb-4 shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 dark:from-blue-400 dark:to-blue-600 bg-clip-text text-transparent mb-1">{stats.total}</div>
            <div className="text-sm font-medium text-gray-600 dark:text-gray-300">{tStats('totalParticipants')}</div>
          </Card>

          <Card className="group bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 hover:-translate-y-1 p-6">
            <div className="bg-gradient-to-br from-green-400 to-green-600 dark:from-green-500 dark:to-green-700 w-12 h-12 rounded-xl flex items-center justify-center mb-4 shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-3xl font-bold bg-gradient-to-r from-green-600 to-green-800 dark:from-green-400 dark:to-green-600 bg-clip-text text-transparent mb-1">{stats.paymentStats.paid}</div>
            <div className="text-sm font-medium text-gray-600 dark:text-gray-300">{tStats('paid')}</div>
          </Card>

          <Card className="group bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 hover:-translate-y-1 p-6">
            <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 dark:from-yellow-500 dark:to-yellow-700 w-12 h-12 rounded-xl flex items-center justify-center mb-4 shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-3xl font-bold bg-gradient-to-r from-yellow-600 to-yellow-800 dark:from-yellow-400 dark:to-yellow-600 bg-clip-text text-transparent mb-1">{stats.paymentStats.pending}</div>
            <div className="text-sm font-medium text-gray-600 dark:text-gray-300">{tStats('pending')}</div>
          </Card>

          <Card className="group bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 hover:-translate-y-1 p-6">
            <div className="bg-gradient-to-br from-red-400 to-red-600 dark:from-red-500 dark:to-red-700 w-12 h-12 rounded-xl flex items-center justify-center mb-4 shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <div className="text-3xl font-bold bg-gradient-to-r from-red-600 to-red-800 dark:from-red-400 dark:to-red-600 bg-clip-text text-transparent mb-1">{stats.performanceStats.eliminated}</div>
            <div className="text-sm font-medium text-gray-600 dark:text-gray-300">{tStats('eliminated')}</div>
          </Card>
        </div>
      )}

      {/* Filters and Actions */}
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl p-6">
        <div className="flex flex-col lg:flex-row gap-6 items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">{t('search')}</label>
              <input
                type="text"
                placeholder={t('search')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              />
            </div>
            <div className="min-w-[180px]">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">{tFilters('status')}</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              >
                <option value="">{t('allStatuses')}</option>
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div className="min-w-[180px]">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">{tFilters('payment')}</label>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              >
                <option value="">{t('allPayments')}</option>
                <option value="paid">{tPayment('paid')}</option>
                <option value="unpaid">{tPayment('unpaid')}</option>
                <option value="pending">{tPayment('pending')}</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => handleExport('csv')}
              variant="secondary"
              size="sm"
              className="bg-green-100/80 dark:bg-green-900/50 hover:bg-green-200 dark:hover:bg-green-800 text-green-700 dark:text-green-300 border border-green-300/50 dark:border-green-600/50 rounded-lg px-4 py-2 transition-all duration-300 hover:shadow-md"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {t('exportCsv')}
            </Button>
            <Button
              onClick={() => handleExport('json')}
              variant="secondary"
              size="sm"
              className="bg-blue-100/80 dark:bg-blue-900/50 hover:bg-blue-200 dark:hover:bg-blue-800 text-blue-700 dark:text-blue-300 border border-blue-300/50 dark:border-blue-600/50 rounded-lg px-4 py-2 transition-all duration-300 hover:shadow-md"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v12a4 4 0 004 4h4a2 2 0 002-2V5z" />
              </svg>
              {t('exportJson')}
            </Button>
          </div>
        </div>
      </Card>

      {/* Bulk Actions */}
      {selectedParticipants.length > 0 && (
        <Card className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 backdrop-blur-xl border border-amber-200/50 dark:border-amber-700/50 shadow-xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-amber-100 dark:bg-amber-900/50 rounded-full p-2">
                <svg className="w-5 h-5 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                {tBulk('selected', { count: selectedParticipants.length })}
              </span>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => handleBulkStatusUpdate('QUALIFIED')}
                size="sm"
                className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 dark:from-green-500 dark:to-green-600 dark:hover:from-green-600 dark:hover:to-green-700 text-white font-medium px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {tBulk('qualify')}
              </Button>
              <Button
                onClick={() => handleBulkStatusUpdate('ELIMINATED')}
                size="sm"
                className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 dark:from-red-500 dark:to-red-600 dark:hover:from-red-600 dark:hover:to-red-700 text-white font-medium px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                {tBulk('eliminate')}
              </Button>
              <Button
                onClick={() => setSelectedParticipants([])}
                size="sm"
                variant="secondary"
                className="bg-gray-100/80 dark:bg-gray-700/80 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 border border-gray-300/50 dark:border-gray-600/50 rounded-lg px-4 py-2 transition-all duration-300 hover:shadow-md"
              >
                {tBulk('clear')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Participants Table */}
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200/50 dark:divide-gray-700/50">
            <thead className="bg-gradient-to-r from-slate-100 via-gray-50 to-slate-100 dark:from-slate-800 dark:via-gray-700 dark:to-slate-800">
              <tr>
                <th className="px-6 py-4 text-left">
                  <input
                    type="checkbox"
                    checked={selectedParticipants.length === participants.length && participants.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300/50 dark:border-gray-600 text-blue-600 dark:text-blue-400 focus:ring-blue-500/50 dark:focus:ring-blue-400/50"
                  />
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  {tTable('participant')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  {tTable('status')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  {tTable('payment')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  {tTable('currentRound')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  {tTable('score')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  {tTable('registrationDate')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  {tTable('actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white/50 dark:bg-gray-800/50 divide-y divide-gray-200/50 dark:divide-gray-700/50 backdrop-blur-sm">
              {participants.map((participant) => (
                <tr key={participant.id} className="hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-indigo-50/30 dark:hover:from-blue-900/20 dark:hover:to-indigo-900/10 transition-all duration-300 hover:scale-[1.01] hover:shadow-sm">
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={selectedParticipants.includes(participant.id)}
                      onChange={() => handleSelectParticipant(participant.id)}
                      className="rounded border-gray-300/50 dark:border-gray-600 text-blue-600 dark:text-blue-400 focus:ring-blue-500/50 dark:focus:ring-blue-400/50"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      ID: {participant.userId.slice(0, 8)}...
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      {participant.submissions?.length || 0} {tTable('submissions')}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      statusColors[participant.submissionStatus as keyof typeof statusColors] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                    }`}>
                      {statusLabels[participant.submissionStatus as keyof typeof statusLabels] || participant.submissionStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {participant.paymentRequired ? (
                      <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                        participant.entryFeePaid
                          ? 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200'
                          : 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200'
                      }`}>
                        {participant.entryFeePaid ? tTable('paid') : tTable('unpaid')}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full">{tTable('free')}</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-gray-100">Round {participant.currentRound}</span>
                      {participant.isEliminated && (
                        <span className="px-2 py-1 text-xs bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200 rounded-full font-medium">
                          {tStatus('eliminated')}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`font-semibold px-3 py-1 rounded-full ${
                      participant.totalScore
                        ? participant.totalScore >= 80
                          ? 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200'
                          : participant.totalScore >= 60
                          ? 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-200'
                          : 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                    }`}>
                      {participant.totalScore ? participant.totalScore.toFixed(1) : tTable('noScore')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                    {new Date(participant.registrationDate).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="bg-blue-50 dark:bg-blue-900/50 hover:bg-blue-100 dark:hover:bg-blue-800 text-blue-700 dark:text-blue-200 border border-blue-200/50 dark:border-blue-700/50 rounded-lg px-3 py-1 transition-all duration-300 hover:shadow-md"
                        onClick={() => {
                          setEditingParticipantId(participant.id);
                          setEditModalOpen(true);
                        }}
                      >
                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        {tTable('edit')}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="bg-red-50 dark:bg-red-900/50 hover:bg-red-100 dark:hover:bg-red-800 text-red-700 dark:text-red-200 border border-red-200/50 dark:border-red-700/50 rounded-lg px-3 py-1 transition-all duration-300 hover:shadow-md"
                        onClick={() => handleRemoveParticipant(participant.id)}
                      >
                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        {tTable('delete')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-gradient-to-r from-slate-50 via-gray-50 to-slate-50 dark:from-slate-800 dark:via-gray-700 dark:to-slate-800 px-6 py-5 border-t border-gray-200/50 dark:border-gray-600/50 rounded-b-xl">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-200">
            {tPagination('page', { current: page, total: totalPages })}
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              variant="secondary"
              size="sm"
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-300/50 dark:border-gray-600/50 hover:bg-white dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              {tPagination('previous')}
            </Button>
            <Button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              variant="secondary"
              size="sm"
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-300/50 dark:border-gray-600/50 hover:bg-white dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {tPagination('next')}
              <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {participants.length === 0 && !loading && (
        <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl p-12 text-center hover:shadow-2xl transition-all duration-300">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
            {tEmpty('title')}
          </h3>
          <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto">
            {search || statusFilter || paymentFilter
              ? tEmpty('filtered')
              : tEmpty('description')}
          </p>
          {(search || statusFilter || paymentFilter) && (
            <Button
              onClick={() => {
                setSearch("");
                setStatusFilter("");
                setPaymentFilter("");
              }}
              className="mt-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-medium px-6 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              {tEmpty('clearFilters')}
            </Button>
          )}
        </Card>
      )}

      {/* Edit Modal */}
      {editModalOpen && editingParticipantId && (
        <ParticipantEditModal
          challengeId={challengeId}
          participantId={editingParticipantId}
          isOpen={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            setEditingParticipantId(null);
          }}
          onSuccess={() => {
            fetchData();
          }}
        />
      )}
    </div>
  );
}
