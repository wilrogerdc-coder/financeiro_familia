import React, { useState, useEffect } from 'react';
import { Target, Plane, Car, Wallet, TrendingUp, Plus, Trash2, Edit3, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { api } from '../lib/api';

interface PlanningItem {
  id: string;
  type: string;
  description: string;
  goal_amount: number;
  current_amount: number;
  target_date: string;
}

export function Planning() {
  const [items, setItems] = useState<PlanningItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<PlanningItem | null>(null);

  useEffect(() => {
    loadItems();
  }, []);

  async function loadItems() {
    try {
      const data = await api.fetchData<PlanningItem>('Planning');
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load planning items', err);
    } finally {
      setLoading(false);
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja excluir esta meta?')) return;
    try {
      await fetch(`/api/data/Planning/${id}`, { method: 'DELETE' });
      loadItems();
    } catch (err) {
      console.error('Failed to delete item', err);
    }
  };

  const handleEdit = (item: PlanningItem) => {
    setEditingItem(item);
    setShowForm(true);
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <header className="flex items-center justify-between border-b border-border-dim pb-8">
        <div>
          <h2 className="text-4xl font-serif italic">Objetivos</h2>
          <p className="editorial-label mt-2">Planejamento e Sonhos</p>
        </div>
        <button 
          onClick={() => {
            setEditingItem(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 border border-border-dim px-8 py-3 text-[10px] font-bold uppercase tracking-widest hover:bg-[#111] transition-colors"
        >
          <Plus size={16} />
          Nova Meta
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {items.map((item, i) => (
          <motion.div 
            key={item.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.1 }}
            className="bg-bg-side border border-border-dim p-8 space-y-8 group relative"
          >
            <div className="flex items-center justify-between">
              <div className={cn(
                "w-12 h-12 rounded-sm flex items-center justify-center border",
                item.type === 'travel' ? "border-sky-900/50 text-sky-500 bg-sky-950/20" :
                item.type === 'car' ? "border-indigo-900/50 text-indigo-500 bg-indigo-950/20" :
                "border-emerald-900/50 text-emerald-500 bg-emerald-950/20"
              )}>
                {item.type === 'travel' && <Plane size={24} />}
                {item.type === 'car' && <Car size={24} />}
                {item.type === 'investment' && <Wallet size={24} />}
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => handleEdit(item)} className="p-2 text-text-dim hover:text-primary transition-colors">
                  <Edit3 size={16} />
                </button>
                <button onClick={() => handleDelete(item.id)} className="p-2 text-text-dim hover:text-rose-500 transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div>
              <h4 className="text-xl font-serif italic">{item.description}</h4>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-mono">R$ {Number(item.current_amount).toLocaleString('pt-BR')}</span>
                <span className="text-text-dim text-[10px] font-mono">/ R$ {Number(item.goal_amount).toLocaleString('pt-BR')}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="h-1 w-full bg-bg-card overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (Number(item.current_amount) / Number(item.goal_amount)) * 100)}%` }}
                  className="h-full bg-primary"
                />
              </div>
              <div className="flex justify-between editorial-label opacity-60">
                <span>{Math.round((Number(item.current_amount) / Number(item.goal_amount)) * 100)}%</span>
                <span className="font-mono">FALTAM R$ {(Number(item.goal_amount) - Number(item.current_amount)).toLocaleString('pt-BR')}</span>
              </div>
            </div>

            <div className="text-[10px] font-mono opacity-40 uppercase tracking-widest text-center border-t border-border-dim/30 pt-4">
              Data Alvo: {new Date(item.target_date).toLocaleDateString('pt-BR')}
            </div>
          </motion.div>
        ))}
        {items.length === 0 && (
          <div className="col-span-full py-20 text-center border border-dashed border-border-dim opacity-30">
            <p className="font-serif italic">Nenhuma meta cadastrada.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showForm && (
          <PlanningForm 
            editingItem={editingItem}
            onClose={() => {
              setShowForm(false);
              setEditingItem(null);
            }} 
            onSave={loadItems}
          />
        )}
      </AnimatePresence>

      <div className="bg-bg-side border border-border-dim p-10 flex flex-col md:flex-row items-center justify-between gap-12">
        <div className="space-y-6 max-w-xl">
          <div className="editorial-label text-primary">Inteligência Financeira</div>
          <h3 className="text-4xl font-serif italic leading-tight">Seu patrimônio familiar em constante evolução.</h3>
          <p className="text-text-dim text-sm leading-relaxed font-serif italic opacity-60 italic text-xl">
            "O planejamento não é sobre decisões futuras, mas sobre o futuro das decisões atuais."
          </p>
          <div className="flex gap-8">
            <div className="space-y-1">
              <p className="editorial-label">Itens Planejados</p>
              <p className="text-2xl font-mono text-emerald-500">{items.length}</p>
            </div>
            <div className="space-y-1">
              <p className="editorial-label">Total em Metas</p>
              <p className="text-2xl font-mono">R$ {items.reduce((acc, curr) => acc + Number(curr.goal_amount), 0).toLocaleString('pt-BR')}</p>
            </div>
          </div>
        </div>
        <div className="relative w-48 h-48 border border-border-dim flex items-center justify-center bg-bg-card">
          <Target size={64} className="text-primary/20" />
          <div className="absolute inset-4 border border-primary/10" />
        </div>
      </div>
    </div>
  );
}

function PlanningForm({ editingItem, onClose, onSave }: { editingItem: PlanningItem | null, onClose: () => void, onSave: () => void }) {
  const [formData, setFormData] = useState({
    description: editingItem?.description || '',
    goal_amount: editingItem?.goal_amount.toString() || '',
    current_amount: editingItem?.current_amount.toString() || '',
    type: editingItem?.type || 'investment',
    target_date: editingItem ? new Date(editingItem.target_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      goal_amount: Number(formData.goal_amount),
      current_amount: Number(formData.current_amount),
    };

    if (editingItem) {
      await fetch(`/api/data/Planning/${editingItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } else {
      await api.saveData('Planning', { ...payload, id: `p${Date.now()}` });
    }
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-lg bg-bg-side border border-border-dim shadow-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-border-dim flex items-center justify-between bg-bg-card">
          <h3 className="text-xl font-serif italic">{editingItem ? 'Editar Meta' : 'Nova Meta'}</h3>
          <button onClick={onClose} className="text-text-dim hover:text-text-main transition-colors">
            <Plus size={24} className="rotate-45" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="editorial-label">Descrição da Meta</label>
              <input required className="editorial-input w-full" value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="editorial-label">Valor Objetivo</label>
                <input required type="number" className="editorial-input w-full font-bold" value={formData.goal_amount} onChange={e => setFormData(p => ({ ...p, goal_amount: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="editorial-label">Valor Atual</label>
                <input required type="number" className="editorial-input w-full" value={formData.current_amount} onChange={e => setFormData(p => ({ ...p, current_amount: e.target.value }))} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="editorial-label">Tipo</label>
                <select className="editorial-input w-full" value={formData.type} onChange={e => setFormData(p => ({ ...p, type: e.target.value }))}>
                  <option value="investment">Investimento</option>
                  <option value="travel">Viagem</option>
                  <option value="car">Veículo</option>
                  <option value="house">Imóvel</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="editorial-label">Data Alvo</label>
                <input type="date" className="editorial-input w-full" value={formData.target_date} onChange={e => setFormData(p => ({ ...p, target_date: e.target.value }))} />
              </div>
            </div>
          </div>

          <button type="submit" className="w-full bg-primary text-black py-4 font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-emerald-400 transition-colors">
            {editingItem ? 'Atualizar Meta' : 'Criar Meta'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
