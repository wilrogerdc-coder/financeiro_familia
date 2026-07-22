import React, { useState, useMemo } from 'react';
import { Member, Transaction, TransactionType, PaymentMethod } from '../types';
import { Plus, Users, Wallet, ArrowDownRight, Trash2, Edit3, Loader2, CheckCircle2, TrendingUp, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { api } from '../lib/api';
import { cn } from '../lib/utils';

interface Props {
  members: Member[];
  transactions: Transaction[];
  refresh: () => Promise<void>;
}

export function Incomes({ members, transactions, refresh }: Props) {
  const [activeTab, setActiveTab] = useState<'members' | 'incomes'>('incomes');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  // Members state
  const [newMember, setNewMember] = useState({ name: '', initial_balance: '', color: '#10b981' });
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);

  // Income state
  const [editingIncome, setEditingIncome] = useState<Transaction | null>(null);
  const [showIncomeForm, setShowIncomeForm] = useState(false);
  const [incomeData, setIncomeData] = useState({
    description: '',
    amount: '',
    member_id: members[0]?.id || '',
    category: 'Salário', // 'Salário' | 'Renda Extra' | 'Outros Pagamentos'
    date: new Date().toISOString().split('T')[0],
  });

  // Filter incomes
  const incomeTransactions = useMemo(() => {
    return transactions.filter(t => t.type === 'income')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions]);

  // Aggregate incomes and expenses by member
  const memberIncomeSummary = useMemo(() => {
    return members.map(m => {
      const memberTransactions = transactions.filter(t => t.member_id === m.id);
      const memberIncomes = memberTransactions.filter(t => t.type === 'income');
      const memberExpenses = memberTransactions.filter(t => t.type === 'expense');

      const salary = memberIncomes.filter(t => t.category === 'Salário' || t.category === 'Renda').reduce((acc, c) => acc + Number(c.amount), 0);
      const extra = memberIncomes.filter(t => t.category === 'Renda Extra').reduce((acc, c) => acc + Number(c.amount), 0);
      const others = memberIncomes.filter(t => t.category === 'Outros Pagamentos').reduce((acc, c) => acc + Number(c.amount), 0);
      
      const totalIncome = salary + extra + others;
      const totalExpenses = memberExpenses.reduce((acc, c) => acc + Number(c.amount), 0);
      const netBalance = totalIncome - totalExpenses;

      return { ...m, salary, extra, others, totalIncome, totalExpenses, netBalance };
    });
  }, [members, transactions]);

  // Handle Add/Edit Member
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMember.name) return;
    setSaving(true);
    try {
      if (editingMemberId) {
        await fetch(`/api/data/Members/${editingMemberId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newMember.name,
            initial_balance: Number(newMember.initial_balance || 0),
            color: newMember.color,
          }),
        });
        setEditingMemberId(null);
      } else {
        const id = `m${Date.now()}`;
        await api.saveData('Members', {
          id,
          name: newMember.name,
          initial_balance: Number(newMember.initial_balance || 0),
          color: newMember.color,
        });
      }
      setNewMember({ name: '', initial_balance: '', color: '#10b981' });
      await refresh();
    } catch (err) {
      console.error('Failed to save member', err);
    } finally {
      setSaving(false);
    }
  };

  const startEditMember = (member: Member) => {
    setEditingMemberId(member.id);
    setNewMember({
      name: member.name,
      initial_balance: member.initial_balance.toString(),
      color: member.color,
    });
  };

  const handleDeleteMember = async (id: string) => {
    if (!confirm('Tem certeza que deseja remover este integrante?')) return;
    setSaving(true);
    try {
      await fetch(`/api/data/Members/${id}`, { method: 'DELETE' });
      await refresh();
    } catch (err) {
      console.error('Failed to delete member', err);
    } finally {
      setSaving(false);
    }
  };

  // Handle Add/Edit Income
  const handleSaveIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incomeData.description || !incomeData.amount || !incomeData.member_id) return;
    setSaving(true);
    try {
      const payload = {
        description: incomeData.description,
        amount: Number(incomeData.amount),
        type: 'income' as TransactionType,
        category: incomeData.category,
        member_id: incomeData.member_id,
        date: new Date(incomeData.date).toISOString(),
        payment_method: 'pix' as PaymentMethod,
        installments_total: 1,
        installment_current: 1,
        status: 'paid' as const,
      };

      if (editingIncome) {
        await fetch(`/api/data/Transactions/${editingIncome.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        setEditingIncome(null);
      } else {
        await api.saveData('Transactions', {
          ...payload,
          id: `income-${Date.now()}`,
        });
      }

      setShowIncomeForm(false);
      setIncomeData({
        description: '',
        amount: '',
        member_id: members[0]?.id || '',
        category: 'Salário',
        date: new Date().toISOString().split('T')[0],
      });
      await refresh();
    } catch (err) {
      console.error('Failed to save income', err);
    } finally {
      setSaving(false);
    }
  };

  const startEditIncome = (income: Transaction) => {
    setEditingIncome(income);
    setIncomeData({
      description: income.description,
      amount: income.amount.toString(),
      member_id: income.member_id,
      category: income.category,
      date: new Date(income.date).toISOString().split('T')[0],
    });
    setShowIncomeForm(true);
  };

  const handleDeleteIncome = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta entrada?')) return;
    setSaving(true);
    try {
      await fetch(`/api/data/Transactions/${id}`, { method: 'DELETE' });
      await refresh();
    } catch (err) {
      console.error('Failed to delete income', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-dim pb-8">
        <div>
          <h2 className="text-4xl font-serif italic">Entradas & Integrantes</h2>
          <p className="editorial-label mt-2">Gestão de Integrantes, Salários, Renda Extra e Outros Pagamentos</p>
        </div>
        <div className="flex gap-4">
          <button
            onClick={() => {
              setEditingIncome(null);
              setIncomeData({
                description: '',
                amount: '',
                member_id: members[0]?.id || '',
                category: 'Salário',
                date: new Date().toISOString().split('T')[0],
              });
              setShowIncomeForm(true);
            }}
            className="flex items-center justify-center gap-2 bg-primary text-black px-8 py-3 font-bold hover:scale-105 transition-transform uppercase tracking-widest text-[10px]"
          >
            <Plus size={16} />
            Novo Lançamento de Entrada
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="flex border-b border-border-dim/40 gap-8">
        <button
          onClick={() => setActiveTab('incomes')}
          className={cn(
            "pb-4 text-xs font-bold uppercase tracking-widest border-b-2 transition-colors",
            activeTab === 'incomes' ? "border-primary text-primary" : "border-transparent text-text-dim hover:text-text-main"
          )}
        >
          Lançamentos de Entradas
        </button>
        <button
          onClick={() => setActiveTab('members')}
          className={cn(
            "pb-4 text-xs font-bold uppercase tracking-widest border-b-2 transition-colors",
            activeTab === 'members' ? "border-primary text-primary" : "border-transparent text-text-dim hover:text-text-main"
          )}
        >
          Integrantes da Família
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-8">
          {activeTab === 'incomes' && (
            <div className="space-y-6">
              {/* Summary Cards of Income Sources */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {['Salário', 'Renda Extra', 'Outros Pagamentos'].map(cat => {
                  const total = incomeTransactions.filter(t => t.category === cat || (cat === 'Salário' && t.category === 'Renda')).reduce((acc, c) => acc + Number(c.amount), 0);
                  return (
                    <div key={cat} className="bg-bg-card border border-border-dim p-6 space-y-2">
                      <p className="editorial-label">{cat}</p>
                      <h3 className="text-2xl font-serif italic text-emerald-400">R$ {total.toLocaleString('pt-BR')}</h3>
                    </div>
                  );
                })}
              </div>

              {/* List of Registered Incomes */}
              <div className="border border-border-dim bg-bg-side overflow-hidden">
                <div className="p-4 bg-bg-card border-b border-border-dim flex justify-between items-center">
                  <h3 className="editorial-label">Histórico de Recebimentos</h3>
                  <span className="text-[10px] font-mono opacity-50 uppercase">{incomeTransactions.length} LANÇAMENTOS</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-bg-card border-b border-border-dim">
                      <tr>
                        <th className="px-6 py-3 editorial-label text-[9px]">Data</th>
                        <th className="px-6 py-3 editorial-label text-[9px]">Descrição</th>
                        <th className="px-6 py-3 editorial-label text-[9px]">Origem / Tipo</th>
                        <th className="px-6 py-3 editorial-label text-[9px]">Membro</th>
                        <th className="px-6 py-3 editorial-label text-[9px]">Valor</th>
                        <th className="px-6 py-3 editorial-label text-[9px] text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-dim/20">
                      {incomeTransactions.map((t) => (
                        <tr key={t.id} className="hover:bg-white/5 transition-colors group">
                          <td className="px-6 py-4 whitespace-nowrap font-mono text-[10px] opacity-40">
                            {format(new Date(t.date), 'dd MMM yyyy', { locale: ptBR }).toUpperCase()}
                          </td>
                          <td className="px-6 py-4 font-bold text-xs uppercase text-text-main">
                            {t.description}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={cn(
                              "text-[9px] font-bold px-2 py-0.5 border uppercase tracking-wider",
                              t.category === 'Renda Extra' ? "text-amber-400 border-amber-400/20 bg-amber-400/5" :
                              t.category === 'Outros Pagamentos' ? "text-blue-400 border-blue-400/20 bg-blue-400/5" :
                              "text-emerald-400 border-emerald-400/20 bg-emerald-400/5"
                            )}>
                              {t.category === 'Renda' ? 'Salário' : t.category}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-4 h-4 rounded-sm"
                                style={{ backgroundColor: members.find(m => m.id === t.member_id)?.color || '#ccc' }}
                              />
                              <span className="text-[10px] font-bold uppercase tracking-wider">
                                {members.find(m => m.id === t.member_id)?.name || 'Desconhecido'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap font-serif italic text-base text-emerald-400">
                            + R$ {Number(t.amount).toLocaleString('pt-BR')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => startEditIncome(t)}
                                className="p-1 text-text-dim hover:text-primary transition-colors"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                onClick={() => handleDeleteIncome(t.id)}
                                className="p-1 text-text-dim hover:text-rose-500 transition-colors"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {incomeTransactions.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center opacity-30 text-xs font-mono uppercase tracking-[0.3em]">
                            Nenhuma entrada cadastrada
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'members' && (
            <div className="space-y-6">
              {/* Member Income Summary List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {memberIncomeSummary.map(m => (
                  <div key={m.id} className="bg-bg-card border border-border-dim p-6 space-y-4 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: m.color }} />
                    <div className="flex justify-between items-start pl-2">
                      <div>
                        <h4 className="text-xl font-serif italic">{m.name}</h4>
                        <p className="text-[10px] font-mono text-text-dim uppercase tracking-wider">INTEGRANTE</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => startEditMember(m)} className="text-text-dim hover:text-primary p-1"><Edit3 size={14} /></button>
                        <button onClick={() => handleDeleteMember(m.id)} className="text-text-dim hover:text-rose-500 p-1"><Trash2 size={14} /></button>
                      </div>
                    </div>

                    <div className="border-t border-border-dim/40 pt-4 space-y-2 text-xs font-mono pl-2">
                      <div className="flex justify-between">
                        <span className="opacity-50">SALÁRIO / PRINCIPAL:</span>
                        <span className="text-emerald-400">R$ {m.salary.toLocaleString('pt-BR')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-50">RENDA EXTRA:</span>
                        <span className="text-amber-400">R$ {m.extra.toLocaleString('pt-BR')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-50">OUTROS PAGAMENTOS:</span>
                        <span className="text-blue-400">R$ {m.others.toLocaleString('pt-BR')}</span>
                      </div>
                      <div className="flex justify-between border-t border-border-dim/40 pt-2 font-bold font-sans">
                        <span className="uppercase text-[10px] tracking-wider text-text-dim">TOTAL ENTRADAS:</span>
                        <span className="text-sm text-text-main">R$ {m.totalIncome.toLocaleString('pt-BR')}</span>
                      </div>
                      <div className="flex justify-between font-bold font-sans">
                        <span className="uppercase text-[10px] tracking-wider text-text-dim">TOTAL SAÍDAS:</span>
                        <span className="text-sm text-rose-500">R$ {m.totalExpenses.toLocaleString('pt-BR')}</span>
                      </div>
                      <div className="flex justify-between border-t border-border-dim/40 pt-2 font-bold font-sans">
                        <span className="uppercase text-[10px] tracking-wider text-text-dim">SALDO RESTANTE:</span>
                        <span className={cn(
                          "text-base",
                          m.netBalance >= 0 ? "text-emerald-400" : "text-rose-500"
                        )}>R$ {m.netBalance.toLocaleString('pt-BR')}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Panel for Forms */}
        <div className="space-y-8">
          {activeTab === 'members' && (
            <div className="bg-bg-card border border-border-dim p-8 space-y-6">
              <h3 className="editorial-label">{editingMemberId ? 'Editar Integrante' : 'Novo Integrante'}</h3>
              <form onSubmit={handleAddMember} className="space-y-4">
                <div className="space-y-1">
                  <label className="editorial-label">Nome do Integrante</label>
                  <input
                    required
                    type="text"
                    value={newMember.name}
                    onChange={e => setNewMember({ ...newMember, name: e.target.value })}
                    placeholder="Ex: Maria"
                    className="editorial-input w-full"
                  />
                </div>

                <div className="space-y-1">
                  <label className="editorial-label">Renda Mensal Sugerida (R$)</label>
                  <input
                    type="number"
                    value={newMember.initial_balance}
                    onChange={e => setNewMember({ ...newMember, initial_balance: e.target.value })}
                    placeholder="0.00"
                    className="editorial-input w-full"
                  />
                </div>

                <div className="space-y-2">
                  <label className="editorial-label">Identificação Visual / Cor</label>
                  <div className="flex gap-2.5 flex-wrap">
                    {['#10b981', '#3b82f6', '#7c3aed', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6', '#8b5cf6'].map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewMember({ ...newMember, color: c })}
                        className={cn(
                          "w-6 h-6 rounded-sm border transition-transform",
                          newMember.color === c ? "scale-125 border-white" : "border-transparent opacity-60 hover:opacity-100"
                        )}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving || !newMember.name}
                  className="w-full bg-primary text-black py-3 font-bold uppercase tracking-[0.2em] text-[10px] hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : editingMemberId ? <CheckCircle2 size={14} /> : <Plus size={14} />}
                  {editingMemberId ? 'Atualizar Integrante' : 'Adicionar Integrante'}
                </button>
                {editingMemberId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMemberId(null);
                      setNewMember({ name: '', initial_balance: '', color: '#10b981' });
                    }}
                    className="w-full border border-border-dim text-text-dim py-2.5 text-[9px] font-bold uppercase tracking-widest hover:text-text-main hover:bg-white/5 transition-colors"
                  >
                    Cancelar Edição
                  </button>
                )}
              </form>
            </div>
          )}

          {activeTab === 'incomes' && (
            <div className="bg-bg-card border border-border-dim p-8 space-y-6">
              <h3 className="editorial-label">Visão Geral das Receitas</h3>
              <div className="text-xs text-text-dim leading-relaxed space-y-3 font-mono opacity-80">
                <p>Nesta área, você pode acompanhar todas as formas de captação de recursos da família.</p>
                <p>Categorias:</p>
                <ul className="list-disc pl-4 space-y-1">
                  <li><span className="text-emerald-400 font-bold">Salário:</span> Receitas recorrentes fixas.</li>
                  <li><span className="text-amber-400 font-bold">Renda Extra:</span> Freelances, bônus, investimentos temporários.</li>
                  <li><span className="text-blue-400 font-bold">Outros Pagamentos:</span> Vendas de itens, devoluções, doações.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Income Modal Form */}
      <AnimatePresence>
        {showIncomeForm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setShowIncomeForm(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-bg-side border border-border-dim shadow-2xl overflow-hidden"
            >
              <div className="p-6 bg-bg-card border-b border-border-dim flex items-center justify-between">
                <h3 className="text-xl font-serif italic">{editingIncome ? 'Editar Entrada' : 'Novo Lançamento de Entrada'}</h3>
                <button
                  onClick={() => setShowIncomeForm(false)}
                  className="text-text-dim hover:text-text-main"
                >
                  <Plus size={24} className="rotate-45" />
                </button>
              </div>

              <form onSubmit={handleSaveIncome} className="p-8 space-y-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="editorial-label">Descrição da Entrada</label>
                    <input
                      required
                      type="text"
                      className="editorial-input w-full"
                      value={incomeData.description}
                      onChange={e => setIncomeData({ ...incomeData, description: e.target.value })}
                      placeholder="Ex: Salário Mensal, Freelance Logotipo, Reembolso"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="editorial-label">Valor (R$)</label>
                      <input
                        required
                        type="number"
                        step="0.01"
                        className="editorial-input w-full font-bold"
                        value={incomeData.amount}
                        onChange={e => setIncomeData({ ...incomeData, amount: e.target.value })}
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="editorial-label">Data de Recebimento</label>
                      <input
                        type="date"
                        className="editorial-input w-full"
                        value={incomeData.date}
                        onChange={e => setIncomeData({ ...incomeData, date: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="editorial-label">Integrante Responsável</label>
                      <select
                        required
                        className="editorial-input w-full"
                        value={incomeData.member_id}
                        onChange={e => setIncomeData({ ...incomeData, member_id: e.target.value })}
                      >
                        <option value="">Selecione...</option>
                        {members.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="editorial-label">Tipo de Entrada</label>
                      <select
                        required
                        className="editorial-input w-full"
                        value={incomeData.category}
                        onChange={e => setIncomeData({ ...incomeData, category: e.target.value })}
                      >
                        <option value="Salário">💼 Salário / Renda Principal</option>
                        <option value="Renda Extra">📈 Renda Extra</option>
                        <option value="Outros Pagamentos">🪙 Outros Pagamentos</option>
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving || !incomeData.description || !incomeData.amount}
                  className="w-full bg-primary text-black py-4 font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editingIncome ? <CheckCircle2 size={16} /> : <Plus size={16} />}
                  {saving ? 'SALVANDO...' : editingIncome ? 'ATUALIZAR' : 'LANÇAR ENTRADA'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
