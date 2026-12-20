'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ArrowLeftIcon, IdentificationIcon, PhotoIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { SparklesIcon, BoltIcon, CheckCircleIcon } from '@heroicons/react/24/solid';

export default function PersonalInformationPage() {
  const { user, token, isAuthenticated, updateUser, isVip, premiumExpiresAt } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
  const avatarSrc = avatarPreview.startsWith('/') ? `${apiUrl}${avatarPreview}` : avatarPreview;

  useEffect(() => {
    setName(user?.name || '');
    setAvatarPreview(user?.avatar || '');
  }, [user]);

  useEffect(() => {
    if (!avatarPreview.startsWith('blob:')) return;
    return () => URL.revokeObjectURL(avatarPreview);
  }, [avatarPreview]);

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setAvatar(file);
    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || !name.trim()) {
      setError('Vui lòng nhập tên hiển thị.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const body = new FormData();
      body.append('name', name.trim());
      if (avatar) body.append('avatar', avatar);

      const response = await fetch(`${apiUrl}/users/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Không thể cập nhật thông tin cá nhân');
      }

      updateUser({
        name: data.name || data.username,
        username: data.username,
        email: data.email,
        avatar: data.avatar
      });
      setAvatar(null);
      setSuccess('Thông tin cá nhân đã được cập nhật.');
      showToast('Đã cập nhật thông tin cá nhân!', 'success');
    } catch (saveError) {
      console.error('Không thể cập nhật thông tin cá nhân:', saveError);
      setError(saveError instanceof Error ? saveError.message : 'Không thể cập nhật thông tin cá nhân');
    } finally {
      setSaving(false);
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="rounded-3xl border border-[#1b2533] bg-[#10161f] px-6 py-14 text-center">
        <IdentificationIcon className="mx-auto h-10 w-10 text-[#0df580]" />
        <h1 className="mt-4 text-xl font-bold text-white">Đăng nhập để xem thông tin cá nhân</h1>
        <Link href="/login" className="mt-5 inline-flex rounded-full bg-[#0df580] px-5 py-2.5 text-sm font-bold text-[#080c10] transition hover:bg-[#38f895]">
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/" className="inline-flex items-center gap-2 text-sm text-[#8ea0b4] transition hover:text-[#0df580]">
        <ArrowLeftIcon className="h-4 w-4" />
        Quay lại trang chủ
      </Link>

      <section className="overflow-hidden rounded-3xl border border-[#1b2533] bg-[#10161f] shadow-xl">
        <div className="border-b border-[#1b2533] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0df580]/10 text-[#0df580]">
                <IdentificationIcon className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-black text-white">Thông tin cá nhân</h1>
                  {isVip && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-md shadow-amber-500/20">
                      👑 VIP MEMBER
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-[#8ea0b4]">Quản lý thông tin hiển thị và gói hội viên của bạn.</p>
              </div>
            </div>

            <Link
              href="/goi-cuoc"
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition shadow-lg ${
                isVip
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 hover:brightness-110 shadow-amber-500/20'
                  : 'bg-[#0df580] text-slate-950 hover:bg-[#38f895] shadow-[#0df580]/20'
              }`}
            >
              <BoltIcon className="w-3.5 h-3.5" />
              {isVip ? 'Gia hạn gói VIP' : 'Nâng cấp VIP ngay'}
            </Link>
          </div>

          {/* Membership Tier Card */}
          <div className="mt-6">
            {isVip ? (
              <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-amber-600/15 p-5 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative z-10">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <SparklesIcon className="w-5 h-5 text-amber-400 animate-pulse" />
                      <span className="text-xs font-black uppercase tracking-widest text-amber-300">
                        Đặc Quyền Thành Viên
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-white flex items-center gap-2">
                      👑 Gói Hội Viên VIP Hoàng Gia
                    </h3>
                    <p className="text-xs text-amber-200/80">
                      {premiumExpiresAt
                        ? `Thời hạn đến: ${new Date(premiumExpiresAt).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' })}`
                        : 'Thời hạn: Vĩnh viễn (Đặc quyền trọn đời)'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] font-bold text-amber-100">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/30 px-3 py-1">
                      <CheckCircleIcon className="w-3.5 h-3.5 text-amber-400" /> Lossless Hi-Res 24-bit
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/30 px-3 py-1">
                      <CheckCircleIcon className="w-3.5 h-3.5 text-amber-400" /> Không quảng cáo
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/30 px-3 py-1">
                      <CheckCircleIcon className="w-3.5 h-3.5 text-amber-400" /> Tải nhạc vô hạn
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#233144] bg-[#0c1219] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#8ea0b4] uppercase tracking-wider">Gói hiện tại</p>
                  <p className="text-sm font-bold text-white mt-0.5">Tài khoản Thường (Miễn phí)</p>
                  <p className="text-xs text-[#6b7c93] mt-0.5">Giới hạn chất lượng MP3 128kbps, có quảng cáo khi nghe.</p>
                </div>
                <Link
                  href="/goi-cuoc"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-xs font-black hover:brightness-110 transition shadow-md shadow-amber-500/20 shrink-0"
                >
                  <SparklesIcon className="w-3.5 h-3.5" />
                  Mở khóa VIP chỉ từ 29k/tháng
                </Link>
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-8">
          {error && (
            <p role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              {success}
            </p>
          )}

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className={`flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-[#1a2330] ${
              isVip ? 'border-amber-400 ring-4 ring-amber-400/30 shadow-xl shadow-amber-400/25' : 'border-[#0df580]/40'
            }`}>
              {avatarPreview ? (
                <img src={avatarSrc} alt="Ảnh đại diện" className="h-full w-full object-cover" />
              ) : (
                <PhotoIcon className="h-9 w-9 text-[#6b7c93]" />
              )}
            </div>
            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#27374b] px-4 py-2.5 text-sm font-bold text-white transition hover:border-[#0df580]/50 hover:text-[#0df580]">
                <PhotoIcon className="h-4 w-4" />
                Chọn ảnh đại diện
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={handleAvatarChange}
                />
              </label>
              <p className="mt-2 text-xs text-[#6b7c93]">Chấp nhận ảnh JPG, PNG, WEBP hoặc GIF.</p>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="profile-name" className="block text-xs font-bold uppercase tracking-wider text-[#8ea0b4]">
              Tên hiển thị
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={80}
              className="w-full rounded-xl border border-[#27374b] bg-[#090d11] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0df580]"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="profile-email" className="block text-xs font-bold uppercase tracking-wider text-[#8ea0b4]">
              Email
            </label>
            <input
              id="profile-email"
              type="email"
              value={user.email}
              readOnly
              className="w-full cursor-not-allowed rounded-xl border border-[#1b2533] bg-[#151c26] px-4 py-3 text-sm text-[#6b7c93] outline-none"
            />
            <p className="text-xs text-[#6b7c93]">Email hiện chưa thể thay đổi.</p>
          </div>

          <div className="flex justify-end border-t border-[#1b2533] pt-5">
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="rounded-full bg-[#0df580] px-6 py-3 text-sm font-black text-[#080c10] shadow-lg shadow-[#0df580]/15 transition hover:bg-[#38f895] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </section>

      {/* Bảo mật & Đổi mật khẩu */}
      <section className="overflow-hidden rounded-3xl border border-[#1b2533] bg-[#10161f] shadow-xl">
        <div className="border-b border-[#1b2533] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0df580]/10 text-[#0df580]">
              <LockClosedIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">
                {user.hasPassword === false ? 'Thiết lập mật khẩu đăng nhập' : 'Đổi mật khẩu'}
              </h2>
              <p className="mt-1 text-sm text-[#8ea0b4]">
                {user.hasPassword === false
                  ? 'Tài khoản của bạn hiện đăng nhập bằng Google. Hãy tạo mật khẩu riêng để có thể đăng nhập bằng Email.'
                  : 'Cập nhật mật khẩu định kỳ để bảo vệ tài khoản của bạn.'}
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setPasswordError('');
            setPasswordSuccess('');

            if (newPassword.length < 6) {
              setPasswordError('Mật khẩu mới phải có ít nhất 6 ký tự.');
              return;
            }
            if (newPassword !== confirmNewPassword) {
              setPasswordError('Mật khẩu xác nhận không khớp.');
              return;
            }

            setChangingPassword(true);
            try {
              const res = await fetch(`${apiUrl}/users/change-password`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                  currentPassword: user.hasPassword === false ? undefined : currentPassword,
                  newPassword
                })
              });
              const data = await res.json();
              if (!res.ok) {
                throw new Error(data.message || 'Không thể đổi mật khẩu');
              }

              updateUser({ hasPassword: true });
              setCurrentPassword('');
              setNewPassword('');
              setConfirmNewPassword('');
              setPasswordSuccess(data.message || 'Đổi mật khẩu thành công!');
              showToast('Đổi mật khẩu thành công!', 'success');
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Không thể đổi mật khẩu';
              setPasswordError(msg);
            } finally {
              setChangingPassword(false);
            }
          }}
          className="space-y-5 p-6 sm:p-8"
        >
          {passwordError && (
            <p role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {passwordError}
            </p>
          )}
          {passwordSuccess && (
            <p role="status" className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              {passwordSuccess}
            </p>
          )}

          {user.hasPassword !== false && (
            <div className="space-y-2">
              <label htmlFor="current-password" className="block text-xs font-bold uppercase tracking-wider text-[#8ea0b4]">
                Mật khẩu hiện tại
              </label>
              <input
                id="current-password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#27374b] bg-[#090d11] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0df580]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="new-password" className="block text-xs font-bold uppercase tracking-wider text-[#8ea0b4]">
                Mật khẩu mới
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Ít nhất 6 ký tự"
                className="w-full rounded-xl border border-[#27374b] bg-[#090d11] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0df580]"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="confirm-new-password" className="block text-xs font-bold uppercase tracking-wider text-[#8ea0b4]">
                Xác nhận mật khẩu mới
              </label>
              <input
                id="confirm-new-password"
                type="password"
                required
                minLength={6}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full rounded-xl border border-[#27374b] bg-[#090d11] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0df580]"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-[#1b2533] pt-5">
            <button
              type="submit"
              disabled={changingPassword || !newPassword || !confirmNewPassword}
              className="rounded-full bg-[#162230] hover:bg-[#0df580] text-white hover:text-[#080c10] border border-[#27374b] hover:border-[#0df580] px-6 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {changingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
