import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ReceiptText, Wallet, Target, Settings, HelpCircle, TrendingUp, Coins } from 'lucide-react';
import { motion } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { cn } from '../lib/utils';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/incomes', icon: Coins, label: 'Entradas' },
  { path: '/transactions', icon: ReceiptText, label: 'Transações' },
  { path: '/planning', icon: Target, label: 'Planejamento' },
  { path: '/investments', icon: Wallet, label: 'Investimentos' },
  { path: '/reports', icon: TrendingUp, label: 'Relatórios' },
  { path: '/settings', icon: Settings, label: 'Configurações' },
  { path: '/help', icon: HelpCircle, label: 'Ajuda' },
];

export function Navigation() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-bg-side border-t border-border-dim p-2 md:relative md:bottom-auto md:w-64 md:h-screen md:border-t-0 md:border-r z-50">
      <div className="hidden md:flex flex-col h-full p-6 justify-between">
        <div className="space-y-12">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-sm"></div>
            <h1 className="text-2xl font-serif italic tracking-tighter">
              Finanças<span className="font-sans not-italic font-bold text-primary">360</span>
            </h1>
          </div>
          
          <div className="flex flex-col gap-6">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => cn(
                  "flex items-center gap-3 text-xs uppercase tracking-widest font-bold transition-all duration-200",
                  isActive 
                    ? "text-primary" 
                    : "text-text-main opacity-40 hover:opacity-100"
                )}
              >
                <item.icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-border-dim">
          <div className="flex items-center gap-3 opacity-60">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-blue-500"></div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider">Usuário Família</p>
              <p className="text-[8px] opacity-60">ADMINISTRADOR</p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex justify-around md:hidden">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => cn(
              "flex flex-col items-center gap-1 p-2 transition-colors",
              isActive ? "text-primary" : "text-text-main opacity-40"
            )}
          >
            <item.icon size={20} />
            <span className="text-[10px] font-bold uppercase tracking-widest">{item.label[0]}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
