import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from './context/AuthContext';
import { AudioProvider } from './context/AudioContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/AppShell';

export const metadata: Metadata = {
  title: 'WebNhac - Nền Tảng Nghe Nhạc Trực Tuyến Đỉnh Cao',
  description: 'Trải nghiệm nghe nhạc trực tuyến chất lượng cao, cập nhật bảng xếp hạng hot nhất và những ca khúc mới nhất từ nghệ sĩ yêu thích của bạn.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="dark">
      <body className="bg-[#090d16] text-slate-100 antialiased min-h-screen">
        <AuthProvider>
          <ToastProvider>
            <AudioProvider>
              <AppShell>{children}</AppShell>
            </AudioProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

