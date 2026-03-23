import { useState, useEffect } from 'react';
import { api } from '../hooks/useApi';
import { X, Check, ChevronRight, ShoppingCart, Sparkles } from 'lucide-react';

const STORES = ['Mercadona', 'Lidl', 'Carrefour', 'Eroski', 'Dia', 'Other'];
const CAT_EMOJI = { 'Produce':'🥦','Meat & Fish':'🥩','Dairy':'🧀','Bakery':'🍞','Pantry':'🥫','Beverages':'🥤','Cleaning':'🧹','Personal care':'🧴','Other':'📦' };

export default function MarketMode({ onClose }) {
  const [items, setItems]         = useState([]);
  const [active, setActive]       = useState(null); // item being priced
  const [price, setPrice]         = useState('');
  const [store, setStore]         = useState('');
  const [confirming, setConfirming] = useState(false); // finish confirmation

  useEffect(() => { load(); }, []);

  async function load() {
    const all = await api('/shopping/list');
    setItems(all);
  }

  function openPricing(item) {
    setActive(item);
    setPrice(item.actual_price || item.estimated_price || '');
    setStore(item.store || '');
  }

  async function confirmItem() {
    if (!active) return;
    await api(`/shopping/list/${active.id}`, {
      method: 'PUT',
      body: {
        ...active,
        actual_price: parseFloat(price) || active.estimated_price || null,
        store: store || null,
        checked: true
      }
    });
    setActive(null);
    setPrice('');
    load();
  }

  async function skipPrice() {
    await api(`/shopping/list/${active.id}`, {
      method: 'PUT',
      body: { ...active, checked: true }
    });
    setActive(null);
    load();
  }

  async function uncheck(item) {
    await api(`/shopping/list/${item.id}`, {
      method: 'PUT',
      body: { ...item, checked: false }
    });
    load();
  }

  const pending  = items.filter(i => !i.checked);
  const done     = items.filter(i =>  i.checked);
  const total    = done.reduce((s, i) => s + (i.actual_price || i.estimated_price || 0) * i.quantity, 0);
  const estTotal = items.reduce((s, i) => s + (i.estimated_price || 0) * i.quantity, 0);

  // Group pending by category
  const byCategory = pending.reduce((acc, i) => {
    (acc[i.category] = acc[i.category] || []).push(i);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 dark:bg-[#0f1117] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-[#1a1d27] border-b border-slate-200 dark:border-slate-800 sticky top-0">
        <div className="flex items-center gap-2">
          <ShoppingCart size={20} className="text-brand-500" />
          <div>
            <p className="font-bold text-base leading-none">Market Mode</p>
            <p className="text-xs text-slate-400 mt-0.5">{done.length}/{items.length} · €{total.toFixed(2)}{estTotal > 0 && ` of ~€${estTotal.toFixed(2)}`}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {pending.length === 0 && done.length > 0 && (
            <button
              onClick={() => setConfirming(true)}
              className="btn btn-primary text-sm py-1.5"
            >
              <Sparkles size={14} /> Done!
            </button>
          )}
          <button onClick={onClose} className="btn btn-ghost w-9 h-9 p-0 rounded-xl">
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      {items.length > 0 && (
        <div className="h-1.5 bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-brand-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${(done.length / items.length) * 100}%` }}
          />
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto pb-6">
        {/* Pending */}
        {Object.entries(byCategory).map(([cat, catItems]) => (
          <div key={cat}>
            <div className="px-4 pt-4 pb-1 flex items-center gap-2">
              <span className="text-lg">{CAT_EMOJI[cat] || '📦'}</span>
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">{cat}</span>
            </div>
            {catItems.map(item => (
              <button
                key={item.id}
                onClick={() => openPricing(item)}
                className="w-full flex items-center justify-between px-4 py-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-[#1a1d27] hover:bg-slate-50 dark:hover:bg-slate-800 active:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-md border-2 border-slate-300 dark:border-slate-600 flex-shrink-0" />
                  <div className="text-left">
                    <p className="font-semibold text-base text-slate-800 dark:text-slate-100">{item.name}</p>
                    <p className="text-sm text-slate-400">{item.quantity} {item.unit}{item.estimated_price ? ` · ~€${item.estimated_price}` : ''}</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-300 flex-shrink-0" />
              </button>
            ))}
          </div>
        ))}

        {/* Done */}
        {done.length > 0 && (
          <div>
            <div className="px-4 pt-5 pb-1">
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">In basket ({done.length})</span>
            </div>
            {done.map(item => (
              <button
                key={item.id}
                onClick={() => uncheck(item)}
                className="w-full flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-[#1a1d27] opacity-50"
              >
                <div className="w-6 h-6 rounded-md bg-emerald-500 flex items-center justify-center flex-shrink-0">
                  <Check size={13} className="text-white" />
                </div>
                <p className="text-base text-slate-500 dark:text-slate-400 line-through text-left flex-1">{item.name}</p>
                {item.actual_price && (
                  <span className="text-sm text-slate-400 no-underline">€{(item.actual_price * item.quantity).toFixed(2)}</span>
                )}
              </button>
            ))}
          </div>
        )}

        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
            <ShoppingCart size={40} className="mb-3 opacity-20" />
            <p>Shopping list is empty</p>
          </div>
        )}
      </div>

      {/* Price sheet (bottom drawer) */}
      {active && (
        <div className="fixed inset-0 z-60 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setActive(null)} />
          <div className="relative bg-white dark:bg-[#1a1d27] rounded-t-3xl p-6 shadow-2xl animate-slide-up">
            <div className="w-10 h-1 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-5" />

            <div className="flex items-center gap-3 mb-6">
              <span className="text-3xl">{CAT_EMOJI[active.category] || '📦'}</span>
              <div>
                <p className="font-bold text-xl text-slate-800 dark:text-slate-100">{active.name}</p>
                <p className="text-sm text-slate-400">{active.quantity} {active.unit}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="label text-base mb-2">Price paid (€)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  placeholder={active.estimated_price ? `Est. €${active.estimated_price}` : '0.00'}
                  className="text-2xl font-bold h-14 text-center"
                  autoFocus
                />
              </div>
              <div>
                <label className="label">Store</label>
                <div className="flex flex-wrap gap-2">
                  {STORES.map(s => (
                    <button
                      key={s}
                      onClick={() => setStore(store === s ? '' : s)}
                      className={`px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors ${
                        store === s
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-brand-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={skipPrice} className="btn btn-ghost flex-1 h-12 text-base">
                Skip price
              </button>
              <button onClick={confirmItem} className="btn btn-primary flex-1 h-12 text-base">
                <Check size={18} /> Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Finish confirmation */}
      {confirming && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setConfirming(false)} />
          <div className="relative bg-white dark:bg-[#1a1d27] rounded-3xl p-7 shadow-2xl w-full max-w-sm text-center animate-slide-up">
            <div className="text-4xl mb-3">🛍️</div>
            <h3 className="text-xl font-bold mb-1">Shopping done!</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">
              Total spent: <span className="font-bold text-emerald-600 dark:text-emerald-400">€{total.toFixed(2)}</span>
            </p>
            <p className="text-xs text-slate-400 mb-6">All checked items have been added to your expenses.</p>
            <button onClick={onClose} className="btn btn-primary w-full h-12 text-base">
              Back to Zinser
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
