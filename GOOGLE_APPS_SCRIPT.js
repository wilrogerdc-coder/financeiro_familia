/**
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
    
    // Cria a aba automaticamente se não existir
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    
    if (action === 'save') {
      var headers = [];
      if (sheet.getLastColumn() > 0) {
        headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      }
      
      // Se a planilha estiver vazia, cria os cabeçalhos com base nas chaves do objeto
      if (headers.length === 0 || (headers.length === 1 && headers[0] === "")) {
        headers = Object.keys(payload);
        sheet.clear();
        if (headers.length > 0) {
          sheet.appendRow(headers);
          sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f3f3");
        }
      } else {
        // Se houver novas chaves no payload não presentes na planilha, adiciona como novas colunas
        var payloadKeys = Object.keys(payload);
        var missingKeys = payloadKeys.filter(function(k) { return headers.indexOf(k) === -1; });
        if (missingKeys.length > 0) {
          missingKeys.forEach(function(mk) { headers.push(mk); });
          sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
          sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f3f3");
        }
      }
      
      // Mapeia os dados da nova linha no formato da planilha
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
              var val = row[i];
              if (val instanceof Date) {
                val = val.toISOString().split('T')[0];
              }
              obj[h] = (val !== undefined && val !== null) ? val : "";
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

      // Atualiza cabeçalhos se houver novas propriedades no payload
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
}
