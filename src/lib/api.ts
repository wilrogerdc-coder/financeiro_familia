import { Member, Transaction, PlanningItem } from '../types';

export const api = {
  async fetchConfig() {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Resposta do servidor não é JSON");
      }
      return res.json();
    } catch (error: any) {
      console.error("Erro ao carregar configurações:", error);
      throw error;
    }
  },
  
  async fetchData<T>(sheetName: string): Promise<T[]> {
    try {
      const res = await fetch(`/api/data/${sheetName}`);
      const contentType = res.headers.get("content-type");
      
      if (!res.ok) {
        let errorMessage = 'Falha ao buscar dados';
        if (contentType && contentType.includes("application/json")) {
          const errorData = await res.json();
          errorMessage = errorData.error || errorMessage;
        } else {
          errorMessage = await res.text();
        }
        throw new Error(errorMessage);
      }

      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("A resposta da API não é um JSON válido. Verifique a configuração do Apps Script.");
      }
      
      return res.json();
    } catch (error: any) {
      console.error(`Erro ao buscar dados da planilha ${sheetName}:`, error);
      throw error;
    }
  },
  
  async saveData(sheetName: string, data: any) {
    try {
      const res = await fetch(`/api/data/${sheetName}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      
      const contentType = res.headers.get("content-type");
      if (!res.ok) {
        let errorMessage = 'Erro ao salvar dados';
        if (contentType && contentType.includes("application/json")) {
          const errorData = await res.json();
          errorMessage = errorData.error || errorMessage;
        } else {
          errorMessage = await res.text();
        }
        throw new Error(errorMessage);
      }
      
      if (!contentType || !contentType.includes("application/json")) {
        return { success: true }; // Assume success if status is OK but not JSON
      }
      
      return res.json();
    } catch (error: any) {
      console.error(`Erro ao salvar dados na planilha ${sheetName}:`, error);
      throw error;
    }
  }
};
