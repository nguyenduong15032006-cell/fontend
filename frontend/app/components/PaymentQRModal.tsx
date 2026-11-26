'use client';

import React, { useState, useEffect } from 'react';
import {
  XMarkIcon,
  CheckIcon,
  DocumentDuplicateIcon,
  QrCodeIcon,
  SparklesIcon,
  ShieldCheckIcon,
  ArrowPathIcon
} from '@heroicons/react/24/solid';
import { BoltIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';

export interface PlanItem {
  id: string;
  name: string;
  price: number;
  period: string;
}

interface PaymentQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: PlanItem | null;
  onSuccess?: () => void;
}

export default function PaymentQRModal({
  isOpen,
  onClose,
  plan,
  onSuccess
}: PaymentQRModalProps) {
  const { user, upgradeToVip } = useAuth();
  const [method, setMethod] = useState<'vietqr' | 'momo' | 'vnpay'>('vietqr');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(15 * 60); // 15 mins
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  // 15-minute countdown timer
  useEffect(() => {
    if (!isOpen) {
      setTimeLeft(15 * 60);
      setIsVerifying(false);
      setIsSuccess(false);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen || !plan) return null;

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const bankName = 'MB Bank (Quân Đội)';
  const bankBin = '970422';
  const accountNumber = '0388999999';
  const accountHolder = 'MELODIX MUSIC STUDIO';
  const transferContent = `VIP ${user?.username || user?.name?.replace(/\s+/g, '') || 'USER'}`;
  const amountStr = plan.price.toLocaleString('vi-VN');

  // Dynamic VietQR generator URL
  const vietQrUrl = `https://api.vietqr.io/image/${bankBin}-${accountNumber}-compact2.jpg?amount=${plan.price}&addInfo=${encodeURIComponent(
    transferContent
  )}&accountName=${encodeURIComponent(accountHolder)}`;

  const handleConfirmPayment = async () => {
    setIsVerifying(true);
    // Simulate payment verification delay
    setTimeout(async () => {
      const months = plan.id === 'premium_year' ? 12 : 1;
      const success = await upgradeToVip('premium', months);
      setIsVerifying(false);
      setIsSuccess(true);
      if (onSuccess) onSuccess();

      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 2500);
    }, 1500);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#060a0f]/85 backdrop-blur-2xl flex items-center justify-center p-4 animate-in fade-in duration-200 select-none overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#0d141e] border border-[#1b2738] rounded-3xl p-6 sm:p-8 shadow-2xl text-white shadow-emerald-950/20 my-8"
      >
        {/* Glow ambient */}
        <div className="absolute -top-20 -right-20 w-52 h-52 bg-[#0df580]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-52 h-52 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-[#141e2b] hover:bg-[#1e2d40] border border-[#223247] text-slate-400 hover:text-white transition cursor-pointer"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>

        {isSuccess ? (
          /* SUCCESS STATE */
          <div className="py-12 text-center space-y-4 animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 text-[#090d12] flex items-center justify-center shadow-xl shadow-amber-400/30 animate-bounce">
              <SparklesIcon className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black text-white">XÁC NHẬN THÀNH CÔNG!</h2>
            <p className="text-sm text-[#0df580] font-bold">
              Chúc mừng bạn đã chính thức trở thành Hội Viên VIP của Melodix!
            </p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Huy hiệu VIP hoàng gia đã được kích hoạt trên tài khoản của bạn. Đang chuyển hướng...
            </p>
          </div>
        ) : (
          /* NORMAL PAYMENT STATE */
          <div className="space-y-6">
            {/* Header info */}
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-black uppercase tracking-wider mb-2">
                <BoltIcon className="w-3.5 h-3.5 text-amber-400" />
                NÂNG CẤP HỘI VIÊN VIP
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Thanh Toán {plan.name}
              </h2>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl sm:text-3xl font-black text-[#0df580]">
                  {amountStr} đ
                </span>
                <span className="text-xs text-slate-400 font-semibold">/ {plan.period}</span>
              </div>
            </div>

            {/* Method Tabs */}
            <div className="grid grid-cols-3 gap-2 p-1 bg-[#121b27] border border-[#1d2a3a] rounded-2xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setMethod('vietqr')}
                className={`py-2 px-1 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  method === 'vietqr'
                    ? 'bg-[#0df580] text-[#080c10] shadow-md shadow-[#0df580]/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <QrCodeIcon className="w-4 h-4" />
                VietQR 24/7
              </button>
              <button
                type="button"
                onClick={() => setMethod('momo')}
                className={`py-2 px-1 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  method === 'momo'
                    ? 'bg-[#d82d8b] text-white shadow-md shadow-[#d82d8b]/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Ví MoMo
              </button>
              <button
                type="button"
                onClick={() => setMethod('vnpay')}
                className={`py-2 px-1 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  method === 'vnpay'
                    ? 'bg-[#005baa] text-white shadow-md shadow-[#005baa]/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                VNPay
              </button>
            </div>

            {/* QR Card & Bank Information */}
            <div className="bg-[#121c27] border border-[#1e2e42] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5">
              {/* QR Image Box */}
              <div className="relative w-44 h-44 sm:w-48 sm:h-48 bg-white p-2.5 rounded-2xl shrink-0 shadow-xl overflow-hidden flex items-center justify-center">
                {method === 'vietqr' ? (
                  <img
                    src={vietQrUrl}
                    alt="VietQR Mã Thanh Toán"
                    className="w-full h-full object-contain"
                  />
                ) : method === 'momo' ? (
                  <img
                    src={vietQrUrl}
                    alt="MoMo QR"
                    className="w-full h-full object-contain ring-4 ring-[#d82d8b]/20 rounded-lg"
                  />
                ) : (
                  <img
                    src={vietQrUrl}
                    alt="VNPay QR"
                    className="w-full h-full object-contain ring-4 ring-[#005baa]/20 rounded-lg"
                  />
                )}
              </div>

              {/* Transfer Details with One-Touch Copy */}
              <div className="w-full space-y-2.5 text-xs">
                {/* Bank Name */}
                <div className="flex items-center justify-between pb-1.5 border-b border-[#1c293a]">
                  <span className="text-slate-400">Ngân hàng</span>
                  <span className="font-bold text-white text-right">{bankName}</span>
                </div>

                {/* Account Number */}
                <div className="flex items-center justify-between pb-1.5 border-b border-[#1c293a]">
                  <span className="text-slate-400">Số tài khoản</span>
                  <button
                    onClick={() => copyToClipboard(accountNumber, 'accountNumber')}
                    className="flex items-center gap-1 font-mono font-black text-[#0df580] hover:underline cursor-pointer"
                  >
                    {accountNumber}
                    {copiedField === 'accountNumber' ? (
                      <CheckIcon className="w-3.5 h-3.5 text-white" />
                    ) : (
                      <DocumentDuplicateIcon className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Account Name */}
                <div className="flex items-center justify-between pb-1.5 border-b border-[#1c293a]">
                  <span className="text-slate-400">Chủ tài khoản</span>
                  <span className="font-bold text-white text-right">{accountHolder}</span>
                </div>

                {/* Amount */}
                <div className="flex items-center justify-between pb-1.5 border-b border-[#1c293a]">
                  <span className="text-slate-400">Số tiền</span>
                  <button
                    onClick={() => copyToClipboard(String(plan.price), 'amount')}
                    className="flex items-center gap-1 font-mono font-black text-amber-300 hover:underline cursor-pointer"
                  >
                    {amountStr} đ
                    {copiedField === 'amount' ? (
                      <CheckIcon className="w-3.5 h-3.5 text-white" />
                    ) : (
                      <DocumentDuplicateIcon className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Transfer Content */}
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-slate-400">Nội dung CK</span>
                  <button
                    onClick={() => copyToClipboard(transferContent, 'content')}
                    className="flex items-center gap-1 font-mono font-black text-[#0df580] bg-[#1a2838] px-2 py-0.5 rounded-lg border border-[#273d55] hover:bg-[#203247] cursor-pointer"
                  >
                    {transferContent}
                    {copiedField === 'content' ? (
                      <CheckIcon className="w-3 h-3 text-white" />
                    ) : (
                      <DocumentDuplicateIcon className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Countdown notice */}
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#101824] border border-[#1b2636] text-[11px]">
              <span className="text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0df580] animate-pulse" />
                Mã QR có hiệu lực trong:
              </span>
              <span className="font-mono font-bold text-amber-300">{formatTimer(timeLeft)}</span>
            </div>

            {/* Confirmation Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmPayment}
                disabled={isVerifying}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#0df580] to-[#04d66c] hover:from-[#38f895] hover:to-[#0df580] text-[#080c10] font-black text-sm tracking-wide transition shadow-lg shadow-[#0df580]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isVerifying ? (
                  <>
                    <ArrowPathIcon className="w-4 h-4 animate-spin" />
                    Đang kiểm tra giao dịch...
                  </>
                ) : (
                  <>
                    <ShieldCheckIcon className="w-5 h-5" />
                    Tôi đã chuyển khoản thành công
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl text-slate-400 hover:text-white font-semibold text-xs transition cursor-pointer"
              >
                Hủy giao dịch
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
