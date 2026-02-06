'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AppLayout from '../app-layout';
import { useAuth } from '@/src/context/AuthContext';
import { Status } from '@/src/types';
import { getStatusColor, permissions } from '@/src/lib/permissions';
import { getState, subscribe, fetchQuotations, updateQuotationStatus } from '@/src/store/quotationsStore';
import { useDebouncedValue } from '@/src/hooks/useDebouncedValue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Calendar, Check, X } from 'lucide-react';

export default function QuotationsListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  // Initialize filters from URL query params
  const initialQuery = searchParams.get('q') ?? '';
  const initialStatus = (searchParams.get('status') as Status | 'All') ?? 'All';
  const initialPage = Number(searchParams.get('page') ?? '1') || 1;

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<Status | 'All'>(initialStatus);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(searchQuery, 300);

  const [quotationsState, setQuotationsState] = useState(() => getState());
  const { quotations, isLoading, error } = quotationsState;

  // Subscribe to global quotations store and fetch on first load
  useEffect(() => {
    const unsubscribe = subscribe(() => {
      setQuotationsState(getState());
    });

    // Initial fetch simulating GET /quotations
    fetchQuotations();

    return () => unsubscribe();
  }, []);

  // Preserve scroll position for each filter/page combination
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const key = `quotations-scroll-${searchQuery}-${statusFilter}-${currentPage}`;
    const saved = sessionStorage.getItem(key);
    if (saved) {
      const y = Number(saved);
      if (!Number.isNaN(y)) {
        window.scrollTo(0, y);
      }
    }
  }, [searchQuery, statusFilter, currentPage]);

  // Keep URL in sync with filters and pagination
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (statusFilter !== 'All') params.set('status', statusFilter);
    if (currentPage !== 1) params.set('page', String(currentPage));

    const queryString = params.toString();
    router.push(queryString ? `/quotations?${queryString}` : '/quotations');
  }, [router, searchQuery, statusFilter, currentPage]);

  const filteredQuotations = useMemo(() => {
    return quotations.filter((q) => {
      const matchesSearch =
        debouncedSearch === '' ||
        q.clientName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        q.id.toLowerCase().includes(debouncedSearch.toLowerCase());

      const matchesStatus = statusFilter === 'All' || q.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [quotations, debouncedSearch, statusFilter]);

  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredQuotations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedQuotations = filteredQuotations.slice(startIndex, startIndex + itemsPerPage);

  const handleStatusChange = async (id: string, newStatus: Status) => {
    if (!user || !permissions.canApprove(user.role)) return;
    setUpdatingId(id);
    try {
      await updateQuotationStatus(id, newStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const rememberScrollForCurrentState = () => {
    if (typeof window === 'undefined') return;
    const key = `quotations-scroll-${searchQuery}-${statusFilter}-${currentPage}`;
    sessionStorage.setItem(key, String(window.scrollY));
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Quotations</h1>
          <p className="mt-1 text-muted-foreground/90">Manage and track all customer quotations</p>
        </div>

        {/* Search and Filter Bar */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by client name or quotation ID..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10"
              type="search"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value as Status | 'All');
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-full md:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Statuses</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Approved">Approved</SelectItem>
              <SelectItem value="Rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Loading / Error / Results Count */}
        {error && !isLoading && (
          <div className="text-sm text-destructive">Error: {error}</div>
        )}
        {!isLoading && (
          <div className="text-sm text-muted-foreground">
            Showing {paginatedQuotations.length > 0 ? startIndex + 1 : 0} to{' '}
            {Math.min(startIndex + itemsPerPage, filteredQuotations.length)} of {filteredQuotations.length}{' '}
            quotations
          </div>
        )}

        {/* Table View */}
        {isLoading ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-card/80">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Quotation ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Last Updated
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {Array.from({ length: 4 }).map((_, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4">
                      <Skeleton className="h-4 w-24" />
                    </td>
                    <td className="px-6 py-4">
                      <Skeleton className="h-4 w-40" />
                    </td>
                    <td className="px-6 py-4">
                      <Skeleton className="h-4 w-24" />
                    </td>
                    <td className="px-6 py-4">
                      <Skeleton className="h-6 w-20 rounded-full" />
                    </td>
                    <td className="px-6 py-4">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-8 w-16" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : paginatedQuotations.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-card/80">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Quotation ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Last Updated
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginatedQuotations.map((quotation) => (
                  <tr
                    key={quotation.id}
                    className="cursor-pointer transition-colors duration-150 hover:bg-accent/50"
                    onClick={() => {
                      rememberScrollForCurrentState();
                      router.push(`/quotations/${quotation.id}`);
                    }}
                  >
                    <td className="px-6 py-4 text-sm font-medium text-primary">
                      {quotation.id}
                    </td>
                    <td className="px-6 py-4 text-sm text-foreground">{quotation.clientName}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-foreground">
                      ${quotation.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={`${getStatusColor(quotation.status)} border`}>
                        {quotation.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(quotation.lastUpdated)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        {permissions.canApprove(user?.role!) && quotation.status === 'Pending' && (
                          <>
                            <Button
                              variant="default"
                              size="sm"
                              disabled={updatingId === quotation.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                rememberScrollForCurrentState();
                                handleStatusChange(quotation.id, 'Approved');
                              }}
                            >
                              <Check className="w-3 h-3 mr-1" />
                              {updatingId === quotation.id ? 'Approving...' : 'Approve'}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={updatingId === quotation.id}
                              className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                rememberScrollForCurrentState();
                                handleStatusChange(quotation.id, 'Rejected');
                              }}
                            >
                              <X className="w-3 h-3 mr-1" />
                              {updatingId === quotation.id ? 'Updating...' : 'Reject'}
                            </Button>
                          </>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            rememberScrollForCurrentState();
                            router.push(`/quotations/${quotation.id}`);
                          }}
                        >
                          View
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Card className="p-12 text-center">
            <div className="text-muted-foreground">
              <p className="text-lg font-medium">No quotations found</p>
              <p className="text-sm mt-2">Try adjusting your search or filter criteria</p>
            </div>
          </Card>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <div className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
