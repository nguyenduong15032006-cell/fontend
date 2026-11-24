'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAudio, getFallbackLyrics } from '../context/AudioContext';
import {
  XMarkIcon,
  PlayIcon,
  PauseIcon,
  ForwardIcon,
  BackwardIcon,
  SparklesIcon,
  MusicalNoteIcon,
  ArrowsPointingOutIcon
} from '@heroicons/react/24/solid';
import {
  MicrophoneIcon,
  DocumentTextIcon,
  AdjustmentsHorizontalIcon
} from '@heroicons/react/24/outline';

interface LyricLine {
  id: number;
  time: number;
  formattedTime: string;
  text: string;
}

const formatSeconds = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
};

export default function LyricsModal() {
  const {
    currentSong,
    showLyrics,
    setShowLyrics,
    currentTime,
    duration,
    isPlaying,
    togglePlay,
    nextSong,
    prevSong,
    seek
  } = useAudio();

  const [viewMode, setViewMode] = useState<'karaoke' | 'full'>('karaoke');
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [syncOffset, setSyncOffset] = useState<number>(0); // Sync offset in seconds
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Restore sync offset from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('melodix_lyrics_offset');
      if (saved) setSyncOffset(parseFloat(saved) || 0);
    } catch (e) {}
  }, []);

  const adjustOffset = (delta: number) => {
    setSyncOffset((prev) => {
      const updated = Math.round((prev + delta) * 10) / 10;
      try {
        localStorage.setItem('melodix_lyrics_offset', String(updated));
      } catch (e) {}
      return updated;
    });
  };

  const resetOffset = () => {
    setSyncOffset(0);
    try {
      localStorage.removeItem('melodix_lyrics_offset');
    } catch (e) {}
  };

  // Effective playback time taking user sync offset into account
  const effectiveTime = Math.max(0, currentTime + syncOffset);

  // Parse lyrics into synced lines with precise timing
  const parsedLines: LyricLine[] = useMemo(() => {
    if (!currentSong) return [];

    // 1. Check if structured lines exist from database
    const dbLines = currentSong.lines || currentSong.lyricsData?.lines;
    if (Array.isArray(dbLines) && dbLines.length > 0) {
      // If the first line is set at 0s, apply a natural 12s intro shift so it doesn't trigger during intro music
      const needsIntroShift = (Number(dbLines[0].time) || 0) === 0 && (duration > 30 || !duration);
      const shift = needsIntroShift ? 12 : 0;

      return dbLines.map((l: any, idx: number) => {
        const time = Math.max(0, (Number(l.time) || 0) + shift);
        return {
          id: idx,
          time,
          formattedTime: formatSeconds(time),
          text: String(l.text || '').trim()
        };
      }).filter((l) => l.text.length > 0);
    }

    // 2. Parse raw string (either from database or high-precision LRC fallback)
    const rawLyrics = currentSong.lyrics || getFallbackLyrics(currentSong.title, currentSong._id);
    if (!rawLyrics) return [];

    const rawArray = rawLyrics.split('\n').map((l) => l.trim()).filter(Boolean);
    const hasLrcTimestamps = rawArray.some((l) => /^\[\d{2}:\d{2}/.test(l));

    if (hasLrcTimestamps) {
      // Parse LRC format [mm:ss.xx]
      const lines: LyricLine[] = [];
      let count = 0;
      rawArray.forEach((line) => {
        const match = line.match(/^\[(\d{2}):(\d{2}(?:\.\d+)?)\](.*)$/);
        if (match) {
          const mins = parseInt(match[1], 10);
          const secs = parseFloat(match[2]);
          const text = match[3].trim();
          if (text) {
            const time = mins * 60 + secs;
            lines.push({
              id: count++,
              time,
              formattedTime: formatSeconds(time),
              text
            });
          }
        }
      });
      return lines.sort((a, b) => a.time - b.time);
    }

    // 3. Fallback for plain text: Natural human vocal pacing (5.2s per line, with 12s intro)
    const introDelay = 12;
    const lineCadence = 5.5; // Natural vocal cadence per sung line
    return rawArray.map((text, idx) => {
      const time = Math.round(introDelay + idx * lineCadence);
      return {
        id: idx,
        time,
        formattedTime: formatSeconds(time),
        text
      };
    });
  }, [currentSong, duration]);

  // Determine active line index based on effectiveTime
  const activeIndex = useMemo(() => {
    if (!parsedLines.length) return -1;
    let index = -1;
    for (let i = 0; i < parsedLines.length; i++) {
      if (effectiveTime >= parsedLines[i].time) {
        index = i;
      } else {
        break;
      }
    }
    return index;
  }, [parsedLines, effectiveTime]);

  // Check if music is currently in intro delay
  const isIntroMusic = useMemo(() => {
    if (!parsedLines.length) return false;
    return effectiveTime < parsedLines[0].time;
  }, [parsedLines, effectiveTime]);

  const introSecondsLeft = useMemo(() => {
    if (!parsedLines.length || !isIntroMusic) return 0;
    return Math.max(1, Math.ceil(parsedLines[0].time - effectiveTime));
  }, [parsedLines, effectiveTime, isIntroMusic]);

  // Auto-scroll to keep active line centered
  useEffect(() => {
    if (!showLyrics || viewMode !== 'karaoke' || isUserScrolling) return;

    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }, [activeIndex, showLyrics, viewMode, isUserScrolling]);

  // Handle user manual scroll: pause auto-scroll temporarily for 3 seconds
  const handleScroll = () => {
    setIsUserScrolling(true);
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => {
      setIsUserScrolling(false);
    }, 3000);
  };

  if (!showLyrics || !currentSong) return null;

  const artistName =
    typeof currentSong.artist === 'object' ? currentSong.artist?.name : currentSong.artist;

  const fontClasses = {
    sm: 'text-lg sm:text-xl py-3',
    md: 'text-xl sm:text-2xl md:text-3xl py-4',
    lg: 'text-2xl sm:text-3xl md:text-4xl py-5'
  }[fontSize];

  return (
    <div
      onClick={() => setShowLyrics(false)}
      className="fixed inset-0 z-50 bg-[#060a0e]/95 backdrop-blur-3xl flex flex-col animate-in fade-in duration-300 select-none overflow-hidden"
    >
      {/* Background ambient lighting matching album cover */}
      <div
        className="absolute inset-0 opacity-15 bg-cover bg-center blur-3xl pointer-events-none transform scale-125"
        style={{
          backgroundImage: `url(${
            currentSong.coverImage ||
            'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=400&q=80'
          })`
        }}
      />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-[#0df580]/5 rounded-full blur-[140px] pointer-events-none" />

      {/* 1. Top Header Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-4 sm:py-5 border-b border-[#182330] bg-[#090d14]/85 backdrop-blur-xl gap-4"
      >
        {/* Left: Song Info */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative w-12 h-12 rounded-xl overflow-hidden shadow-2xl ring-2 ring-[#0df580]/30 shrink-0">
            <img
              src={
                currentSong.coverImage ||
                'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=120&q=80'
              }
              alt={currentSong.title}
              className={`w-full h-full object-cover ${isPlaying ? 'animate-pulse' : ''}`}
            />
          </div>
          <div className="truncate">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight truncate">
                {currentSong.title}
              </h2>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-[#0df580]/15 text-[#0df580] border border-[#0df580]/30 shrink-0">
                KARAOKE LOSSLESS
              </span>
            </div>
            <p className="text-xs text-[#0df580] font-bold mt-0.5 truncate">
              {artistName || 'Melodix Studio'}
            </p>
          </div>
        </div>

        {/* Center / Right: View & Sync Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Micro-Sync Fine Tuning Controls */}
          {viewMode === 'karaoke' && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#121a24] border border-[#1d2a3a] text-xs font-mono">
              <span className="text-[#6b7c93] hidden md:inline text-[11px]">Sync:</span>
              <button
                onClick={() => adjustOffset(-0.5)}
                className="px-1.5 py-0.5 rounded bg-[#1a2533] hover:bg-[#253549] text-white hover:text-[#0df580] transition text-[11px] font-bold cursor-pointer"
                title="Đẩy lời bài hát nhanh hơn 0.5s"
              >
                -0.5s
              </button>
              <span
                className={`px-1 font-bold text-[11px] ${
                  syncOffset === 0 ? 'text-[#6b7c93]' : 'text-[#0df580]'
                }`}
              >
                {syncOffset > 0 ? `+${syncOffset}s` : `${syncOffset}s`}
              </span>
              <button
                onClick={() => adjustOffset(0.5)}
                className="px-1.5 py-0.5 rounded bg-[#1a2533] hover:bg-[#253549] text-white hover:text-[#0df580] transition text-[11px] font-bold cursor-pointer"
                title="Lùi lời bài hát chậm lại 0.5s"
              >
                +0.5s
              </button>
              {syncOffset !== 0 && (
                <button
                  onClick={resetOffset}
                  className="text-[10px] text-slate-500 hover:text-white underline ml-1 cursor-pointer"
                  title="Đặt lại độ lệch ban đầu"
                >
                  Reset
                </button>
              )}
            </div>
          )}

          {/* View Mode Toggle: Karaoke vs Full */}
          <div className="flex items-center p-1 rounded-xl bg-[#121a24] border border-[#1d2a3a]">
            <button
              onClick={() => setViewMode('karaoke')}
              title="Chế độ Karaoke đồng bộ theo nhạc"
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'karaoke'
                  ? 'bg-[#0df580] text-[#080c10] shadow-md shadow-[#0df580]/20'
                  : 'text-[#6b7c93] hover:text-white'
              }`}
            >
              <MicrophoneIcon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Karaoke Sync</span>
            </button>
            <button
              onClick={() => setViewMode('full')}
              title="Xem toàn bộ văn bản tĩnh"
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'full'
                  ? 'bg-[#0df580] text-[#080c10] shadow-md shadow-[#0df580]/20'
                  : 'text-[#6b7c93] hover:text-white'
              }`}
            >
              <DocumentTextIcon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Toàn bộ lời</span>
            </button>
          </div>

          {/* Font Size Adjuster */}
          <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-xl bg-[#121a24] border border-[#1d2a3a] text-xs font-bold text-[#6b7c93]">
            <button
              onClick={() => setFontSize('sm')}
              className={`px-1.5 py-0.5 rounded cursor-pointer ${
                fontSize === 'sm' ? 'text-[#0df580] bg-[#1a2533]' : 'hover:text-white'
              }`}
              title="Cỡ chữ nhỏ"
            >
              A-
            </button>
            <button
              onClick={() => setFontSize('md')}
              className={`px-1.5 py-0.5 rounded cursor-pointer ${
                fontSize === 'md' ? 'text-[#0df580] bg-[#1a2533]' : 'hover:text-white'
              }`}
              title="Cỡ chữ chuẩn"
            >
              A
            </button>
            <button
              onClick={() => setFontSize('lg')}
              className={`px-1.5 py-0.5 rounded cursor-pointer ${
                fontSize === 'lg' ? 'text-[#0df580] bg-[#1a2533]' : 'hover:text-white'
              }`}
              title="Cỡ chữ lớn"
            >
              A+
            </button>
          </div>

          {/* Close button */}
          <button
            onClick={() => setShowLyrics(false)}
            aria-label="Đóng lời bài hát"
            className="p-2 sm:p-2.5 rounded-xl bg-[#141e2b] hover:bg-[#1c2a3d] border border-[#233142] text-[#8ea0b4] hover:text-white transition shadow-lg cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* 2. Main Lyrics Display Area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex-1 overflow-y-auto px-6 sm:px-12 py-12 custom-scrollbar"
      >
        <div className="max-w-3xl w-full mx-auto text-center">
          {/* Subtitle tag */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0d141e]/80 border border-[#1b2636] text-[10px] font-mono uppercase tracking-widest text-[#0df580] mb-6">
            <SparklesIcon className="w-3.5 h-3.5 text-[#0df580] animate-spin-slow" />
            {viewMode === 'karaoke'
              ? 'CHẾ ĐỘ KARAOKE ĐỒNG BỘ • NHẤP VÀO DÒNG ĐỂ NHẢY TỚI ĐOẠN ĐÓ'
              : 'TOÀN BỘ LỜI BÀI HÁT • MELODIX AUDIOPHILE'}
          </div>

          {/* Intro Countdown Banner when music is playing instrumental intro */}
          {viewMode === 'karaoke' && isIntroMusic && (
            <div className="mb-8 animate-in fade-in zoom-in-95 duration-300">
              <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-[#0df580]/10 border border-[#0df580]/30 text-xs sm:text-sm font-bold text-[#0df580] shadow-xl shadow-[#0df580]/10">
                <span className="flex items-center gap-1">
                  <span className="w-1 h-3.5 bg-[#0df580] rounded-full animate-eq-1" />
                  <span className="w-1 h-5 bg-[#0df580] rounded-full animate-eq-2" />
                  <span className="w-1 h-3.5 bg-[#0df580] rounded-full animate-eq-3" />
                </span>
                <span>
                  🎵 Đang dạo nhạc dạo đầu • Lời bắt đầu sau{' '}
                  <span className="text-white font-mono font-black text-base">{introSecondsLeft}s</span>
                </span>
              </div>
            </div>
          )}

          {/* Render lines */}
          {parsedLines.length > 0 ? (
            <div className="space-y-1">
              {parsedLines.map((line, idx) => {
                const isActive = viewMode === 'karaoke' && idx === activeIndex;
                const isPast = viewMode === 'karaoke' && idx < activeIndex;

                return (
                  <div
                    key={line.id}
                    ref={isActive ? activeLineRef : null}
                    onClick={() => seek(line.time)}
                    className={`group relative rounded-2xl cursor-pointer transition-all duration-300 font-bold tracking-wide select-none ${fontClasses} ${
                      isActive
                        ? 'text-[#0df580] scale-105 sm:scale-110 drop-shadow-[0_0_24px_rgba(13,245,128,0.6)] font-black bg-[#0df580]/10 ring-1 ring-[#0df580]/30'
                        : isPast
                        ? 'text-slate-500 opacity-60 hover:text-slate-300 hover:opacity-90'
                        : 'text-slate-300 opacity-80 hover:text-[#0df580] hover:opacity-100'
                    }`}
                  >
                    <div className="inline-flex items-center gap-3">
                      {/* Active equalizer pulse icon */}
                      {isActive && (
                        <span className="inline-flex items-center gap-0.5 mr-1">
                          <span className="w-1 h-3.5 bg-[#0df580] rounded-full animate-eq-1" />
                          <span className="w-1 h-5 bg-[#0df580] rounded-full animate-eq-2" />
                          <span className="w-1 h-3.5 bg-[#0df580] rounded-full animate-eq-3" />
                        </span>
                      )}

                      <span>{line.text}</span>

                      {/* Hover jump badge */}
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 text-[10px] font-mono font-bold text-[#0df580] bg-[#121c27] px-2 py-0.5 rounded-full border border-[#1f2d3d] inline-flex items-center gap-1">
                        <PlayIcon className="w-2.5 h-2.5" />
                        {line.formattedTime}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-24 text-center space-y-2">
              <MusicalNoteIcon className="w-12 h-12 text-[#3b4b5e] mx-auto animate-pulse" />
              <p className="text-white text-lg font-bold">Đang tải lời bài hát...</p>
              <p className="text-[#55677d] text-xs">Hãy tận hưởng những giai điệu tuyệt vời này nhé!</p>
            </div>
          )}

          {/* Copyright notice */}
          <div className="pt-20 pb-8 text-[11px] text-[#4d5e72] font-medium">
            <span>© Bản quyền lời bài hát thuộc về tác giả & Melodix Audiophile Studio</span>
          </div>
        </div>
      </div>

      {/* 3. Bottom Player Mini-Bar inside Lyrics Modal */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 px-6 sm:px-12 py-3.5 border-t border-[#182330] bg-[#090d14]/90 backdrop-blur-xl flex items-center justify-between gap-4"
      >
        {/* Track time */}
        <span className="text-[11px] font-mono text-[#55677d] w-12 text-right">
          {formatSeconds(currentTime)}
        </span>

        {/* Progress bar */}
        <div className="flex-1 max-w-xl mx-auto flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={(e) => seek(Number(e.target.value))}
            className="w-full h-1 bg-[#1a2533] rounded-lg appearance-none cursor-pointer focus:outline-none"
          />
        </div>

        {/* Total time */}
        <span className="text-[11px] font-mono text-[#55677d] w-12">
          {formatSeconds(duration)}
        </span>

        {/* Mini playback controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={prevSong}
            className="p-1.5 rounded-full text-slate-400 hover:text-white transition cursor-pointer"
            title="Bài trước"
          >
            <BackwardIcon className="w-4 h-4" />
          </button>
          <button
            onClick={togglePlay}
            className="w-8 h-8 rounded-full bg-[#0df580] hover:bg-[#38f895] text-[#080c10] flex items-center justify-center transition shadow-md shadow-[#0df580]/20 cursor-pointer"
            title={isPlaying ? 'Tạm dừng' : 'Phát tiếp'}
          >
            {isPlaying ? <PauseIcon className="w-4 h-4" /> : <PlayIcon className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            onClick={nextSong}
            className="p-1.5 rounded-full text-slate-400 hover:text-white transition cursor-pointer"
            title="Bài tiếp"
          >
            <ForwardIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
