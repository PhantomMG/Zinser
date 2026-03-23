import { useState } from 'react';
import {
  LayoutDashboard, Repeat, Receipt, ShoppingCart, MessageCircle,
  Sun, Moon, TrendingUp, Shield, LogOut, User
} from 'lucide-react';
import { useDarkMode } from './hooks/useDarkMode';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import FixedExpenses from './pages/FixedExpenses';
import VariableExpenses from './pages/VariableExpenses';
import Shopping from './pages/Shopping';
import Chat from './pages/Chat';
import Admin from './pages/Admin';

const BASE_NAV = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'fixed',     label: 'Fixed',     Icon: Repeat },
  { id: 'variable',  label: 'Expenses',  Icon: Receipt },
  { id: 'shopping',  label: 'Shopping',  Icon: ShoppingCart },
  { id: 'chat',      label: 'AI Chat',   Icon: MessageCircle },
];

export default function App() {
  const [page, setPage]       = useState('dashboard');
  const [dark, toggleDark]    = useDarkMode();
  const { user, logout, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Login />;

  const NAV = isAdmin
    ? [...BASE_NAV, { id: 'admin', label: 'Admin', Icon: Shield }]
    : BASE_NAV;

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Header */}
      <header className="h-14 flex items-center justify-between px-5 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0f1117]/80 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 flex items-center justify-center shadow-sm">
            <TrendingUp size={16} className="text-white" />
          </div>
          <div className="leading-none">
            <span className="font-bold text-sm tracking-tight">Zinser</span>
            <span className="block text-[10px] text-slate-400">Palma de Mallorca · €</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mr-1">
            <User size={13} />
            {user.username}
          </span>
          <button
            onClick={toggleDark}
            className="btn btn-ghost w-9 h-9 p-0 rounded-xl"
            aria-label="Toggle dark mode"
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            onClick={logout}
            className="btn btn-ghost w-9 h-9 p-0 rounded-xl text-slate-400 hover:text-rose-500"
            aria-label="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar — desktop only */}
        <nav className="hidden md:flex w-[200px] flex-shrink-0 bg-white dark:bg-[#0f1117] border-r border-slate-200 dark:border-slate-800 p-3 flex-col gap-1 sticky top-14 h-[calc(100vh-3.5rem)]">
          {NAV.map(({ id, label, Icon }) => {
            const active = page === id;
            return (
              <button
                key={id}
                onClick={() => setPage(id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-all duration-150 ${
                  active
                    ? 'bg-gradient-to-r from-brand-500/10 to-violet-500/10 text-brand-600 dark:text-brand-400'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <Icon size={17} className={active ? 'text-brand-500' : ''} />
                {label}
                {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-500" />}
              </button>
            );
          })}
        </nav>

        {/* Main content */}
        <main className="flex-1 overflow-auto p-4 md:p-6 pb-24 md:pb-6 animate-fade-in">
          {page === 'dashboard' && <Dashboard />}
          {page === 'fixed'     && <FixedExpenses />}
          {page === 'variable'  && <VariableExpenses />}
          {page === 'shopping'  && <Shopping />}
          {page === 'chat'      && <Chat />}
          {page === 'admin'     && <Admin />}
        </main>
      </div>

      {/* Bottom nav — mobile only */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/90 dark:bg-[#0f1117]/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex">
        {NAV.map(({ id, label, Icon }) => {
          const active = page === id;
          return (
            <button
              key={id}
              onClick={() => setPage(id)}
              className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 transition-colors ${
                active ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              <Icon size={21} />
              <span className="text-[10px] font-medium">{label}</span>
              {active && <span className="absolute bottom-1 w-4 h-0.5 rounded-full bg-brand-500" />}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
