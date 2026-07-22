import React from 'react';
import { BookOpen, Cpu, Network, Database, Info, Code2 } from 'lucide-react';
import { motion } from 'motion/react';

export function Help() {
  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-12">
      <header className="text-center space-y-4 border-b border-border-dim pb-8">
        <div className="w-16 h-16 bg-primary/10 text-primary rounded-sm flex items-center justify-center mx-auto">
          <BookOpen size={32} />
        </div>
        <h2 className="text-4xl font-serif italic text-text-main">Central de Ajuda</h2>
        <p className="text-text-dim max-w-xl mx-auto text-xs uppercase tracking-wider font-mono">
          Tudo o que você precisa saber sobre o funcionamento técnico e prático do sistema.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8">
        {/* Architecture Section */}
        <section className="bg-bg-card p-8 border border-border-dim space-y-6">
          <div className="flex items-center gap-3 text-primary border-b border-border-dim/40 pb-4">
            <Cpu size={24} />
            <h3 className="text-2xl font-serif italic text-text-main">Arquitetura Geral</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-4 bg-[#161616] border border-border-dim/30 space-y-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-text-main">Frontend (React)</h4>
              <p className="text-xs text-text-dim leading-relaxed font-mono">
                Interface moderna construída com React e Vite. Utiliza Tailwind CSS para estilização e Framer Motion para animações sofisticadas.
              </p>
            </div>
            <div className="p-4 bg-[#161616] border border-border-dim/30 space-y-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-text-main">Backend API (Express)</h4>
              <p className="text-xs text-text-dim leading-relaxed font-mono">
                Servidor Node.js que atua como proxy seguro entre o frontend e os serviços do Google, garantindo a proteção das credenciais.
              </p>
            </div>
            <div className="p-4 bg-[#161616] border border-border-dim/30 space-y-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-text-main">Storage (Google Sheets)</h4>
              <p className="text-xs text-text-dim leading-relaxed font-mono">
                Utiliza o Google Sheets como banco de dados dinâmico. Os dados são salvos em abas separadas e mapeados automaticamente por cabeçalhos.
              </p>
            </div>
          </div>
        </section>

        {/* Data Flow */}
        <section className="bg-bg-card p-8 border border-border-dim space-y-6">
          <div className="flex items-center gap-3 text-primary border-b border-border-dim/40 pb-4">
            <Network size={24} />
            <h3 className="text-2xl font-serif italic text-text-main">Fluxo de Dados</h3>
          </div>
          <div className="relative space-y-8 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[1px] before:bg-border-dim">
            {[
              { title: 'Ação do Usuário', desc: 'Usuário lança uma receita ou despesa no formulário do frontend.' },
              { title: 'Requisição API', desc: 'O frontend envia um JSON para a rota /api/data/:sheet do Express.' },
              { title: 'Autenticação Google', desc: 'O servidor backend utiliza o GoogleAuth para obter tokens de acesso.' },
              { title: 'Escrita no Google Sheets', desc: 'A Google Sheets API anexa ou atualiza os dados na aba correspondente.' },
              { title: 'Sincronização em Tempo Real', desc: 'O dashboard recarrega os dados e atualiza os gráficos instantaneamente com progresso.' },
            ].map((step, i) => (
              <div key={i} className="relative pl-8 space-y-1">
                <div className="absolute left-0 top-1 w-6 h-6 bg-bg-main border border-primary z-10 rounded-sm" />
                <h4 className="font-bold text-xs uppercase tracking-wider text-text-main">{step.title}</h4>
                <p className="text-xs text-text-dim font-mono">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Modules & Models */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <section className="bg-bg-card p-8 border border-border-dim space-y-6">
            <div className="flex items-center gap-3 text-primary border-b border-border-dim/40 pb-4">
              <Code2 size={24} />
              <h3 className="text-2xl font-serif italic text-text-main">Estrutura de Módulos</h3>
            </div>
            <ul className="space-y-3 text-xs text-text-dim font-mono">
              <li className="flex justify-between border-b border-border-dim/20 pb-2">
                <span className="text-text-main">server.ts</span>
                <span>Entry point, API e Middleware</span>
              </li>
              <li className="flex justify-between border-b border-border-dim/20 pb-2">
                <span className="text-text-main">src/lib/api.ts</span>
                <span>Cliente HTTP para o backend</span>
              </li>
              <li className="flex justify-between border-b border-border-dim/20 pb-2">
                <span className="text-text-main">src/pages/*</span>
                <span>Visões da aplicação</span>
              </li>
              <li className="flex justify-between">
                <span className="text-text-main">src/types.ts</span>
                <span>Interfaces de dados</span>
              </li>
            </ul>
          </section>

          <section className="bg-bg-card p-8 border border-border-dim space-y-6">
            <div className="flex items-center gap-3 text-primary border-b border-border-dim/40 pb-4">
              <Database size={24} />
              <h3 className="text-2xl font-serif italic text-text-main">Modelo de Dados</h3>
            </div>
            <div className="space-y-4 font-mono">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-text-main uppercase tracking-wider">Transactions</h4>
                <p className="text-[10px] text-text-dim">id, date, description, amount, type, category, member_id, payment_method...</p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-text-main uppercase tracking-wider">Members</h4>
                <p className="text-[10px] text-text-dim">id, name, initial_balance, color</p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-text-main uppercase tracking-wider">Planning</h4>
                <p className="text-[10px] text-text-dim">id, type, goal_amount, current_amount, target_date</p>
              </div>
            </div>
          </section>
        </div>
      </div>

      <footer className="text-center space-y-4 pt-12 border-t border-border-dim">
        <div className="flex items-center justify-center gap-2 text-text-dim">
          <Info size={16} className="text-primary" />
          <span className="text-xs uppercase tracking-wider font-mono">Desenvolvido com rigor estético e técnico</span>
        </div>
        <p className="text-[10px] text-text-dim font-mono uppercase tracking-[0.2em]">Versão 2.0.0 • 2026</p>
      </footer>
    </div>
  );
}
