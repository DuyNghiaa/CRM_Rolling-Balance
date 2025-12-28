const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // 1. Master Data
  getCustomers: () => ipcRenderer.invoke('get-customers'),
  getProducts: () => ipcRenderer.invoke('get-products'),
  
  // 2. Transaction Logic
  createCustomer: (data) => ipcRenderer.invoke('create-customer', data),
  createProduct: (data) => ipcRenderer.invoke('create-product', data),
  createTransaction: (data) => ipcRenderer.invoke('create-transaction', data),
  
  // 3. Dashboard Data
  getCustomerBalance: (id) => ipcRenderer.invoke('get-customer-balance', id),
  getRecentTransactions: () => ipcRenderer.invoke('get-recent-transactions'),
  
  // --- MỚI THÊM: Lấy lịch sử chi tiết của 1 khách ---
  getCustomerHistory: (id) => ipcRenderer.invoke('get-customer-history', id), 
  
  // 4. System
  backupDatabase: () => ipcRenderer.invoke('backup-database'),
  restoreDatabase: () => ipcRenderer.invoke('restore-database'),
});