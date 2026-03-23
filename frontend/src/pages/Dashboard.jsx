import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { api } from '../hooks/useApi';
import { TrendingDown, TrendingUp, Wallet, AlertTriangle, Pencil, Check, X, Target, Flame, Plane, Scale, PartyPopper } from 'lucide-react';

const PALETTE = ['#6366f1','#8b5cf6','#06b6d4','#10b981','#f59e0b','#ef4444','#ec4899','#84cc16'];
const MONTHS  = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const PROFILES = {
  hormiga:    { label: 'Hormiga',    icon: '🐜', desc: 'Maximum savings. Every cent counts.', color: 'emerald' },
  viajero:    { label: 'Viajero',    icon: '✈️', desc: 'Save for a goal. Stay focused.', color: 'sky' },
  equilibrio: { label: 'Equilibrio', icon: '⚖️', desc: 'Balanced life. Gentle nudges.', color: 'violet' },
  yolo:       { label: 'YOLO',       icon: '🎉', desc: 'Enjoy life. Just stay informed.', color: 'amber' },
};

function fmt(n) { return `€${Number(n || 0).toFixed(2)}`; }

export default function Dashboard() {
  const now = new Date();
  const [month, setMonth]         = useState(now.getMonth() + 1);
  const [year, setYear]           = useState(now.getFullYear());
  const [summary, setSummary]     = useState(null);
  const [salary, setSalary]       = useState('');
  const [editing, setEditing]     = useState(false);
  const [goal, setGoal]           = useState(null);
  const [savingsHistory, setSavingsHistory] = useState(null);
  const [targetEdit, setTargetEdit] = useState('');
  const [editingTarget, setEditingTarget] = useState(false);

  const isCurrentMonth = month === now.getMonth() + 1 && year === now.getFullYear();

  useEffect(() => { load(); }, [month, year]);
  useEffect(() => { loadSavings(); }, []);

  async function load() {
    const data = await api(`/summary/${year}/${month}`);
    setSummary(data);
    setSalary(data.salary || '');
    const g = await api(`/savings/${year}/${month}`);
    setGoal(g);
    setTargetEdit(g?.target_amount || '');
  }

  async function loadSavings() {
    const data = await api('/savings/history');
    setSavingsHistory(data);
  }

  async function saveSalary() {
    await api('/salary', { method: 'POST', body: { amount: parseFloat(salary), month, year } });
    setEditing(false);
    load();
  }

  async function setProfile(profile) {
    const target = goal?.target_amount || (summary?.salary ? Math.round(summary.salary * (PROFILES[profile].color === 'emerald' ? 0.30 : profile === 'viajero' ? 0.20 : profile === 'yolo' ? 0.05 : 0.15)) : null);
    await api(`/savings/${year}/${month}`, { method: 'PUT', body: { target_amount: target, profile } });
    load();
    loadSavings();
  }

  async function saveTarget() {
    const profile = goal?.profile || 'equilibrio';
    await api(`/savings/${year}/${month}`, { method: 'PUT', body: { target_amount: parseFloat(targetEdit) || 0, profile } });
    setEditingTarget(false);
    load();
    loadSavings();
  }

  const pct  = summary?.salary ? Math.min(100, (summary.totalSpent / summary.salary) * 100) : 0;
  const over = summary?.remaining < 0;
  const cats = summary ? Object.entries(summary.byCategory).map(([name, value]) => ({ name, value })) : [];
  const saved = summary?.salary ? summary.salary - summary.totalSpent : 0;
  const savingsPct = goal?.target_amount ? Math.min(100, Math.max(0, (saved / goal.target_amount) * 100)) : 0;
  const activeProfile = goal?.profile || 'equilibrio';

  const daysInMonth = new Date(year, month, 0).getDate();
  const dayOfMonth = isCurrentMonth ? now.getDate() : daysInMonth;
  const daysLeft = daysInMonth - dayOfMonth;
  const dailyBudget = summary?.remaining && daysLeft > 0 ? summary.remaining / daysLeft : null;

  return (
    <div className="space-y-6 max-w-5xl animate-slide-up">
      {/* Title row */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Overview</h2>
        <div className="flex gap-2">
          <select value={month} onChange={e => setMonth(Number(e.target.value))} className="!w-auto text-sm">
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select value={year} onChange={e => setYear(Number(e.target.value))} className="!w-auto text-sm">
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Salary hero card */}
      <div className="rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 p-6 text-white shadow-lg shadow-brand-500/20">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-white/60 text-sm font-medium mb-1">Monthly salary — {MONTHS[month - 1]} {year}</p>
            {editing ? (
              <div className="flex items-center gap-2 mt-1">
                <input type="number" value={salary} onChange={e => setSalary(e.target.value)}
                  className="!w-36 !bg-white/20 !border-white/30 !text-white !placeholder-white/50 focus:!ring-white/40"
                  placeholder="0.00" autoFocus onKeyDown={e => e.key === 'Enter' && saveSalary()} />
                <button onClick={saveSalary} className="btn bg-white/20 text-white hover:bg-white/30 p-2"><Check size={15}/></button>
                <button onClick={() => setEditing(false)} className="btn bg-white/10 text-white hover:bg-white/20 p-2"><X size={15}/></button>
              </div>
            ) : (
              <p className="text-4xl font-bold tracking-tight">{fmt(summary?.salary)}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isCurrentMonth && dailyBudget !== null && (
              <span className="text-xs bg-white/15 rounded-lg px-2.5 py-1.5 font-medium">
                {fmt(dailyBudget)}/day · {daysLeft}d left
              </span>
            )}
            {!editing && (
              <button onClick={() => setEditing(true)} className="btn bg-white/15 hover:bg-white/25 text-white text-xs gap-1.5">
                <Pencil size={13}/> Edit
              </button>
            )}
          </div>
        </div>

        {summary?.salary > 0 && (
          <div className="mt-5">
            <div className="flex justify-between text-xs text-white/60 mb-1.5">
              <span>{fmt(summary.totalSpent)} spent</span>
              <span>{pct.toFixed(1)}% used</span>
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-500 ${over ? 'bg-red-400' : pct > 80 ? 'bg-amber-300' : 'bg-white'}`}
                style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Profile selector */}
      <div className="card">
        <p className="font-semibold mb-3 text-slate-700 dark:text-slate-200">Savings profile</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.entries(PROFILES).map(([key, p]) => (
            <button key={key} onClick={() => setProfile(key)}
              className={`rounded-xl p-3 text-left transition-all border-2 ${
                activeProfile === key
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10 shadow-sm'
                  : 'border-transparent bg-slate-50 dark:bg-slate-800/50 hover:border-slate-200 dark:hover:border-slate-700'
              }`}>
              <span className="text-2xl">{p.icon}</span>
              <p className="font-semibold text-sm mt-1.5">{p.label}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">{p.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Savings target + progress */}
      {summary?.salary > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Target size={18} className="text-emerald-500" />
              <p className="font-semibold text-slate-700 dark:text-slate-200">Savings goal</p>
            </div>
            {editingTarget ? (
              <div className="flex items-center gap-2">
                <input type="number" value={targetEdit} onChange={e => setTargetEdit(e.target.value)}
                  className="!w-28 text-sm" placeholder="€ target" autoFocus
                  onKeyDown={e => e.key === 'Enter' && saveTarget()} />
                <button onClick={saveTarget} className="btn btn-primary text-xs py-1 px-3">Save</button>
                <button onClick={() => setEditingTarget(false)} className="btn btn-ghost text-xs py-1 px-3">Cancel</button>
              </div>
            ) : (
              <button onClick={() => { setTargetEdit(goal?.target_amount || ''); setEditingTarget(true); }}
                className="text-xs text-brand-500 hover:text-brand-700 font-medium">
                {goal?.target_amount ? `Target: ${fmt(goal.target_amount)}` : 'Set target'} · Edit
              </button>
            )}
          </div>

          {goal?.target_amount ? (
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className={`font-bold ${saved >= goal.target_amount ? 'text-emerald-500' : saved > 0 ? 'text-brand-600 dark:text-brand-400' : 'text-rose-500'}`}>
                  {fmt(saved)} saved
                </span>
                <span className="text-slate-400">{savingsPct.toFixed(0)}%</span>
              </div>
              <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${
                  saved >= goal.target_amount ? 'bg-emerald-500' : 'bg-gradient-to-r from-brand-500 to-violet-500'
                }`} style={{ width: `${savingsPct}%` }} />
              </div>
              {saved >= goal.target_amount && (
                <p className="text-xs text-emerald-500 font-medium mt-2">Target reached! +{fmt(saved - goal.target_amount)} extra</p>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-400">Set a savings target to track your progress</p>
          )}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Fixed expenses"    value={fmt(summary?.totalFixed)}    icon={Wallet}       color="indigo" />
        <KpiCard label="Variable expenses" value={fmt(summary?.totalVariable)} icon={TrendingDown}  color="amber"  />
        <KpiCard label="Total spent"       value={fmt(summary?.totalSpent)}    icon={TrendingDown}  color="rose"   />
        <KpiCard
          label="Remaining"
          value={fmt(summary?.remaining)}
          icon={over ? AlertTriangle : TrendingUp}
          color={over ? 'rose' : 'emerald'}
        />
      </div>

      {/* Savings history chart */}
      {savingsHistory?.months?.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <p className="font-semibold text-slate-700 dark:text-slate-200">Savings history</p>
            {savingsHistory.stats && (
              <div className="flex gap-4 text-xs text-slate-500 dark:text-slate-400">
                {savingsHistory.stats.streak > 0 && (
                  <span className="flex items-center gap-1"><Flame size={12} className="text-orange-400" /> {savingsHistory.stats.streak}mo streak</span>
                )}
                <span>Avg rate: {savingsHistory.stats.avgSavingsRate}%</span>
                {savingsHistory.stats.bestMonth && (
                  <span className="hidden sm:inline">Best: {savingsHistory.stats.bestMonth.label} ({fmt(savingsHistory.stats.bestMonth.saved)})</span>
                )}
              </div>
            )}
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={savingsHistory.months.filter(m => m.salary > 0)} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={v => fmt(v)} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' }}
                cursor={{ fill: 'rgba(99,102,241,0.07)' }} />
              <Bar dataKey="saved" radius={[6, 6, 0, 0]}>
                {savingsHistory.months.filter(m => m.salary > 0).map((m, i) => (
                  <Cell key={i} fill={m.saved >= 0 ? (m.hitTarget ? '#10b981' : '#6366f1') : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Target hit</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Saved</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Overspent</span>
          </div>
        </div>
      )}

      {/* Category charts */}
      {cats.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card">
            <p className="font-semibold mb-5 text-slate-700 dark:text-slate-200">By category</p>
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie data={cats} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={78} innerRadius={38} paddingAngle={3}>
                  {cats.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip formatter={v => fmt(v)} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
              {cats.map((c, i) => (
                <span key={c.name} className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: PALETTE[i % PALETTE.length] }} />
                  {c.name}
                </span>
              ))}
            </div>
          </div>

          <div className="card">
            <p className="font-semibold mb-5 text-slate-700 dark:text-slate-200">Breakdown</p>
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={cats} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={v => fmt(v)} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' }} cursor={{ fill: 'rgba(99,102,241,0.07)' }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {cats.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, icon: Icon, color }) {
  const styles = {
    indigo:  { wrap: 'bg-indigo-50  dark:bg-indigo-500/10',  icon: 'text-indigo-500',  val: 'text-indigo-600  dark:text-indigo-400' },
    amber:   { wrap: 'bg-amber-50   dark:bg-amber-500/10',   icon: 'text-amber-500',   val: 'text-amber-600   dark:text-amber-400'  },
    rose:    { wrap: 'bg-rose-50    dark:bg-rose-500/10',    icon: 'text-rose-500',    val: 'text-rose-600    dark:text-rose-400'   },
    emerald: { wrap: 'bg-emerald-50 dark:bg-emerald-500/10', icon: 'text-emerald-500', val: 'text-emerald-600 dark:text-emerald-400'},
  }[color];

  return (
    <div className="card flex flex-col gap-3 hover:shadow-md transition-shadow">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${styles.wrap}`}>
        <Icon size={18} className={styles.icon} />
      </div>
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">{label}</p>
        <p className={`text-xl font-bold ${styles.val}`}>{value}</p>
      </div>
    </div>
  );
}
