/**
 * INSTRUÇÕES:
 * 1. Abra sua Planilha Google.
 * 2. Vá em Extensões > Apps Script.
 * 3. Cole o código abaixo e salve.
 * 4. Clique em "Implantar" > "Nova implantação".
 * 5. Selecione "App da Web".
 * 6. Em "Quem pode acessar", selecione "Qualquer pessoa" (o Node.js fará a segurança).
 * 7. Copie a URL gerada e adicione ao seu arquivo .env como APPS_SCRIPT_URL.
 */

function doPost(e) {
  var res = { success: false };
  try {
    var data = JSON.parse(e.postData.contents);
    var action = data.action;
    var sheetName = data.sheetName;
    var payload = data.payload;
    
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    
    // Cria a aba se não existir
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    
    if (action === 'save') {
      var headers = [];
      if (sheet.getLastColumn() > 0) {
        headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      }
      
      // Se a planilha estiver vazia, usa as chaves do payload como cabeçalho
      if (headers.length === 0) {
        headers = Object.keys(payload);
        sheet.appendRow(headers);
        sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f3f3");
      }
      
      // Mapeia os dados dinamicamente de acordo com os cabeçalhos existentes
      var row = headers.map(function(h) {
        return payload[h] !== undefined ? payload[h] : "";
      });
      
      sheet.appendRow(row);
      res.success = true;
    }
    
    if (action === 'read') {
      var rows = sheet.getDataRange().getValues();
      if (rows.length < 2) {
        res.data = [];
      } else {
        var headers = rows[0];
        res.data = rows.slice(1).map(function(row) {
          var obj = {};
          headers.forEach(function(h, i) {
            obj[h] = row[i];
          });
          return obj;
        });
      }
      res.success = true;
    }

    if (action === 'update') {
      var id = payload.id || data.id;
      var rows = sheet.getDataRange().getValues();
      var headers = rows[0];
      var idIndex = headers.indexOf('id');
      if (idIndex !== -1) {
        for (var i = 1; i < rows.length; i++) {
          if (rows[i][idIndex] == id) {
            var rowRange = sheet.getRange(i + 1, 1, 1, headers.length);
            var updatedRow = headers.map(function(h) {
              return payload[h] !== undefined ? payload[h] : rows[i][headers.indexOf(h)];
            });
            rowRange.setValues([updatedRow]);
            res.success = true;
            break;
          }
        }
      }
      if (!res.success) res.error = "Item com ID " + id + " não encontrado";
    }
    
    if (action === 'delete') {
      var id = payload.id || data.id;
      var rows = sheet.getDataRange().getValues();
      var headers = rows[0];
      var idIndex = headers.indexOf('id');
      if (idIndex !== -1) {
        for (var i = 1; i < rows.length; i++) {
          if (rows[i][idIndex] == id) {
            sheet.deleteRow(i + 1);
            res.success = true;
            break;
          }
        }
      }
      if (!res.success) res.error = "Item com ID " + id + " não encontrado";
    }

    if (action === 'write_all') {
      var rows = data.rows;
      sheet.clear();
      if (rows.length > 0) {
        var headers = Object.keys(rows[0]);
        sheet.appendRow(headers);
        var dataToAppend = rows.map(function(r) {
          return headers.map(function(h) { return r[h] !== undefined ? r[h] : ""; });
        });
        if (dataToAppend.length > 0) {
          sheet.getRange(2, 1, dataToAppend.length, headers.length).setValues(dataToAppend);
        }
        sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f3f3");
      }
      res.success = true;
    }
    
  } catch (err) {
    res.error = err.toString();
  }
  
  return ContentService.createTextOutput(JSON.stringify(res))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  return ContentService.createTextOutput("API Financeira Ativa");
}
