import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Activity, Eye, Globe2, MapPin, Search, Trash2, Users, UserCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AdminListPagination } from '@/components/admin/AdminListPagination';
import { AdminUserWalletPanel } from '@/components/admin/AdminUserWalletPanel';
import { useAdminListPagination } from '@/hooks/useAdminListPagination';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { activityLogService, adminService, siteVisitService, SITE_ACTIVE_WINDOW_MINUTES } from '@/services';
import { cn, formatPrice } from '@/lib/utils';
import { formatVisitorLocation, getVisitorDisplayName } from '@/lib/visitor-location';
import { toast } from 'sonner';

type UsersTab = 'registered' | 'active' | 'visits';

function formatRelativeTime(date: string) {
  const diffMs = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(date).toLocaleString();
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [activeTab, setActiveTab] = useState<UsersTab>('registered');
  const [userSearch, setUserSearch] = useState('');

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-users-wallets'],
    queryFn: adminService.getUsersWithWallets,
  });

  const { data: visitorStats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-visitor-stats'],
    queryFn: siteVisitService.getStats,
  });

  const { data: activeSessions = [], isLoading: activeLoading } = useQuery({
    queryKey: ['admin-active-sessions'],
    queryFn: siteVisitService.getActiveSessions,
    enabled: activeTab === 'active',
  });

  const { data: recentVisits = [], isLoading: visitsLoading } = useQuery({
    queryKey: ['admin-recent-visits'],
    queryFn: () => siteVisitService.getRecentPageViews(500),
    enabled: activeTab === 'visits',
  });

  const updateUser = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Record<string, unknown> }) =>
      adminService.updateUser(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users-wallets'] });
      toast.success('User updated');
    },
  });

  const clearVisits = useMutation({
    mutationFn: siteVisitService.clearAll,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-visitor-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-active-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-recent-visits'] });
      toast.success('All marketplace visits cleared');
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Failed to clear visits';
      toast.error(message);
    },
  });

  const flagViolation = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      await adminService.updateUser(id, { is_suspended: true });
      await activityLogService.create({
        user_id: id,
        action: 'terms_violation_flagged',
        entity: 'terms',
        entity_id: null,
        metadata: {
          reason: 'Violation of terms and conditions',
          flagged_by: currentUser?.id ?? null,
          user_name: name,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users-wallets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-activity-logs'] });
      toast.success('User flagged for terms violation');
    },
  });

  const activeRegisteredUsers = useMemo(
    () => users?.filter((user) => !user.is_suspended).length ?? 0,
    [users],
  );

  const statCards = [
    {
      label: 'Registered users',
      value: visitorStats?.registeredUsers ?? 0,
      icon: Users,
      iconClass: 'bg-blue-500/15 text-blue-300',
    },
    {
      label: 'Active accounts',
      value: activeRegisteredUsers,
      icon: UserCheck,
      iconClass: 'bg-emerald-500/15 text-emerald-300',
    },
    {
      label: `On site now (${SITE_ACTIVE_WINDOW_MINUTES} min)`,
      value: visitorStats?.activeVisitors ?? 0,
      icon: Eye,
      iconClass: 'bg-orange-500/15 text-orange-300',
    },
    {
      label: 'Site visits today',
      value: visitorStats?.visitsToday ?? 0,
      icon: Globe2,
      iconClass: 'bg-amber-500/15 text-amber-200',
    },
  ];

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    if (!query) return users ?? [];
    return (users ?? []).filter(
      (user) =>
        user.email.toLowerCase().includes(query) ||
        user.full_name.toLowerCase().includes(query),
    );
  }, [users, userSearch]);

  const registeredPaging = useAdminListPagination(filteredUsers, { resetKey: `${activeTab}:${userSearch}` });
  const activePaging = useAdminListPagination(activeSessions, { resetKey: activeTab });
  const visitsPaging = useAdminListPagination(recentVisits, { resetKey: activeTab });

  const tabs: Array<{ id: UsersTab; label: string }> = [
    { id: 'registered', label: 'Registered Users' },
    { id: 'active', label: 'On site now' },
    { id: 'visits', label: 'Recent Visits' },
  ];

  const isLoading = usersLoading || statsLoading;

  if (isLoading) {
    return <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold">Users & Visitors</h1>
          <p className="text-sm text-muted-foreground">
            Manage accounts here. For weekly and monthly active users, open Active Users.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link to="/admin/users/active">
            <Activity className="h-4 w-4" />
            Weekly / monthly active
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Card
            key={stat.label}
            className={cn(
              isDark ? 'border-[#18263b] bg-[#0b1628] text-slate-100' : 'border-slate-200 bg-white text-slate-900',
            )}
          >
            <CardContent className="flex items-center gap-4 p-5">
              <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl', stat.iconClass)}>
                <stat.icon className="h-5 w-5" />
              </div>
              <div>
                <p className={cn('text-sm', isDark ? 'text-slate-400' : 'text-slate-500')}>{stat.label}</p>
                <p className="text-2xl font-semibold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Button
            key={tab.id}
            type="button"
            size="sm"
            variant={activeTab === tab.id ? 'default' : 'outline'}
            className={activeTab === tab.id ? 'bg-[#f26522] hover:bg-[#d94e0f]' : undefined}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {activeTab === 'registered' && (
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={userSearch}
              onChange={(event) => setUserSearch(event.target.value)}
              placeholder="Search by name or email…"
              className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm"
            />
          </div>

          {registeredPaging.paginatedItems.map((user) => (
            <Card key={user.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{user.full_name}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Joined {new Date(user.created_at).toLocaleDateString()}
                  </p>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <Badge variant={user.role === 'admin' ? 'accent' : 'secondary'}>{user.role}</Badge>
                    <Badge variant="outline">{formatPrice(user.wallet_balance ?? 0)} wallet</Badge>
                    {user.is_suspended ? (
                      <Badge variant="destructive">Suspended</Badge>
                    ) : (
                      <Badge variant="success">Active account</Badge>
                    )}
                  </div>
                  {user.role !== 'admin' && (
                    <AdminUserWalletPanel
                      userId={user.id}
                      userEmail={user.email}
                      userName={user.full_name}
                      walletBalance={user.wallet_balance ?? 0}
                    />
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <Button
                    size="sm"
                    variant={user.is_suspended ? 'default' : 'destructive'}
                    className="w-full sm:w-auto"
                    onClick={() => updateUser.mutate({ id: user.id, updates: { is_suspended: !user.is_suspended } })}
                  >
                    {user.is_suspended ? 'Unsuspend' : 'Suspend'}
                  </Button>
                  <Button
                    size="sm"
                    className="w-full bg-red-600 text-white hover:bg-red-700 sm:w-auto"
                    disabled={currentUser?.id === user.id}
                    onClick={() => flagViolation.mutate({ id: user.id, name: user.full_name })}
                  >
                    Flag Violation
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {!filteredUsers.length ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No users match your search.
              </CardContent>
            </Card>
          ) : (
            <AdminListPagination
              page={registeredPaging.page}
              totalPages={registeredPaging.totalPages}
              totalItems={registeredPaging.totalItems}
              pageStart={registeredPaging.pageStart}
              pageEnd={registeredPaging.pageEnd}
              onPageChange={registeredPaging.setPage}
              isDark={isDark}
            />
          )}
        </div>
      )}

      {activeTab === 'active' && (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {visitorStats?.activeRegistered ?? 0} registered and {visitorStats?.activeGuests ?? 0} guests who opened the homepage or marketplace link (with location).
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="text-red-600 hover:text-red-700"
              disabled={clearVisits.isPending}
              onClick={() => {
                if (window.confirm('Clear all marketplace visit history? This cannot be undone.')) {
                  clearVisits.mutate();
                }
              }}
            >
              <Trash2 className="h-4 w-4" />
              Clear all visits
            </Button>
          </div>
          {activeLoading ? (
            <Skeleton className="h-24" />
          ) : activeSessions.length ? (
            <>
              {activePaging.paginatedItems.map((session) => (
              <Card key={session.id}>
                <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={session.visitor_type === 'registered' ? 'success' : 'secondary'}>
                        {session.visitor_type === 'registered' ? 'Registered' : 'Guest'}
                      </Badge>
                      <span className="text-sm font-medium">
                        {getVisitorDisplayName(session.visitor_type, session.profile)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {formatVisitorLocation(session)}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Last page: {session.last_path}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {session.page_views} page views • Last seen {formatRelativeTime(session.last_seen_at)}
                    </p>
                  </div>
                </CardContent>
              </Card>
              ))}
              <AdminListPagination
                page={activePaging.page}
                totalPages={activePaging.totalPages}
                totalItems={activePaging.totalItems}
                pageStart={activePaging.pageStart}
                pageEnd={activePaging.pageEnd}
                onPageChange={activePaging.setPage}
                isDark={isDark}
              />
            </>
          ) : (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No visitors on the homepage or marketplace in the last {SITE_ACTIVE_WINDOW_MINUTES} minutes.
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'visits' && (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Homepage and marketplace only — guests and registered users who opened the site link.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="text-red-600 hover:text-red-700"
              disabled={clearVisits.isPending}
              onClick={() => {
                if (window.confirm('Clear all marketplace visit history? This cannot be undone.')) {
                  clearVisits.mutate();
                }
              }}
            >
              <Trash2 className="h-4 w-4" />
              Clear all visits
            </Button>
          </div>
          {visitsLoading ? (
            <Skeleton className="h-24" />
          ) : recentVisits.length ? (
            <>
              {visitsPaging.paginatedItems.map((visit) => (
              <Card key={visit.id}>
                <CardContent className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={visit.visitor_type === 'registered' ? 'success' : 'secondary'}>
                        {visit.visitor_type === 'registered' ? 'Registered' : 'Guest'}
                      </Badge>
                      <span className="text-sm font-medium">
                        {getVisitorDisplayName(visit.visitor_type, visit.profile)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {formatVisitorLocation(visit)}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">{visit.path}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{new Date(visit.created_at).toLocaleString()}</p>
                </CardContent>
              </Card>
              ))}
              <AdminListPagination
                page={visitsPaging.page}
                totalPages={visitsPaging.totalPages}
                totalItems={visitsPaging.totalItems}
                pageStart={visitsPaging.pageStart}
                pageEnd={visitsPaging.pageEnd}
                onPageChange={visitsPaging.setPage}
                isDark={isDark}
              />
            </>
          ) : (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No marketplace visits recorded yet.
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
