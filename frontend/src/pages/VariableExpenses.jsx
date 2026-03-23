import { useState, useEffect } from 'react';
import { api } from '../hooks/useApi';
import { Plus, Trash2, Check, X, Receipt } from 'lucide-react';

const CATEGORIES = ['Food','Transport','Entertainment','Health','Clothing','Restaurant','Shopping','Other'];
const CAT_COLORS = {
  Food:'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  Transport:'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
  Entertainment:'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400',
  Health:'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',
  Clothing:'bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-400',
  Restaurant:'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400',
  Shopping:'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-400',
  Other:'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const empty  = () => ({ name:'', amount:'', category:'Food', date: new Date().toISOString().split('T')[0], notes:'' });

export default function VariableExpenses() {
  const now = new Date();
  const [month, setMonth]     = useState(now.getMonth() + 1);
  const [year, setYear]       = useState(now.getFullYear());
  const [items, setItems]     = useState([]);
  const [form, setForm]       = useState(empty());
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { load(); }, [month, year]);

  async function load() { setItems(await api(`/variable-expenses?month=${month}&year=${year}`)); }

  async function save() {
    if (!form.name || !form.amount) return;
    await api('/variable-expenses', { method: 'POST', body: { ...form, amount: parseFloat(form.amount) } });
    setForm(empty()); setShowForm(false); load();
  }

  async function del(id) {
    await api(`/variable-expenses/${id}`, { method: 'DELETE' });
    load();
  }

  const total    = items.reduce((s, i) => s + i.amount, 0);
  const byDate   = items.reduce((acc, i) => { (acc[i.date] = acc[i.date] || []).push(i); return acc; }, {});
  const sorted   = Object.entries(byDate).sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <div className="space-y-6 max-w-2xl animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Expenses</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {items.length} entries · <span className="font-semibold text-amber-600 dark:text-amber-400">€{total.toFixed(2)}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <select value={month} onChange={e => setMonth(Number(e.target.value))} className="!w-auto text-sm">
            {MONTHS.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
          </select>
          <select value={year} onChange={e => setYear(Number(e.target.value))} className="!w-auto text-sm">
            {[2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={() => setShowForm(!showForm)} className="btn btn-primary"><Plus size={15}/> Add</button>
        </div>
      </div>

      {showForm && (
        <div className="card space-y-4 animate-slide-up">
          <h3 className="font-semibold">New expense</h3>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Description</label><input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} placeholder="Coffee, taxi…" autoFocus /></div>
            <div><label className="label">Amount (€)</label><input type="number" value={form.amount} onChange={e => setForm(f => ({...f, amount: e.target.value}))} placeholder="0.00" /></div>
            <div>
              <label className="label">Category</label>
              <select value={form.category} onChange={e => setForm(f => ({...f, category: e.target.value}))}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label">Date</label><input type="date" value={form.date} onChange={e => setForm(f => ({...f, date: e.target.value}))} /></div>
          </div>
          <div><label className="label">Notes</label><input value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} placeholder="Optional" /></div>
          <div className="flex gap-2">
            <button onClick={save} className="btn btn-primary"><Check size={14}/> Save</button>
            <button onClick={() => setShowForm(false)} className="btn btn-ghost"><X size={14}/> Cancel</button>
          </div>
        </div>
      )}

      {sorted.map(([date, dayItems]) => (
        <div key={date} className="card space-y-1">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { weekday:'short', month:'short', day:'numeric' })}
            </p>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              €{dayItems.reduce((s, i) => s + i.amount, 0).toFixed(2)}
            </span>
          </div>
          {dayItems.map((item, idx) => (
            <div key={item.id}>
              {idx > 0 && <div className="divider" />}
              <div className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-3">
                  <span className={`badge ${CAT_COLORS[item.category] || CAT_COLORS.Other}`}>{item.category}</span>
                  <div>
                    <p className="font-medium text-sm text-slate-800 dark:text-slate-100">{item.name}</p>
                    {item.notes && <p className="text-xs text-slate-400">{item.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-amber-600 dark:text-amber-400">€{item.amount.toFixed(2)}</span>
                  <button onClick={() => del(item.id)} className="btn-icon hover:!text-rose-500"><Trash2 size={14}/></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}

      {items.length === 0 && !showForm && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Receipt size={40} className="mb-3 opacity-20" />
          <p className="font-medium">No expenses this month</p>
        </div>
      )}
    </div>
  );
}
