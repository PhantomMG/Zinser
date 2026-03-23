import { useState, useEffect } from 'react';
import { api } from '../hooks/useApi';
import { Plus, Trash2, Pencil, Check, X, Repeat } from 'lucide-react';

const CATEGORIES = ['Housing','Utilities','Subscriptions','Insurance','Transport','Health','Education','Other'];
const CAT_COLORS = {
  Housing:'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400',
  Utilities:'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-400',
  Subscriptions:'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400',
  Insurance:'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  Transport:'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
  Health:'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',
  Education:'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
  Other:'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};

const empty = () => ({ name:'', amount:'', category:'Utilities', due_day:'', notes:'' });

export default function FixedExpenses() {
  const [items, setItems]     = useState([]);
  const [form, setForm]       = useState(empty());
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() { setItems(await api('/fixed-expenses')); }

  async function save() {
    if (!form.name || !form.amount) return;
    const body = { ...form, amount: parseFloat(form.amount), due_day: form.due_day ? parseInt(form.due_day) : null };
    if (editing) await api(`/fixed-expenses/${editing}`, { method: 'PUT', body });
    else         await api('/fixed-expenses',              { method: 'POST', body });
    setForm(empty()); setEditing(null); setShowForm(false); load();
  }

  async function del(id) {
    if (!confirm('Delete this expense?')) return;
    await api(`/fixed-expenses/${id}`, { method: 'DELETE' });
    load();
  }

  function startEdit(item) {
    setForm({ name: item.name, amount: item.amount, category: item.category, due_day: item.due_day || '', notes: item.notes || '' });
    setEditing(item.id);
    setShowForm(true);
  }

  const total = items.reduce((s, i) => s + i.amount, 0);
  const byCategory = items.reduce((acc, i) => {
    (acc[i.category] = acc[i.category] || []).push(i);
    return acc;
  }, {});

  return (
    <div className="space-y-6 max-w-2xl animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Fixed Expenses</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {items.length} items · <span className="font-semibold text-brand-600 dark:text-brand-400">€{total.toFixed(2)}/mo</span>
          </p>
        </div>
        <button onClick={() => { setShowForm(!showForm); setEditing(null); setForm(empty()); }} className="btn btn-primary">
          <Plus size={15} /> Add
        </button>
      </div>

      {showForm && (
        <div className="card space-y-4 animate-slide-up border-brand-200 dark:border-brand-800">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">
            {editing ? 'Edit expense' : 'New fixed expense'}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Name</label><input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} placeholder="Netflix, Rent…" /></div>
            <div><label className="label">Amount (€)</label><input type="number" value={form.amount} onChange={e => setForm(f => ({...f, amount: e.target.value}))} placeholder="0.00" /></div>
            <div>
              <label className="label">Category</label>
              <select value={form.category} onChange={e => setForm(f => ({...f, category: e.target.value}))}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label">Due day of month</label><input type="number" min="1" max="31" value={form.due_day} onChange={e => setForm(f => ({...f, due_day: e.target.value}))} placeholder="1–31" /></div>
          </div>
          <div><label className="label">Notes</label><input value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} placeholder="Optional" /></div>
          <div className="flex gap-2">
            <button onClick={save} className="btn btn-primary"><Check size={14}/> Save</button>
            <button onClick={() => { setShowForm(false); setEditing(null); setForm(empty()); }} className="btn btn-ghost"><X size={14}/> Cancel</button>
          </div>
        </div>
      )}

      {Object.entries(byCategory).map(([cat, catItems]) => (
        <div key={cat} className="card space-y-1">
          <div className="flex items-center justify-between mb-3">
            <span className={`badge ${CAT_COLORS[cat] || CAT_COLORS.Other}`}>{cat}</span>
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              €{catItems.reduce((s, i) => s + i.amount, 0).toFixed(2)}<span className="font-normal text-slate-400">/mo</span>
            </span>
          </div>
          {catItems.map((item, idx) => (
            <div key={item.id}>
              {idx > 0 && <div className="divider" />}
              <div className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium text-sm text-slate-800 dark:text-slate-100">{item.name}</p>
                  {(item.due_day || item.notes) && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      {item.due_day && `Due day ${item.due_day}`}{item.due_day && item.notes && ' · '}{item.notes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-700 dark:text-slate-200">€{item.amount.toFixed(2)}</span>
                  <button onClick={() => startEdit(item)} className="btn-icon"><Pencil size={14}/></button>
                  <button onClick={() => del(item.id)}   className="btn-icon hover:!text-rose-500"><Trash2 size={14}/></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}

      {items.length === 0 && !showForm && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Repeat size={40} className="mb-3 opacity-20" />
          <p className="font-medium">No fixed expenses yet</p>
          <p className="text-sm">Add your rent, subscriptions, bills…</p>
        </div>
      )}
    </div>
  );
}
