'use client';

import React, { useState, useEffect } from 'react';
import { challengeService } from '@/lib/challenge.service';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useTranslations } from 'next-intl';

interface RegistrationRequest {
  id: string;
  participantId: string;
  challengeId: string;
  challengeTitle: string;
  entryFee: number | null;
  fullName: string;
  email: string;
  introduction: string;
  submittedAt: string;
  status: string;
}

interface AdminRegistrationRequestsProps {
  challengeId?: string;
  onRefresh?: () => void;
}

export const AdminRegistrationRequests: React.FC<AdminRegistrationRequestsProps> = ({
  challengeId,
  onRefresh
}) => {
  const t = useTranslations('AdminRegistrationRequests');
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'submittedAt' | 'fullName' | 'entryFee'>('submittedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasMore: false,
  });

  useEffect(() => {
    loadRequests();
  }, [pagination.page, sortBy, sortOrder]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await challengeService.getPendingRegistrationRequests(
        challengeId,
        pagination.page,
        pagination.limit
      );
      setRequests(result.requests || []);
      setPagination(result.pagination || pagination);
    } catch (error: any) {
      console.error('Failed to load registration requests:', error);
      setError(error.message || 'Failed to load registration requests');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessRequest = async (
    participantId: string,
    action: 'approve' | 'reject',
    adminNotes?: string
  ) => {
    try {
      setProcessing(participantId);
      await challengeService.processRegistrationRequest(participantId, action, adminNotes);
      await loadRequests();
      onRefresh?.();
    } catch (error) {
      console.error('Failed to process registration request:', error);
      alert(t('messages.processingError'));
    } finally {
      setProcessing(null);
    }
  };

  const handleBulkProcess = async (action: 'approve' | 'reject') => {
    if (selectedRequests.length === 0) return;

    try {
      setBulkProcessing(true);
      const adminNotes = action === 'reject' ? prompt('Enter rejection reason (optional):') : undefined;

      await Promise.all(
        selectedRequests.map(participantId =>
          challengeService.processRegistrationRequest(participantId, action, adminNotes || undefined)
        )
      );

      setSelectedRequests([]);
      await loadRequests();
      onRefresh?.();
      alert(`${action === 'approve' ? 'Approved' : 'Rejected'} ${selectedRequests.length} requests`);
    } catch (error) {
      console.error('Failed to process bulk requests:', error);
      alert('Failed to process some requests');
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleSelectRequest = (participantId: string) => {
    setSelectedRequests(prev =>
      prev.includes(participantId)
        ? prev.filter(id => id !== participantId)
        : [...prev, participantId]
    );
  };

  const handleSelectAll = () => {
    if (selectedRequests.length === requests.length) {
      setSelectedRequests([]);
    } else {
      setSelectedRequests(requests.map(r => r.participantId));
    }
  };

  const filteredRequests = requests.filter(request =>
    request.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    request.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    request.challengeTitle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const truncateText = (text: string, maxLength: number = 50) => {
    return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
  };

  if (loading && requests.length === 0) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6 mb-6 max-w-md mx-auto">
          <div className="text-red-800 dark:text-red-300 mb-4 flex items-center gap-2 justify-center">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            {error}
          </div>
        </div>
        <Button
          onClick={loadRequests}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-medium px-6 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
        >
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-100 bg-clip-text text-transparent">
          {t('title')}
        </h2>
        <Button
          onClick={loadRequests}
          disabled={loading}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-medium px-6 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {loading ? t('buttons.refreshing') : t('buttons.refresh')}
        </Button>
      </div>

      {/* Bulk Actions */}
      {selectedRequests.length > 0 && (
        <Card className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 backdrop-blur-xl border border-amber-200/50 dark:border-amber-700/50 shadow-xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-amber-100 dark:bg-amber-900/50 rounded-full p-2">
                <svg className="w-5 h-5 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                Đã chọn {selectedRequests.length} yêu cầu
              </span>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => handleBulkProcess('approve')}
                disabled={bulkProcessing}
                className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 dark:from-green-500 dark:to-green-600 dark:hover:from-green-600 dark:hover:to-green-700 text-white font-medium px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
              >
                {bulkProcessing ? 'Processing...' : 'Approve All'}
              </Button>
              <Button
                onClick={() => handleBulkProcess('reject')}
                disabled={bulkProcessing}
                className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 dark:from-red-500 dark:to-red-600 dark:hover:from-red-600 dark:hover:to-red-700 text-white font-medium px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
              >
                {bulkProcessing ? 'Processing...' : 'Reject All'}
              </Button>
              <Button
                onClick={() => setSelectedRequests([])}
                disabled={bulkProcessing}
                className="bg-gray-100/80 dark:bg-gray-700/80 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 border border-gray-300/50 dark:border-gray-600/50 rounded-lg px-4 py-2 transition-all duration-300 hover:shadow-md"
              >
                Clear Selection
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Filters */}
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl p-6">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Search</label>
              <input
                type="text"
                placeholder="Search by name, email, or challenge..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              />
            </div>
            <div className="min-w-[150px]">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              >
                <option value="submittedAt">Date Submitted</option>
                <option value="fullName">Name</option>
                <option value="entryFee">Entry Fee</option>
              </select>
            </div>
            <div className="min-w-[120px]">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Order</label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as any)}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200/50 dark:divide-gray-700/50">
            <thead className="bg-gradient-to-r from-slate-100 via-gray-50 to-slate-100 dark:from-slate-800 dark:via-gray-700 dark:to-slate-800">
              <tr>
                <th className="px-6 py-4 text-left">
                  <input
                    type="checkbox"
                    checked={selectedRequests.length === filteredRequests.length && filteredRequests.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300/50 dark:border-gray-600 text-blue-600 dark:text-blue-400 focus:ring-blue-500/50 dark:focus:ring-blue-400/50"
                  />
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Applicant
                </th>
                {!challengeId && (
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    Challenge
                  </th>
                )}
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Introduction
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Entry Fee
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Submitted
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white/50 dark:bg-gray-800/50 divide-y divide-gray-200/50 dark:divide-gray-700/50 backdrop-blur-sm">
              {filteredRequests.map((request) => (
                <tr key={request.id} className="hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-indigo-50/30 dark:hover:from-blue-900/20 dark:hover:to-indigo-900/10 transition-all duration-300 hover:scale-[1.01] hover:shadow-sm">
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={selectedRequests.includes(request.participantId)}
                      onChange={() => handleSelectRequest(request.participantId)}
                      className="rounded border-gray-300/50 dark:border-gray-600 text-blue-600 dark:text-blue-400 focus:ring-blue-500/50 dark:focus:ring-blue-400/50"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {request.fullName}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 7.89a2 2 0 002.83 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      {request.email}
                    </div>
                  </td>
                  {!challengeId && (
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100 max-w-xs truncate">
                        {request.challengeTitle}
                      </div>
                    </td>
                  )}
                  <td className="px-6 py-4 max-w-xs">
                    <div className="text-sm text-gray-900 dark:text-gray-100">
                      {truncateText(request.introduction)}
                    </div>
                    {request.introduction.length > 50 && (
                      <button
                        className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 mt-1"
                        onClick={() => alert(request.introduction)}
                      >
                        View full
                      </button>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`font-semibold px-3 py-1 rounded-full text-sm ${
                      request.entryFee && request.entryFee > 0
                        ? 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                    }`}>
                      ${request.entryFee?.toFixed(2) || '0.00'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                    {formatDate(request.submittedAt)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="bg-green-50 dark:bg-green-900/50 hover:bg-green-100 dark:hover:bg-green-800 text-green-700 dark:text-green-200 border border-green-200/50 dark:border-green-700/50 rounded-lg px-3 py-1 transition-all duration-300 hover:shadow-md"
                        onClick={() => handleProcessRequest(request.participantId, 'approve')}
                        disabled={processing === request.participantId || bulkProcessing}
                      >
                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        className="bg-red-50 dark:bg-red-900/50 hover:bg-red-100 dark:hover:bg-red-800 text-red-700 dark:text-red-200 border border-red-200/50 dark:border-red-700/50 rounded-lg px-3 py-1 transition-all duration-300 hover:shadow-md"
                        onClick={() => {
                          const notes = prompt('Enter rejection reason (optional):');
                          handleProcessRequest(request.participantId, 'reject', notes || undefined);
                        }}
                        disabled={processing === request.participantId || bulkProcessing}
                      >
                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Reject
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Empty State */}
      {filteredRequests.length === 0 && !loading && (
        <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl p-12 text-center hover:shadow-2xl transition-all duration-300">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
            No Registration Requests
          </h3>
          <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto mb-4">
            {searchTerm
              ? "No requests match your search criteria. Try adjusting your search terms."
              : challengeId
                ? "There are currently no pending registration requests for this challenge."
                : "There are currently no pending registration requests across all challenges."}
          </p>
          {searchTerm && (
            <Button
              onClick={() => setSearchTerm('')}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-medium px-6 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Clear Search
            </Button>
          )}
        </Card>
      )}

      {/* Enhanced Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between bg-gradient-to-r from-slate-50 via-gray-50 to-slate-50 dark:from-slate-800 dark:via-gray-700 dark:to-slate-800 px-6 py-5 border-t border-gray-200/50 dark:border-gray-600/50 rounded-b-xl">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-200">
            Showing {filteredRequests.length} of {pagination.total} requests
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page <= 1 || loading}
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-300/50 dark:border-gray-600/50 hover:bg-white dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </Button>
            <div className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200">
              Page {pagination.page} of {pagination.totalPages}
            </div>
            <Button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={!pagination.hasMore || loading}
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-300/50 dark:border-gray-600/50 hover:bg-white dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2"
            >
              Next
              <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRegistrationRequests;
