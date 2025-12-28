import React, { useState } from 'react'
import Dashboard from './components/Dashboard'
import TransactionForm from './components/TransactionForm'
import Settings from './components/Settings'

type ViewType = 'dashboard' | 'transaction' | 'settings'

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [refreshKey, setRefreshKey] = useState(0) // Dùng key để force reload Dashboard

  const handleTransactionCreated = () => {
    // Khi có giao dịch mới -> Tăng key để Dashboard tự load lại dữ liệu
    setRefreshKey(prev => prev + 1)
    setCurrentView('dashboard') // Tự động chuyển về Dashboard để xem kết quả
  }

  const renderCurrentView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard key={refreshKey} />
      case 'transaction':
        return <TransactionForm onTransactionCreated={handleTransactionCreated} />
      case 'settings':
        return <Settings />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex font-sans">
      {/* --- SIDEBAR --- */}
      <div className="w-72 bg-slate-900 text-white flex flex-col shadow-2xl relative z-50">
        
        {/* Logo & Title */}
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-xl font-bold shadow-lg shadow-blue-900/50">
              $
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">QUẢN LÝ CÔNG NỢ</h1>
              <p className="text-xs text-slate-400 font-medium tracking-wider">PREMIUM EDITION</p>
            </div>
          </div>
        </div>

        {/* Menu */}
        <nav className="flex-1 p-4 space-y-2 mt-2">
          <button
            onClick={() => setCurrentView('dashboard')}
            className={`w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-3 font-medium ${
              currentView === 'dashboard'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <span>📊</span> Tổng Quan
          </button>

          <button
            onClick={() => setCurrentView('transaction')}
            className={`w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-3 font-medium ${
              currentView === 'transaction'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <span>💰</span> Ghi Giao Dịch
          </button>

          <button
            onClick={() => setCurrentView('settings')}
            className={`w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-3 font-medium ${
              currentView === 'settings'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <span>⚙️</span> Cài Đặt & Backup
          </button>
        </nav>

        {/* --- FOOTER BẢN QUYỀN (Vị trí bạn yêu cầu) --- */}
        <div className="p-6 bg-slate-950 border-t border-slate-800">
          {/* Ô Đỏ Bên Dưới (Giả lập bằng box trang trí) */}
          <div className="mb-4">
            <p className="text-[10px] uppercase text-yellow-500 font-bold tracking-widest mb-1">
              SẢN PHẨM ĐỘC QUYỀN
            </p>
            <div className="text-sm font-bold text-white bg-slate-800 p-3 rounded border border-slate-700 shadow-inner">
              ⭐ SẢN XUẤT CHUỖI HÒM
            </div>
          </div>

          {/* Thông tin Dev & Version */}
          <div className="flex justify-between items-end text-xs text-slate-500">
            <div>
              <p>Designed by <span className="text-blue-400 font-bold hover:text-blue-300 cursor-pointer transition-colors">LouisDev</span></p>
              <p className="mt-0.5">Version 1.0.0 (Pro)</p>
            </div>
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" title="System Online"></div>
          </div>
        </div>
      </div>

      {/* --- MAIN CONTENT --- */}
      <div className="flex-1 h-screen overflow-y-auto bg-slate-50">
        <header className="bg-white h-16 border-b border-slate-200 flex items-center px-8 shadow-sm justify-between sticky top-0 z-40">
          <h2 className="text-xl font-bold text-slate-800">
            {currentView === 'dashboard' && 'Tổng Quan Tài Chính'}
            {currentView === 'transaction' && 'Nhập Liệu Giao Dịch'}
            {currentView === 'settings' && 'Cấu Hình Hệ Thống'}
          </h2>
          <div className="text-sm text-slate-500 font-medium">
            Hôm nay: {new Date().toLocaleDateString('vi-VN')} 
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {renderCurrentView()}
          </div>
        </div>
      </div>
    </div>
  )
}

export default App