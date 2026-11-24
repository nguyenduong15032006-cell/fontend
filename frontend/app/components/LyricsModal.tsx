'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useAudio, getFallbackLyrics } from '../context/AudioContext';
import {
  XMarkIcon,
  PlayIcon,
  PauseIcon,
  ForwardIcon,
  BackwardIcon,
  SparklesIcon,
  MusicalNoteIcon,
  ArrowPathIcon,
  CheckIcon,
  DocumentDuplicateIcon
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
  const [syncOffset, setSyncOffset] = useState<number>(0);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [latestLyrics, setLatestLyrics] = useState<string | null>(null);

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

  // Re-fetch latest lyrics from server whenever modal opens or song changes
  const fetchFreshLyrics = useCallback(async () => {
    if (!currentSong?._id) return;
    setIsRefreshing(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
      const res = await fetch(`${apiUrl}/songs/${currentSong._id}?t=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.lyrics === 'string' && data.lyrics.trim().length > 0) {
          setLatestLyrics(data.lyrics);
        }
      }
    } catch (e) {
      console.warn('Cannot fetch fresh lyrics:', e);
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  }, [currentSong?._id]);

  useEffect(() => {
    if (showLyrics && currentSong?._id) {
      fetchFreshLyrics();
    } else {
      setLatestLyrics(null);
    }
  }, [showLyrics, currentSong?._id, fetchFreshLyrics]);

  // Copy lyrics to clipboard
  const handleCopyLyrics = () => {
    const rawLyrics =
      latestLyrics || currentSong?.lyrics || (currentSong ? getFallbackLyrics(currentSong.title, currentSong._id) : '');
    const cleanLyrics = rawLyrics.replace(/^\[\d{2}:\d{2}(?:\.\d+)?\]\s*/gm, '');
    navigator.clipboard.writeText(cleanLyrics);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Effective playback time taking user sync offset into account
  const effectiveTime = Math.max(0, currentTime + syncOffset);

  // Parse lyrics into synced lines with precise timing
  const parsedLines: LyricLine[] = useMemo(() => {
    if (!currentSong) return [];

    // Prioritize latest fetched lyrics or currentSong.lyrics
    const rawLyrics =
      (latestLyrics && latestLyrics.trim().length > 0)
        ? latestLyrics
        : (currentSong.lyrics && currentSong.lyrics.trim().length > 0)
        ? currentSong.lyrics
        : getFallbackLyrics(currentSong.title, currentSong._id);

    if (!rawLyrics || !rawLyrics.trim()) return [];

    const rawArray = rawLyrics.split('\n').map((l) => l.trim()).filter(Boolean);
    const hasLrcTimestamps = rawArray.some((l) => /^\[\d{2}:\d{2}/.test(l));

    // Case 1: Lyric contains LRC tags [mm:ss.xx]
    if (hasLrcTimestamps) {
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
      if (lines.length > 0) {
        return lines.sort((a, b) => a.time - b.time);
      }
    }

    // Case 2: Check if database lines match rawArray
    const dbLines = currentSong.lines || currentSong.lyricsData?.lines;
    if (
      Array.isArray(dbLines) &&
      dbLines.length > 0 &&
      dbLines.length === rawArray.length &&
      dbLines[0].text === rawArray[0]
    ) {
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
      });
    }

    // Case 3: Natural human singing cadence for plain text (5.5s per line with 12s intro)
    const introDelay = 12;
    const lineCadence = 5.5;
    return rawArray.map((text, idx) => {
      const time = Math.round(introDelay + idx * lineCadence);
      return {
        id: idx,
        time,
        formattedTime: formatSeconds(time),
        text
      };
    });
  }, [currentSong, latestLyrics, duration]);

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

  // Check if music is currently playing instrumental intro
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
    sm: 'text-base sm:text-lg py-2.5 px-4',
    md: 'text-lg sm:text-2xl md:text-3xl py-3.5 px-6',
    lg: 'text-xl sm:text-3xl md:text-4xl py-4.5 px-8'
  }[fontSize];

  return (
    <div
      onClick={() => setShowLyrics(false)}
      className="fixed inset-0 z-50 bg-[#060a0f]/95 backdrop-blur-3xl flex flex-col animate-in fade-in duration-300 select-none overflow-hidden"
    >
      {/* Background ambient lighting matching album cover */}
      <div
        className="absolute inset-0 opacity-20 bg-cover bg-center blur-3xl pointer-events-none transform scale-125"
        style={{
          backgroundImage: `url(${
            currentSong.coverImage ||
            'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=400&q=80'
          })`
        }}
      />
      {/* Dynamic Neon Aura */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[700px] h-[700px] bg-[#0df580]/10 rounded-full blur-[160px] pointer-events-none" />

      {/* 1. Top Header Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-3.5 sm:py-4 border-b border-[#182330] bg-[#090e15]/90 backdrop-blur-2xl gap-3 sm:gap-6"
      >
        {/* Left: Song Info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden shadow-2xl ring-2 ring-[#0df580]/40 shrink-0">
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
              <h2 className="text-sm sm:text-base md:text-lg font-black text-white tracking-tight truncate">
                {currentSong.title}
              </h2>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-[#0df580]/15 text-[#0df580] border border-[#0df580]/30 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0df580] animate-ping" />
                KARAOKE HI-RES
              </span>
            </div>
            <p className="text-xs text-[#0df580] font-bold mt-0.5 truncate">
              {artistName || 'Melodix Studio'}
            </p>
          </div>
        </div>

        {/* Center / Right: View & Sync Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Refresh lyrics button */}
          <button
            onClick={fetchFreshLyrics}
            title="Làm mới lời bài hát vừa sửa"
            disabled={isRefreshing}
            className="p-2 rounded-xl bg-[#121a24] hover:bg-[#1a2636] border border-[#1d2a3a] text-slate-400 hover:text-[#0df580] transition cursor-pointer flex items-center gap-1.5"
          >
            <ArrowPathIcon className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#0df580]' : ''}`} />
            <span className="hidden lg:inline text-xs font-semibold">Tải lại lời</span>
          </button>

          {/* Copy lyrics button */}
          <button
            onClick={handleCopyLyrics}
            title="Sao chép toàn bộ lời bài hát"
            className="p-2 rounded-xl bg-[#121a24] hover:bg-[#1a2636] border border-[#1d2a3a] text-slate-400 hover:text-white transition cursor-pointer flex items-center gap-1.5"
          >
            {copied ? (
              <>
                <CheckIcon className="w-4 h-4 text-[#0df580]" />
                <span className="hidden lg:inline text-xs font-bold text-[#0df580]">Đã chép!</span>
              </>
            ) : (
              <>
                <DocumentDuplicateIcon className="w-4 h-4" />
                <span className="hidden lg:inline text-xs font-semibold">Sao chép</span>
              </>
            )}
          </button>

          {/* Micro-Sync Fine Tuning Controls */}
          {viewMode === 'karaoke' && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#121a24] border border-[#1d2a3a] text-xs font-mono">
              <span className="text-[#6b7c93] hidden md:inline text-[11px]">Đồng bộ:</span>
              <button
                onClick={() => adjustOffset(-0.5)}
                className="px-1.5 py-0.5 rounded bg-[#1a2533] hover:bg-[#253549] text-white hover:text-[#0df580] transition text-[11px] font-bold cursor-pointer"
                title="Đẩy lời chạy sớm hơn 0.5s"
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
                title="Lùi lời chạy chậm lại 0.5s"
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
              <span className="hidden sm:inline">Karaoke Sync</span>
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
              <span className="hidden sm:inline">Toàn bộ lời</span>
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
        className="relative z-10 flex-1 overflow-y-auto px-6 sm:px-12 py-10 custom-scrollbar"
      >
        <div className="max-w-3xl w-full mx-auto text-center">
          {/* Subtitle tag */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0d141e]/80 border border-[#1b2636] text-[10px] font-mono uppercase tracking-widest text-[#0df580] mb-6 shadow-sm">
            <SparklesIcon className="w-3.5 h-3.5 text-[#0df580] animate-spin-slow" />
            {viewMode === 'karaoke'
              ? 'CHẾ ĐỘ KARAOKE ĐỒNG BỘ • NHẤP VÀO DÒNG ĐỂ NHẢY TỚI ĐOẠN ĐÓ'
              : 'TOÀN BỘ LỜI BÀI HÁT • MELODIX AUDIOPHILE'}
          </div>

          {/* Intro Countdown Banner when music is playing instrumental intro */}
          {viewMode === 'karaoke' && isIntroMusic && (
            <div className="mb-8 animate-in fade-in zoom-in-95 duration-300">
              <div className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-[#0df580]/10 border border-[#0df580]/30 text-xs sm:text-sm font-bold text-[#0df580] shadow-xl shadow-[#0df580]/10">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-4 bg-[#0df580] rounded-full animate-eq-1" />
                  <span className="w-1.5 h-6 bg-[#0df580] rounded-full animate-eq-2" />
                  <span className="w-1.5 h-4 bg-[#0df580] rounded-full animate-eq-3" />
                </span>
                <span>
                  🎵 Đang dạo nhạc dạo đầu • Lời bắt đầu sau{' '}
                  <span className="text-white font-mono font-black text-base px-1">{introSecondsLeft}s</span>
                </span>
              </div>
            </div>
          )}

          {/* Render lines */}
          {parsedLines.length > 0 ? (
            <div className={viewMode === 'karaoke' ? 'space-y-2' : 'space-y-4 max-w-2xl mx-auto text-left'}>
              {parsedLines.map((line, idx) => {
                const isActive = viewMode === 'karaoke' && idx === activeIndex;
                const isPast = viewMode === 'karaoke' && idx < activeIndex;

                if (viewMode === 'full') {
                  return (
                    <div
                      key={line.id}
                      onClick={() => seek(line.time)}
                      className="group flex items-start gap-4 p-3 rounded-xl hover:bg-[#121c27] transition cursor-pointer border border-transparent hover:border-[#1d2a3a]"
                    >
                      <span className="text-xs font-mono text-slate-500 w-12 pt-1">{line.formattedTime}</span>
                      <p className="text-slate-200 group-hover:text-[#0df580] text-base sm:text-lg font-medium transition leading-relaxed">
                        {line.text}
                      </p>
                    </div>
                  );
                }

                return (
                  <div
                    key={line.id}
                    ref={isActive ? activeLineRef : null}
                    onClick={() => seek(line.time)}
                    className={`group relative rounded-2xl cursor-pointer transition-all duration-300 font-bold tracking-wide select-none ${fontClasses} ${
                      isActive
                        ? 'text-[#0df580] scale-[1.03] sm:scale-105 drop-shadow-[0_0_25px_rgba(13,245,128,0.5)] font-black bg-gradient-to-r from-[#0df580]/15 via-[#0df580]/5 to-transparent border-l-4 border-[#0df580] shadow-xl shadow-[#0df580]/5'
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
              <p className="text-white text-lg font-bold">Chưa có lời bài hát</p>
              <p className="text-[#55677d] text-xs">Bạn có thể thêm lời bài hát từ trang quản trị bất cứ lúc nào!</p>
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
