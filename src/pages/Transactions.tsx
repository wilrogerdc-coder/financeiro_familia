import React, { useState, useMemo } from 'react';
import { Member, Transaction, TransactionType, PaymentMethod } from '../types';
import { Plus, Search, Filter, Trash2, Edit3, Loader2, CheckCircle2, CreditCard, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, addMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { api } from '../lib/api';
import { cn } from '../lib/utils';

interface Props {
  members: Member[];
  transactions: Transaction[];
  refresh: () => void;
}

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: 'PIX',
  debit: 'Débito',
  credit: 'Crédito',
  cash: 'Dinheiro',
};

function calculateInstallmentAmounts(totalAmount: number, count: number): number[] {
  if (count <= 1) return [totalAmount];
  const base = Math.floor((totalAmount / count) * 100) / 100;
  const amounts = Array(count).fill(base);
  const sum = base * count;
  const diff = Math.round((totalAmount - sum) * 100) / 100;
  if (diff !== 0) {
    amounts[0] = Math.round((amounts[0] + diff) * 100) / 100;
  }
  return amounts;
}

export function Transactions({ members, transactions, refresh }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [launching, setLaunching] = useState(false);
  
  const filteredTransactions = transactions.filter(t => 
    t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (PAYMENT_METHOD_LABELS[t.payment_method] || '').toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const launchMonthlyIncomes = async () => {
    if (!confirm('Deseja lançar a renda mensal de todos os integrantes para o mês atual?')) return;
    setLaunching(true);
    try {
      const now = new Date();
      const monthYear = format(now, 'MMMM yyyy', { locale: ptBR });
      
      for (const member of members) {
        if (Number(member.initial_balance) > 0) {
          const payload = {
            id: `monthly-${member.id}-${now.getTime()}`,
            date: now.toISOString(),
            description: `Renda Mensal - ${member.name} (${monthYear})`,
            amount: Number(member.initial_balance),
            type: 'income' as TransactionType,
            category: 'Renda',
            member_id: member.id,
            payment_method: 'pix' as PaymentMethod,
            installments_total: 1,
            installment_current: 1,
            status: 'paid'
          };
          await api.saveData('Transactions', payload);
        }
      }
      refresh();
    } catch (err) {
      console.error('Failed to launch monthly incomes', err);
    } finally {
      setLaunching(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este lançamento?')) return;
    try {
      await fetch(`/api/data/Transactions/${id}`, { method: 'DELETE' });
      refresh();
    } catch (err) {
      console.error('Failed to delete transaction', err);
    }
  };

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setShowForm(true);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-dim pb-8">
        <div>
          <h2 className="text-4xl font-serif italic">Lançamentos</h2>
          <p className="editorial-label mt-2">Gestão de Fluxo de Caixa</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={launchMonthlyIncomes}
            disabled={launching}
            className="flex items-center justify-center gap-2 border border-primary text-primary px-8 py-3 font-bold hover:bg-primary/10 transition-all uppercase tracking-widest text-[10px] disabled:opacity-50"
          >
            {launching ? <Loader2 size={12} className="animate-spin" /> : null}
            {launching ? 'LANÇANDO...' : 'LANÇAR RENDAS DO MÊS'}
          </button>
          <button 
            onClick={() => {
              setEditingTransaction(null);
              setShowForm(true);
            }}
            className="flex items-center justify-center gap-2 bg-primary text-black px-8 py-3 font-bold hover:scale-105 transition-transform uppercase tracking-widest text-[10px]"
          >
            <Plus size={16} />
            Novo Lançamento
          </button>
        </div>
      </header>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={16} />
          <input 
            type="text" 
            placeholder="BUSCAR TRANSAÇÃO..." 
            className="w-full pl-12 pr-4 py-3 bg-bg-card border border-border-dim outline-none focus:border-primary transition-all font-mono text-xs uppercase tracking-widest"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="border border-border-dim bg-bg-side overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-bg-card border-b border-border-dim">
              <tr>
                <th className="px-6 py-4 editorial-label">Data</th>
                <th className="px-6 py-4 editorial-label">Descrição</th>
                <th className="px-6 py-4 editorial-label">Categoria</th>
                <th className="px-6 py-4 editorial-label">Responsável</th>
                <th className="px-6 py-4 editorial-label">Valor</th>
                <th className="px-6 py-4 editorial-label text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-dim/30">
              {filteredTransactions.map((t) => (
                <tr key={t.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4 whitespace-nowrap font-mono text-[10px] opacity-40">
                    {format(new Date(t.date), 'dd MMM yyyy', { locale: ptBR }).toUpperCase()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-text-main uppercase tracking-tight">{t.description}</span>
                      <span className="text-[10px] text-text-dim flex items-center gap-1 uppercase font-mono mt-0.5">
                        <span className="text-primary/90 font-bold">{PAYMENT_METHOD_LABELS[t.payment_method] || t.payment_method}</span>
                        {t.installments_total > 1 && (
                          <span className="bg-primary/10 text-primary px-1.5 py-0.2 text-[9px] rounded font-bold">
                            {t.installment_current}/{t.installments_total}x
                          </span>
                        )}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-[10px] font-bold text-primary border border-primary/20 px-2 py-0.5 uppercase tracking-widest">
                      {t.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-5 h-5 rounded-sm flex items-center justify-center text-[8px] text-black font-bold"
                        style={{ backgroundColor: members.find(m => m.id === t.member_id)?.color || '#ccc' }}
                      >
                        {members.find(m => m.id === t.member_id)?.name[0] || '?'}
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider">{members.find(m => m.id === t.member_id)?.name}</span>
                    </div>
                  </td>
                  <td className={cn(
                    "px-6 py-4 whitespace-nowrap font-serif italic text-lg",
                    t.type === 'income' ? "text-emerald-500" : "text-rose-400"
                  )}>
                    {t.type === 'income' ? '+' : '-'} R$ {Number(t.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(t)}
                        className="p-2 text-text-dim hover:text-primary transition-colors"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(t.id)}
                        className="p-2 text-text-dim hover:text-rose-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center opacity-30 text-xs font-mono uppercase tracking-[0.3em]">
                    Nenhum lançamento encontrado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showForm && (
          <TransactionForm 
            members={members} 
            transactions={transactions}
            editingTransaction={editingTransaction}
            onClose={() => {
              setShowForm(false);
              setEditingTransaction(null);
            }} 
            onSave={refresh}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function TransactionForm({ 
  members, 
  transactions,
  editingTransaction, 
  onClose, 
  onSave 
}: { 
  members: Member[], 
  transactions: Transaction[],
  editingTransaction: Transaction | null,
  onClose: () => void, 
  onSave: () => void 
}) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    description: editingTransaction?.description || '',
    amount: editingTransaction?.amount.toString() || '',
    type: (editingTransaction?.type || 'expense') as TransactionType,
    category: editingTransaction?.category || 'Mercado',
    member_id: editingTransaction?.member_id || members[0]?.id || '',
    split: false,
    date: editingTransaction ? new Date(editingTransaction.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    payment_method: (editingTransaction?.payment_method || 'pix') as PaymentMethod,
    installments_total: editingTransaction?.installments_total.toString() || '1',
    status: editingTransaction?.status || 'paid' as 'paid' | 'pending'
  });

  const memberBalance = useMemo(() => {
    if (!formData.member_id || formData.member_id === 'split') return 0;
    const memberIncome = transactions
      .filter(t => t.member_id === formData.member_id && t.type === 'income')
      .reduce((acc, curr) => acc + Number(curr.amount), 0);
    const memberExpense = transactions
      .filter(t => t.member_id === formData.member_id && t.type === 'expense')
      .reduce((acc, curr) => acc + Number(curr.amount), 0);
    return memberIncome - memberExpense;
  }, [formData.member_id, transactions]);

  const installmentsCount = useMemo(() => {
    if (formData.payment_method !== 'credit') return 1;
    const val = parseInt(formData.installments_total, 10);
    return isNaN(val) || val < 1 ? 1 : val;
  }, [formData.payment_method, formData.installments_total]);

  const installmentPreview = useMemo(() => {
    const total = Number(formData.amount) || 0;
    if (installmentsCount <= 1 || total <= 0) return null;

    const baseDate = new Date(formData.date + 'T12:00:00');
    const amounts = calculateInstallmentAmounts(total, installmentsCount);
    const firstDate = format(baseDate, 'MMM/yyyy', { locale: ptBR });
    const lastDate = format(addMonths(baseDate, installmentsCount - 1), 'MMM/yyyy', { locale: ptBR });

    return {
      monthlyValue: amounts[1] || amounts[0],
      firstMonth: firstDate,
      lastMonth: lastDate,
      count: installmentsCount
    };
  }, [formData.amount, formData.date, installmentsCount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const totalAmount = Number(formData.amount);
      const numInstallments = formData.payment_method === 'credit' ? installmentsCount : 1;
      const baseDate = new Date(formData.date + 'T12:00:00');

      if (editingTransaction) {
        const payload = {
          ...formData,
          amount: totalAmount,
          installments_total: numInstallments,
          installment_current: editingTransaction.installment_current || 1
        };
        delete (payload as any).split;

        await fetch(`/api/data/Transactions/${editingTransaction.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        // Handle new transactions (supports split among members & credit card installment provisioning)
        if (formData.member_id === 'split') {
          const memberPortion = totalAmount / members.length;
          
          for (const member of members) {
            const installmentAmounts = calculateInstallmentAmounts(memberPortion, numInstallments);
            
            for (let i = 0; i < numInstallments; i++) {
              const instDate = addMonths(baseDate, i).toISOString().split('T')[0];
              const desc = numInstallments > 1 
                ? `${formData.description} (${i + 1}/${numInstallments}) (Dividido)` 
                : `${formData.description} (Dividido)`;
              
              const payload = {
                ...formData,
                id: crypto.randomUUID(),
                description: desc,
                amount: installmentAmounts[i],
                member_id: member.id,
                date: instDate,
                installments_total: numInstallments,
                installment_current: i + 1,
              };
              delete (payload as any).split;
              await api.saveData('Transactions', payload as any);
            }
          }
        } else {
          const installmentAmounts = calculateInstallmentAmounts(totalAmount, numInstallments);
          
          for (let i = 0; i < numInstallments; i++) {
            const instDate = addMonths(baseDate, i).toISOString().split('T')[0];
            const desc = numInstallments > 1 
              ? `${formData.description} (${i + 1}/${numInstallments})` 
              : formData.description;

            const payload = {
              ...formData,
              id: crypto.randomUUID(),
              description: desc,
              amount: installmentAmounts[i],
              date: instDate,
              installments_total: numInstallments,
              installment_current: i + 1,
            };
            delete (payload as any).split;
            await api.saveData('Transactions', payload as any);
          }
        }
      }
      onSave();
      onClose();
    } catch (err) {
      console.error('Failed to save transaction', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-bg-side border border-border-dim shadow-2xl overflow-hidden max-h-[90vh] flex flex-col" >
        <div className="p-6 border-b border-border-dim flex items-center justify-between bg-bg-card shrink-0">
          <h3 className="text-xl font-serif italic">{editingTransaction ? 'Editar Lançamento' : 'Novo Lançamento'}</h3>
          <button onClick={onClose} className="text-text-dim hover:text-text-main"><Plus size={24} className="rotate-45" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto">
          <div className="grid grid-cols-2 border border-border-dim p-1">
            <button type="button" onClick={() => setFormData(prev => ({ ...prev, type: 'expense' }))} className={cn("py-2 text-[10px] font-bold uppercase tracking-widest transition-all", formData.type === 'expense' ? "bg-rose-500 text-black" : "text-text-dim")}>Despesa</button>
            <button type="button" onClick={() => setFormData(prev => ({ ...prev, type: 'income' }))} className={cn("py-2 text-[10px] font-bold uppercase tracking-widest transition-all", formData.type === 'income' ? "bg-emerald-500 text-black" : "text-text-dim")}>Receita</button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="editorial-label">Descrição</label>
              <input required className="editorial-input w-full" value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} placeholder="Ex: Compras do mês, Fatura do cartão..." />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="editorial-label">Valor Total (R$)</label>
                <input required type="number" step="0.01" className="editorial-input w-full font-bold" value={formData.amount} onChange={e => setFormData(p => ({ ...p, amount: e.target.value }))} placeholder="0,00" />
              </div>
              <div className="space-y-1">
                <label className="editorial-label">Data de Lançamento</label>
                <input type="date" className="editorial-input w-full" value={formData.date} onChange={e => setFormData(p => ({ ...p, date: e.target.value }))} />
              </div>
            </div>

            {/* Forma de Pagamento */}
            <div className="space-y-1">
              <label className="editorial-label">Forma de Pagamento</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'pix', label: 'PIX' },
                  { id: 'debit', label: 'Débito' },
                  { id: 'credit', label: 'Crédito' },
                  { id: 'cash', label: 'Dinheiro' }
                ].map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setFormData(p => ({
                      ...p,
                      payment_method: method.id as PaymentMethod,
                      installments_total: method.id === 'credit' ? p.installments_total : '1'
                    }))}
                    className={cn(
                      "py-2.5 px-1 text-[10px] font-bold uppercase tracking-wider border transition-all font-mono flex items-center justify-center gap-1",
                      formData.payment_method === method.id
                        ? "bg-primary/20 border-primary text-primary"
                        : "bg-bg-card border-border-dim text-text-dim hover:text-text-main"
                    )}
                  >
                    {method.id === 'credit' && <CreditCard size={12} />}
                    {method.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Configuração de Parcelamento se for Cartão de Crédito */}
            {formData.payment_method === 'credit' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-4 bg-bg-card border border-primary/30 space-y-3 rounded-sm">
                <div className="flex items-center justify-between">
                  <label className="editorial-label flex items-center gap-1.5 text-primary">
                    <CreditCard size={14} /> Parcelamento no Cartão
                  </label>
                  <span className="text-[9px] font-mono text-text-dim uppercase">Provisionamento Mensal</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, installments_total: '1' }))}
                    className={cn(
                      "py-2 text-[10px] font-bold uppercase tracking-wider border font-mono transition-all",
                      formData.installments_total === '1' ? "bg-primary text-black border-primary" : "border-border-dim text-text-dim"
                    )}
                  >
                    À vista (1x)
                  </button>
                  <select
                    className="editorial-input w-full font-mono text-xs font-bold"
                    value={formData.installments_total === '1' ? '2' : formData.installments_total}
                    onChange={e => setFormData(p => ({ ...p, installments_total: e.target.value }))}
                  >
                    {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, 24, 36].map(n => (
                      <option key={n} value={n}>{n}x de R$ {(Number(formData.amount || 0) / n).toFixed(2)}</option>
                    ))}
                  </select>
                </div>

                {installmentPreview && !editingTransaction && (
                  <div className="p-3 bg-primary/5 border border-primary/20 text-xs font-mono space-y-1">
                    <div className="flex justify-between text-text-main font-bold">
                      <span>{installmentPreview.count} parcelas de:</span>
                      <span className="text-primary">R$ {installmentPreview.monthlyValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / mês</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-text-dim">
                      <span>Período provisionado:</span>
                      <span className="uppercase">{installmentPreview.firstMonth} até {installmentPreview.lastMonth}</span>
                    </div>
                    <p className="text-[9px] text-text-dim pt-1 border-t border-border-dim/30">
                      O sistema criará automaticamente {installmentPreview.count} lançamentos mensais no fluxo de caixa.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <label className="editorial-label">Responsável</label>
                  {formData.member_id !== 'split' && (
                    <span className={cn("text-[8px] font-bold uppercase font-mono", memberBalance >= 0 ? "text-emerald-500" : "text-rose-500")}>SALDO: R$ {memberBalance.toLocaleString('pt-BR')}</span>
                  )}
                </div>
                <select className="editorial-input w-full" value={formData.member_id} onChange={e => setFormData(p => ({ ...p, member_id: e.target.value }))}>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  {formData.type === 'expense' && !editingTransaction && (
                    <option value="split" className="text-primary font-bold">Dividir entre todos</option>
                  )}
                </select>
              </div>
              <div className="space-y-1">
                <label className="editorial-label">Categoria</label>
                <select className="editorial-input w-full" value={formData.category} onChange={e => setFormData(p => ({ ...p, category: e.target.value }))}>
                  <option>Mercado</option>
                  <option>Moradia</option>
                  <option>Transporte</option>
                  <option>Lazer</option>
                  <option>Investimento</option>
                  <option>Renda</option>
                </select>
              </div>
            </div>
          </div>

          <button disabled={saving} type="submit" className="w-full bg-primary text-black py-4 font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editingTransaction ? <CheckCircle2 size={16} /> : <Plus size={16} />}
            {saving ? 'SALVANDO...' : editingTransaction ? 'ATUALIZAR' : 'CONFIRMAR LANÇAMENTO'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

