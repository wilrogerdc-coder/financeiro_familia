import React, { useState, useEffect } from 'react';
import { Palette, Users, Database, Shield, Bell, Loader2, CheckCircle2, Trash2, Plus, AlertCircle, Copy, Code, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Member } from '../types';
import { api } from '../lib/api';

const SCRIPT_CODE = `/**
 * INSTRUÇÕES PARA CONFIGURAÇÃO NO GOOGLE SHEETS:
 * 1. Abra sua Planilha Google.
 * 2. Vá no menu superior em Extensões > Apps Script.
 * 3. Substitua todo o conteúdo pelo código abaixo e salve (Ctrl+S ou ícone de disco).
 * 4. Clique no botão azul "Implantar" (topo direito) > "Nova implantação".
 * 5. Clique no ícone de engrenagem ao lado de "Selecionar tipo" e escolha "App da Web".
 * 6. Em "Executar como", selecione "Eu (seu-email@gmail.com)".
 * 7. Em "Quem pode acessar", selecione "Qualquer pessoa" (necessário para a API se comunicar).
 * 8. Clique em "Implantar", autorize o acesso se solicitado, e copie a URL do Web App (termina em /exec).
 * 9. Cole essa URL em Configurações > Banco de Dados no Finanças 360.
 */

function processRequest(data) {
  var res = { success: false };
  try {
    if (!data || !data.action) {
      throw new Error("Nenhuma ação informada.");
    }

    var action = data.action;
    var sheetName = data.sheetName;
    var payload = data.payload || {};
    
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    
    if (action === 'save') {
      var headers = [];
      if (sheet.getLastColumn() > 0) {
        headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      }
      
      if (headers.length === 0 || (headers.length === 1 && headers[0] === "")) {
        headers = Object.keys(payload);
        sheet.clear();
        if (headers.length > 0) {
          sheet.appendRow(headers);
          sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f3f3");
        }
      } else {
        var payloadKeys = Object.keys(payload);
        var missingKeys = payloadKeys.filter(function(k) { return headers.indexOf(k) === -1; });
        if (missingKeys.length > 0) {
          missingKeys.forEach(function(mk) { headers.push(mk); });
          sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
          sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f3f3");
        }
      }
      
      var row = headers.map(function(h) {
        var val = payload[h];
        return (val !== undefined && val !== null) ? val : "";
      });
      
      sheet.appendRow(row);
      res.success = true;
      res.message = "Registro salvo com sucesso.";
    }
    
    else if (action === 'read') {
      var lastRow = sheet.getLastRow();
      var lastCol = sheet.getLastColumn();
      
      if (lastRow < 2 || lastCol < 1) {
        res.data = [];
      } else {
        var rows = sheet.getRange(1, 1, lastRow, lastCol).getValues();
        var headers = rows[0];
        res.data = rows.slice(1).map(function(row) {
          var obj = {};
          headers.forEach(function(h, i) {
            if (h) {
              obj[h] = row[i] !== undefined ? row[i] : "";
            }
          });
          return obj;
        });
      }
      res.success = true;
    }

    else if (action === 'update') {
      var id = payload.id || data.id;
      if (!id) throw new Error("ID não informado para atualização.");

      var lastRow = sheet.getLastRow();
      var lastCol = sheet.getLastColumn();
      if (lastRow < 2 || lastCol < 1) throw new Error("Aba da planilha está vazia.");

      var rows = sheet.getRange(1, 1, lastRow, lastCol).getValues();
      var headers = rows[0];

      var payloadKeys = Object.keys(payload);
      var missingKeys = payloadKeys.filter(function(k) { return headers.indexOf(k) === -1; });
      if (missingKeys.length > 0) {
        missingKeys.forEach(function(mk) { headers.push(mk); });
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f3f3");
      }

      var idIndex = headers.indexOf('id');
      if (idIndex !== -1) {
        for (var i = 1; i < rows.length; i++) {
          if (rows[i][idIndex] == id) {
            var rowRange = sheet.getRange(i + 1, 1, 1, headers.length);
            var updatedRow = headers.map(function(h) {
              if (payload[h] !== undefined && payload[h] !== null) {
                return payload[h];
              }
              var origIdx = rows[0].indexOf(h);
              return (origIdx !== -1 && rows[i][origIdx] !== undefined) ? rows[i][origIdx] : "";
            });
            rowRange.setValues([updatedRow]);
            res.success = true;
            res.message = "Registro atualizado com sucesso.";
            break;
          }
        }
      }
      if (!res.success) res.error = "Item com ID " + id + " não encontrado.";
    }
    
    else if (action === 'delete') {
      var id = payload.id || data.id;
      if (!id) throw new Error("ID não informado para exclusão.");

      var lastRow = sheet.getLastRow();
      var lastCol = sheet.getLastColumn();
      if (lastRow >= 2 && lastCol >= 1) {
        var rows = sheet.getRange(1, 1, lastRow, lastCol).getValues();
        var headers = rows[0];
        var idIndex = headers.indexOf('id');
        if (idIndex !== -1) {
          for (var i = 1; i < rows.length; i++) {
            if (rows[i][idIndex] == id) {
              sheet.deleteRow(i + 1);
              res.success = true;
              res.message = "Registro excluído com sucesso.";
              break;
            }
          }
        }
      }
      if (!res.success) res.error = "Item com ID " + id + " não encontrado.";
    }

    else if (action === 'write_all') {
      var rows = data.rows || [];
      sheet.clear();
      if (rows.length > 0) {
        var headers = Object.keys(rows[0]);
        sheet.appendRow(headers);
        var dataToAppend = rows.map(function(r) {
          return headers.map(function(h) { return (r[h] !== undefined && r[h] !== null) ? r[h] : ""; });
        });
        if (dataToAppend.length > 0) {
          sheet.getRange(2, 1, dataToAppend.length, headers.length).setValues(dataToAppend);
        }
        sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f3f3");
      }
      res.success = true;
    }
    else {
      res.error = "Ação inválida: " + action;
    }
    
  } catch (err) {
    res.success = false;
    res.error = err.toString();
  }
  
  return ContentService.createTextOutput(JSON.stringify(res))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var data = {};
  try {
    if (e && e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      data.action = e.parameter.action;
      data.sheetName = e.parameter.sheetName;
      if (e.parameter.payload) {
        try { data.payload = JSON.parse(e.parameter.payload); } catch(err) { data.payload = e.parameter.payload; }
      }
      if (e.parameter.rows) {
        try { data.rows = JSON.parse(e.parameter.rows); } catch(err) { data.rows = e.parameter.rows; }
      }
    }
  } catch (err) {
    data = {};
  }
  
  if (data.action) {
    return processRequest(data);
  }
  
  return ContentService.createTextOutput(JSON.stringify({ success: false, error: "Nenhuma ação informada." }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var data = {};
  if (e && e.parameter && e.parameter.action) {
    data.action = e.parameter.action;
    data.sheetName = e.parameter.sheetName;
    if (e.parameter.payload) {
      try { data.payload = JSON.parse(e.parameter.payload); } catch(err) { data.payload = e.parameter.payload; }
    }
    if (e.parameter.rows) {
      try { data.rows = JSON.parse(e.parameter.rows); } catch(err) { data.rows = e.parameter.rows; }
    }
    return processRequest(data);
  }

  var res = {
    status: "online",
    message: "API do Finanças 360 Google Apps Script está funcionando corretamente!",
    timestamp: new Date().toISOString()
  };
  return ContentService.createTextOutput(JSON.stringify(res))
    .setMimeType(ContentService.MimeType.JSON);
}`;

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
  const [showScriptModal, setShowScriptModal] = useState(false);
  const [copied, setCopied] = useState(false);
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
                    <div className="flex gap-3">
                      <button 
                        onClick={testConnection}
                        disabled={connectionTest.loading || !appsScriptUrl}
                        className="flex-1 flex items-center justify-center gap-2 px-6 py-3 border border-border-dim bg-bg-side text-text-main font-bold hover:bg-bg-main transition-all disabled:opacity-50 text-xs uppercase tracking-wider font-mono"
                      >
                        {connectionTest.loading ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : <Database className="w-4 h-4 text-primary" />}
                        Testar Conexão
                      </button>
                      <button 
                        onClick={() => setShowScriptModal(true)}
                        className="flex items-center justify-center gap-2 px-4 py-3 border border-primary/30 bg-primary/10 text-primary font-bold hover:bg-primary/20 transition-all text-xs uppercase tracking-wider font-mono"
                      >
                        <Code className="w-4 h-4" />
                        Ver Script
                      </button>
                    </div>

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
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-primary uppercase tracking-wider">Integração do Google Apps Script</h4>
                  <p className="text-xs text-text-dim leading-relaxed font-mono">
                    O script do Apps Script lê, grava, atualiza e exclui registros da sua planilha Google. Clique em <strong className="text-primary">"Ver Script"</strong> para copiar a versão mais recente do código e colar no editor de Scripts da sua planilha (Extensões &gt; Apps Script).
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Modal com Código do Apps Script */}
      <AnimatePresence>
        {showScriptModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-bg-card border border-border-dim w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="flex justify-between items-center p-6 border-b border-border-dim bg-bg-side">
                <div className="flex items-center gap-3">
                  <Code className="text-primary" size={20} />
                  <h3 className="text-lg font-bold text-text-main">Script do Google Apps Script</h3>
                </div>
                <button 
                  onClick={() => setShowScriptModal(false)}
                  className="text-text-dim hover:text-text-main text-xl font-mono px-2"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 flex-1">
                <p className="text-xs font-mono text-text-dim">
                  Copie o código abaixo e cole no seu editor de Apps Script (<strong className="text-text-main">Extensões &gt; Apps Script</strong>) na sua Planilha Google, depois clique em <strong className="text-text-main">Implantar &gt; Nova Implantação &gt; App da Web</strong>.
                </p>

                <div className="relative">
                  <pre className="bg-[#0a0a0a] border border-border-dim p-4 rounded text-[11px] font-mono text-emerald-400 overflow-x-auto max-h-[40vh] select-all leading-relaxed">
                    {SCRIPT_CODE}
                  </pre>
                </div>
              </div>

              <div className="p-4 border-t border-border-dim bg-bg-side flex justify-between items-center">
                <span className="text-[10px] font-mono text-text-dim">Código do Google Apps Script (doPost / doGet)</span>
                <div className="flex gap-3">
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(SCRIPT_CODE);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="flex items-center gap-2 px-6 py-2 bg-primary text-black font-bold hover:scale-[1.02] active:scale-[0.98] transition-all text-xs uppercase tracking-wider font-mono"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copiado!' : 'Copiar Código'}
                  </button>
                  <button 
                    onClick={() => setShowScriptModal(false)}
                    className="px-6 py-2 border border-border-dim text-text-main hover:bg-bg-card transition-all text-xs uppercase tracking-wider font-mono"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
