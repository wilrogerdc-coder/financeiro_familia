import { Member, Transaction, PlanningItem } from '../types';

export const api = {
  async fetchConfig() {
    const res = await fetch('/api/config');
    return res.json();
  },
  
  async fetchData<T>(sheetName: string): Promise<T[]> {
    const res = await fetch(`/api/data/${sheetName}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Falha ao buscar dados');
    }
    return res.json();
  },
  
  async saveData(sheetName: string, data: any) {
    const res = await fetch(`/api/data/${sheetName}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  }
};
