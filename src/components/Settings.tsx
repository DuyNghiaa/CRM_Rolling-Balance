import React, { useState, useEffect } from 'react'

// --- 1. COMPONENT TOAST (Thông báo nổi) ---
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

// --- 2. COMPONENT CONFIRM MODAL (Hộp thoại xác nhận thay thế window.confirm) ---
const ConfirmModal = ({ isOpen, onClose, onConfirm }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Lớp nền đen mờ */}
      <div className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm" onClick={onClose}></div>
      
      {/* Nội dung Modal */}
      <div className="bg-white p-6 rounded-lg shadow-xl w-[450px] z-10 relative animate-in zoom-in duration-200 border border-slate-200">
        <div className="flex items-center gap-3 mb-4 text-orange-600">
          <span className="text-3xl">⚠️</span>
          <h3 className="text-lg font-bold">Cảnh Báo Quan Trọng</h3>
        </div>
        
        <div className="text-slate-600 mb-6 leading-relaxed text-sm">
          <p className="mb-2">Bạn đang yêu cầu <b>Khôi Phục Dữ Liệu</b> từ file sao lưu.</p>
          <p className="bg-orange-50 p-3 rounded border border-orange-100 text-orange-800">
            Hành động này sẽ <b>XÓA SẠCH</b> dữ liệu hiện tại và thay thế bằng dữ liệu trong file backup. Những đơn hàng nhập sau ngày backup sẽ bị mất vĩnh viễn.
          </p>
          <p className="mt-2 font-bold">Bạn có chắc chắn muốn tiếp tục không?</p>
        </div>

        <div className="flex justify-end space-x-3 pt-2 border-t border-slate-100">
          <button 
            onClick={onClose} 
            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded font-medium transition-colors"
          >
            Hủy Bỏ
          </button>
          <button 
            onClick={onConfirm} 
            className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 font-bold shadow-md transition-transform active:scale-95"
          >
            Đồng Ý Khôi Phục
          </button>
        </div>
      </div>
    </div>
  )
}

const Settings: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null)
  
  // State bật tắt Modal xác nhận
  const [showConfirm, setShowConfirm] = useState(false)

  // Helper hiện thông báo
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
  }

  // Xử lý Sao Lưu
  const handleBackup = async () => {
    try {
      setLoading(true)
      const result = await window.electronAPI.backupDatabase()

      if (result.success) {
        showToast(`Sao lưu thành công!\nFile lưu tại: ${result.path}`, 'success')
      } else if (result.canceled) {
        // Người dùng hủy, không làm gì
      } else {
        showToast(`Sao lưu thất bại: ${result.error}`, 'error')
      }
    } catch (error) {
      console.error('Backup error:', error)
      showToast('Có lỗi xảy ra khi sao lưu', 'error')
    } finally {
      setLoading(false)
    }
  }

  // Bước 1: Người dùng bấm nút Khôi phục -> Mở Modal hỏi trước
  const requestRestore = () => {
    setShowConfirm(true);
  }

  // Bước 2: Người dùng bấm "Đồng Ý" trong Modal -> Chạy lệnh Restore thật
  const executeRestore = async () => {
    setShowConfirm(false); // Đóng Modal ngay lập tức để tránh kẹt chuột
    
    try {
      setLoading(true)
      const result = await window.electronAPI.restoreDatabase()

      if (result.success) {
        showToast(`Khôi phục thành công! Đang tải lại ứng dụng...`, 'success')
        
        // --- FIX LOGIC KHÔI PHỤC ---
        // Sau khi file DB đã được thay thế thành công, cần reload lại trang
        // để React và Backend kết nối lại với file DB mới.
        setTimeout(() => {
          window.location.reload(); 
        }, 1500); // Đợi 1.5s để người dùng đọc thông báo rồi mới reload

      } else if (result.canceled) {
        // Người dùng hủy chọn file
      } else {
        showToast(`Khôi phục thất bại: ${result.error}`, 'error')
      }
    } catch (error: any) {
      console.error('Restore error:', error)
      showToast('Có lỗi xảy ra: ' + error.message, 'error')
    } finally {
      // Lưu ý: Nếu reload thành công thì dòng này có thể không chạy, điều đó là bình thường
      if (!loading) setLoading(false) 
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 relative">
      
      {/* --- HIỂN THỊ TOAST NẾU CÓ --- */}
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      {/* --- HIỂN THỊ MODAL XÁC NHẬN NẾU CẦN --- */}
      <ConfirmModal 
        isOpen={showConfirm} 
        onClose={() => setShowConfirm(false)} 
        onConfirm={executeRestore} 
      />

      <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
        <h2 className="text-xl font-bold mb-4 text-slate-800 border-b pb-2">Quản Lý Dữ Liệu</h2>
        <p className="text-slate-500 mb-6 text-sm">
          Sao lưu dữ liệu thường xuyên để đảm bảo an toàn. Bạn có thể khôi phục lại dữ liệu cũ khi cần thiết.
        </p>

        <div className="space-y-4">
          {/* Nút Sao Lưu */}
          <div className="flex items-center justify-between p-4 border border-blue-100 bg-blue-50 rounded-lg transition-colors hover:border-blue-300">
            <div>
              <h3 className="font-bold text-blue-900 flex items-center gap-2">
                <span>☁️</span> Sao Lưu Dữ Liệu
              </h3>
              <p className="text-xs text-blue-600 mt-1">
                Xuất toàn bộ dữ liệu hiện tại ra file an toàn (.sqlite)
              </p>
            </div>
            <button
              onClick={handleBackup}
              disabled={loading}
              className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
            >
              {loading ? 'Đang Xử Lý...' : 'Sao Lưu Ngay'}
            </button>
          </div>

          {/* Nút Khôi Phục */}
          <div className="flex items-center justify-between p-4 border border-orange-100 bg-orange-50 rounded-lg transition-colors hover:border-orange-300">
            <div>
              <h3 className="font-bold text-orange-900 flex items-center gap-2">
                <span>🔄</span> Khôi Phục Dữ Liệu
              </h3>
              <p className="text-xs text-orange-600 mt-1">
                Nhập lại dữ liệu từ file sao lưu cũ
              </p>
            </div>
            <button
              onClick={requestRestore} // Gọi hàm mở Modal
              disabled={loading}
              className="px-5 py-2.5 bg-white border border-orange-200 text-orange-700 font-medium rounded-lg hover:bg-orange-100 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
            >
              {loading ? 'Đang Xử Lý...' : 'Khôi Phục...'}
            </button>
          </div>
        </div>

        <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h4 className="font-bold text-yellow-800 mb-2 text-sm flex items-center gap-2">
            <span>⚠️</span> Lưu Ý Quan Trọng
          </h4>
          <ul className="text-xs text-yellow-800 space-y-1.5 list-disc list-inside pl-1">
            <li>Nên sao lưu vào <b>Google Drive</b> hoặc <b>USB</b> để tránh mất dữ liệu khi hỏng máy tính.</li>
            <li>Khi khôi phục, toàn bộ dữ liệu hiện tại sẽ bị thay thế bởi dữ liệu trong file sao lưu.</li>
            <li>Ứng dụng sẽ tự động tải lại (Refresh) sau khi khôi phục thành công.</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Settings