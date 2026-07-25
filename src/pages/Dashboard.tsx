import React, { useState, useMemo } from 'react';
import { Member, Transaction } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Cell, PieChart, Pie
} from 'recharts';
import { TrendingUp, TrendingDown, Users, ArrowUpRight, ArrowDownRight, Calendar } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '../lib/utils';

interface Props {
  members: Member[];
  transactions: Transaction[];
}

export function Dashboard({ members, transactions }: Props) {
  const currentMonth = new Date().getMonth();
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>(currentMonth);

  const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  // Filter transactions based on chosen month
  const filteredTransactions = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter(t => new Date(t.date).getMonth() === selectedMonth);
  }, [transactions, selectedMonth]);

  const totalIncome = useMemo(() => {
    return filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((acc, curr) => acc + Number(curr.amount), 0);
  }, [filteredTransactions]);
    
  const totalExpense = useMemo(() => {
    return filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((acc, curr) => acc + Number(curr.amount), 0);
  }, [filteredTransactions]);
    
  const balance = totalIncome - totalExpense;

  // Find max month with transactions or default to current month
  const maxMonth = useMemo(() => {
    let max = currentMonth;
    transactions.forEach(t => {
      const m = new Date(t.date).getMonth();
      if (m > max) max = m;
    });
    return Math.min(11, max);
  }, [transactions, currentMonth]);

  // Real dynamic monthly data for the bar chart
  const monthlyData = useMemo(() => {
    return monthNames.slice(0, maxMonth + 1).map((name, i) => {
      const monthIncome = transactions
        .filter(t => t.type === 'income' && new Date(t.date).getMonth() === i)
        .reduce((acc, curr) => acc + Number(curr.amount), 0);
      const monthExpense = transactions
        .filter(t => t.type === 'expense' && new Date(t.date).getMonth() === i)
        .reduce((acc, curr) => acc + Number(curr.amount), 0);
      return { name, income: monthIncome, expense: monthExpense };
    });
  }, [transactions, maxMonth]);

  const categories = useMemo(() => {
    return [...new Set(filteredTransactions.map(t => t.category))];
  }, [filteredTransactions]);

  const categoryColors = ['#10b981', '#ef4444', '#3b82f6', '#f59e0b', '#7c3aed', '#ec4899'];
  
  const categoryData = useMemo(() => {
    return categories.map((cat, i) => ({
      name: cat,
      value: filteredTransactions.filter(t => t.category === cat && t.type === 'expense').reduce((acc, curr) => acc + Number(curr.amount), 0),
      color: categoryColors[i % categoryColors.length]
    })).filter(c => c.value > 0);
  }, [categories, filteredTransactions]);

  // Calculate member balances based on the current filter selection
  const memberBalances = useMemo(() => {
    return members.map(m => {
      const memberIncome = filteredTransactions
        .filter(t => t.member_id === m.id && t.type === 'income')
        .reduce((acc, curr) => acc + Number(curr.amount), 0);
      const memberExpense = filteredTransactions
        .filter(t => t.member_id === m.id && t.type === 'expense')
        .reduce((acc, curr) => acc + Number(curr.amount), 0);
      return { 
        ...m, 
        current_balance: memberIncome - memberExpense 
      };
    });
  }, [members, filteredTransactions]);

  return (
    <div className="max-w-7xl mx-auto space-y-12">
      <header className="border-b border-border-dim flex flex-col md:flex-row md:items-center justify-between pb-8 gap-4">
        <div className="flex gap-4 items-baseline">
          <h2 className="text-4xl font-serif italic">Resumo</h2>
          <div className="flex flex-col">
            <span className="text-[10px] font-mono opacity-40 uppercase tracking-widest">Exercício {new Date().getFullYear()}</span>
          </div>
        </div>
        
        {/* Month Selector Tabs */}
        <div className="flex flex-wrap bg-bg-card p-1 border border-border-dim/40 rounded-sm text-[9px] font-bold uppercase tracking-widest">
          <button 
            onClick={() => setSelectedMonth('all')}
            className={cn(
              "px-3 py-1.5 transition-all",
              selectedMonth === 'all' ? "bg-primary text-black" : "opacity-40 hover:opacity-100 text-text-main"
            )}
          >
            Todos
          </button>
          {monthNames.slice(0, maxMonth + 1).map((m, i) => (
            <button 
              key={m} 
              onClick={() => setSelectedMonth(i)}
              className={cn(
                "px-3 py-1.5 transition-all border-l border-border-dim/20",
                selectedMonth === i ? "bg-primary text-black" : "opacity-40 hover:opacity-100 text-text-main"
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="border border-border-dim p-6 bg-bg-card space-y-2 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
          <p className="editorial-label">Total de Entradas</p>
          <h3 className="text-3xl font-serif italic text-emerald-400">R$ {totalIncome.toLocaleString('pt-BR')}</h3>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="border border-border-dim p-6 bg-bg-card space-y-2 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-16 h-16 bg-rose-500/5 rounded-full blur-2xl pointer-events-none" />
          <p className="editorial-label">Total de Despesas</p>
          <h3 className="text-3xl font-serif italic text-rose-400">R$ {totalExpense.toLocaleString('pt-BR')}</h3>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-primary/10 border border-primary/30 p-6 space-y-2 relative overflow-hidden"
        >
          <p className="editorial-label text-primary">Saldo Consolidado</p>
          <h3 className="text-3xl font-serif italic text-text-main">R$ {balance.toLocaleString('pt-BR')}</h3>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Charts Section */}
        <div className="lg:col-span-2 space-y-8">
          <div className="border border-border-dim p-6 bg-bg-side space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="editorial-label">Evolução Mensal</h3>
              <span className="text-[10px] opacity-40 font-mono">VALORES ACUMULADOS POR MÊS</span>
            </div>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-dim)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-dim)', fontSize: 10, fontBold: true }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-dim)', fontSize: 10, fontBold: true }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--bg-card)', borderRadius: '4px', border: '1px solid var(--border-dim)', color: 'var(--text-main)' }}
                  />
                  <Bar dataKey="income" fill="#10b981" radius={[2, 2, 0, 0]} barSize={25} name="Entradas" />
                  <Bar dataKey="expense" fill="#ef4444" radius={[2, 2, 0, 0]} barSize={25} name="Saídas" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section className="bg-bg-card border border-border-dim p-6">
              <h3 className="editorial-label mb-6">Saldos por Integrante</h3>
              <div className="space-y-3">
                {memberBalances.map(member => (
                  <div key={member.id} className="flex justify-between items-center p-4 bg-bg-side border-l-2 border-border-dim transition-all hover:bg-white/5" style={{ borderLeftColor: member.color }}>
                    <span className="text-sm font-bold uppercase tracking-wider">{member.name}</span>
                    <span className={cn(
                      "font-mono text-sm",
                      member.current_balance >= 0 ? "text-emerald-400" : "text-rose-400"
                    )}>
                      R$ {member.current_balance.toLocaleString('pt-BR')}
                    </span>
                  </div>
                ))}
                {members.length === 0 && (
                  <div className="p-8 text-center border border-dashed border-border-dim opacity-30 text-xs">
                    NENHUM INTEGRANTE CADASTRADO
                  </div>
                )}
              </div>
            </section>
            
            <section className="bg-bg-card border border-border-dim p-6">
              <h3 className="editorial-label mb-6">Categorias Principais (Despesas)</h3>
              <div className="h-[200px]">
                {categoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryData} innerRadius={40} outerRadius={70} paddingAngle={4} dataKey="value">
                        {categoryData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'var(--bg-card)', borderRadius: '4px', border: '1px solid var(--border-dim)', color: 'var(--text-main)' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center border border-dashed border-border-dim opacity-30 text-xs font-mono uppercase tracking-wider">
                    SEM DADOS DE DESPESAS
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Sidebar / Recent Actions */}
        <div className="space-y-8">
          <section className="border border-border-dim bg-bg-side flex flex-col h-full min-h-[400px]">
            <div className="p-4 border-b border-border-dim flex justify-between items-center bg-bg-card">
              <h3 className="editorial-label">Lançamentos Recentes</h3>
            </div>
            <div className="flex-1 p-6 space-y-6">
              {filteredTransactions.slice(0, 5).map(t => (
                <div key={t.id} className="text-[11px] group">
                  <div className="flex justify-between opacity-50 mb-1 font-mono uppercase tracking-tighter">
                    <span>{format(new Date(t.date), 'dd MMM')} - {t.category}</span>
                    <span className={t.type === 'income' ? 'text-emerald-500' : 'text-rose-400'}>
                      {t.type === 'income' ? '+' : '-'} R$ {Number(t.amount).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <div className="flex justify-between uppercase font-bold text-text-main group-hover:text-primary transition-colors">
                    <span>{t.description}</span>
                    <span className="opacity-40 font-mono font-normal">{(members.find(m => m.id === t.member_id)?.name || '').toUpperCase()}</span>
                  </div>
                </div>
              ))}
              {filteredTransactions.length === 0 && (
                <div className="h-full flex items-center justify-center opacity-30 text-xs font-mono uppercase tracking-wider py-12">
                  SEM LANÇAMENTOS NO PERÍODO
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
