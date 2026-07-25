import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

const CONFIG_PATH = path.join(process.cwd(), "config.json");
const LOCAL_DB_PATH = path.join(process.cwd(), "local_db.json");

function getSettings() {
  const defaultSettings = {
    APPS_SCRIPT_URL: process.env.APPS_SCRIPT_URL || "",
    systemName: "Finanças 360",
    theme: "ebony"
  };

  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const fileSettings = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
      return { ...defaultSettings, ...fileSettings };
    }
  } catch (e) {
    console.error("Error reading config.json", e);
  }
  return defaultSettings;
}

let settings = getSettings();

const app = express();
app.use(express.json());
const PORT = 3000;

// Local store helpers for high durability fallback
function getLocalStore(): Record<string, any[]> {
  let store: Record<string, any[]> = {
    Members: [],
    Transactions: [],
    Planning: [],
    Investments: [],
    Settings: []
  };

  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      store = { ...store, ...JSON.parse(fs.readFileSync(LOCAL_DB_PATH, "utf8")) };
    }
  } catch (e) {
    console.error("Error reading local_db.json", e);
  }

  if (!store.Members || store.Members.length === 0) {
    store.Members = [
      { id: "m1", name: "WILLIAM", initial_balance: 6000, color: "#3b82f6" },
      { id: "m2", name: "ARIANE", initial_balance: 4000, color: "#ec4899" }
    ];
    saveLocalStore(store);
  }

  return store;
}

function saveLocalStore(store: Record<string, any[]>) {
  try {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(store, null, 2));
  } catch (e) {
    console.error("Error saving local_db.json", e);
  }
}

function getLocalSheetData(sheetName: string): any[] {
  const store = getLocalStore();
  return store[sheetName] || [];
}

function updateLocalSheetData(sheetName: string, action: 'save' | 'update' | 'delete', payload: any) {
  const store = getLocalStore();
  if (!store[sheetName]) store[sheetName] = [];

  if (action === 'save') {
    const existingIdx = store[sheetName].findIndex(item => item.id && item.id === payload.id);
    if (existingIdx !== -1) {
      store[sheetName][existingIdx] = { ...store[sheetName][existingIdx], ...payload };
    } else {
      store[sheetName].push(payload);
    }
  } else if (action === 'update') {
    const idx = store[sheetName].findIndex(item => item.id == payload.id);
    if (idx !== -1) {
      store[sheetName][idx] = { ...store[sheetName][idx], ...payload };
    } else {
      store[sheetName].push(payload);
    }
  } else if (action === 'delete') {
    store[sheetName] = store[sheetName].filter(item => item.id != payload.id);
  }

  saveLocalStore(store);
}

// Helper to get Google Sheets client
async function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/spreadsheets", "https://www.googleapis.com/auth/drive.file"],
  });
  return google.sheets({ version: "v4", auth });
}

let SPREADSHEET_ID = process.env.SPREADSHEET_ID || "";

async function ensureSpreadsheet() {
  if (SPREADSHEET_ID) return SPREADSHEET_ID;

  const auth = new google.auth.GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/drive.file", "https://www.googleapis.com/auth/spreadsheets"],
  });
  const drive = google.drive({ version: "v3", auth });
  
  try {
    const response = await drive.files.list({
      q: "name = 'Finanças Família DB' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false",
      fields: "files(id, name)",
    });

    const data = response.data as any;
    if (data.files && data.files.length > 0) {
      SPREADSHEET_ID = data.files[0].id!;
      return SPREADSHEET_ID;
    }

    const sheets = await getSheetsClient();
    const resource = {
      properties: {
        title: "Finanças Família DB",
      },
    };
    const spreadsheet = await sheets.spreadsheets.create({
      requestBody: resource,
      fields: "spreadsheetId",
    });

    SPREADSHEET_ID = spreadsheet.data.spreadsheetId!;
    
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        requests: [
          { addSheet: { properties: { title: "Members" } } },
          { addSheet: { properties: { title: "Transactions" } } },
          { addSheet: { properties: { title: "Planning" } } },
          { addSheet: { properties: { title: "Settings" } } },
          { deleteSheet: { sheetId: 0 } },
        ],
      },
    });

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: "Members!A1:D1", values: [["id", "name", "initial_balance", "color"]] },
          { range: "Transactions!A1:K1", values: [["id", "date", "description", "amount", "type", "category", "member_id", "payment_method", "installments_total", "installment_current", "status"]] },
          { range: "Planning!A1:F1", values: [["id", "type", "description", "goal_amount", "current_amount", "target_date"]] },
          { range: "Investments!A1:F1", values: [["id", "name", "type", "amount", "yield", "status"]] },
          { range: "Settings!A1:B1", values: [["key", "value"]] },
        ],
      },
    });

    return SPREADSHEET_ID;
  } catch (error: any) {
    if (error.message.includes('Google Drive API has not been used')) {
      const projectId = error.message.match(/project (\d+)/)?.[1] || 'current';
      throw new Error(`A API do Google Drive não está ativada no seu projeto Cloud. 
      Por favor, ative-a clicando aqui: https://console.developers.google.com/apis/api/drive.googleapis.com/overview?project=${projectId}`);
    }
    console.error("Error ensuring spreadsheet:", error);
    throw error;
  }
}

// Helper to call Apps Script Proxy
async function callAppsScript(action: string, sheetName: string, payload: any = {}) {
  const url = settings.APPS_SCRIPT_URL;
  if (!url) throw new Error("APPS_SCRIPT_URL não configurada");

  // Pass URL params so data survives 302 redirects in Node fetch
  const params = new URLSearchParams();
  params.append('action', action);
  params.append('sheetName', sheetName);
  if (payload && Object.keys(payload).length > 0) {
    params.append('payload', JSON.stringify(payload));
  }

  const targetUrl = `${url}${url.includes('?') ? '&' : '?'}${params.toString()}`;

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });
  } catch (err: any) {
    response = await fetch(url, {
      method: 'POST',
      body: JSON.stringify({ action, sheetName, payload }),
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (!response.ok) throw new Error(`Status ${response.status} ao conectar com Apps Script`);

  const text = await response.text();
  let result: any;
  try {
    result = JSON.parse(text);
  } catch (e) {
    throw new Error(`Resposta do Apps Script não é JSON válido: ${text.substring(0, 100)}`);
  }

  if (!result.success) throw new Error(result.error || "Erro no Apps Script");
  return result.data;
}

// API Routes
app.get("/api/settings", (req, res) => {
  res.json(settings);
});

app.post("/api/settings", (req, res) => {
  const newSettings = req.body;
  settings = { ...settings, ...newSettings };
  try {
    let savedToFile = false;
    if (!process.env.VERCEL) {
      fs.writeFileSync(CONFIG_PATH, JSON.stringify(settings, null, 2));
      savedToFile = true;
    }
    res.json({ 
      success: true, 
      settings,
      persistence: savedToFile ? "file" : "memory",
      message: savedToFile ? "Configurações salvas no arquivo." : "Configurações salvas apenas em memória."
    });
  } catch (e) {
    console.error("Error saving settings:", e);
    res.json({ success: true, settings, persistence: "memory", error: "Não foi possível salvar no arquivo, mantendo em memória." });
  }
});

app.get("/api/test-connection", async (req, res) => {
  try {
    if (settings.APPS_SCRIPT_URL) {
      try {
        await callAppsScript('read', 'Members');
        return res.json({ success: true, message: "Conectado ao Apps Script com sucesso!" });
      } catch (err: any) {
        // Fallthrough to direct Google Sheets API check
      }
    }
    await ensureSpreadsheet();
    res.json({ success: true, message: "Conectado ao Google Sheets via API direta!" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/config", async (req, res) => {
  try {
    if (settings.APPS_SCRIPT_URL) return res.json({ spreadsheetId: 'APPS_SCRIPT_MODE' });
    const id = await ensureSpreadsheet();
    res.json({ spreadsheetId: id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET DATA ENDPOINT - Always loads data from Spreadsheet with safe fallbacks
app.get("/api/data/:sheetName", async (req, res) => {
  const { sheetName } = req.params;
  try {
    let data: any[] | null = null;

    // 1. Try Apps Script if URL is provided
    if (settings.APPS_SCRIPT_URL) {
      try {
        const result = await callAppsScript('read', sheetName);
        if (Array.isArray(result)) {
          data = result;
        }
      } catch (err: any) {
        console.warn(`[Apps Script Read Error] ${sheetName}:`, err.message);
      }
    }

    // 2. Fallback to Google Sheets Direct API
    if (!data) {
      try {
        const id = await ensureSpreadsheet();
        const sheets = await getSheetsClient();
        const response = await sheets.spreadsheets.values.get({
          spreadsheetId: id,
          range: `${sheetName}!A:Z`,
        });

        const rows = response.data.values || [];
        if (rows.length > 0) {
          const headers = rows[0];
          data = rows.slice(1).map((row) => {
            const obj: any = {};
            headers.forEach((header, index) => {
              obj[header] = row[index] !== undefined ? row[index] : "";
            });
            return obj;
          });
        } else {
          data = [];
        }
      } catch (err: any) {
        console.warn(`[Google Sheets Direct API Error] ${sheetName}:`, err.message);
      }
    }

    // 3. Fallback to Local Store
    if (!data) {
      data = getLocalSheetData(sheetName);
    }

    // Format & sanitize types
    const sanitized = (data || []).map((item: any) => {
      const copy = { ...item };
      if (copy.date && typeof copy.date === 'string' && copy.date.includes('T')) {
        copy.date = copy.date.split('T')[0];
      }
      if (copy.amount !== undefined && copy.amount !== '') {
        copy.amount = Number(copy.amount) || 0;
      }
      if (copy.initial_balance !== undefined && copy.initial_balance !== '') {
        copy.initial_balance = Number(copy.initial_balance) || 0;
      }
      if (copy.installments_total !== undefined && copy.installments_total !== '') {
        copy.installments_total = Number(copy.installments_total) || 1;
      }
      if (copy.installment_current !== undefined && copy.installment_current !== '') {
        copy.installment_current = Number(copy.installment_current) || 1;
      }
      return copy;
    });

    // Also populate local store so local store stays synced with Google Sheets
    if (sanitized.length > 0) {
      const store = getLocalStore();
      store[sheetName] = sanitized;
      saveLocalStore(store);
    }

    res.json(sanitized);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST (CREATE / SAVE)
app.post("/api/data/:sheetName", async (req, res) => {
  const { sheetName } = req.params;
  const payload = req.body;
  try {
    // 1. Update local store
    updateLocalSheetData(sheetName, 'save', payload);

    // 2. Try Apps Script if configured
    if (settings.APPS_SCRIPT_URL) {
      try {
        await callAppsScript('save', sheetName, payload);
        return res.json({ success: true });
      } catch (err: any) {
        console.warn(`[Apps Script Save Warning] ${sheetName}:`, err.message);
      }
    }

    // 3. Try Direct Google Sheets API
    try {
      const id = await ensureSpreadsheet();
      const sheets = await getSheetsClient();
      
      const headerResponse = await sheets.spreadsheets.values.get({
        spreadsheetId: id,
        range: `${sheetName}!1:1`,
      });
      const headers = headerResponse.data.values?.[0] || [];
      
      const row = headers.map(h => payload[h] !== undefined ? payload[h] : "");

      await sheets.spreadsheets.values.append({
        spreadsheetId: id,
        range: `${sheetName}!A:A`,
        valueInputOption: "RAW",
        requestBody: { values: [row] },
      });
    } catch (err: any) {
      console.warn(`[Google Sheets Save Warning] ${sheetName}:`, err.message);
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PUT (UPDATE)
app.put("/api/data/:sheetName/:id", async (req, res) => {
  const { sheetName, id } = req.params;
  const payload = req.body;
  try {
    updateLocalSheetData(sheetName, 'update', { id, ...payload });

    if (settings.APPS_SCRIPT_URL) {
      try {
        await callAppsScript('update', sheetName, { id, ...payload });
        return res.json({ success: true });
      } catch (err: any) {
        console.warn(`[Apps Script Update Warning] ${sheetName}:`, err.message);
      }
    }

    try {
      const spreadsheetId = await ensureSpreadsheet();
      const sheets = await getSheetsClient();
      
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${sheetName}!A:Z`,
      });
      const rows = response.data.values || [];
      if (rows.length > 0) {
        const headers = rows[0];
        const idIndex = headers.indexOf("id");
        if (idIndex !== -1) {
          const rowIndex = rows.findIndex((row, idx) => idx > 0 && row[idIndex] === id);
          if (rowIndex !== -1) {
            const existingRow = rows[rowIndex];
            const updatedRow = headers.map((h, i) => {
              if (payload[h] !== undefined) return payload[h].toString();
              return existingRow[i] !== undefined ? existingRow[i].toString() : "";
            });
            
            await sheets.spreadsheets.values.update({
              spreadsheetId,
              range: `${sheetName}!A${rowIndex + 1}`,
              valueInputOption: "RAW",
              requestBody: { values: [updatedRow] },
            });
          }
        }
      }
    } catch (err: any) {
      console.warn(`[Google Sheets Update Warning] ${sheetName}:`, err.message);
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE
app.delete("/api/data/:sheetName/:id", async (req, res) => {
  const { sheetName, id } = req.params;
  try {
    updateLocalSheetData(sheetName, 'delete', { id });

    if (settings.APPS_SCRIPT_URL) {
      try {
        await callAppsScript('delete', sheetName, { id });
        return res.json({ success: true });
      } catch (err: any) {
        console.warn(`[Apps Script Delete Warning] ${sheetName}:`, err.message);
      }
    }

    try {
      const spreadsheetId = await ensureSpreadsheet();
      const sheets = await getSheetsClient();
      
      const spreadsheetMeta = await sheets.spreadsheets.get({ spreadsheetId });
      const sheetObj = spreadsheetMeta.data.sheets?.find(s => s.properties?.title === sheetName);
      if (sheetObj) {
        const sheetId = sheetObj.properties?.sheetId;
        const response = await sheets.spreadsheets.values.get({
          spreadsheetId,
          range: `${sheetName}!A:Z`,
        });
        const rows = response.data.values || [];
        const headers = rows[0] || [];
        const idIndex = headers.indexOf("id");
        if (idIndex !== -1) {
          const rowIndex = rows.findIndex((row, idx) => idx > 0 && row[idIndex] === id);
          if (rowIndex !== -1) {
            await sheets.spreadsheets.batchUpdate({
              spreadsheetId,
              requestBody: {
                requests: [
                  {
                    deleteDimension: {
                      range: {
                        sheetId,
                        dimension: "ROWS",
                        startIndex: rowIndex,
                        endIndex: rowIndex + 1,
                      },
                    },
                  },
                ],
              },
            });
          }
        }
      }
    } catch (err: any) {
      console.warn(`[Google Sheets Delete Warning] ${sheetName}:`, err.message);
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

export default app;

startServer();

