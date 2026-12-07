'use client';

import React from 'react';
import { useAudio } from '../context/AudioContext';
import {
  XMarkIcon,
  MoonIcon,
  ClockIcon,
  CheckIcon,
  PlusIcon,
  MusicalNoteIcon
} from '@heroicons/react/24/solid';

const formatSecondsToTime = (seconds: number) => {
  if (isNaN(seconds) || seconds <= 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

export default function SleepTimerModal() {
  const {
    sleepTimerOption,
    sleepTimerSeconds,
    showSleepTimerModal,
    setShowSleepTimerModal,
    setSleepTimer,
    cancelSleepTimer,
    addFiveMinutesToSleepTimer,
    currentSong
  } = useAudio();

  if (!showSleepTimerModal) return null;

  const isTimerActive = sleepTimerOption !== 'off';

  const timerOptions: Array<{ id: '15' | '30' | '45' | '60' | 'end_of_song'; label: string; desc: string }> = [
    { id: '15', label: '15 phút', desc: 'Nghe nhẹ nhàng trước khi ngủ' },
    { id: '30', label: '30 phút', desc: 'Khoảng thời gian lý tưởng' },
    { id: '45', label: '45 phút', desc: 'Thư giãn sâu cùng âm nhạc' },
    { id: '60', label: '60 phút', desc: 'Tự động tắt sau 1 giờ' },
    { id: 'end_of_song', label: 'Hết bài hát hiện tại', desc: 'Dừng ngay khi ca khúc này kết thúc' }
  ];

  return (
    <div
      onClick={() => setShowSleepTimerModal(false)}
      className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-in fade-in duration-200 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[360px] bg-[#0c1219]/95 backdrop-blur-2xl border border-[#1c2a3c] rounded-3xl shadow-2xl shadow-black/80 p-5 space-y-4 animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#172230]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0df580]/15 border border-[#0df580]/30 flex items-center justify-center text-[#0df580]">
              <MoonIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                Hẹn Giờ Tắt Nhạc
              </h3>
              <p className="text-[11px] text-[#6b7c93]">Tự động mờ dần và dừng phát</p>
            </div>
          </div>

          <button
            onClick={() => setShowSleepTimerModal(false)}
            aria-label="Đóng hẹn giờ"
            className="p-1.5 rounded-xl bg-[#141e2b] hover:bg-[#1c2a3d] text-[#6b7c93] hover:text-white transition cursor-pointer"
          >
            <XMarkIcon className="w-4 h-4 stroke-[2]" />
          </button>
        </div>

        {/* Active Countdown Card (if running) */}
        {isTimerActive && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#101924] to-[#0c131d] border border-[#0df580]/40 shadow-lg text-center space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono font-bold tracking-widest text-[#0df580] uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0df580] animate-ping" />
              ĐANG ĐẾM NGƯỢC
            </div>

            {sleepTimerOption === 'end_of_song' ? (
              <div className="py-2 space-y-1">
                <MusicalNoteIcon className="w-6 h-6 text-[#0df580] mx-auto animate-bounce" />
                <p className="text-sm font-bold text-white">Tắt sau khi hết bài này</p>
                <p className="text-xs text-[#6b7c93] truncate max-w-[260px] mx-auto">
                  {currentSong?.title || 'Ca khúc đang phát'}
                </p>
              </div>
            ) : (
              <div className="py-1">
                <span className="text-3xl font-black font-mono tracking-wider text-[#0df580] drop-shadow-[0_0_12px_rgba(13,245,128,0.4)]">
                  {formatSecondsToTime(sleepTimerSeconds || 0)}
                </span>
                <p className="text-[10px] text-[#6b7c93] mt-1">
                  Nhạc sẽ nhỏ dần trong 15 giây cuối rồi tắt hẳn
                </p>
              </div>
            )}

            {/* Quick Actions for active timer */}
            <div className="flex items-center justify-center gap-2 pt-2 border-t border-[#1b2838]">
              {sleepTimerOption !== 'end_of_song' && (
                <button
                  type="button"
                  onClick={addFiveMinutesToSleepTimer}
                  className="px-3 py-1.5 rounded-xl bg-[#152230] hover:bg-[#1f3145] text-xs font-bold text-[#0df580] border border-[#23374d] transition flex items-center gap-1 cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                  + 5 phút
                </button>
              )}
              <button
                type="button"
                onClick={cancelSleepTimer}
                className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-xs font-bold text-red-400 border border-red-500/30 transition cursor-pointer"
              >
                Hủy hẹn giờ
              </button>
            </div>
          </div>
        )}

        {/* Options List */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-mono font-bold tracking-widest text-[#55677d] uppercase px-1">
            {isTimerActive ? 'ĐỔI THỜI GIAN HẸN GIỜ' : 'CHỌN THỜI GIAN TẮT'}
          </p>

          {timerOptions.map((opt) => {
            const isSelected = sleepTimerOption === opt.id;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSleepTimer(opt.id)}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl transition text-left cursor-pointer border ${
                  isSelected
                    ? 'bg-[#121c27] border-[#0df580]/50 shadow-sm'
                    : 'bg-[#0e1520]/60 hover:bg-[#121a26] border-[#182332] hover:border-[#223348]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#0df580] text-slate-950 font-black'
                        : 'bg-[#15202c] text-[#6b7c93]'
                    }`}
                  >
                    {opt.id === 'end_of_song' ? (
                      <MusicalNoteIcon className="w-3.5 h-3.5" />
                    ) : (
                      <ClockIcon className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div>
                    <p
                      className={`text-xs font-bold ${
                        isSelected ? 'text-[#0df580]' : 'text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </p>
                    <p className="text-[10px] text-[#55677d]">{opt.desc}</p>
                  </div>
                </div>

                {isSelected && (
                  <CheckIcon className="w-4 h-4 text-[#0df580] stroke-[2.5] shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="pt-2 text-center text-[10px] text-[#55677d] border-t border-[#15202c]">
          <span>Giai điệu êm dịu đồng hành cùng giấc ngủ của bạn</span>
        </div>
      </div>
    </div>
  );
}
