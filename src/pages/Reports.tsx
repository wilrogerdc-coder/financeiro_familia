import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line } from 'recharts';

export function Reports() {
  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <header className="border-b border-border-dim pb-8">
        <h2 className="text-4xl font-serif italic text-white">Relatórios Analíticos</h2>
        <p className="editorial-label mt-2">Visão Profunda das Finanças da Família</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="bg-bg-card border border-border-dim p-8 space-y-6">
          <h3 className="editorial-label">Fluxo de Caixa Mensal</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-dim)" />
                <XAxis dataKey="name" stroke="var(--text-dim)" fontSize={10} />
                <YAxis stroke="var(--text-dim)" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-dim)', color: 'var(--text-main)' }} />
                <Legend />
                <Bar dataKey="income" fill="#10b981" name="Receitas" />
                <Bar dataKey="expense" fill="#ef4444" name="Despesas" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-bg-card border border-border-dim p-8 space-y-6">
          <h3 className="editorial-label">Evolução de Saldo</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={[]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-dim)" />
                <XAxis dataKey="name" stroke="var(--text-dim)" fontSize={10} />
                <YAxis stroke="var(--text-dim)" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-dim)', color: 'var(--text-main)' }} />
                <Line type="monotone" dataKey="balance" stroke="#2563eb" strokeWidth={2} name="Saldo Acumulado" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="py-20 text-center border border-dashed border-border-dim opacity-30">
        <p className="text-xl font-serif italic">Relatórios completos baseados nos dados da planilha em breve.</p>
      </div>
    </div>
  );
}
