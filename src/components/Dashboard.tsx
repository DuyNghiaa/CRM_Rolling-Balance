import React, { useState, useEffect } from 'react'

// Định nghĩa kiểu dữ liệu
interface Customer {
  id: number;
  name: string;
  phone: string | null;
  balance: number;
}

interface Transaction {
  id: number;
  customer_id: number;
  customer_name: string;
  product_name: string | null;
  type: 'DEBT' | 'PAYMENT';
  total_amount: number;
  date: string;
  note: string | null;
  quantity: number | null;
}

const Dashboard: React.FC = () => {
  // State dữ liệu
  const [customers, setCustomers] = useState<Customer[]>([])
  const [generalTransactions, setGeneralTransactions] = useState<Transaction[]>([]) // Dữ liệu tổng quan (giới hạn)
  const [customerTransactions, setCustomerTransactions] = useState<Transaction[]>([]) // Dữ liệu chi tiết (full)
  
  // State điều khiển
  const [loading, setLoading] = useState(true) // Loading toàn trang
  const [loadingHistory, setLoadingHistory] = useState(false) // Loading bảng bên phải
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)

  // 1. Load dữ liệu tổng quan ban đầu (Chạy 1 lần)
  const loadDashboardData = async () => {
    setLoading(true);
    try {
        const [rawCustomers, recentTrans] = await Promise.all([
            window.electronAPI.getCustomers(),
            window.electronAPI.getRecentTransactions()
        ]);

        // Tính số dư (Balance) cho từng khách hàng
        const customersWithBalance = await Promise.all(
          rawCustomers.map(async (c: any) => {
            const balance = await window.electronAPI.getCustomerBalance(c.id)
            return { ...c, balance }
          })
        );

        setCustomers(customersWithBalance);
        setGeneralTransactions(recentTrans);
    } catch(error) { 
        console.error("Lỗi tải data Dashboard:", error); 
    } finally { 
        setLoading(false); 
    }
  }

  useEffect(() => { 
      loadDashboardData(); 
  }, []);

  // 2. KHI CHỌN KHÁCH HÀNG -> Gọi API tải Full lịch sử
  useEffect(() => {
    const fetchHistory = async () => {
        if (!selectedCustomer) {
            setCustomerTransactions([]); // Reset nếu bỏ chọn
            return;
        }
        
        setLoadingHistory(true);
        try {
            // Gọi hàm mới getCustomerHistory (đã khai báo ở main.js và preload.js)
            const history = await window.electronAPI.getCustomerHistory(selectedCustomer.id);
            setCustomerTransactions(history);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingHistory(false);
        }
    }

    fetchHistory();
  }, [selectedCustomer]); // Chạy lại mỗi khi selectedCustomer thay đổi

  // Helper Format
  const formatCurrency = (n: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n)
  
  const formatDate = (iso: string) => {
      if(!iso) return '';
      const d = new Date(iso);
      return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth()+1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  }

  // Lọc danh sách khách hàng bên trái
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (c.phone && c.phone.includes(searchTerm))
  ).sort((a, b) => b.balance - a.balance);

  // Quyết định hiển thị bảng nào: Chung (general) hay Riêng (customer history)
  const displayedTransactions = selectedCustomer ? customerTransactions : generalTransactions;

  // Tính toán thống kê Card
  const statsDebt = selectedCustomer ? selectedCustomer.balance : customers.reduce((sum, c) => c.balance > 0 ? sum + c.balance : sum, 0);
  const statsLabel = selectedCustomer ? `Dư Nợ Của ${selectedCustomer.name}` : 'Tổng Dư Nợ Toàn Hệ Thống';

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-slate-500 gap-2">
        <div className="w-5 h-5 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin"></div>
        <span>Đang tải dữ liệu...</span>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500 h-full flex flex-col">
      
      {/* --- CARDS THỐNG KÊ --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
        <div className={`p-6 rounded-lg shadow-sm border border-slate-100 border-l-4 transition-all ${selectedCustomer ? 'bg-blue-50 border-l-blue-500' : 'bg-white border-l-red-500'}`}>
          <h3 className="text-slate-500 font-semibold mb-1 text-sm uppercase tracking-wide">{statsLabel}</h3>
          <p className={`text-3xl font-bold ${selectedCustomer && statsDebt <= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatCurrency(statsDebt)}
          </p>
        </div>

        {!selectedCustomer ? (
            <>
                <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-100 border-l-4 border-l-blue-500">
                    <h3 className="text-slate-500 font-semibold mb-1 text-sm uppercase tracking-wide">Tổng Khách Hàng</h3>
                    <p className="text-3xl font-bold text-slate-800">{customers.length}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-100 border-l-4 border-l-green-500">
                    <h3 className="text-slate-500 font-semibold mb-1 text-sm uppercase tracking-wide">Khách Hàng Không Nợ</h3>
                    <p className="text-3xl font-bold text-green-600">{customers.filter(c => c.balance <= 0).length}</p>
                </div>
            </>
        ) : (
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-100 border-l-4 border-l-orange-500 col-span-2 flex justify-between items-center">
                <div>
                    <h3 className="text-slate-500 font-semibold mb-1 text-sm uppercase tracking-wide">Thông Tin Liên Hệ</h3>
                    <p className="text-lg font-bold text-slate-800">{selectedCustomer.name}</p>
                    <p className="text-sm text-slate-600">{selectedCustomer.phone || 'Chưa có số điện thoại'}</p>
                </div>
                <button 
                    onClick={() => setSelectedCustomer(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-md font-medium text-sm transition-colors shadow-sm"
                >
                    ↩ Quay lại Tổng Quan
                </button>
            </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        
        {/* --- CỘT TRÁI: DANH SÁCH KHÁCH HÀNG (5 phần) --- */}
        <div className="lg:col-span-5 bg-white rounded-lg shadow-sm border border-slate-200 flex flex-col h-[600px]">
            <div className="p-4 border-b bg-slate-50 flex flex-col gap-2 shrink-0">
                <div className="flex justify-between items-center">
                    <h3 className="font-bold text-slate-700 flex items-center gap-2">
                        <span>👥</span> Danh Sách Khách Hàng
                    </h3>
                    <span className="text-xs text-slate-500 bg-white px-2 py-1 rounded border shadow-sm">{filteredCustomers.length}</span>
                </div>
                <input 
                    className="p-2 text-sm border border-slate-300 rounded-md w-full focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
                    placeholder="🔍 Tìm tên hoặc số điện thoại..." 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="overflow-y-auto flex-1">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0 shadow-sm z-10">
                        <tr>
                            <th className="px-4 py-3 font-semibold">Tên Khách</th>
                            <th className="px-4 py-3 text-right font-semibold">Dư Nợ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredCustomers.length > 0 ? filteredCustomers.map(c => (
                            <tr 
                                key={c.id} 
                                onClick={() => setSelectedCustomer(c.id === selectedCustomer?.id ? null : c)}
                                className={`border-b last:border-0 cursor-pointer transition-all ${
                                    selectedCustomer?.id === c.id 
                                        ? 'bg-blue-50 border-l-4 border-l-blue-600' 
                                        : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                                }`}
                            >
                                <td className="px-4 py-3 font-medium text-slate-800">
                                    {c.name} 
                                    {c.phone && <span className="block text-xs text-slate-400 font-normal mt-0.5">{c.phone}</span>}
                                </td>
                                <td className={`px-4 py-3 text-right font-bold ${c.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                    {formatCurrency(c.balance)}
                                </td>
                            </tr>
                        )) : (
                            <tr><td colSpan={2} className="p-8 text-center text-slate-400">Không tìm thấy khách hàng nào</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>

        {/* --- CỘT PHẢI: CHI TIẾT GIAO DỊCH (7 phần) --- */}
        <div className="lg:col-span-7 bg-white rounded-lg shadow-sm border border-slate-200 flex flex-col h-[600px]">
            <div className="p-4 border-b bg-slate-50 shrink-0 flex justify-between items-center">
                <h3 className="font-bold text-slate-700 flex items-center gap-2">
                    <span>🕒</span> {selectedCustomer ? `Lịch Sử: ${selectedCustomer.name}` : 'Giao Dịch Gần Đây (Tất cả)'}
                </h3>
                {selectedCustomer && (
                    <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2 py-1 rounded animate-pulse">
                        Đang Lọc Dữ Liệu
                    </span>
                )}
            </div>
            
            <div className="overflow-y-auto flex-1 relative">
                {/* Loading State cho bảng bên phải */}
                {loadingHistory && (
                    <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-20">
                        <div className="text-blue-600 font-medium flex gap-2">
                            <span className="animate-spin">⏳</span> Đang tải lịch sử...
                        </div>
                    </div>
                )}

                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0 shadow-sm z-10">
                        <tr>
                            <th className="px-4 py-3 font-semibold w-24">Ngày</th>
                            <th className="px-4 py-3 font-semibold">Chi Tiết</th>
                            <th className="px-4 py-3 text-right font-semibold w-32">Số Tiền</th>
                        </tr>
                    </thead>
                    <tbody>
                        {displayedTransactions.length > 0 ? displayedTransactions.map(t => (
                            <tr key={t.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                                <td className="px-4 py-3 text-slate-500 whitespace-nowrap align-top pt-4 font-mono text-xs">
                                    {formatDate(t.date)}
                                </td>
                                <td className="px-4 py-3 align-top">
                                    {!selectedCustomer && <div className="font-bold text-slate-700 mb-1">{t.customer_name}</div>}
                                    <div className="text-xs text-slate-600 leading-relaxed">
                                        {t.type === 'DEBT' 
                                            ? <span>Mua: <b className="text-slate-800">{t.product_name || 'Hàng hóa'}</b></span>
                                            : <span className="text-green-600 font-bold bg-green-50 px-1 rounded border border-green-200">✨ Khách trả tiền</span>
                                        }
                                        {t.quantity && t.type === 'DEBT' && <span className="text-slate-400 ml-1"> (SL: {t.quantity})</span>}
                                        {t.note && <div className="italic text-slate-500 mt-1 pl-2 border-l-2 border-slate-300">"{t.note}"</div>}
                                    </div>
                                </td>
                                <td className={`px-4 py-3 text-right font-bold align-top pt-4 whitespace-nowrap ${t.type === 'DEBT' ? 'text-red-600' : 'text-green-600'}`}>
                                    {t.type === 'DEBT' ? '-' : '+'}{formatCurrency(t.total_amount)}
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={3} className="p-12 text-center">
                                    <p className="text-slate-400 mb-2">Chưa có giao dịch nào</p>
                                    {selectedCustomer && <p className="text-xs text-slate-300">Khách này chưa phát sinh công nợ</p>}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard