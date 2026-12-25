import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { fetchUsersAdmin, updateUserStatusAdmin } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const AdminCustomersPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const isSuperAdmin = currentUser?.role === 'admin';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await fetchUsersAdmin(roleFilter));
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to load users.',
      });
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleActive = async (target) => {
    setMsg({ type: '', text: '' });
    try {
      await updateUserStatusAdmin(target._id, { isActive: !target.isActive });
      setMsg({
        type: 'success',
        text: `${target.name} is now ${!target.isActive ? 'active' : 'inactive'}.`,
      });
      await load();
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not update user status.',
      });
    }
  };

  const handleRoleChange = async (target, role) => {
    setMsg({ type: '', text: '' });
    try {
      await updateUserStatusAdmin(target._id, { role });
      setMsg({ type: 'success', text: `Updated ${target.name} role to ${role}.` });
      await load();
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not update user role.',
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Customers &amp; Staff
          </h1>
          <p className="text-sm text-slate-500">
            Directory of registered RK MART accounts and roles.
          </p>
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700"
        >
          <option value="">All Roles</option>
          <option value="customer">Customers</option>
          <option value="cashier">Cashiers</option>
          <option value="manager">Managers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {msg.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            msg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-rk-green-dark'
              : 'border-red-200 bg-red-50 text-rk-red'
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
          </div>
        ) : (
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-center">Status</th>
                {isSuperAdmin && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">{u.phone}</td>
                  <td className="px-4 py-3">
                    {isSuperAdmin && u._id !== currentUser._id ? (
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold capitalize"
                      >
                        {['customer', 'cashier', 'manager', 'admin'].map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rk-green-light px-2.5 py-0.5 text-[10px] font-bold uppercase text-rk-green">
                        <ShieldCheck className="h-3 w-3" />
                        {u.role}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(u.createdAt).toLocaleDateString('en-PK')}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        u.isActive
                          ? 'bg-emerald-50 text-rk-green'
                          : 'bg-red-50 text-rk-red'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  {isSuperAdmin && (
                    <td className="px-4 py-3 text-right">
                      {u._id !== currentUser._id && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                            u.isActive
                              ? 'border-red-200 text-rk-red hover:bg-red-50'
                              : 'border-emerald-200 text-rk-green hover:bg-emerald-50'
                          }`}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AdminCustomersPage;
