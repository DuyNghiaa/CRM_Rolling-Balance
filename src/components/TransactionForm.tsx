import React, { useState, useEffect } from 'react'

// --- Interface ---
interface Customer {
  id: number
  name: string
  phone: string | null
  note: string | null
}

interface Product {
  id: number
  code: string
  name: string
  unit: string
  base_price: number
}

interface TransactionFormProps {
  onTransactionCreated?: () => void
}

// --- 1. COMPONENT TOAST (Thông báo đẹp thay cho Alert) ---
const Toast = ({ message, type, onClose }: { message: string, type: 'success' | 'error', onClose: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000); // Tự tắt sau 3 giây
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`fixed top-4 right-4 z-[99999] px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3 animate-in slide-in-from-right duration-300 ${
      type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
    }`}>
      <span className="text-2xl">{type === 'success' ? '✅' : '⚠️'}</span>
      <div>
        <h4 className="font-bold text-sm uppercase">{type === 'success' ? 'Thành Công' : 'Lỗi'}</h4>
        <p className="text-sm font-medium">{message}</p>
      </div>
    </div>
  )
}

// --- Component Modal Thêm Nhanh (Popup) ---
const QuickAddModal = ({ title, isOpen, onClose, onSave, children }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="absolute inset-0 bg-black bg-opacity-40 backdrop-blur-sm" onClick={onClose}></div>
      <div className="bg-white p-6 rounded-lg shadow-xl w-96 z-10 relative animate-in zoom-in duration-200 border border-slate-200">
        <h3 className="text-lg font-bold mb-4 text-slate-800 border-b pb-2">{title}</h3>
        <div className="space-y-4">{children}</div>
        <div className="flex justify-end space-x-2 mt-6 pt-2">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded font-medium transition-colors outline-none focus:ring-2 focus:ring-slate-300"
          >
            Hủy
          </button>
          <button 
            type="button" 
            onClick={onSave} 
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-bold shadow-md active:scale-95 outline-none focus:ring-2 focus:ring-blue-400"
          >
            Lưu
          </button>
        </div>
      </div>
    </div>
  )
}

// --- Component Chính ---
const TransactionForm: React.FC<TransactionFormProps> = ({ onTransactionCreated }) => {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null)

  // --- HÀM LẤY NGÀY GIỜ VIỆT NAM CHUẨN XÁC ---
  const getVietnamDate = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Form state
  const [type, setType] = useState<'DEBT' | 'PAYMENT'>('DEBT')
  const [date, setDate] = useState(getVietnamDate()) 
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('')
  const [selectedProductId, setSelectedProductId] = useState<string>('')
  const [price, setPrice] = useState<string>('')
  const [quantity, setQuantity] = useState<string>('1')
  const [total, setTotal] = useState<string>('')
  const [note, setNote] = useState<string>('')

  // --- State cho Modal Thêm Nhanh ---
  const [activeModal, setActiveModal] = useState<'NONE' | 'CUSTOMER' | 'PRODUCT'>('NONE')

  // Dữ liệu tạm khi thêm mới
  const [newCustName, setNewCustName] = useState('')
  const [newCustPhone, setNewCustPhone] = useState('')
  const [newProdName, setNewProdName] = useState('')
  const [newProdUnit, setNewProdUnit] = useState('')
  const [newProdPrice, setNewProdPrice] = useState('')

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
  }

  // Helper functions
  const formatCurrency = (n: any) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(parseFloat(n)||0);
  }

  const formatCurrencyInput = (value: string) => {
    return formatCurrency(value);
  }

  // --- HÀM XỬ LÝ NHẬP TIỀN THÔNG MINH (Tự thêm 3 số 0) ---
  const handleSmartMoneyInput = (value: string, setter: (val: string) => void) => {
    const num = parseFloat(value);
    // Nếu nhập số > 0 và < 1000 (ví dụ: 1, 20, 350, 999) thì tự nhân 1000
    if (!isNaN(num) && num > 0 && num < 1000) {
      setter((num * 1000).toString());
    }
  }

  // Load customers and products
  const loadData = async () => {
    try {
      const [customersData, productsData] = await Promise.all([
        window.electronAPI.getCustomers(),
        window.electronAPI.getProducts()
      ])
      setCustomers(customersData)
      setProducts(productsData)
    } catch (error) {
      console.error('Failed to load data:', error)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Auto-fill price when product is selected
  useEffect(() => {
    if (selectedProductId && type === 'DEBT') {
      const product = products.find(p => p.id.toString() === selectedProductId)
      if (product) {
        setPrice(product.base_price.toString())
      }
    } else if (type === 'PAYMENT') {
      setPrice('')
    }
  }, [selectedProductId, products, type])

  // Calculate total
  useEffect(() => {
    if (price && quantity && type === 'DEBT') {
      const calculatedTotal = (parseFloat(price) * parseFloat(quantity)).toFixed(2)
      setTotal(calculatedTotal)
    } else if (type === 'PAYMENT') {
      setTotal(total || '0.00')
    }
  }, [price, quantity, type])

  // --- Xử lý Thêm Nhanh Khách Hàng ---
  const handleCreateCustomer = async () => {
    if (!newCustName.trim()) {
      showToast('Vui lòng nhập tên khách hàng!', 'error');
      return
    }
    try {
      await window.electronAPI.createCustomer({
        name: newCustName,
        phone: newCustPhone
      })
      await loadData() // Tải lại danh sách
      setNewCustName('')
      setNewCustPhone('')
      setActiveModal('NONE'); 
      showToast('Thêm khách hàng thành công!', 'success');
    } catch (error: any) {
      showToast('Lỗi khi tạo khách hàng: ' + error.message, 'error');
    }
  }

  // --- Xử lý Thêm Nhanh Sản Phẩm ---
  const handleCreateProduct = async () => {
    if (!newProdName.trim()) {
      showToast('Vui lòng nhập tên sản phẩm!', 'error');
      return
    }
    
    // Kiểm tra và validate thủ công trước khi gửi
    const priceVal = parseFloat(newProdPrice);
    if (!newProdPrice || isNaN(priceVal)) {
        showToast('Vui lòng nhập giá gốc hợp lệ!', 'error');
        return;
    }
    if (priceVal < 1000) {
        showToast('Giá gốc phải tối thiểu 1.000 VNĐ!', 'error');
        return;
    }

    try {
      await window.electronAPI.createProduct({
        name: newProdName,
        unit: newProdUnit,
        base_price: priceVal,
        code: ''
      })
      await loadData()
      setNewProdName('')
      setNewProdUnit('')
      setNewProdPrice('')
      setActiveModal('NONE');
      showToast('Thêm sản phẩm thành công!', 'success');
    } catch (error: any) {
      showToast('Lỗi khi tạo sản phẩm: ' + error.message, 'error');
    }
  }

  // Submit Form Chính
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedCustomerId) {
      showToast('Vui lòng chọn khách hàng!', 'error');
      return
    }

    if (type === 'DEBT' && (!selectedProductId || !price || !quantity)) {
      showToast('Vui lòng điền đầy đủ thông tin cho giao dịch nợ!', 'error');
      return
    }

    if (type === 'PAYMENT' && !total) {
      showToast('Vui lòng nhập số tiền thanh toán!', 'error');
      return
    }

    try {
      setLoading(true)
      const transactionData = {
        customerId: parseInt(selectedCustomerId),
        productId: type === 'DEBT' ? parseInt(selectedProductId) : null,
        type: type,
        date: date,
        quantity: type === 'DEBT' ? parseFloat(quantity) : null,
        unitPrice: type === 'DEBT' ? parseFloat(price) : null,
        totalAmount: parseFloat(total || price),
        note: note || null
      }

      await window.electronAPI.createTransaction(transactionData)

      setQuantity('1')
      setNote('')
      
      showToast('Giao dịch đã được ghi thành công!', 'success');
    } catch (error: any) {
      console.error('Failed to create transaction:', error)
      showToast('Có lỗi xảy ra: ' + error.message, 'error');
    } finally {
      setLoading(false)
    }
  }

  const today = getVietnamDate();

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 max-w-4xl mx-auto relative">
      
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      {/* --- MODAL KHÁCH HÀNG --- */}
      <QuickAddModal 
        title="Thêm Khách Hàng Mới" 
        isOpen={activeModal === 'CUSTOMER'} 
        onClose={() => setActiveModal('NONE')} 
        onSave={handleCreateCustomer}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Tên khách hàng *</label>
            <input 
              className="w-full p-2.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
              placeholder="Ví dụ: Duy Nghĩa" 
              value={newCustName} 
              onChange={e => setNewCustName(e.target.value)} 
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Số điện thoại</label>
            <input 
              className="w-full p-2.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
              placeholder="Ví dụ: 0979..." 
              value={newCustPhone} 
              onChange={e => setNewCustPhone(e.target.value)} 
            />
          </div>
        </div>
      </QuickAddModal>

      {/* --- MODAL SẢN PHẨM --- */}
      <QuickAddModal 
        title="Thêm Sản Phẩm Mới" 
        isOpen={activeModal === 'PRODUCT'} 
        onClose={() => setActiveModal('NONE')} 
        onSave={handleCreateProduct}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Tên hàng hóa *</label>
            <input 
              className="w-full p-2.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
              placeholder="Ví dụ: GT100" 
              value={newProdName} 
              onChange={e => setNewProdName(e.target.value)} 
              autoFocus
            />
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">Đơn vị</label>
              <input 
                className="w-full p-2.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
                placeholder="Bó, Thùng..." 
                value={newProdUnit} 
                onChange={e => setNewProdUnit(e.target.value)} 
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">Giá gốc</label>
              <input 
                type="number" step="1000" min="1000" max="10000000000"
                className="w-full p-2.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
                placeholder="Tối thiểu 1.000 VNĐ" 
                value={newProdPrice} 
                onChange={e => setNewProdPrice(e.target.value)} 
                // ✅ ÁP DỤNG LOGIC THÔNG MINH KHI BLUR (Rời chuột khỏi ô)
                onBlur={() => handleSmartMoneyInput(newProdPrice, setNewProdPrice)}
                required
              />
            </div>
          </div>
        </div>
      </QuickAddModal>

      {/* --- FORM CHÍNH --- */}
      <h2 className="text-xl font-bold mb-6 text-slate-800 flex items-center gap-2">
        <span>📝</span> Ghi Giao Dịch
      </h2>

      <div className="flex space-x-0 bg-slate-100 p-1 rounded-lg mb-6">
        <button
          type="button"
          onClick={() => setType('DEBT')}
          className={`flex-1 py-2 px-4 rounded-md font-bold transition-all outline-none focus:ring-2 focus:ring-red-200 ${
            type === 'DEBT' 
              ? 'bg-white text-red-600 shadow-sm border border-slate-200' 
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          Bán Hàng (Ghi Nợ)
        </button>
        <button
          type="button"
          onClick={() => setType('PAYMENT')}
          className={`flex-1 py-2 px-4 rounded-md font-bold transition-all outline-none focus:ring-2 focus:ring-green-200 ${
            type === 'PAYMENT' 
              ? 'bg-white text-green-600 shadow-sm border border-slate-200' 
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          Khách Trả Tiền
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* Hàng 1: Ngày Giao Dịch */}
        <div className="grid grid-cols-1 gap-4">
            <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày Giao Dịch</label>
                <input 
                    type="date" 
                    max={today}
                    value={date} 
                    onChange={e => setDate(e.target.value)} 
                    className="w-full p-2.5 border border-slate-300 rounded-md font-medium outline-none focus:ring-2 focus:ring-blue-500" 
                    required 
                />
            </div>
        </div>

        {/* Chọn Khách Hàng + Nút Thêm */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Khách Hàng *</label>
          <div className="flex gap-2">
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="flex-1 p-2.5 border border-slate-300 rounded-md bg-white outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">-- Chọn Khách Hàng --</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>
              ))}
            </select>
            <button 
              type="button"
              onClick={() => { setActiveModal('CUSTOMER'); setNewCustName(''); }}
              className="px-4 bg-blue-100 text-blue-700 font-bold rounded-md hover:bg-blue-200 border border-blue-200 outline-none focus:ring-2 focus:ring-blue-400"
              title="Thêm khách hàng mới"
            >
              +
            </button>
          </div>
        </div>

        {/* Form Ghi Nợ */}
        {type === 'DEBT' && (
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Sản Phẩm *</label>
              <div className="flex gap-2">
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="flex-1 p-2.5 border border-slate-300 rounded-md bg-white outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">-- Chọn Sản Phẩm --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} - {formatCurrency(p.base_price)}/{p.unit}
                    </option>
                  ))}
                </select>
                <button 
                  type="button"
                  onClick={() => { setActiveModal('PRODUCT'); setNewProdName(''); }}
                  className="px-4 bg-blue-100 text-blue-700 font-bold rounded-md hover:bg-blue-200 border border-blue-200 outline-none focus:ring-2 focus:ring-blue-400"
                  title="Thêm sản phẩm mới"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Đơn Giá</label>
                <input
                  type="number" step="1000" min="1000" max="10000000000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Tối thiểu 1.000 VNĐ"
                  // ✅ ÁP DỤNG LOGIC THÔNG MINH CHO ĐƠN GIÁ BÁN
                  onBlur={() => handleSmartMoneyInput(price, setPrice)}
                  required
                />
                <p className="text-xs text-slate-500 mt-1 font-mono">{formatCurrencyInput(price)}</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Số Lượng</label>
                <input
                  type="number" step="1" min="1" max="1000"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="1"
                  required
                />
              </div>
            </div>

            <div className="bg-white p-3 border rounded-md">
              <label className="block text-xs font-bold text-slate-500 uppercase">Thành Tiền</label>
              <div className="text-xl font-bold text-slate-800">{formatCurrencyInput(total)}</div>
            </div>
          </div>
        )}

        {/* Form Thanh Toán */}
        {type === 'PAYMENT' && (
          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
            <label className="block text-sm font-bold text-green-800 mb-1">Số Tiền Khách Trả *</label>
            <input
              type="number" step="10000" min="100000" max="10000000000"  
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              className="w-full p-3 border border-green-300 rounded-md font-bold text-lg text-green-700 outline-none focus:ring-2 focus:ring-green-500"
              placeholder="Tối thiểu 100.000 VNĐ"
              // ✅ ÁP DỤNG LOGIC THÔNG MINH CHO SỐ TIỀN TRẢ
              onBlur={() => handleSmartMoneyInput(total, setTotal)}
              required
            />
            <p className="text-sm text-green-600 mt-1 font-medium">{formatCurrencyInput(total)}</p>
          </div>
        )}

        {/* Ghi Chú */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Ghi Chú</label>
          <textarea
            value={note} onChange={(e) => setNote(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-blue-500"
            rows={2} placeholder="Nhập ghi chú..."
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit" disabled={loading}
          className={`w-full py-3 rounded-lg text-white font-bold shadow-md transition-transform active:scale-[0.99] outline-none focus:ring-2 focus:ring-offset-2 ${
            type === 'DEBT'
              ? 'bg-red-600 hover:bg-red-700 shadow-red-200 focus:ring-red-500'
              : 'bg-green-600 hover:bg-green-700 shadow-green-200 focus:ring-green-500'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {loading ? 'Đang Lưu...' : (type === 'DEBT' ? 'LƯU CÔNG NỢ' : 'LƯU THANH TOÁN')}
        </button>
      </form>
    </div>
  )
}

export default TransactionForm