import { useState, useEffect } from 'react';
import { api } from '../hooks/useApi';
import { Plus, Trash2, Check, X, ShoppingBag, ShoppingCart } from 'lucide-react';
import MarketMode from './MarketMode';

const CATEGORIES = ['Produce','Meat & Fish','Dairy','Bakery','Pantry','Beverages','Cleaning','Personal care','Other'];
const STORES     = ['Mercadona','Lidl','Carrefour','Eroski','Dia','Other'];
const CAT_EMOJI  = { 'Produce':'🥦','Meat & Fish':'🥩','Dairy':'🧀','Bakery':'🍞','Pantry':'🥫','Beverages':'🥤','Cleaning':'🧹','Personal care':'🧴','Other':'📦' };

const emptyItem = () => ({ name:'', quantity:'1', unit:'ud', estimated_price:'', category:'Pantry' });

export default function Shopping() {
  const [items, setItems]         = useState([]);
  const [form, setForm]           = useState(emptyItem());
  const [showForm, setShowForm]   = useState(false);
  const [priceEdit, setPriceEdit] = useState(null);
  const [priceVal, setPriceVal]   = useState({ actual_price:'', store:'' });
  const [marketMode, setMarketMode] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() { setItems(await api('/shopping/list')); }

  async function add() {
    if (!form.name) return;
    await api('/shopping/list', { method:'POST', body: { ...form, quantity: parseFloat(form.quantity)||1, estimated_price: parseFloat(form.estimated_price)||null } });
    setForm(emptyItem()); setShowForm(false); load();
  }

  async function toggleCheck(item) {
    await api(`/shopping/list/${item.id}`, { method:'PUT', body: { ...item, checked: !item.checked } });
    load();
  }

  async function savePrice(item) {
    await api(`/shopping/list/${item.id}`, { method:'PUT', body: { ...item, actual_price: parseFloat(priceVal.actual_price), store: priceVal.store, checked: true } });
    setPriceEdit(null); load();
  }

  async function del(id) { await api(`/shopping/list/${id}`, { method:'DELETE' }); load(); }

  async function clearChecked() { await api('/shopping/list/clear-checked', { method:'POST' }); load(); }

  const unchecked      = items.filter(i => !i.checked);
  const checked        = items.filter(i =>  i.checked);
  const estimatedTotal = unchecked.reduce((s, i) => s + (i.estimated_price||0) * i.quantity, 0);
  const actualTotal    = checked.reduce((s, i)   => s + (i.actual_price||i.estimated_price||0) * i.quantity, 0);

  if (marketMode) return <MarketMode onClose={() => { setMarketMode(false); load(); }} />;

  return (
    <div className="space-y-6 max-w-2xl animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Shopping List</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {unchecked.length} items · est. <span className="font-semibold">€{estimatedTotal.toFixed(2)}</span>
            {checked.length > 0 && <> · <span className="text-emerald-600 dark:text-emerald-400 font-semibold">€{actualTotal.toFixed(2)} bought</span></>}
          </p>
        </div>
        <div className="flex gap-2">
          {checked.length > 0 && (
            <button onClick={clearChecked} className="btn btn-ghost text-xs gap-1"><Trash2 size={13}/> Clear done</button>
          )}
          {unchecked.length > 0 && (
            <button onClick={() => setMarketMode(true)} className="btn btn-ghost gap-1.5 text-sm"><ShoppingCart size={15}/> Market</button>
          )}
          <button onClick={() => setShowForm(!showForm)} className="btn btn-primary"><Plus size={15}/> Add item</button>
        </div>
      </div>

      {showForm && (
        <div className="card space-y-4 animate-slide-up">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="label">Item name</label>
              <input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} placeholder="Leche, pan…" onKeyDown={e => e.key === 'Enter' && add()} autoFocus />
            </div>
            <div><label className="label">Qty</label><input type="number" value={form.quantity} onChange={e => setForm(f => ({...f, quantity: e.target.value}))} /></div>
            <div>
              <label className="label">Unit</label>
              <select value={form.unit} onChange={e => setForm(f => ({...f, unit: e.target.value}))}>
                {['ud','kg','g','L','ml','pack'].map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div><label className="label">Est. price (€)</label><input type="number" value={form.estimated_price} onChange={e => setForm(f => ({...f, estimated_price: e.target.value}))} placeholder="0.00" /></div>
            <div>
              <label className="label">Category</label>
              <select value={form.category} onChange={e => setForm(f => ({...f, category: e.target.value}))}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={add} className="btn btn-primary"><Check size={14}/> Add</button>
            <button onClick={() => setShowForm(false)} className="btn btn-ghost"><X size={14}/> Cancel</button>
          </div>
        </div>
      )}

      {unchecked.length > 0 && (
        <div className="card space-y-1">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">To buy</p>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Total: €{estimatedTotal.toFixed(2)}</p>
          </div>
          {unchecked.map((item, idx) => (
            <div key={item.id}>
              {idx > 0 && <div className="divider" />}
              <div className="py-2.5">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleCheck(item)}
                    className="w-5 h-5 rounded-md border-2 border-slate-300 dark:border-slate-600 flex-shrink-0 hover:border-brand-500 transition-colors"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{CAT_EMOJI[item.category] || '📦'}</span>
                      <p className="font-medium text-sm text-slate-800 dark:text-slate-100 truncate">{item.name}</p>
                      <span className="text-xs text-slate-400">{item.quantity} {item.unit}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {item.estimated_price && <span className="text-sm text-slate-400">~€{(item.estimated_price * item.quantity).toFixed(2)}</span>}
                    <button
                      onClick={() => { setPriceEdit(priceEdit === item.id ? null : item.id); setPriceVal({ actual_price:'', store:'' }); }}
                      className="text-xs text-brand-500 hover:text-brand-700 font-medium"
                    >log</button>
                    <button onClick={() => del(item.id)} className="btn-icon hover:!text-rose-500"><Trash2 size={13}/></button>
                  </div>
                </div>

                {priceEdit === item.id && (
                  <div className="flex gap-2 mt-2 pl-8 animate-slide-up">
                    <input type="number" className="!w-24" placeholder="€ paid" value={priceVal.actual_price} onChange={e => setPriceVal(v => ({...v, actual_price: e.target.value}))} autoFocus />
                    <select className="!w-36" value={priceVal.store} onChange={e => setPriceVal(v => ({...v, store: e.target.value}))}>
                      <option value="">Store…</option>
                      {STORES.map(s => <option key={s}>{s}</option>)}
                    </select>
                    <button onClick={() => savePrice(item)} className="btn btn-primary text-xs py-1 px-3">Save</button>
                    <button onClick={() => setPriceEdit(null)} className="btn btn-ghost text-xs py-1 px-3">Cancel</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {checked.length > 0 && (
        <div className="card opacity-60">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Done ({checked.length})</p>
            <p className="text-sm font-semibold text-slate-500">Total: €{actualTotal.toFixed(2)}</p>
          </div>
          <div className="space-y-1">
            {checked.map((item, idx) => (
              <div key={item.id}>
                {idx > 0 && <div className="divider" />}
                <div className="flex items-center gap-3 py-2 line-through text-slate-400">
                  <button onClick={() => toggleCheck(item)} className="w-5 h-5 rounded-md bg-emerald-500 flex-shrink-0 flex items-center justify-center">
                    <Check size={11} className="text-white" />
                  </button>
                  <span className="text-sm flex-1">{item.name} × {item.quantity} {item.unit}</span>
                  {item.actual_price && (
                    <span className="text-xs no-underline text-slate-500">
                      €{(item.actual_price * item.quantity).toFixed(2)}{item.store ? ` · ${item.store}` : ''}
                    </span>
                  )}
                  <button onClick={() => del(item.id)} className="btn-icon"><Trash2 size={13}/></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {items.length === 0 && !showForm && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <ShoppingBag size={44} className="mb-3 opacity-20" />
          <p className="font-medium">Shopping list is empty</p>
          <p className="text-sm">Add items or ask the AI for suggestions</p>
        </div>
      )}
    </div>
  );
}
