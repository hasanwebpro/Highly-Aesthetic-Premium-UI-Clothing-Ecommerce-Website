import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { productsApi } from '../../api/products.api';
import {
  Button, Chip, Dialog, ListState, PageHeader, errorMessage,
} from '../../components/admin/ui';

const EMPTY = { name: '', sort_order: 0, is_active: true };

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null); // category being added or edited
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => productsApi.getManagedCategories().then((r) => r.data),
    staleTime: 30_000,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const save = useMutation({
    mutationFn: ({ id, name, sort_order, is_active }) => {
      const body = { name: name.trim(), sort_order: Number(sort_order) || 0, is_active };
      return id ? productsApi.updateCategory(id, body) : productsApi.createCategory(body);
    },
    onSuccess: () => { refresh(); toast.success('Category saved'); setEditing(null); },
    onError: (err) => toast.error(errorMessage(err, 'Could not save the category')),
  });

  const remove = useMutation({
    mutationFn: (id) => productsApi.deleteCategory(id),
    onSuccess: () => { refresh(); toast.success('Category deleted'); setDeleting(null); },
    onError: (err) => { toast.error(errorMessage(err, 'Could not delete the category')); setDeleting(null); },
  });

  const categories = data || [];

  return (
    <div className="space-y-5">
      <PageHeader title="Categories" subtitle="Sections your products are filed under."
        actions={<Button onClick={() => setEditing(EMPTY)}>Add category</Button>} />

      <ListState isLoading={isLoading} isError={isError} onRetry={refetch}
        isEmpty={categories.length === 0} emptyText="No categories yet. Add one before adding products.">
        <div className="md-card md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                <th>Name</th><th className="hidden sm:table-cell">Web address</th><th>Products</th>
                <th>Visibility</th><th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium">{c.name}</td>
                  <td className="hidden sm:table-cell md-supporting font-mono">/category/{c.slug}</td>
                  <td className="tabular-nums">{c.product_count}</td>
                  <td><Chip tone={c.is_active ? 'success' : undefined}>{c.is_active ? 'Visible' : 'Hidden'}</Chip></td>
                  <td>
                    <div className="flex justify-end gap-2">
                      <Button variant="outlined" small onClick={() => setEditing(c)}>Edit</Button>
                      <Button variant="danger" small onClick={() => setDeleting(c)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ListState>

      {editing && (
        <Dialog
          title={editing.id ? 'Edit category' : 'Add category'}
          onClose={() => setEditing(null)}
          actions={(
            <>
              <Button variant="text" onClick={() => setEditing(null)}>Cancel</Button>
              <Button disabled={!editing.name.trim() || save.isPending} onClick={() => save.mutate(editing)}>Save</Button>
            </>
          )}
        >
          <div className="space-y-4">
            <label className="block">
              <span className="md-supporting">Name</span>
              <input className="md-field w-full mt-1" maxLength={100} value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </label>
            <label className="block">
              <span className="md-supporting">Position (lower shows first)</span>
              <input type="number" className="md-field w-full mt-1" value={editing.sort_order}
                onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })} />
            </label>
            <label className="flex items-center gap-2 md-body">
              <input type="checkbox" checked={editing.is_active}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} />
              Visible in the store
            </label>
          </div>
        </Dialog>
      )}

      {deleting && (
        <Dialog
          title="Delete category?"
          supporting={`“${deleting.name}” will be removed permanently.`}
          onClose={() => setDeleting(null)}
          actions={(
            <>
              <Button variant="text" onClick={() => setDeleting(null)}>Cancel</Button>
              <Button disabled={remove.isPending} onClick={() => remove.mutate(deleting.id)}>Delete</Button>
            </>
          )}
        />
      )}
    </div>
  );
}
