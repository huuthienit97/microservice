'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { challengeService } from '@/lib/challenge.service';
import { PAYMENT_CONFIG } from '@/config/payment.config';

interface PaymentStatusProps {
  challengeId: string;
  participantId: string;
  paymentOrderId?: string;
  amount?: number;
  currency?: string;
  onStatusUpdate?: (status: string) => void;
}

export default function PaymentStatus({
  challengeId,
  participantId,
  paymentOrderId,
  amount = 0,
  currency = 'USDC',
  onStatusUpdate,
}: PaymentStatusProps) {
  const t = useTranslations('Challenge');
  const [status, setStatus] = useState<'PENDING' | 'CHECKING' | 'COMPLETED' | 'FAILED'>('PENDING');
  const [message, setMessage] = useState('Đang chờ thanh toán...');
  const [isChecking, setIsChecking] = useState(false);

  // Auto check every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (status !== 'COMPLETED') {
        checkPaymentStatus();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [status]);

  const checkPaymentStatus = async (forceCheck: boolean = false) => {
    if (isChecking) return;
    
    setIsChecking(true);
    setStatus('CHECKING');
    setMessage('Đang kiểm tra trạng thái thanh toán...');

    try {
      // Use force-check endpoint when button is clicked
      const result = forceCheck 
        ? await challengeService.forceCheckPayment(challengeId, participantId)
        : await challengeService.checkPaymentStatus(challengeId, participantId);

      if (result) {
        const paymentStatus = result.status;
        
        if (paymentStatus === 'COMPLETED') {
          setStatus('COMPLETED');
          setMessage('✅ Thanh toán thành công! Bạn đã được xác nhận tham gia.');
          onStatusUpdate?.('COMPLETED');
        } else if (paymentStatus === 'FAILED') {
          setStatus('FAILED');
          setMessage('❌ Thanh toán thất bại. Vui lòng thử lại.');
        } else if (paymentStatus === 'CHECK_FAILED') {
          setStatus('PENDING');
          setMessage('⚠️ Không thể xác minh với Payment Service. Vui lòng thử lại.');
        } else if (paymentStatus === 'NO_PAYMENT') {
          setStatus('PENDING');
          setMessage('📝 Chưa có thông tin thanh toán. Vui lòng quét mã QR.');
        } else {
          setStatus('PENDING');
          setMessage('⏳ Đang chờ xác nhận thanh toán từ blockchain...');
        }
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
      setMessage('Không thể kiểm tra trạng thái. Vui lòng thử lại.');
    } finally {
      setIsChecking(false);
    }
  };

  const openQRCode = () => {
    if (paymentOrderId) {
      window.open(
        `http://localhost:7008/payments/${paymentOrderId}/qrcode?format=png&size=512`,
        '_blank'
      );
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-lg">
      <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
        Trạng thái thanh toán
      </h3>

      {/* Status Message */}
      <div className={`p-4 rounded-lg mb-4 ${
        status === 'COMPLETED' ? 'bg-green-50 text-green-800' :
        status === 'FAILED' ? 'bg-red-50 text-red-800' :
        status === 'CHECKING' ? 'bg-blue-50 text-blue-800' :
        'bg-yellow-50 text-yellow-800'
      }`}>
        <p className="font-medium">{message}</p>
      </div>

      {/* QR Code Display or Wallet Info */}
      {status !== 'COMPLETED' && (
        <div className="mb-4">
          <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
            {paymentOrderId ? (
              <div className="text-center">
                <img
                  src={`http://localhost:7008/payments/${paymentOrderId}/qrcode?format=png&size=256`}
                  alt="Payment QR Code"
                  className="mx-auto mb-3"
                  width={256}
                  height={256}
                  onError={(e) => {
                    // If QR code fails to load, show wallet address
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const fallback = document.getElementById('wallet-fallback');
                    if (fallback) fallback.style.display = 'block';
                  }}
                />
                <div id="wallet-fallback" style={{ display: 'none' }}>
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-800 dark:text-gray-200 mb-2">
                      Số tiền: ${amount} {currency}
                    </p>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Gửi đến địa chỉ:
                    </p>
                    <div className="bg-white dark:bg-gray-800 p-3 rounded border border-gray-300 dark:border-gray-600">
                      <code className="text-xs break-all">
                        {PAYMENT_CONFIG.TREASURY_WALLET}
                      </code>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                      Network: Polygon (Mainnet/Testnet)
                    </p>
                    <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                      ⚠️ Chỉ gửi {currency} trên mạng Polygon
                    </p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  Quét mã QR bằng ví MetaMask hoặc Trust Wallet
                </p>
                <button
                  onClick={openQRCode}
                  className="text-blue-600 hover:text-blue-700 text-sm underline"
                >
                  Mở QR code lớn hơn
                </button>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Đang tạo mã thanh toán...
                </p>
                <div className="animate-pulse">
                  <div className="w-64 h-64 bg-gray-300 dark:bg-gray-600 mx-auto rounded"></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        {status !== 'COMPLETED' && (
          <button
            onClick={() => checkPaymentStatus(true)} // Force check when button clicked
            disabled={isChecking}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
              isChecking
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {isChecking ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Đang kiểm tra...
              </span>
            ) : (
              'Kiểm tra thanh toán'
            )}
          </button>
        )}
        
        {status === 'COMPLETED' && (
          <button
            onClick={() => window.location.reload()}
            className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium"
          >
            Tiếp tục
          </button>
        )}
      </div>

      {/* Help Text */}
      <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        <p>💡 Sau khi chuyển tiền, hãy click &ldquo;Kiểm tra thanh toán&rdquo; để xác nhận.</p>
        <p>⏱️ Hệ thống tự động kiểm tra mỗi 10 giây.</p>
      </div>
    </div>
  );
}
