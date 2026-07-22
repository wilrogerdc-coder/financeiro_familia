import React, { useState, useEffect } from 'react';
import { TrendingUp, Wallet, ArrowUpRight, Plus, Trash2, Edit3, Loader2, CheckCircle2 } from 'lucide-react';
import { Investment } from '../types';
import { api } from '../lib/api';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export function Investments() {
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<Investment | null>(null);

  useEffect(() => {
    loadInvestments();
  }, []);

  async function loadInvestments() {
    setLoading(true);
    try {
      const data = await api.fetchData<Investment>('Investments');
      setInvestments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load investments', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Deseja excluir este investimento?')) return;
    setSaving(true);
    try {
      await fetch(`/api/data/Investments/${id}`, { method: 'DELETE' });
      await loadInvestments();
    } catch (err) {
      console.error('Failed to delete investment', err);
    } finally {
      setSaving(false);
    }
  }

  const totalInvested = investments
    .filter(i => i.status === 'Ativo')
    .reduce((acc, curr) => acc + Number(curr.amount), 0);

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-dim pb-8">
        <div>
          <h2 className="text-4xl font-serif italic text-white">Investimentos</h2>
          <p className="editorial-label mt-2">Crescimento Patrimonial e Reservas</p>
        </div>
        <button 
          onClick={() => {
            setEditingItem(null);
            setShowForm(true);
          }}
          className="flex items-center justify-center gap-2 bg-primary text-black px-8 py-3 font-bold hover:scale-105 transition-transform uppercase tracking-widest text-[10px]"
        >
          <Plus size={16} />
          Novo Investimento
        </button>
      </header>

      {loading ? (
        <div className="h-[40vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-bg-card border border-border-dim p-6 space-y-2">
              <p className="editorial-label text-xs opacity-50">Total Ativo</p>
              <div className="flex items-center gap-2">
                <TrendingUp size={20} className="text-emerald-500" />
                <p className="text-3xl font-mono text-white">R$ {totalInvested.toLocaleString('pt-BR')}</p>
              </div>
            </div>
            
            <div className="bg-bg-card border border-border-dim p-6 space-y-2">
              <p className="editorial-label text-xs opacity-50">Diversificação</p>
              <div className="flex items-center gap-2">
                <Wallet size={20} className="text-blue-500" />
                <p className="text-3xl font-mono text-white">{new Set(investments.map(i => i.type)).size} Tipos</p>
              </div>
            </div>

            <div className="bg-bg-card border border-border-dim p-6 space-y-2">
              <p className="editorial-label text-xs opacity-50">Qtd Ativos</p>
              <div className="flex items-center gap-2">
                <ArrowUpRight size={20} className="text-primary" />
                <p className="text-3xl font-mono text-white">{investments.filter(i => i.status === 'Ativo').length}</p>
              </div>
            </div>
          </div>

          <div className="bg-bg-card border border-border-dim overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-bg-card">
                    <th className="p-4 editorial-label text-xs">Ativo</th>
                    <th className="p-4 editorial-label text-xs">Tipo</th>
                    <th className="p-4 editorial-label text-xs">Valor</th>
                    <th className="p-4 editorial-label text-xs">Rentabilidade</th>
                    <th className="p-4 editorial-label text-xs">Status</th>
                    <th className="p-4 editorial-label text-xs text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dim">
                  {investments.map((inv) => (
                    <tr key={inv.id} className="hover:bg-white/5 transition-colors group">
                      <td className="p-4 font-bold text-white uppercase text-xs tracking-widest">{inv.name}</td>
                      <td className="p-4 text-xs opacity-60">{inv.type}</td>
                      <td className="p-4 font-mono text-xs text-emerald-400">R$ {Number(inv.amount).toLocaleString('pt-BR')}</td>
                      <td className="p-4 text-xs text-primary">{inv.yield}</td>
                      <td className="p-4">
                        <span className={cn(
                          "px-2 py-1 text-[8px] font-bold uppercase",
                          inv.status === 'Ativo' ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                        )}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => { setEditingItem(inv); setShowForm(true); }}
                            className="p-2 text-text-dim hover:text-primary transition-colors"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button 
                            onClick={() => handleDelete(inv.id)}
                            className="p-2 text-text-dim hover:text-rose-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {investments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-12 text-center border border-dashed border-border-dim opacity-30 text-sm font-serif italic">
                        NENHUM INVESTIMENTO CADASTRADO
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <AnimatePresence>
        {showForm && (
          <InvestmentForm 
            editingItem={editingItem}
            onClose={() => { setShowForm(false); setEditingItem(null); }}
            onSave={loadInvestments}
          />
        )}
      </AnimatePresence>

      <div className="bg-bg-side border border-border-dim p-10 flex flex-col md:flex-row items-center justify-center gap-12 text-center">
        <div className="max-w-xl space-y-4">
          <h3 className="text-2xl font-serif italic leading-tight">"O tempo é o melhor amigo dos investimentos."</h3>
          <p className="text-text-dim text-xs uppercase tracking-widest opacity-40">Mantenha sua disciplina e acompanhe seu crescimento</p>
        </div>
      </div>
    </div>
  );
}

function InvestmentForm({ editingItem, onClose, onSave }: { editingItem: Investment | null, onClose: () => void, onSave: () => void }) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: editingItem?.name || '',
    type: editingItem?.type || 'Renda Fixa',
    amount: editingItem?.amount.toString() || '',
    yield: editingItem?.yield || '',
    status: (editingItem?.status || 'Ativo') as 'Ativo' | 'Resgatado'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...formData,
        amount: Number(formData.amount)
      };

      if (editingItem) {
        await fetch(`/api/data/Investments/${editingItem.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await api.saveData('Investments', { ...payload, id: `inv-${Date.now()}` });
      }
      onSave();
      onClose();
    } catch (err) {
      console.error('Failed to save investment', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-bg-side border border-border-dim shadow-2xl overflow-hidden" >
        <div className="p-6 border-b border-border-dim flex items-center justify-between bg-bg-card">
          <h3 className="text-xl font-serif italic">{editingItem ? 'Editar Ativo' : 'Novo Ativo'}</h3>
          <button onClick={onClose} className="text-text-dim hover:text-text-main"><Plus size={24} className="rotate-45" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="editorial-label">Nome do Ativo</label>
              <input required className="editorial-input w-full" value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="editorial-label">Valor Aplicado</label>
                <input required type="number" className="editorial-input w-full font-bold" value={formData.amount} onChange={e => setFormData(p => ({ ...p, amount: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="editorial-label">Tipo</label>
                <select className="editorial-input w-full" value={formData.type} onChange={e => setFormData(p => ({ ...p, type: e.target.value }))}>
                  <option>Renda Fixa</option>
                  <option>Ações</option>
                  <option>FIIs</option>
                  <option>Cripto</option>
                  <option>Reserva</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="editorial-label">Rentabilidade</label>
                <input required className="editorial-input w-full" placeholder="Ex: 10% a.a." value={formData.yield} onChange={e => setFormData(p => ({ ...p, yield: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="editorial-label">Status</label>
                <select className="editorial-input w-full" value={formData.status} onChange={e => setFormData(p => ({ ...p, status: e.target.value as any }))}>
                  <option value="Ativo">Ativo</option>
                  <option value="Resgatado">Resgatado</option>
                </select>
              </div>
            </div>
          </div>

          <button disabled={saving} type="submit" className="w-full bg-primary text-black py-4 font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editingItem ? <CheckCircle2 size={16} /> : <Plus size={16} />}
            {saving ? 'SALVANDO...' : editingItem ? 'ATUALIZAR ATIVO' : 'CADASTRAR ATIVO'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
