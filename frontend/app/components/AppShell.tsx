'use client';

import React, { useState, useEffect, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import Header from './Header';
import AudioPlayer from './AudioPlayer';
import FullscreenPlayer from './FullscreenPlayer';
import LyricsModal from './LyricsModal';
import QueueDrawer from './QueueDrawer';
import SleepTimerModal from './SleepTimerModal';

export default function AppShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  // Auto-close mobile sidebar whenever route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Close mobile sidebar on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="flex min-h-screen">
      {/* Cột trái: Sidebar (Drawer trên Mobile, Cố định trên Desktop >= lg) */}
      <Sidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Khu vực nội dung chính */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen pb-28 min-w-0">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Trình phát nhạc toàn cục cố định dưới cùng */}
      <AudioPlayer />

      {/* Trình phát toàn màn hình Immersive */}
      <FullscreenPlayer />

      {/* Popup xem lời bài hát */}
      <LyricsModal />

      {/* Ngăn kéo hàng đợi phát nhạc */}
      <QueueDrawer />

      {/* Popup hẹn giờ tắt nhạc */}
      <SleepTimerModal />
    </div>
  );
}
