import React, { useState, useEffect } from 'react';
import { Palette, Users, Database, Shield, Bell, Loader2, CheckCircle2, Trash2, Plus, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Member } from '../types';
import { api } from '../lib/api';

interface Props {
  onThemeChange?: (theme: 'ebony' | 'pearl' | 'nordic' | 'verdant') => void;
  currentTheme?: 'ebony' | 'pearl' | 'nordic' | 'verdant';
}

export function Settings({ onThemeChange, currentTheme }: Props) {
  const [activeTab, setActiveTab] = useState<'ui' | 'db' | 'notifications'>('ui');
  const [appsScriptUrl, setAppsScriptUrl] = useState('');
  const [systemName, setSystemName] = useState('Finanças 360');
  const [theme, setTheme] = useState<'ebony' | 'pearl' | 'nordic' | 'verdant'>(currentTheme || 'ebony');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [connectionTest, setConnectionTest] = useState<{ loading: boolean, status: 'idle' | 'success' | 'error', message: string }>({
    loading: false,
    status: 'idle',
    message: ''
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    setLoading(true);
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      setAppsScriptUrl(data.APPS_SCRIPT_URL || '');
      setSystemName(data.systemName || 'Finanças 360');
      if (data.theme) setTheme(data.theme);
    } catch (error) {
      console.error('Erro ao buscar configurações', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          APPS_SCRIPT_URL: appsScriptUrl,
          systemName,
          theme
        }),
      });
      if (res.ok) {
        setSuccess(true);
        if (onThemeChange) onThemeChange(theme);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (error) {
      console.error('Erro ao salvar configurações', error);
    } finally {
      setSaving(false);
    }
  }

  async function testConnection() {
    setConnectionTest({ loading: true, status: 'idle', message: '' });
    try {
      const res = await fetch('/api/test-connection');
      const data = await res.json();
      if (data.success) {
        setConnectionTest({ loading: false, status: 'success', message: data.message });
      } else {
        setConnectionTest({ loading: false, status: 'error', message: data.error || 'Erro desconhecido' });
      }
    } catch (error: any) {
      setConnectionTest({ loading: false, status: 'error', message: error.message || 'Falha na requisição' });
    }
  }

  const themes = [
    { id: 'ebony', name: 'Ebony', desc: 'Minimalismo Escuro', colors: ['#10b981', '#0A0A0A'] },
    { id: 'pearl', name: 'Pearl', desc: 'Sofisticação Clara', colors: ['#10b981', '#F8F9FA'] },
    { id: 'nordic', name: 'Nordic', desc: 'Tons de Azul e Slate', colors: ['#3b82f6', '#0F172A'] },
    { id: 'verdant', name: 'Verdant', desc: 'Floresta e Esmeralda', colors: ['#84cc16', '#064e3b'] },
  ];

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <header className="border-b border-border-dim pb-6">
        <h2 className="text-4xl font-serif italic text-text-main">{systemName}</h2>
        <p className="editorial-label mt-2">Personalização e Banco de Dados</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <nav className="md:col-span-1 space-y-2">
          <button 
            onClick={() => setActiveTab('ui')}
            className={`w-full flex items-center gap-3 px-4 py-3 font-bold transition-all text-xs uppercase tracking-wider border ${activeTab === 'ui' ? 'bg-bg-side border-primary text-primary' : 'border-transparent text-text-dim hover:text-text-main hover:bg-[#111]/50'}`}
          >
            <Palette size={16} />
            Personalização
          </button>
          <button 
            onClick={() => setActiveTab('db')}
            className={`w-full flex items-center gap-3 px-4 py-3 font-bold transition-all text-xs uppercase tracking-wider border ${activeTab === 'db' ? 'bg-bg-side border-primary text-primary' : 'border-transparent text-text-dim hover:text-text-main hover:bg-[#111]/50'}`}
          >
            <Database size={16} />
            Banco de Dados
          </button>
          <button 
            onClick={() => setActiveTab('notifications')}
            className={`w-full flex items-center gap-3 px-4 py-3 font-bold transition-all text-xs uppercase tracking-wider border ${activeTab === 'notifications' ? 'bg-bg-side border-primary text-primary' : 'border-transparent text-text-dim hover:text-text-main hover:bg-[#111]/50'}`}
          >
            <Bell size={16} />
            Notificações
          </button>
        </nav>

        <main className="md:col-span-2 space-y-6">
          <motion.div 
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-bg-card p-8 border border-border-dim space-y-8"
          >
            {activeTab === 'ui' && (
              <div className="space-y-8">
                <div className="space-y-6">
                  <h3 className="text-lg font-serif italic text-text-main border-b border-border-dim/40 pb-4">Aparência do Sistema</h3>
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="editorial-label">Nome do Sistema</label>
                      <input 
                        type="text" 
                        value={systemName}
                        onChange={(e) => setSystemName(e.target.value)}
                        className="editorial-input w-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-lg font-serif italic text-text-main border-b border-border-dim/40 pb-4">Temas do Sistema</h3>
                  <div className="grid grid-cols-1 gap-4">
                    {themes.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setTheme(t.id as any);
                          if (onThemeChange) onThemeChange(t.id as any);
                        }}
                        className={`group flex items-center gap-4 p-4 border transition-all text-left ${theme === t.id ? 'border-primary bg-primary/5' : 'border-border-dim hover:border-text-dim/30 hover:bg-white/5'}`}
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex gap-1">
                            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: t.colors[0] }} />
                            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: t.colors[1] }} />
                          </div>
                        </div>
                        <div className="flex-1">
                          <h4 className={`text-xs font-bold uppercase tracking-wider ${theme === t.id ? 'text-primary' : 'text-text-main'}`}>{t.name}</h4>
                          <p className="text-[10px] text-text-dim font-mono">{t.desc}</p>
                        </div>
                        {theme === t.id && <CheckCircle2 className="text-primary" size={18} />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'db' && (
              <div className="space-y-6">
                <h3 className="text-lg font-serif italic text-text-main border-b border-border-dim/40 pb-4">Conexão com Google Sheets</h3>
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex justify-between items-center mb-1">
                      <label className="editorial-label">URL do Google Apps Script</label>
                      <span className="text-[9px] bg-bg-side border border-border-dim px-2 py-0.5 text-text-dim uppercase tracking-wider">Recomendado</span>
                    </div>
                    <input 
                      type="text" 
                      placeholder="https://script.google.com/macros/s/.../exec"
                      value={appsScriptUrl}
                      onChange={(e) => setAppsScriptUrl(e.target.value)}
                      className="editorial-input w-full"
                    />
                  </div>

                  <div className="flex flex-col gap-4">
                    <button 
                      onClick={testConnection}
                      disabled={connectionTest.loading || !appsScriptUrl}
                      className="flex items-center justify-center gap-2 px-6 py-3 border border-border-dim bg-bg-side text-text-main font-bold hover:bg-bg-main transition-all disabled:opacity-50 text-xs uppercase tracking-wider font-mono"
                    >
                      {connectionTest.loading ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : <Database className="w-4 h-4 text-primary" />}
                      Testar Conexão
                    </button>

                    {connectionTest.status !== 'idle' && (
                      <div className={`p-4 flex items-start gap-3 border ${connectionTest.status === 'success' ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/5 text-rose-400 border-rose-500/20'}`}>
                        {connectionTest.status === 'success' ? <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" /> : <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />}
                        <p className="text-xs font-mono">{connectionTest.message}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="py-20 text-center space-y-4">
                <Bell className="w-12 h-12 text-border-dim mx-auto" />
                <p className="text-text-dim font-mono text-xs uppercase tracking-widest">Esta funcionalidade estará disponível em breve.</p>
              </div>
            )}

            <div className="flex justify-end gap-4 pt-4 border-t border-border-dim/40">
              <button 
                onClick={fetchSettings}
                className="px-6 py-2 text-text-dim hover:text-text-main text-xs uppercase tracking-wider font-bold transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-8 py-2 bg-primary text-black font-bold hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:hover:scale-100 text-xs uppercase tracking-wider"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : success ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : null}
                {saving ? 'Salvando...' : success ? 'Salvo!' : 'Salvar Alterações'}
              </button>
            </div>
          </motion.div>

          <AnimatePresence>
            {activeTab === 'db' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-primary/5 p-6 border border-primary/10 flex items-start gap-4"
              >
                <div className="p-2 bg-primary/10 text-primary rounded-sm">
                  <Shield size={20} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-primary uppercase tracking-wider">Dica de Configuração</h4>
                  <p className="text-xs text-text-dim leading-relaxed mt-1 font-mono">
                    Se você estiver vendo erros de "API não ativada", a URL do Apps Script é a solução definitiva. 
                    Basta implantar o arquivo GOOGLE_APPS_SCRIPT.js (disponível no seu projeto) no editor de Apps Script da sua planilha.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
