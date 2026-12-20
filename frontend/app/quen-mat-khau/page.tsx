'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '../context/ToastContext';
import { KeyIcon, EnvelopeIcon, ArrowLeftIcon, CheckCircleIcon } from '@heroicons/react/24/solid';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    setLoading(true);

    try {
      const res = await fetch(`${apiUrl}/users/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Không thể gửi mã OTP');
      }
      setStatusMessage(data.message || 'Mã OTP 6 số đã được gửi tới email của bạn!');
      showToast('Đã gửi mã OTP qua email!', 'success');
      setStep('reset');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể gửi mã OTP';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/users/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim(),
          newPassword
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Không thể đặt lại mật khẩu');
      }
      showToast('Đặt lại mật khẩu thành công! Hãy đăng nhập ngay.', 'success');
      router.push('/login');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể đặt lại mật khẩu';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900/60 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl space-y-6">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-[#0df580] transition"
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          Quay lại đăng nhập
        </Link>

        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0df580] to-teal-300 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-[#0df580]/20">
            {step === 'email' ? (
              <EnvelopeIcon className="w-6 h-6 text-slate-950" />
            ) : (
              <KeyIcon className="w-6 h-6 text-slate-950" />
            )}
          </div>
          <h1 className="text-2xl font-black text-white">
            {step === 'email' ? 'Quên Mật Khẩu' : 'Xác Nhận OTP & Đổi Mật Khẩu'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {step === 'email'
              ? 'Nhập email đã đăng ký để nhận mã xác thực 6 chữ số'
              : `Nhập mã OTP vừa gửi về ${email} và tạo mật khẩu mới`}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        {statusMessage && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircleIcon className="w-4 h-4 shrink-0 text-[#0df580]" />
            <span>{statusMessage}</span>
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Email tài khoản
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-slate-800/60 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#0df580] transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="w-full py-3.5 bg-[#0df580] hover:bg-[#38f895] text-slate-950 font-black text-sm rounded-xl transition shadow-lg shadow-[#0df580]/20 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Đang gửi mã OTP...' : 'Gửi Mã Xác Thực Qua Email'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Mã OTP (6 chữ số)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full px-4 py-3 bg-slate-800/60 border border-slate-700 rounded-xl text-center font-mono text-lg tracking-[0.4em] text-[#0df580] placeholder-slate-500 focus:outline-none focus:border-[#0df580] transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Ít nhất 6 ký tự"
                className="w-full px-4 py-3 bg-slate-800/60 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#0df580] transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Xác nhận mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full px-4 py-3 bg-slate-800/60 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#0df580] transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otp.length < 6}
              className="w-full py-3.5 bg-[#0df580] hover:bg-[#38f895] text-slate-950 font-black text-sm rounded-xl transition shadow-lg shadow-[#0df580]/20 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Đang cập nhật...' : 'Xác Nhận Đặt Lại Mật Khẩu'}
            </button>

            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-white transition cursor-pointer"
            >
              Gửi lại mã hoặc đổi email khác
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
