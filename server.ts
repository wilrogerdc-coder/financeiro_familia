import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

const CONFIG_PATH = path.join(process.cwd(), "config.json");

function getSettings() {
  const defaultSettings = {
    APPS_SCRIPT_URL: process.env.APPS_SCRIPT_URL || "https://script.google.com/macros/s/AKfycbzbV84HgbnrXve09ychyRgcd4RjoKyNIowHPVvUcEG3yxDjPUL-cYiWTfW_YrKcqS4i/exec",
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

// Helper to get Google Sheets client
async function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/spreadsheets", "https://www.googleapis.com/auth/drive.file"],
  });
  return google.sheets({ version: "v4", auth });
}

// SpreadSheet ID - In a real app, this might be stored in a database or passed by the user
// For this applet, we'll try to find one named "Finanças Família" or create it.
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
  
  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify({ action, sheetName, payload }),
    headers: { 'Content-Type': 'application/json' }
  });
  
  if (!response.ok) throw new Error("Erro na comunicação com Apps Script");
  const result = await response.json() as any;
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
      message: savedToFile ? "Configurações salvas no arquivo." : "Configurações salvas apenas em memória (Vercel). Para persistência permanente, configure as variáveis de ambiente no dashboard da Vercel."
    });
  } catch (e) {
    console.error("Error saving settings:", e);
    res.json({ success: true, settings, persistence: "memory", error: "Não foi possível salvar no arquivo, mantendo em memória." });
  }
});

app.get("/api/test-connection", async (req, res) => {
  try {
    if (settings.APPS_SCRIPT_URL) {
      await fetch(settings.APPS_SCRIPT_URL);
      return res.json({ success: true, message: "Conectado ao Apps Script com sucesso!" });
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

app.get("/api/data/:sheetName", async (req, res) => {
  const { sheetName } = req.params;
  try {
    if (settings.APPS_SCRIPT_URL) {
      const data = await callAppsScript('read', sheetName);
      return res.json(data);
    }

    const id = await ensureSpreadsheet();
    const sheets = await getSheetsClient();
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: id,
      range: `${sheetName}!A:Z`,
    });

    const rows = response.data.values || [];
    if (rows.length === 0) return res.json([]);

    const headers = rows[0];
    const data = rows.slice(1).map((row) => {
      const obj: any = {};
      headers.forEach((header, index) => {
        obj[header] = row[index] || "";
      });
      return obj;
    });

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/data/:sheetName", async (req, res) => {
  const { sheetName } = req.params;
  const payload = req.body;
  try {
    if (settings.APPS_SCRIPT_URL) {
      await callAppsScript('save', sheetName, payload);
      return res.json({ success: true });
    }

    const id = await ensureSpreadsheet();
    const sheets = await getSheetsClient();
    
    // Get headers to ensure dynamic column mapping
    const headerResponse = await sheets.spreadsheets.values.get({
      spreadsheetId: id,
      range: `${sheetName}!1:1`,
    });
    const headers = headerResponse.data.values?.[0] || [];
    
    const row = headers.map(h => payload[h] || "");

    await sheets.spreadsheets.values.append({
      spreadsheetId: id,
      range: `${sheetName}!A:A`,
      valueInputOption: "RAW",
      requestBody: {
        values: [row],
      },
    });

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Batch update/delete would be more complex, but for now we append.
// In a full app we'd implement row updating by finding the ID.

app.put("/api/data/:sheetName/:id", async (req, res) => {
  const { sheetName, id } = req.params;
  const payload = req.body;
  try {
    if (settings.APPS_SCRIPT_URL) {
      await callAppsScript('update', sheetName, { id, ...payload });
      return res.json({ success: true });
    }
    
    const spreadsheetId = await ensureSpreadsheet();
    const sheets = await getSheetsClient();
    
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A:Z`,
    });
    const rows = response.data.values || [];
    if (rows.length === 0) return res.status(404).json({ error: "Planilha vazia" });
    
    const headers = rows[0];
    const idIndex = headers.indexOf("id");
    if (idIndex === -1) return res.status(400).json({ error: "Coluna 'id' não encontrada" });
    
    const rowIndex = rows.findIndex((row, idx) => idx > 0 && row[idIndex] === id);
    if (rowIndex === -1) return res.status(404).json({ error: "Item não encontrado" });
    
    const existingRow = rows[rowIndex];
    const updatedRow = headers.map((h, i) => {
      if (payload[h] !== undefined) {
        return payload[h].toString();
      }
      return existingRow[i] !== undefined ? existingRow[i].toString() : "";
    });
    
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheetName}!A${rowIndex + 1}`,
      valueInputOption: "RAW",
      requestBody: {
        values: [updatedRow],
      },
    });
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/data/:sheetName/:id", async (req, res) => {
  const { sheetName, id } = req.params;
  try {
    if (settings.APPS_SCRIPT_URL) {
      await callAppsScript('delete', sheetName, { id });
      return res.json({ success: true });
    }
    
    const spreadsheetId = await ensureSpreadsheet();
    const sheets = await getSheetsClient();
    
    const spreadsheetMeta = await sheets.spreadsheets.get({ spreadsheetId });
    const sheetObj = spreadsheetMeta.data.sheets?.find(s => s.properties?.title === sheetName);
    if (!sheetObj) return res.status(404).json({ error: "Aba não encontrada" });
    const sheetId = sheetObj.properties?.sheetId;
    
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A:Z`,
    });
    const rows = response.data.values || [];
    const headers = rows[0] || [];
    const idIndex = headers.indexOf("id");
    if (idIndex === -1) return res.status(400).json({ error: "Coluna 'id' não encontrada" });
    
    const rowIndex = rows.findIndex((row, idx) => idx > 0 && row[idIndex] === id);
    if (rowIndex === -1) return res.status(404).json({ error: "Item não encontrado" });
    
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

// Only start the server directly if not in Vercel or if explicitly running as a standalone script
if (typeof process !== 'undefined' && (!process.env.VERCEL || process.env.NODE_ENV !== 'production')) {
  // Check if we are running the file directly (not perfect in ESM but works for our scripts)
  const isMain = import.meta.url.endsWith(path.basename(process.argv[1] || ''));
  if (isMain || !process.env.VERCEL) {
    startServer();
  }
}
