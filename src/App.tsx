import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Navigation } from './components/Navigation';
import { Dashboard } from './pages/Dashboard';
import { Transactions } from './pages/Transactions';
import { Planning } from './pages/Planning';
import { Settings } from './pages/Settings';
import { Help } from './pages/Help';
import { Reports } from './pages/Reports';
import { Investments } from './pages/Investments';
import { Incomes } from './pages/Incomes';
import { api } from './lib/api';
import { Member, Transaction } from './types';
import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

function App() {
  const [members, setMembers] = useState<Member[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncProgress, setSyncProgress] = useState<number | null>(null);
  const [theme, setTheme] = useState<'ebony' | 'pearl' | 'nordic' | 'verdant'>((localStorage.getItem('app-theme') as any) || 'ebony');

  const loadData = useCallback(async () => {
    setSyncProgress(15);
    try {
      setSyncProgress(35);
      const [m, t, s] = await Promise.all([
        api.fetchData<Member>('Members'),
        api.fetchData<Transaction>('Transactions'),
        fetch('/api/settings').then(r => r.json())
      ]);
      setSyncProgress(75);
      setMembers(Array.isArray(m) ? m : []);
      setTransactions(Array.isArray(t) ? t : []);
      
      if (s.theme && ['ebony', 'pearl', 'nordic', 'verdant'].includes(s.theme)) {
        setTheme(s.theme);
        localStorage.setItem('app-theme', s.theme);
      }
      
      setSyncProgress(100);
      setTimeout(() => setSyncProgress(null), 800);
    } catch (error) {
      console.error('Failed to load initial data', error);
      setSyncProgress(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateTheme = (newTheme: 'ebony' | 'pearl' | 'nordic' | 'verdant') => {
    setTheme(newTheme);
    localStorage.setItem('app-theme', newTheme);
  };

  if (loading) {
    return (
      <div className={`h-screen w-full bg-bg-main flex flex-col items-center justify-center gap-4 theme-${theme}`}>
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-text-dim text-xs font-mono uppercase tracking-[0.4em] animate-pulse">Sincronizando com Planilha...</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-bg-main text-text-main font-sans selection:bg-primary selection:text-black relative theme-${theme}`}>
      {syncProgress !== null && (
        <div className="fixed top-0 left-0 right-0 h-1.5 bg-bg-card z-[9999] overflow-hidden">
          <motion.div 
            initial={{ width: '0%' }}
            animate={{ width: `${syncProgress}%` }}
            className="h-full bg-primary"
            transition={{ duration: 0.3 }}
          />
        </div>
      )}

      <div className="flex flex-col md:flex-row h-screen">
        <Navigation />
        
        <main className="flex-1 overflow-auto pb-24 md:pb-0 p-8 md:p-12">
          <Routes>
            <Route path="/" element={<Dashboard members={members} transactions={transactions} />} />
            <Route path="/incomes" element={<Incomes members={members} transactions={transactions} refresh={loadData} />} />
            <Route path="/transactions" element={<Transactions members={members} transactions={transactions} refresh={loadData} />} />
            <Route path="/planning" element={<Planning />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/investments" element={<Investments />} />
            <Route path="/settings" element={<Settings onThemeChange={updateTheme} currentTheme={theme} />} />
            <Route path="/help" element={<Help />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
