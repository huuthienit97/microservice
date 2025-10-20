'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { challengeService, RegistrationRequest } from '@/lib/challenge.service';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  challenge: {
    id: string;
    title: string;
    entryFee: number;
    isFreeContest: boolean;
  };
  onSuccess: (paymentUrl?: string) => void;
}

export default function PaymentModal({ isOpen, onClose, challenge, onSuccess }: PaymentModalProps) {
  const t = useTranslations('Challenge');
  const [paymentMethod, setPaymentMethod] = useState<'USDC' | 'USDT'>('USDC');
  const [network, setNetwork] = useState<'mainnet' | 'testnet'>('mainnet');
  const [walletAddress, setWalletAddress] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      // Validate wallet address
      if (!challenge.isFreeContest && !walletAddress) {
        throw new Error('Vui lòng nhập địa chỉ ví');
      }

      if (walletAddress && !/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
        throw new Error('Địa chỉ ví không hợp lệ');
      }

      const registrationData: RegistrationRequest = {
        fullName: 'Unknown User',
        introduction: `Payment method: ${challenge.isFreeContest ? 'FREE' : paymentMethod}${walletAddress ? `, Wallet: ${walletAddress}` : ''}${network ? `, Network: ${network}` : ''}`,
        referralCode: referralCode || undefined,
      };

      const result = await challengeService.registerForChallenge(
        challenge.id,
        registrationData
      );

      // Registration successful
      onSuccess();

      onClose();
    } catch (err: any) {
      setError(err.message || 'Đăng ký thất bại');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
          Đăng ký tham gia
        </h2>

        <div className="mb-4">
          <h3 className="font-semibold text-gray-900 dark:text-white">{challenge.title}</h3>
          {!challenge.isFreeContest && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Phí tham gia: ${challenge.entryFee}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!challenge.isFreeContest && (
            <>
              {/* Network Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Chọn mạng
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNetwork('mainnet')}
                    className={`px-4 py-2 rounded-lg border-2 transition-all ${
                      network === 'mainnet'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="font-medium">Mainnet</div>
                    <div className="text-xs opacity-75">Polygon Network</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNetwork('testnet')}
                    className={`px-4 py-2 rounded-lg border-2 transition-all ${
                      network === 'testnet'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="font-medium">Testnet</div>
                    <div className="text-xs opacity-75">Mumbai Testnet</div>
                  </button>
                </div>
              </div>

              {/* Payment Method Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Phương thức thanh toán
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('USDC')}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      paymentMethod === 'USDC'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    <div className="font-semibold">USDC</div>
                    <div className="text-xs text-gray-500">USD Coin</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('USDT')}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      paymentMethod === 'USDT'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    <div className="font-semibold">USDT</div>
                    <div className="text-xs text-gray-500">Tether</div>
                  </button>
                </div>
              </div>

              {/* Wallet Address */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Địa chỉ ví Ethereum
                </label>
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder="0x..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                           focus:ring-2 focus:ring-blue-500"
                  required={!challenge.isFreeContest}
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Ví này sẽ được sử dụng để thanh toán phí tham gia
                </p>
              </div>
            </>
          )}

          {/* Referral Code */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Mã giới thiệu (tùy chọn)
            </label>
            <input
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              placeholder="Nhập mã giới thiệu"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                       focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Payment Info */}
          {!challenge.isFreeContest && (
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
                Thông tin thanh toán
              </h4>
              <ul className="text-sm text-blue-800 dark:text-blue-400 space-y-1">
                <li>• Phí tham gia: ${challenge.entryFee} {paymentMethod}</li>
                <li>• Thanh toán qua blockchain Ethereum</li>
                <li>• Xác nhận trong 1-3 phút</li>
                <li>• Hoàn tiền nếu hủy trước khi bắt đầu</li>
              </ul>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 
                       text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 
                       dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg 
                       hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Đang xử lý...
                </span>
              ) : (
                challenge.isFreeContest ? 'Đăng ký miễn phí' : 'Tiến hành thanh toán'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
