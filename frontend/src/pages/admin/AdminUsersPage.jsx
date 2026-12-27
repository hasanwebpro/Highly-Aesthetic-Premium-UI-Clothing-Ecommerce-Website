import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { authApi } from '../../api/auth.api';
import {
  Avatar, Chip, ListState, PageHeader, Pagination, SearchField, formatDate, formatPKR,
} from '../../components/admin/ui';

const PAGE_SIZE = 20;

const ROLE_FILTERS = [
  { value: 'customer', label: 'Customers' },
  { value: 'seller', label: 'Sellers' },
  { value: 'admin', label: 'Admins' },
  { value: '', label: 'Everyone' },
];

export default function AdminUsersPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState('customer');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  // Debounce typing so every keystroke does not hit the server.
  useEffect(() => {
    const id = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(id);
  }, [search]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-users', { role, query, page }],
    queryFn: () => authApi.getUsers({
      page, page_size: PAGE_SIZE, ...(role && { role }), ...(query && { search: query }),
    }).then((r) => r.data),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const users = data?.results || [];
  const total = data?.pagination?.count ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader title="Customers" subtitle="Open an account to see the profile, addresses, orders and purchases." />

      <div className="flex flex-wrap items-center gap-3">
        <SearchField value={search} onChange={setSearch} placeholder="Search name, email or phone" />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by role">
          {ROLE_FILTERS.map((f) => (
            <button key={f.label} type="button" className="md-filter" aria-pressed={role === f.value}
              onClick={() => { setRole(f.value); setPage(1); }}>
              {f.label}
            </button>
          ))}
        </div>
        {!isLoading && !isError && <span className="md-supporting">{total} account{total === 1 ? '' : 's'}</span>}
      </div>

      <ListState isLoading={isLoading} isError={isError} onRetry={refetch}
        isEmpty={users.length === 0} emptyText="No accounts match.">
        <div className="md-card md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                <th>Name</th>
                <th className="hidden md:table-cell">Email</th>
                <th>Orders</th>
                <th>Total spent</th>
                <th className="hidden sm:table-cell">Status</th>
                <th className="hidden lg:table-cell">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const name = `${user.first_name} ${user.last_name}`.trim() || user.email;
                return (
                  <tr key={user.id} className="cursor-pointer" onClick={() => navigate(`/admin/users/${user.id}`)}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={name} />
                        {/* The link keeps the row reachable by keyboard. */}
                        <Link to={`/admin/users/${user.id}`} className="md-link" onClick={(e) => e.stopPropagation()}>
                          {name}
                        </Link>
                      </div>
                    </td>
                    <td className="hidden md:table-cell md-supporting">{user.email}</td>
                    <td className="tabular-nums">{user.order_count}</td>
                    <td className="tabular-nums">{formatPKR(user.total_spent)}</td>
                    <td className="hidden sm:table-cell">
                      <Chip tone={user.is_active ? 'success' : 'error'}>{user.is_active ? 'Active' : 'Inactive'}</Chip>
                    </td>
                    <td className="hidden lg:table-cell md-supporting tabular-nums">{formatDate(user.date_joined)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ListState>

      <Pagination page={page} totalPages={data?.pagination?.total_pages ?? 1} onPage={setPage} />
    </div>
  );
}
