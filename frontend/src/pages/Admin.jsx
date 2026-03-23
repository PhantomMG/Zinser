import { useState, useEffect } from 'react';
import { api } from '../hooks/useApi';
import { Shield, Trash2, Users } from 'lucide-react';

function fmt(n) { return `€${Number(n || 0).toFixed(2)}`; }

export default function Admin() {
  const [users, setUsers] = useState([]);

  useEffect(() => { load(); }, []);

  async function load() { setUsers(await api('/admin/users')); }

  async function deleteUser(id, username) {
    if (!confirm(`Delete user "${username}" and all their data?`)) return;
    await api(`/admin/users/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div className="space-y-6 max-w-4xl animate-slide-up">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-500/10 flex items-center justify-center">
          <Shield size={18} className="text-violet-500" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Admin</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{users.length} registered users</p>
        </div>
      </div>

      <div className="grid gap-4">
        {users.map(user => (
          <div key={user.id} className="card">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-violet-500 flex items-center justify-center text-white font-bold text-sm">
                  {user.username[0].toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm">{user.username}</p>
                    {user.is_admin ? (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">Admin</span>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-400">Joined {new Date(user.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              {!user.is_admin && (
                <button onClick={() => deleteUser(user.id, user.username)} className="btn-icon hover:!text-rose-500">
                  <Trash2 size={15} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label="Salary" value={fmt(user.currentMonth.salary)} />
              <Stat label="Total spent" value={fmt(user.currentMonth.totalSpent)} />
              <Stat label="Remaining" value={fmt(user.currentMonth.remaining)} negative={user.currentMonth.remaining < 0} />
              <Stat label="Shopping items" value={user.currentMonth.shoppingItems} />
            </div>
          </div>
        ))}
      </div>

      {users.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Users size={44} className="mb-3 opacity-20" />
          <p className="font-medium">No users yet</p>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, negative }) {
  return (
    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl px-3 py-2.5">
      <p className="text-[10px] text-slate-400 uppercase tracking-wide">{label}</p>
      <p className={`text-sm font-bold mt-0.5 ${negative ? 'text-rose-500' : 'text-slate-700 dark:text-slate-200'}`}>{value}</p>
    </div>
  );
}
