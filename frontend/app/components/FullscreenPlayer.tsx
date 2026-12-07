'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useAudio, getFallbackLyrics } from '../context/AudioContext';
import FavoriteSongButton from './FavoriteSongButton';
import ShareButton from './ShareButton';
import {
  PlayIcon,
  PauseIcon,
  ForwardIcon,
  BackwardIcon,
  ArrowPathRoundedSquareIcon,
  ArrowsRightLeftIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  QueueListIcon,
  MoonIcon,
  SparklesIcon,
  ChevronDownIcon,
  ArrowsPointingInIcon
} from '@heroicons/react/24/solid';
import { MicrophoneIcon } from '@heroicons/react/24/outline';

const AMBIENT_PALETTES = [
  {
    orbA: 'bg-[#0df580]/25',
    orbB: 'bg-cyan-400/20',
    ring: 'shadow-[0_0_90px_rgba(13,245,128,0.35)] border-[#0df580]/40',
    barGradient: 'from-[#0df580] via-emerald-300 to-cyan-400'
  },
  {
    orbA: 'bg-violet-500/30',
    orbB: 'bg-fuchsia-500/20',
    ring: 'shadow-[0_0_90px_rgba(139,92,246,0.38)] border-violet-400/40',
    barGradient: 'from-violet-400 via-fuchsia-400 to-[#0df580]'
  },
  {
    orbA: 'bg-sky-500/28',
    orbB: 'bg-indigo-500/22',
    ring: 'shadow-[0_0_90px_rgba(56,189,248,0.35)] border-sky-400/40',
    barGradient: 'from-sky-400 via-cyan-300 to-[#0df580]'
  },
  {
    orbA: 'bg-amber-500/25',
    orbB: 'bg-rose-500/20',
    ring: 'shadow-[0_0_90px_rgba(251,191,36,0.32)] border-amber-400/40',
    barGradient: 'from-amber-400 via-orange-400 to-[#0df580]'
  },
  {
    orbA: 'bg-teal-400/25',
    orbB: 'bg-emerald-500/25',
    ring: 'shadow-[0_0_90px_rgba(45,212,191,0.35)] border-teal-400/40',
    barGradient: 'from-teal-400 via-[#0df580] to-lime-300'
  }
];

const BEAT_BARS = Array.from({ length: 32 }, (_, idx) => {
  const waveShape = Math.sin((idx / 31) * Math.PI);
  const height = Math.round(22 + waveShape * 34 + ((idx * 17) % 14));
  const duration = (0.42 + ((idx * 7) % 9) * 0.06).toFixed(2);
  const delay = (((idx * 13) % 10) * 0.07).toFixed(2);
  return { id: idx, height, duration, delay };
});

const formatTime = (seconds: number) => {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

export default function FullscreenPlayer() {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    loopMode,
    isShuffle,
    showLyrics,
    showQueue,
    queue,
    sleepTimerOption,
    showFullscreen,
    setShowFullscreen,
    togglePlay,
    nextSong,
    prevSong,
    seek,
    changeVolume,
    toggleMute,
    toggleLoop,
    toggleShuffle,
    setShowLyrics,
    toggleQueue,
    toggleSleepTimerModal
  } = useAudio();

  const palette = useMemo(() => {
    const key = `${currentSong?._id || ''}${currentSong?.title || ''}`;
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    }
    return AMBIENT_PALETTES[hash % AMBIENT_PALETTES.length];
  }, [currentSong?._id, currentSong?.title]);

  const activeLyricLine = useMemo(() => {
    if (!currentSong) return '';
    const rawLyrics = currentSong.lyrics?.trim() || getFallbackLyrics(currentSong.title, currentSong._id);
    if (!rawLyrics) return '';

    const rawLines = rawLyrics.split('\n').map((l) => l.trim()).filter(Boolean);
    const lrcParsed: Array<{ time: number; text: string }> = [];

    for (const line of rawLines) {
      const match = line.match(/^\[(\d{2}):(\d{2}(?:\.\d+)?)\](.*)$/);
      if (match) {
        const time = parseInt(match[1], 10) * 60 + parseFloat(match[2]);
        const text = match[3].trim();
        if (text) lrcParsed.push({ time, text });
      }
    }

    if (lrcParsed.length === 0) return rawLines[0] || '';
    lrcParsed.sort((a, b) => a.time - b.time);

    let currentLine = '';
    for (let i = 0; i < lrcParsed.length; i++) {
      if (currentTime >= lrcParsed[i].time) {
        currentLine = lrcParsed[i].text;
      } else {
        break;
      }
    }
    return currentLine || lrcParsed[0]?.text || '';
  }, [currentSong, currentTime]);

  if (!showFullscreen || !currentSong) return null;

  const artistName = typeof currentSong.artist === 'object' ? currentSong.artist?.name : currentSong.artist;
  const artistId = typeof currentSong.artist === 'object' ? currentSong.artist?._id : '';
  const coverSrc =
    currentSong.coverImage ||
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80';
  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trình phát toàn màn hình"
      className="fixed inset-0 z-[55] flex flex-col justify-between overflow-hidden bg-[#05080c] text-white select-none animate-in fade-in zoom-in-95 duration-300"
    >
      {/* 1. Blurred Cover Backdrop + Color-Shifting Ambient Glow */}
      <div
        className="pointer-events-none absolute inset-0 scale-125 bg-cover bg-center opacity-40 blur-[90px] transition-all duration-1000"
        style={{ backgroundImage: `url(${coverSrc})` }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(9,13,17,0.38)_0%,rgba(5,8,12,0.94)_78%)]" />

      <div
        className={`pointer-events-none absolute -left-24 top-1/4 h-[28rem] w-[28rem] rounded-full blur-[130px] transition-colors duration-1000 animate-ambient-drift ${palette.orbA}`}
      />
      <div
        className={`pointer-events-none absolute -right-24 bottom-1/4 h-[26rem] w-[26rem] rounded-full blur-[130px] transition-colors duration-1000 animate-ambient-drift ${palette.orbB}`}
      />

      {/* 2. Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-5 py-4 sm:px-10 sm:py-6">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-[#0df580] shadow-[0_0_12px_#0df580] animate-pulse" />
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.26em] text-[#0df580]">
              Melodix Immersive Studio
            </p>
            <p className="truncate text-xs text-slate-300/80">
              {currentSong.albumTitle ? `Đang phát từ album ${currentSong.albumTitle}` : 'Hi-Res Lossless Audio'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <ShareButton
            url={`/bai-hat/${currentSong._id}`}
            label="Chia sẻ"
            title="Chia sẻ bài hát (Sao chép liên kết)"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-slate-200 backdrop-blur-md transition hover:border-[#0df580]/50 hover:bg-[#0df580]/15 hover:text-[#0df580] cursor-pointer"
            iconClassName="w-4 h-4"
          />

          <button
            type="button"
            onClick={() => setShowFullscreen(false)}
            title="Thu nhỏ trình phát (Esc hoặc F)"
            aria-label="Thu nhỏ trình phát"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-slate-200 backdrop-blur-md transition hover:border-white/35 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <ArrowsPointingInIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Thu nhỏ</span>
            <ChevronDownIcon className="h-3.5 w-3.5 sm:hidden" />
          </button>
        </div>
      </header>

      {/* 3. Center Vinyl Turntable & Beat Visualizer */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-2 min-h-0">
        {/* Vinyl Record Container */}
        <div className="relative flex items-center justify-center">
          {/* Outer Aura Pulse */}
          <div
            className={`absolute -inset-5 rounded-full border transition-all duration-1000 ${palette.ring} ${
              isPlaying ? 'opacity-90 scale-100' : 'opacity-35 scale-95'
            }`}
          />

          {/* Vinyl Disc */}
          <div
            className="animate-vinyl-spin relative flex h-56 w-56 items-center justify-center rounded-full border border-white/10 bg-[#0b0e13] shadow-[0_25px_80px_rgba(0,0,0,0.85)] sm:h-72 sm:w-72 lg:h-80 lg:w-80"
            style={{
              animationPlayState: isPlaying ? 'running' : 'paused',
              backgroundImage:
                'repeating-radial-gradient(circle, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 5px)'
            }}
          >
            {/* Vinyl Light Sheen */}
            <div className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_45deg,transparent_0deg,rgba(255,255,255,0.09)_35deg,transparent_80deg,transparent_180deg,rgba(255,255,255,0.08)_215deg,transparent_260deg)]" />

            {/* Center Cover Art Label */}
            <div className="relative h-36 w-36 overflow-hidden rounded-full border-4 border-[#151c26] shadow-2xl sm:h-48 sm:w-48 lg:h-52 lg:w-52">
              <img
                src={coverSrc}
                alt={currentSong.title}
                className="h-full w-full object-cover"
              />
              {/* Vinyl Center Spindle Hole */}
              <div className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/30 bg-[#080c10] shadow-inner">
                <div className="h-2 w-2 rounded-full bg-[#0df580]" />
              </div>
            </div>
          </div>
        </div>

        {/* Song Info + Live Lyric Pill + Audio Beat Visualizer */}
        <div className="mt-6 flex w-full max-w-2xl flex-col items-center text-center sm:mt-8">
          <div className="flex items-center gap-2">
            <Link
              href={`/bai-hat/${currentSong._id}`}
              onClick={() => setShowFullscreen(false)}
              className="line-clamp-1 text-2xl font-black tracking-tight text-white transition hover:text-[#0df580] sm:text-4xl"
            >
              {currentSong.title}
            </Link>
          </div>

          <div className="mt-1.5 flex items-center justify-center gap-2 text-sm sm:text-base">
            {artistId ? (
              <Link
                href={`/nghe-si/${artistId}`}
                onClick={() => setShowFullscreen(false)}
                className="font-bold text-[#0df580] hover:underline"
              >
                {artistName || 'Nghệ sĩ'}
              </Link>
            ) : (
              <span className="font-bold text-[#0df580]">{artistName || 'KAI'}</span>
            )}
            <span className="text-slate-600">•</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-cyan-300">
              <SparklesIcon className="h-3 w-3" />
              24-BIT HI-RES
            </span>
          </div>

          {/* Live Karaoke Line Preview */}
          {activeLyricLine && (
            <button
              type="button"
              onClick={() => setShowLyrics(true)}
              title="Bấm để mở lời bài hát Karaoke (L)"
              className="mt-4 max-w-xl rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-semibold text-slate-200 backdrop-blur-md transition hover:border-[#0df580]/40 hover:text-[#0df580] sm:text-sm cursor-pointer"
            >
              🎤 &ldquo;{activeLyricLine}&rdquo;
            </button>
          )}

          {/* Beat Visualizer Bars */}
          <div
            aria-hidden="true"
            className="mt-5 flex h-14 w-full max-w-md items-end justify-center gap-1 sm:gap-1.5"
          >
            {BEAT_BARS.map((bar) => (
              <span
                key={bar.id}
                className={`w-1.5 rounded-full bg-gradient-to-t transition-all duration-300 sm:w-2 ${palette.barGradient} ${
                  isPlaying ? 'animate-beat-wave' : 'opacity-30'
                }`}
                style={
                  {
                    height: isPlaying ? `${bar.height}px` : '8px',
                    '--beat-duration': `${bar.duration}s`,
                    '--beat-delay': `${bar.delay}s`
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>
      </main>

      {/* 4. Bottom Playback Controls */}
      <footer className="relative z-10 mx-auto w-full max-w-4xl px-5 pb-5 pt-2 sm:px-10 sm:pb-7">
        {/* Progress Slider */}
        <div className="flex items-center gap-3">
          <span className="w-10 text-right font-mono text-xs text-slate-300">
            {formatTime(currentTime)}
          </span>
          <div className="relative flex flex-1 items-center">
            <div className="pointer-events-none absolute inset-x-0 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0df580] to-cyan-400"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Thanh tiến trình bài hát"
              className="relative z-10 h-4 w-full cursor-pointer appearance-none bg-transparent opacity-90"
            />
          </div>
          <span className="w-10 font-mono text-xs text-slate-400">
            {formatTime(duration)}
          </span>
        </div>

        {/* Control Buttons Row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          {/* Left actions: Favorite, Lyrics, Sleep Timer */}
          <div className="flex items-center gap-2 sm:gap-3">
            <FavoriteSongButton
              song={currentSong}
              className="rounded-full border border-white/10 bg-white/5 p-2.5 text-slate-300 transition hover:border-[#0df580]/40 hover:text-[#0df580]"
              iconClassName="w-5 h-5"
              activeClassName="text-[#0df580]"
            />

            <button
              type="button"
              onClick={() => setShowLyrics(!showLyrics)}
              title="Lời bài hát Karaoke (L)"
              className={`rounded-full border p-2.5 transition cursor-pointer ${
                showLyrics
                  ? 'border-[#0df580]/50 bg-[#0df580]/15 text-[#0df580]'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <MicrophoneIcon className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={toggleSleepTimerModal}
              title="Hẹn giờ tắt nhạc"
              className={`relative rounded-full border p-2.5 transition cursor-pointer ${
                sleepTimerOption !== 'off'
                  ? 'border-[#0df580]/50 bg-[#0df580]/15 text-[#0df580]'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <MoonIcon className="h-5 w-5" />
              {sleepTimerOption !== 'off' && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#0df580]" />
              )}
            </button>
          </div>

          {/* Center transport controls */}
          <div className="flex items-center gap-4 sm:gap-7">
            <button
              type="button"
              onClick={toggleShuffle}
              title={isShuffle ? 'Phát ngẫu nhiên: BẬT' : 'Phát ngẫu nhiên: TẮT'}
              className={`relative p-2 transition cursor-pointer ${
                isShuffle ? 'text-[#0df580]' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowsRightLeftIcon className="h-5 w-5" />
              {isShuffle && <span className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#0df580]" />}
            </button>

            <button
              type="button"
              onClick={prevSong}
              title="Bài trước đó"
              className="p-2 text-slate-200 transition hover:scale-110 hover:text-white active:scale-95 cursor-pointer"
            >
              <BackwardIcon className="h-7 w-7" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              title={isPlaying ? 'Tạm dừng (Space)' : 'Phát nhạc (Space)'}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0df580] text-[#080c10] shadow-[0_0_30px_rgba(13,245,128,0.45)] transition hover:scale-105 hover:bg-[#38f895] active:scale-95 cursor-pointer sm:h-16 sm:w-16"
            >
              {isPlaying ? <PauseIcon className="h-7 w-7" /> : <PlayIcon className="ml-0.5 h-7 w-7" />}
            </button>

            <button
              type="button"
              onClick={nextSong}
              title="Bài tiếp theo"
              className="p-2 text-slate-200 transition hover:scale-110 hover:text-white active:scale-95 cursor-pointer"
            >
              <ForwardIcon className="h-7 w-7" />
            </button>

            <button
              type="button"
              onClick={toggleLoop}
              title={
                loopMode === 'one'
                  ? 'Lặp lại 1 bài'
                  : loopMode === 'all'
                  ? 'Lặp lại danh sách'
                  : 'Tắt lặp lại'
              }
              className={`relative p-2 transition cursor-pointer ${
                loopMode !== 'off' ? 'text-[#0df580]' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowPathRoundedSquareIcon className="h-5 w-5" />
              {loopMode === 'one' && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#0df580] text-[9px] font-black text-[#080c10]">
                  1
                </span>
              )}
              {loopMode !== 'off' && (
                <span className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#0df580]" />
              )}
            </button>
          </div>

          {/* Right: Queue & Volume */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleQueue}
              title={`Hàng đợi (${queue.length} bài)`}
              className={`relative rounded-full border p-2.5 transition cursor-pointer ${
                showQueue
                  ? 'border-[#0df580]/50 bg-[#0df580]/15 text-[#0df580]'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <QueueListIcon className="h-5 w-5" />
            </button>

            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                title="Bật / Tắt tiếng (M)"
                className="text-slate-300 transition hover:text-white cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <SpeakerXMarkIcon className="h-5 w-5 text-rose-400" />
                ) : (
                  <SpeakerWaveIcon className="h-5 w-5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                aria-label="Âm lượng"
                className="h-1 w-20 cursor-pointer appearance-none rounded-lg bg-white/20"
              />
            </div>
          </div>
        </div>

        {/* Keyboard Shortcut Legend */}
        <p className="mt-4 hidden text-center text-[11px] font-medium tracking-wide text-slate-400/80 sm:block">
          Phím tắt: <span className="text-slate-200 font-bold">Space</span> Phát/Dừng •{' '}
          <span className="text-slate-200 font-bold">← / →</span> Tua 5 giây •{' '}
          <span className="text-slate-200 font-bold">M</span> Tắt/Bật tiếng •{' '}
          <span className="text-slate-200 font-bold">L</span> Lời bài hát •{' '}
          <span className="text-slate-200 font-bold">F / Esc</span> Thu nhỏ
        </p>
      </footer>
    </div>
  );
}
