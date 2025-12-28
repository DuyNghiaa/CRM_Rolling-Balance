const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const Database = require('better-sqlite3');
const fs = require('fs');

// --- CẤU HÌNH HỆ THỐNG ---
let mainWindow;
let db;
const USER_DATA_PATH = app.getPath('userData');
const DB_PATH = path.join(USER_DATA_PATH, 'database.sqlite');

// --- 1. HÀM KHỞI TẠO DATABASE (WAL MODE) ---
function initDatabase() {
  try {
    if (db && db.open) db.close();

    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL'); // Tối ưu hiệu suất ghi, giảm lag UI

    // Khởi tạo bảng dữ liệu
    db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT,
        name TEXT NOT NULL,
        unit TEXT,
        base_price REAL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER,
        product_id INTEGER,
        type TEXT CHECK(type IN ('DEBT', 'PAYMENT')),
        quantity REAL,
        unit_price REAL,
        total_amount REAL,
        note TEXT,
        date DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(customer_id) REFERENCES customers(id),
        FOREIGN KEY(product_id) REFERENCES products(id)
      );
    `);
    console.log('Database connected (WAL mode) at:', DB_PATH);
  } catch (error) { 
    console.error('DB Init Error:', error); 
    dialog.showErrorBox("Lỗi Khởi Tạo Dữ Liệu", error.message);
  }
}

// --- 2. HÀM TẠO CỬA SỔ (FIX LỖI MÀN HÌNH TRẮNG) ---
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280, height: 800,
    title: "Quản Lý Công Nợ - Premium",
    webPreferences: { 
      preload: path.join(__dirname, 'preload.js'), 
      nodeIntegration: false, 
      contextIsolation: true 
    }
  });

  // LOGIC LOAD URL THÔNG MINH
  if (!app.isPackaged) {
    // Môi trường DEV: Load từ Vite Server
    // Port 5173 là mặc định của Vite
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools(); // Mở DevTools để debug
    console.log("Running in DEV mode: http://localhost:5173");
  } else {
    // Môi trường PROD: Load từ file build
    // Khi build, file main.js nằm trong 'resources/app/electron/' 
    const indexPath = path.join(__dirname, '../dist/index.html');
    
    mainWindow.loadFile(indexPath).catch((e) => {
        console.error('Failed load index:', e);
        // Fallback: Tìm file ở cùng cấp nếu cấu trúc build thay đổi
        mainWindow.loadFile(path.join(__dirname, 'index.html')); 
    });
  }
}

// --- 3. KHỞI CHẠY ỨNG DỤNG ---
app.whenReady().then(() => {
  initDatabase();
  createWindow();

  // --- API HANDLERS (Mapping với Interface TypeScript) ---

  // === GROUP 1: MASTER DATA ===
  ipcMain.handle('get-customers', () => { 
    try { return db.prepare('SELECT * FROM customers ORDER BY created_at DESC').all(); } catch { return []; } 
  });
  ipcMain.handle('get-products', () => { 
    try { return db.prepare('SELECT * FROM products ORDER BY name').all(); } catch { return []; } 
  });

  // === GROUP 2: TRANSACTION LOGIC ===
  ipcMain.handle('create-customer', (e, data) => {
    return db.prepare('INSERT INTO customers (name, phone) VALUES (?, ?)').run(data.name, data.phone);
  });
  
  ipcMain.handle('create-product', (e, data) => {
    const code = data.code || 'SP' + Date.now().toString().slice(-6);
    return db.prepare('INSERT INTO products (name, unit, base_price, code) VALUES (?, ?, ?, ?)').run(data.name, data.unit, data.base_price, code);
  });

  ipcMain.handle('create-transaction', (e, data) => {
    const transDate = data.date || new Date().toISOString();
    return db.prepare(`
      INSERT INTO transactions (customer_id, product_id, type, quantity, unit_price, total_amount, note, date)
      VALUES (@customerId, @productId, @type, @quantity, @unitPrice, @totalAmount, @note, @date)
    `).run({ ...data, date: transDate });
  });

  // === GROUP 3: DASHBOARD & HISTORY ===
  ipcMain.handle('get-customer-balance', (e, id) => {
    try {
        const row = db.prepare(`
        SELECT (SELECT COALESCE(SUM(total_amount), 0) FROM transactions WHERE customer_id = ? AND type = 'DEBT') -
                (SELECT COALESCE(SUM(total_amount), 0) FROM transactions WHERE customer_id = ? AND type = 'PAYMENT') as bal
        `).get(id, id);
        return row ? row.bal : 0;
    } catch { return 0; }
  });

  ipcMain.handle('get-recent-transactions', () => {
    try {
      return db.prepare(`
        SELECT t.*, c.name as customer_name, p.name as product_name, p.unit
        FROM transactions t
        LEFT JOIN customers c ON t.customer_id = c.id
        LEFT JOIN products p ON t.product_id = p.id
        ORDER BY t.date DESC, t.id DESC 
        LIMIT 100 
      `).all();
    } catch { return []; }
  });

  ipcMain.handle('get-customer-history', (e, customerId) => {
    try {
      return db.prepare(`
        SELECT t.*, c.name as customer_name, p.name as product_name, p.unit
        FROM transactions t
        LEFT JOIN customers c ON t.customer_id = c.id
        LEFT JOIN products p ON t.product_id = p.id
        WHERE t.customer_id = ?
        ORDER BY t.date DESC, t.id DESC
      `).all(customerId);
    } catch { return []; }
  });

  // === GROUP 4: SYSTEM (BACKUP & RESTORE) ===
  
  // Backup: Dùng db.backup() để an toàn với WAL mode
  ipcMain.handle('backup-database', async () => {
    try {
      // Tính tổng nợ để đặt tên file cho gợi nhớ
      const result = db.prepare(`
        SELECT SUM(CASE WHEN type='DEBT' THEN total_amount ELSE -total_amount END) as total 
        FROM transactions
      `).get();
      const totalDebt = result ? result.total : 0;
      
      const now = new Date();
      const dateStr = `${now.getDate().toString().padStart(2, "0")}${now.getMonth() + 1}${now.getFullYear()}`;
      const fileName = `Backup_${dateStr}_No${Math.round(totalDebt)}.sqlite`;
      
      const { filePath } = await dialog.showSaveDialog(mainWindow, { 
          defaultPath: fileName, 
          filters: [{ name: 'SQLite Database', extensions: ['sqlite'] }] 
      });
      
      if (filePath) { 
          await db.backup(filePath); // Backup an toàn
          return { success: true, path: filePath }; 
      }
      return { canceled: true };
    } catch (e) { 
        return { success: false, error: e.message }; 
    }
  });

  // Restore: Quy trình chuẩn: Đóng -> Xóa Cache -> Ghi đè -> Mở lại
  ipcMain.handle('restore-database', async () => {
    try {
        const { filePaths } = await dialog.showOpenDialog(mainWindow, { 
            properties: ['openFile'], 
            filters: [{ name: 'SQLite Database', extensions: ['sqlite', 'db'] }] 
        });
        
        if (filePaths[0]) {
            const backupPath = filePaths[0];

            // B1: Đóng kết nối
            if (db && db.open) {
                console.log('Closing database for restore...');
                db.close();
            }

            // B2: Xóa file tạm của WAL mode (Nguyên nhân gây lỗi dữ liệu ảo)
            try { if (fs.existsSync(DB_PATH + '-wal')) fs.unlinkSync(DB_PATH + '-wal'); } catch(e){}
            try { if (fs.existsSync(DB_PATH + '-shm')) fs.unlinkSync(DB_PATH + '-shm'); } catch(e){}

            // B3: Copy file backup
            fs.copyFileSync(backupPath, DB_PATH);
            
            // B4: Mở lại kết nối và reload App
            console.log('Restore complete. Reloading...');
            initDatabase();
            mainWindow.reload(); 
            return { success: true };
        }
        return { canceled: true };
    } catch (e) { 
        initDatabase(); // Cố gắng mở lại DB nếu lỗi
        return { success: false, error: e.message }; 
    }
  });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });