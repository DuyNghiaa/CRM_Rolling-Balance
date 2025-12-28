/// <reference types="vite/client" />

interface Window {
  electronAPI: {
    // 1. Master Data
    getCustomers: () => Promise<any[]>;
    getProducts: () => Promise<any[]>;
    
    // 2. Transaction Logic
    createCustomer: (data: any) => Promise<any>;
    createProduct: (data: any) => Promise<any>;
    createTransaction: (data: any) => Promise<any>;
    
    // 3. Dashboard Data
    getCustomerBalance: (customerId: number) => Promise<number>;
    getRecentTransactions: () => Promise<any[]>;
    
    // --- MỚI THÊM: Hàm lấy lịch sử khách hàng ---
    getCustomerHistory: (customerId: number) => Promise<any[]>; 
    
    // 4. System
    backupDatabase: () => Promise<any>;
    restoreDatabase: () => Promise<any>;
  };
}