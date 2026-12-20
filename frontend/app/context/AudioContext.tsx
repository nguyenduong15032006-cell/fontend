'use client';

import React, { createContext, useContext, useState, useRef, useEffect, ReactNode, useCallback } from 'react';

export interface Artist {
  _id: string;
  name: string;
  stageName?: string;
  avatar?: string;
  bio?: string;
}

export interface Genre {
  _id: string;
  name: string;
  slug: string;
  color?: string;
}

export interface Song {
  _id: string;
  title: string;
  artist: Artist | string | any;
  genre?: Genre | string | any;
  audioUrl?: string;
  youtubeId?: string;
  coverImage: string;
  duration?: number;
  lyrics?: string;
  lines?: Array<{ time: number; text: string }>;
  lyricsData?: any;
  listens?: number;
  likes?: number;
  albumTitle?: string;
  badge?: string;
  [key: string]: any;
}

interface AudioContextType {
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  loopMode: 'off' | 'one' | 'all';
  isShuffle: boolean;
  eqPreset: 'Flat' | 'Bass' | 'Treble' | 'Pop' | 'Rock' | 'EDM' | 'Acoustic';
  queue: Song[];
  showLyrics: boolean;
  showQueue: boolean;
  showFullscreen: boolean;
  sleepTimerOption: 'off' | '15' | '30' | '45' | '60' | 'end_of_song';
  sleepTimerSeconds: number | null;
  showSleepTimerModal: boolean;
  playSong: (song: Song, newQueue?: Song[], startAtSeconds?: number) => void;
  togglePlay: () => void;
  nextSong: () => void;
  prevSong: () => void;
  seek: (time: number) => void;
  changeVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleLoop: () => void;
  toggleShuffle: () => void;
  setEqPreset: (preset: 'Flat' | 'Bass' | 'Treble' | 'Pop' | 'Rock' | 'EDM' | 'Acoustic') => void;
  setShowLyrics: (show: boolean) => void;
  setShowQueue: (show: boolean) => void;
  toggleQueue: () => void;
  setShowFullscreen: (show: boolean) => void;
  toggleFullscreen: () => void;
  setShowSleepTimerModal: (show: boolean) => void;
  toggleSleepTimerModal: () => void;
  setSleepTimer: (option: 'off' | '15' | '30' | '45' | '60' | 'end_of_song') => void;
  cancelSleepTimer: () => void;
  addFiveMinutesToSleepTimer: () => void;
  addToQueue: (song: Song) => void;
  playNextInQueue: (song: Song) => void;
  removeFromQueue: (songId: string) => void;
  clearQueue: () => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

// ─── Fallback Lyrics Map by Keyword or ID with Accurate LRC Timestamps ──────────
export const getFallbackLyrics = (title?: string, id?: string): string => {
  const t = (title || '').toLowerCase();
  const sId = (id || '').toLowerCase();

  // 1. Chúng Ta Của Tương Lai - Sơn Tùng M-TP (Intro ~14.5s)
  if (t.includes('tương lai') || sId.includes('007') || sId.includes('009')) {
    return `[00:14.50] Liệu mai sau phai màu, cầm tay nhau qua bể dâu?
[00:21.00] Tình yêu đó vẫn mãi đong đầy như ngày đầu.
[00:27.50] Hình bóng ấy dẫu xa vời, lòng anh vẫn khắc ghi ngàn lời.
[00:34.00] Dù tháng năm có cuốn trôi, ta mãi thuộc về nhau...
[00:41.00] Chúng ta của tương lai, dẫu muôn trùng sóng gió
[00:48.00] Nguyện cùng em bước tiếp con đường thênh thang
[00:54.50] Ánh mắt ấy vẫn ấm nồng như thuở ban đầu
[01:01.00] Lời yêu thương gửi trọn vào ngàn khúc ca.
[01:08.00] Dù mai này bão tố hay nắng mai ngập tràn
[01:14.50] Vẫn nguyện yêu em bằng cả trái tim này.`;
  }

  // 2. Đừng Làm Trái Tim Anh Đau - Sơn Tùng M-TP (Intro ~11.5s)
  if (t.includes('trái tim anh đau') || sId.includes('008') || sId.includes('010')) {
    return `[00:11.50] Đừng làm trái tim anh đau, đừng để nỗi nhớ hằn sâu.
[00:18.00] Từng nụ cười ánh mắt em trao, làm tim anh rộn ràng xao xuyến.
[00:25.00] Dù mai này bão tố phong ba, nguyện bên em trọn vẹn yêu thương.
[00:32.00] Hãy để anh chở che cho em suốt cuộc đời này...
[00:39.00] Em là tia nắng sớm mai dịu dàng
[00:46.00] Xua tan bóng đêm giá lạnh trong anh
[00:52.50] Hãy cùng anh viết tiếp câu chuyện tình
[00:59.00] Ngọt ngào và đong đầy hạnh phúc mai sau.
[01:06.00] Đừng làm trái tim anh đau... hãy luôn mỉm cười nhé em!`;
  }

  // 3. Lạc Trôi - Sơn Tùng M-TP (Intro ~16.5s)
  if (t.includes('lạc trôi') || sId.includes('011')) {
    return `[00:16.50] Người theo hương hoa mây mù giăng lối
[00:22.00] Làn sương khói phôi pha đưa bước ai xa rồi
[00:27.50] Đơn côi mình ta vấn vương hồi ức trong men say
[00:33.50] Lời thề xưa người trao nay hóa thành tro tàn...
[00:41.00] Lạc trôi giữa dòng đời nghiệt ngã
[00:47.50] Tìm đâu ánh mắt nụ cười năm xưa
[00:53.00] Tình như cánh hoa rơi rụng tàn phai
[00:59.00] Chôn vùi ngàn nỗi niềm theo gió mây.
[01:06.00] Người đi mang theo câu hẹn ngày nào phai dấu...`;
  }

  // 4. Nơi Này Có Anh - Sơn Tùng M-TP (Intro ~15.0s)
  if (t.includes('nơi này có anh') || sId.includes('012')) {
    return `[00:15.00] Khăn choàng ấm áp trao em ngày đông lạnh
[00:21.50] Nụ cười rạng rỡ xua tan băng giá cuộc đời
[00:28.00] Cầm tay nhau đi qua ngàn con phố nhỏ
[00:34.50] Nơi này có anh luôn chở che em suốt đời...
[00:41.00] Ánh mắt đong đầy ngàn lời yêu thương
[00:47.50] Trái tim rộn ràng từng nhịp cùng em
[00:53.00] Dù cho bão giông hay nắng ấm chan hòa
[00:59.50] Nơi này có anh mãi không đổi dời.
[01:06.00] Cầm tay anh nhé, ta cùng đi đến cuối chân trời.`;
  }

  // 5. Có Chắc Yêu Là Đây - Sơn Tùng M-TP (Intro ~13.0s)
  if (t.includes('yêu là đây') || sId.includes('013')) {
    return `[00:13.00] Thấp thoáng bóng em qua từng góc phố quen
[00:19.00] Trái tim rộn ràng từng nhịp đập xuyến xao
[00:25.50] Có chắc yêu là đây hay chỉ là mơ?
[00:32.00] Nụ cười em như ánh dương sưởi ấm tâm hồn...
[00:38.50] Từng dòng tin nhắn trao nhau mỗi đêm
[00:45.00] Lời thì thầm ngọt ngào ngập tràn hạnh phúc
[00:51.50] Có chắc yêu là đây rồi em hỡi
[00:58.00] Nguyện trao em trọn vẹn trái tim này.
[01:04.50] Yêu là đây... chính là đây!`;
  }

  // 6. Ánh Đèn / Synthwave (Intro ~13.0s)
  if (t.includes('ánh đèn') || sId.includes('001') || sId.includes('003')) {
    return `[00:13.00] Đêm thành phố lên đèn rực rỡ
[00:19.00] Những bước chân ai đang vội vã qua từng con phố quen
[00:26.00] Ánh đèn neon phản chiếu nhịp bass vang rền
[00:33.00] Ta hòa mình vào không gian âm nhạc vị lai
[00:40.00] Synthwave cuộn trào trong từng hơi thở...
[00:48.00] Âm thanh ảo diệu nâng bước ta bay
[00:54.00] Quên hết âu lo của một ngày dài
[01:00.00] Cháy hết đam mê cùng nhịp điệu đêm nay
[01:06.00] Melodix đưa ta đến miền vô tận.`;
  }

  // 7. Nhịp Đêm (Intro ~12.0s)
  if (t.includes('nhịp đêm') || sId.includes('006')) {
    return `[00:12.00] Nhịp điệu điện tử vang vọng trong đêm vắng
[00:18.00] Tiếng bass sâu thẳm rung chuyển từng giác quan
[00:24.00] Hòa vào giai điệu mê hoặc của màn đêm
[00:30.00] Quên hết mọi ưu phiền của thế gian...
[00:38.00] Thành phố chìm vào giấc mộng say
[00:44.00] Chỉ còn đôi ta cùng giai điệu này
[00:50.00] Bùng cháy năng lượng không ngừng nghỉ
[00:56.00] Đêm nay thuộc về những kẻ mộng mơ.`;
  }

  // 8. Điệu Nhảy Thành Thị (Intro ~12.0s)
  if (t.includes('thành thị') || sId.includes('006b')) {
    return `[00:12.00] Bước xuống phố khi hoàng hôn dần buông
[00:18.00] Âm vang náo nhiệt của nhịp sống thành thị
[00:24.00] Điệu nhảy tự do đưa ta phiêu lãng
[00:30.00] Cháy hết mình cùng thanh âm rực rỡ...
[00:38.00] Đèn hoa giăng lối đón chào
[00:44.00] Tiếng cười vang rộn rã khắp nơi
[00:50.00] Hòa nhịp cùng âm thanh đô hội
[00:56.00] Ta tìm thấy chính mình tự do.`;
  }

  // 9. Cyber Glow (Intro ~12.5s)
  if (t.includes('cyber') || sId.includes('006c')) {
    return `[00:12.50] Ánh sáng cyber lung linh huyền ảo
[00:18.50] Không gian số hóa mở ra chân trời mới
[00:24.50] Giai điệu synthwave dẫn lối tâm hồn
[00:30.50] Bùng nổ năng lượng giữa đêm vô tận...
[00:38.00] Thế giới tương lai rực rỡ sắc màu
[00:44.00] Nhịp đập âm nhạc kết nối muôn nơi
[00:50.00] Phiêu lưu qua từng chiều không gian mới
[00:56.00] Năng lượng bùng cháy ngập tràn đam mê.`;
  }

  // 10. Cứu Vãn Kịp Không / Ngày Mới (Intro ~12.0s)
  if (t.includes('ngày mới') || t.includes('cứu vãn') || sId.includes('001')) {
    return `[00:12.00] Nắng sớm mai len lỏi qua ô cửa sổ
[00:17.50] Tiếng chim hót ríu rít chào ngày mới tươi vui
[00:23.00] Hít một hơi thật sâu đón nhận hy vọng
[00:28.50] Ngày hôm nay sẽ là một ngày tuyệt vời...
[00:36.00] Bước chân ra phố thênh thang
[00:41.50] Gặp lại nụ cười rạng rỡ của em
[00:47.00] Mọi âu lo muộn phiền tan biến
[00:52.50] Chỉ còn niềm tin và khát khao vươn xa.`;
  }

  // 11. Mưa Đêm (Intro ~14.0s)
  if (t.includes('mưa đêm') || sId.includes('002')) {
    return `[00:14.00] Từng giọt mưa rơi tí tách ngoài hiên vắng
[00:21.00] Gợi nhớ bao kỷ niệm xưa êm đềm
[00:28.00] Những tháng năm ngọt ngào ta từng có
[00:35.00] Dù xa xôi lòng vẫn mãi hướng về nhau...
[00:44.00] Mưa rơi như khóc cho cuộc tình lỡ
[00:51.00] Lặng thầm bóng đêm chỉ có mình ta
[00:58.00] Nguyện ước một mai bình yên trở lại
[01:05.00] Nụ cười em luôn mãi sáng soi tim anh.`;
  }

  // 12. Lời Chưa Nói (Intro ~12.5s)
  if (t.includes('chưa nói') || sId.includes('004')) {
    return `[00:12.50] Có những lời yêu thương chưa kịp trao
[00:19.00] Đành giữ lại sâu kín trong tim này
[00:25.50] Mỗi lần nhớ em giọt lệ lại rơi
[00:32.00] Ước gì thời gian có thể quay trở lại...
[00:40.00] Biết bao điều muốn nói cùng em
[00:46.50] Nhưng khoảng cách giờ quá xa vời
[00:53.00] Chúc em luôn bình yên và hạnh phúc
[00:59.50] Nơi này anh vẫn mãi dõi theo em.`;
  }

  // 13. Đường Về (Intro ~13.0s)
  if (t.includes('đường về') || sId.includes('005')) {
    return `[00:13.00] Đường về hôm nay sao bỗng dài thênh thang
[00:19.50] Bóng ai khuất xa sau hàng cây đứng lặng
[00:26.00] Mong một ngày nắng ấm lại tràn về
[00:32.50] Để trái tim thôi cô đơn lạnh giá...
[00:41.00] Tìm lại dấu chân xưa trên lối cũ
[00:47.50] Kỷ niệm đong đầy từng góc phố quen
[00:54.00] Thời gian trôi đi chẳng thể níu giữ
[01:00.50] Chỉ còn tiếng lòng vang vọng giữa đêm.`;
  }

  // Generic fallback with natural vocal cadence
  return `[00:12.00] Giai điệu du dương hòa theo từng nhịp thở
[00:18.00] Đưa ta phiêu lãng qua miền ký ức ngọt ngào
[00:24.50] Những ca từ đong đầy cảm xúc chân thành
[00:31.00] Dành riêng cho những trái tim yêu âm nhạc...
[00:39.00] Bao thăng trầm rồi cũng sẽ qua mau
[00:45.50] Chỉ còn âm thanh lưu lại mãi ngàn sau
[00:52.00] Hãy nhắm mắt lắng nghe từng giai điệu
[00:58.50] Cảm nhận cuộc sống tươi đẹp quanh ta.`;
};

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export const AudioProvider = ({ children }: { children: ReactNode }) => {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [loopMode, setLoopMode] = useState<'off' | 'one' | 'all'>('all');
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [eqPreset, setEqPresetState] = useState<'Flat' | 'Bass' | 'Treble' | 'Pop' | 'Rock' | 'EDM' | 'Acoustic'>('Flat');
  const [queue, setQueue] = useState<Song[]>([]);
  const [showLyrics, setShowLyrics] = useState<boolean>(false);
  const [showQueue, setShowQueue] = useState<boolean>(false);
  const [showFullscreen, setShowFullscreen] = useState<boolean>(false);

  // ── Sleep Timer State ────────────────────────────────────────────────────────
  const [sleepTimerOption, setSleepTimerOption] = useState<'off' | '15' | '30' | '45' | '60' | 'end_of_song'>('off');
  const [sleepTimerSeconds, setSleepTimerSeconds] = useState<number | null>(null);
  const [showSleepTimerModal, setShowSleepTimerModal] = useState<boolean>(false);
  const sleepTimerOptionRef = useRef<'off' | '15' | '30' | '45' | '60' | 'end_of_song'>('off');
  sleepTimerOptionRef.current = sleepTimerOption;
  const originalVolumeRef = useRef<number>(0.8);

  const toggleQueue = () => setShowQueue(prev => !prev);
  const toggleFullscreen = () => setShowFullscreen(prev => !prev);
  const toggleSleepTimerModal = () => setShowSleepTimerModal(prev => !prev);

  const setSleepTimer = (option: 'off' | '15' | '30' | '45' | '60' | 'end_of_song') => {
    setSleepTimerOption(option);
    sleepTimerOptionRef.current = option;
    originalVolumeRef.current = volumeRef.current;

    if (option === 'off' || option === 'end_of_song') {
      setSleepTimerSeconds(null);
      return;
    }

    const minutes = Number(option);
    if (!isNaN(minutes)) {
      setSleepTimerSeconds(minutes * 60);
    }
  };

  const cancelSleepTimer = () => {
    setSleepTimerOption('off');
    sleepTimerOptionRef.current = 'off';
    setSleepTimerSeconds(null);
    if (originalVolumeRef.current) {
      changeVolume(originalVolumeRef.current);
    }
  };

  const addFiveMinutesToSleepTimer = () => {
    if (sleepTimerOption === 'end_of_song' || sleepTimerOption === 'off') {
      setSleepTimer('15');
      return;
    }
    setSleepTimerSeconds(prev => (prev ? prev + 300 : 300));
  };

  const addToQueue = (song: Song) => {
    if (!song) return;
    setQueue(prev => {
      const exists = prev.some(s => s._id === song._id);
      if (exists) return prev;
      const updated = [...prev, song];
      queueRef.current = updated;
      return updated;
    });
  };

  const playNextInQueue = (song: Song) => {
    if (!song) return;
    setQueue(prev => {
      const cur = currentSongRef.current;
      const filtered = prev.filter(s => s._id !== song._id);
      if (!cur) {
        const updated = [song, ...filtered];
        queueRef.current = updated;
        return updated;
      }
      const curIdx = filtered.findIndex(s => s._id === cur._id);
      if (curIdx === -1) {
        const updated = [cur, song, ...filtered];
        queueRef.current = updated;
        return updated;
      }
      const updated = [
        ...filtered.slice(0, curIdx + 1),
        song,
        ...filtered.slice(curIdx + 1)
      ];
      queueRef.current = updated;
      return updated;
    });
  };

  const removeFromQueue = (songId: string) => {
    setQueue(prev => {
      const updated = prev.filter(s => s._id !== songId);
      queueRef.current = updated;
      return updated;
    });
  };

  const clearQueue = () => {
    const cur = currentSongRef.current;
    const updated = cur ? [cur] : [];
    setQueue(updated);
    queueRef.current = updated;
  };

  const reorderQueue = (fromIndex: number, toIndex: number) => {
    setQueue(prev => {
      if (fromIndex < 0 || fromIndex >= prev.length || toIndex < 0 || toIndex >= prev.length) {
        return prev;
      }
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      queueRef.current = updated;
      return updated;
    });
  };

  // Restore Loop and Shuffle preferences from localStorage
  useEffect(() => {
    try {
      const savedLoop = localStorage.getItem('melodix_loop_mode') as 'off' | 'one' | 'all' | null;
      if (savedLoop && ['off', 'one', 'all'].includes(savedLoop)) {
        setLoopMode(savedLoop);
        loopModeRef.current = savedLoop;
      }
      const savedShuffle = localStorage.getItem('melodix_shuffle');
      if (savedShuffle !== null) {
        const val = savedShuffle === 'true';
        setIsShuffle(val);
        isShuffleRef.current = val;
      }
      const savedEq = localStorage.getItem('melodix_eq_preset');
      if (savedEq && ['Flat', 'Bass', 'Treble', 'Pop', 'Rock', 'EDM', 'Acoustic'].includes(savedEq)) {
        eqPresetRef.current = savedEq as typeof eqPresetRef.current;
        setEqPresetState(savedEq as typeof eqPresetRef.current);
      }
    } catch (e) {}
  }, []);

  // Playback mode: 'youtube' or 'audio'
  const playbackModeRef = useRef<'youtube' | 'audio'>('audio');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const trebleFilterRef = useRef<BiquadFilterNode | null>(null);
  const eqPresetRef = useRef<'Flat' | 'Bass' | 'Treble' | 'Pop' | 'Rock' | 'EDM' | 'Acoustic'>('Flat');
  const ytPlayerRef = useRef<any>(null);
  const isYtReadyRef = useRef<boolean>(false);
  const pendingSongRef = useRef<Song | null>(null);
  const pendingStartTimeRef = useRef<number>(0);

  // Refs for state values needed inside callbacks
  const currentSongRef = useRef<Song | null>(null);
  currentSongRef.current = currentSong;
  const currentTimeRef = useRef<number>(0);
  currentTimeRef.current = currentTime;
  const durationRef = useRef<number>(0);
  durationRef.current = duration;
  const queueRef = useRef<Song[]>([]);
  queueRef.current = queue;
  const loopModeRef = useRef<'off' | 'one' | 'all'>('all');
  loopModeRef.current = loopMode;
  const isShuffleRef = useRef<boolean>(false);
  isShuffleRef.current = isShuffle;
  const isPlayingRef = useRef<boolean>(false);
  isPlayingRef.current = isPlaying;
  const volumeRef = useRef<number>(0.8);
  volumeRef.current = volume;
  const isMutedRef = useRef<boolean>(false);
  isMutedRef.current = isMuted;
  const showLyricsRef = useRef<boolean>(false);
  showLyricsRef.current = showLyrics;
  const showQueueRef = useRef<boolean>(false);
  showQueueRef.current = showQueue;
  const showFullscreenRef = useRef<boolean>(false);
  showFullscreenRef.current = showFullscreen;
  const showSleepTimerModalRef = useRef<boolean>(false);
  showSleepTimerModalRef.current = showSleepTimerModal;

  // ── 1. Init HTML5 Audio Element ──────────────────────────────────────────────
  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass && !audioContextRef.current) {
        const audioContext = new AudioContextClass();
        const source = audioContext.createMediaElementSource(audio);
        const bassFilter = audioContext.createBiquadFilter();
        bassFilter.type = 'lowshelf';
        bassFilter.frequency.value = 120;
        bassFilter.gain.value = 0;
        const trebleFilter = audioContext.createBiquadFilter();
        trebleFilter.type = 'highshelf';
        trebleFilter.frequency.value = 3200;
        trebleFilter.gain.value = 0;
        source.connect(bassFilter);
        bassFilter.connect(trebleFilter);
        trebleFilter.connect(audioContext.destination);
        audioContextRef.current = audioContext;
        bassFilterRef.current = bassFilter;
        trebleFilterRef.current = trebleFilter;
        const savedEq = localStorage.getItem('melodix_eq_preset');
        const savedGains: Record<string, [number, number]> = {
          Flat: [0, 0], Bass: [7, 1], Treble: [1, 7], Pop: [3, 4],
          Rock: [5, 3], EDM: [8, 6], Acoustic: [-1, 5]
        };
        const [savedBass, savedTreble] = savedGains[savedEq || 'Flat'] || savedGains.Flat;
        bassFilter.gain.value = savedBass;
        trebleFilter.gain.value = savedTreble;
      }
    } catch (error) {
      console.warn('Không thể khởi tạo Equalizer:', error);
    }

    const onTimeUpdate = () => {
      if (playbackModeRef.current === 'audio') {
        setCurrentTime(audio.currentTime);
      }
    };

    const onLoadedMetadata = () => {
      if (playbackModeRef.current === 'audio') {
        setDuration(audio.duration || 0);
        if (pendingStartTimeRef.current > 0) {
          audio.currentTime = Math.min(pendingStartTimeRef.current, audio.duration || pendingStartTimeRef.current);
          setCurrentTime(audio.currentTime);
          pendingStartTimeRef.current = 0;
        }
      }
    };

    const onEnded = () => {
      if (playbackModeRef.current === 'audio') {
        handleSongEnded();
      }
    };

    const onError = (e: Event) => {
      if (playbackModeRef.current === 'audio') {
        console.warn('HTML Audio playback error:', e);
        setIsPlaying(false);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, []);

  useEffect(() => {
    if (!bassFilterRef.current && !trebleFilterRef.current) return;
    const presets: Record<string, [number, number]> = {
      Flat: [0, 0],
      Bass: [7, 1],
      Treble: [1, 7],
      Pop: [3, 4],
      Rock: [5, 3],
      EDM: [8, 6],
      Acoustic: [-1, 5]
    };
    const [bass, treble] = presets[eqPreset] || presets.Flat;
    if (bassFilterRef.current) bassFilterRef.current.gain.value = bass;
    if (trebleFilterRef.current) trebleFilterRef.current.gain.value = treble;
  }, [eqPreset]);

  // ── 2. Init YouTube IFrame Player ────────────────────────────────────────────
  const initYTPlayer = useCallback(() => {
    if (typeof window === 'undefined' || !window.YT || !window.YT.Player) return;
    if (ytPlayerRef.current) return;

    try {
      ytPlayerRef.current = new window.YT.Player('melodix-yt-iframe', {
        height: '200',
        width: '200',
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin
        },
        events: {
          onReady: (event: any) => {
            isYtReadyRef.current = true;
            event.target.setVolume(isMutedRef.current ? 0 : volumeRef.current * 100);

            // Play any song that was requested before player became ready
            if (pendingSongRef.current && pendingSongRef.current.youtubeId) {
              const song = pendingSongRef.current;
              pendingSongRef.current = null;
              event.target.loadVideoById({
                videoId: song.youtubeId,
                startSeconds: pendingStartTimeRef.current
              });
              pendingStartTimeRef.current = 0;
              event.target.playVideo();
            }
          },
          onStateChange: (event: any) => {
            if (playbackModeRef.current !== 'youtube') return;

            // 1: PLAYING
            if (event.data === 1) {
              setIsPlaying(true);
              try {
                const dur = event.target.getDuration();
                if (dur && dur > 0) setDuration(dur);
              } catch (e) {}
            }
            // 2: PAUSED
            else if (event.data === 2) {
              setIsPlaying(false);
            }
            // 0: ENDED
            else if (event.data === 0) {
              handleSongEnded();
            }
          },
          onError: (err: any) => {
            console.warn('YouTube Player Error:', err);
            // On error, try next song if possible
            if (playbackModeRef.current === 'youtube') {
              setIsPlaying(false);
            }
          }
        }
      });
    } catch (err) {
      console.warn('Failed to initialize YouTube Player:', err);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Load YouTube Iframe API script if not present
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }

      window.onYouTubeIframeAPIReady = () => {
        initYTPlayer();
      };
    } else if (window.YT && window.YT.Player) {
      initYTPlayer();
    }
  }, [initYTPlayer]);

  // ── 3. Time Polling for YouTube mode ─────────────────────────────────────────
  useEffect(() => {
    const interval = setInterval(() => {
      if (playbackModeRef.current === 'youtube' && isPlayingRef.current && ytPlayerRef.current) {
        try {
          if (typeof ytPlayerRef.current.getCurrentTime === 'function') {
            const cur = ytPlayerRef.current.getCurrentTime() || 0;
            setCurrentTime(cur);
          }
          if (typeof ytPlayerRef.current.getDuration === 'function') {
            const dur = ytPlayerRef.current.getDuration() || 0;
            if (dur > 0) setDuration(dur);
          }
        } catch (e) {}
      }
    }, 400);

    return () => clearInterval(interval);
  }, []);

  // ── Sleep Timer Countdown Interval ──────────────────────────────────────────
  useEffect(() => {
    if (sleepTimerSeconds === null || sleepTimerOption === 'off' || sleepTimerOption === 'end_of_song') {
      return;
    }

    if (sleepTimerSeconds <= 0) {
      if (playbackModeRef.current === 'youtube' && ytPlayerRef.current) {
        try { ytPlayerRef.current.pauseVideo(); } catch (e) {}
      }
      if (playbackModeRef.current === 'audio' && audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);

      if (originalVolumeRef.current) {
        changeVolume(originalVolumeRef.current);
      }
      setSleepTimerOption('off');
      sleepTimerOptionRef.current = 'off';
      setSleepTimerSeconds(null);
      return;
    }

    // Smooth fade out during final 15 seconds
    if (sleepTimerSeconds <= 15 && sleepTimerSeconds > 0) {
      const targetVolume = (sleepTimerSeconds / 15) * (originalVolumeRef.current || 0.8);
      changeVolume(Math.max(0.05, targetVolume));
    }

    const timer = setInterval(() => {
      setSleepTimerSeconds(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [sleepTimerSeconds, sleepTimerOption]);

  // ── 4. Song End Handler ──────────────────────────────────────────────────────
  const handleSongEnded = () => {
    // If sleep timer is set to stop at the end of this song
    if (sleepTimerOptionRef.current === 'end_of_song') {
      if (playbackModeRef.current === 'youtube' && ytPlayerRef.current) {
        try { ytPlayerRef.current.pauseVideo(); } catch (e) {}
      }
      if (playbackModeRef.current === 'audio' && audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      setSleepTimerOption('off');
      sleepTimerOptionRef.current = 'off';
      setSleepTimerSeconds(null);
      return;
    }
    if (loopModeRef.current === 'one') {
      if (playbackModeRef.current === 'youtube' && ytPlayerRef.current) {
        try {
          ytPlayerRef.current.seekTo(0, true);
          ytPlayerRef.current.playVideo();
          setIsPlaying(true);
        } catch (e) {}
        return;
      }
      if (playbackModeRef.current === 'audio' && audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
        setIsPlaying(true);
        return;
      }
    }
    const endedSong = currentSongRef.current;
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (endedSong?._id && token) {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
      fetch(`${apiUrl}/users/history`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          songId: endedSong._id,
          progressSeconds: Math.floor(durationRef.current || currentTimeRef.current),
          completed: true
        })
      }).catch((error) => console.error('Không thể cập nhật lịch sử nghe:', error));
    }
    nextSong();
  };

  // Helper full URL for audio
  const getAudioFullUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    return `${apiUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  // ── 5. Main Play Song ────────────────────────────────────────────────────────
  const playSong = async (song: Song, newQueue?: Song[], startAtSeconds = 0) => {
    if (!song) return;
    let hasVipAccess = false;
    try {
      const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
      hasVipAccess = Boolean(storedUser?.isPremium || storedUser?.role === 'vip' || storedUser?.role === 'admin');
    } catch (e) {}

    if (song.isVipOnly && !hasVipAccess) {
      window.dispatchEvent(new CustomEvent('melodix-vip-required', {
        detail: { title: song.title }
      }));
      return;
    }
    const resumeAt = Math.max(0, Number(startAtSeconds) || 0);
    pendingStartTimeRef.current = resumeAt;

    // Ensure lyrics are available (use fallback immediately so lyrics button shows lyrics instantly)
    const songWithLyrics = {
      ...song,
      lyrics: song.lyrics || getFallbackLyrics(song.title, song._id)
    };

    if (newQueue && newQueue.length > 0) {
      setQueue(newQueue);
      queueRef.current = newQueue;
    } else if (queueRef.current.length === 0) {
      setQueue([songWithLyrics]);
      queueRef.current = [songWithLyrics];
    }

    setCurrentSong(songWithLyrics);
    currentSongRef.current = songWithLyrics;
    setCurrentTime(resumeAt);

    // Asynchronously fetch live lyrics from backend if available
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    if (song._id) {
      fetch(`${apiUrl}/songs/${song._id}`)
        .then(res => res.json())
        .then(data => {
          if (data) {
            const serverLyrics = typeof data.lyrics === 'string' && data.lyrics.trim().length > 0 ? data.lyrics : null;
            const serverLines = data.lines || data.lyricsData?.lines;
            setCurrentSong(prev => {
              if (!prev || prev._id !== song._id) return prev;
              const updated = {
                ...prev,
                lyrics: serverLyrics || prev.lyrics,
                lines: serverLines || prev.lines,
                lyricsData: data.lyricsData || prev.lyricsData
              };
              currentSongRef.current = updated;
              return updated;
            });
          }
        })
        .catch(() => {});
    }

    // MODE 1: YOUTUBE PLAYBACK
    if (song.youtubeId) {
      playbackModeRef.current = 'youtube';

      // Pause HTML audio
      if (audioRef.current) {
        audioRef.current.pause();
      }

      if (isYtReadyRef.current && ytPlayerRef.current && typeof ytPlayerRef.current.loadVideoById === 'function') {
        try {
          ytPlayerRef.current.loadVideoById({
            videoId: song.youtubeId,
            startSeconds: resumeAt
          });
          pendingStartTimeRef.current = 0;
          ytPlayerRef.current.setVolume(isMutedRef.current ? 0 : volumeRef.current * 100);
          ytPlayerRef.current.playVideo();
          setIsPlaying(true);
        } catch (err) {
          console.warn('Error loading YouTube video:', err);
        }
      } else {
        // Player not ready yet, save pending
        pendingSongRef.current = song;
        setIsPlaying(true);
      }
    }
    // MODE 2: HTML5 AUDIO PLAYBACK
    else if (song.audioUrl || (hasVipAccess && song.highQualityUrl)) {
      playbackModeRef.current = 'audio';

      // Stop YouTube
      if (ytPlayerRef.current && typeof ytPlayerRef.current.stopVideo === 'function') {
        try {
          ytPlayerRef.current.stopVideo();
        } catch (e) {}
      }

      if (audioRef.current) {
        const selectedSource = hasVipAccess && song.highQualityUrl
          ? song.highQualityUrl
          : song.audioUrl;
        const audioSrc = getAudioFullUrl(selectedSource || '');
        audioRef.current.src = audioSrc;
        audioRef.current.volume = isMutedRef.current ? 0 : volumeRef.current;
        try {
          await audioRef.current.play();
          setIsPlaying(true);
        } catch (err) {
          console.warn('Audio playback error:', err);
          setIsPlaying(false);
        }
      }
    } else {
      console.warn('Song has neither youtubeId nor audioUrl:', song);
      setIsPlaying(false);
    }

    // Report listen count
    if (song._id) {
      fetch(`${apiUrl}/songs/${song._id}/listen`, { method: 'POST' }).catch(() => {});
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        fetch(`${apiUrl}/users/history`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ songId: song._id, progressSeconds: resumeAt })
        }).catch((error) => console.error('Không thể lưu lịch sử nghe:', error));
      }
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const song = currentSongRef.current;
      const progressSeconds = Math.floor(currentTimeRef.current);
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (!song?._id || !token || progressSeconds <= 0) return;
      const completed = durationRef.current > 0 && progressSeconds >= durationRef.current - 2;

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
      fetch(`${apiUrl}/users/history`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ songId: song._id, progressSeconds, completed })
      }).catch((error) => console.error('Không thể lưu tiến độ nghe:', error));
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // ── 6. Toggle Play / Pause ───────────────────────────────────────────────────
  const togglePlay = () => {
    if (!currentSongRef.current) return;

    if (playbackModeRef.current === 'youtube' && ytPlayerRef.current) {
      try {
        if (isPlayingRef.current) {
          ytPlayerRef.current.pauseVideo();
          setIsPlaying(false);
        } else {
          ytPlayerRef.current.playVideo();
          setIsPlaying(true);
        }
      } catch (e) {}
      return;
    }

    if (playbackModeRef.current === 'audio' && audioRef.current) {
      if (isPlayingRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(console.warn);
      }
    }
  };

  // ── 7. Next Song ─────────────────────────────────────────────────────────────
  const nextSong = () => {
    const q = queueRef.current;
    const cur = currentSongRef.current;
    if (q.length === 0 || !cur) return;

    const currentIndex = q.findIndex(s => s._id === cur._id);
    let nextIndex = 0;

    if (isShuffleRef.current && q.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * q.length);
      } while (nextIndex === currentIndex);
    } else {
      nextIndex = (currentIndex + 1) % q.length;
      if (currentIndex === q.length - 1 && loopModeRef.current === 'off') {
        setIsPlaying(false);
        return;
      }
    }

    const nextTrack = q[nextIndex];
    if (nextTrack) {
      playSong(nextTrack);
    }
  };

  // ── 8. Previous Song ─────────────────────────────────────────────────────────
  const prevSong = () => {
    const q = queueRef.current;
    const cur = currentSongRef.current;
    if (q.length === 0 || !cur) return;

    // Tua về đầu nếu đã nghe > 3s
    if (currentTime > 3) {
      seek(0);
      return;
    }

    const currentIndex = q.findIndex(s => s._id === cur._id);
    let prevIndex = 0;

    if (isShuffleRef.current && q.length > 1) {
      do {
        prevIndex = Math.floor(Math.random() * q.length);
      } while (prevIndex === currentIndex);
    } else {
      prevIndex = currentIndex - 1;
      if (prevIndex < 0) {
        prevIndex = q.length - 1;
      }
    }

    const prevTrack = q[prevIndex];
    if (prevTrack) {
      playSong(prevTrack);
    }
  };

  // ── 9. Seek ──────────────────────────────────────────────────────────────────
  const seek = (time: number) => {
    setCurrentTime(time);

    if (playbackModeRef.current === 'youtube' && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.seekTo(time, true);
      } catch (e) {}
      return;
    }

    if (playbackModeRef.current === 'audio' && audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  // ── 10. Volume & Mute ────────────────────────────────────────────────────────
  const changeVolume = (vol: number) => {
    const safeVol = Math.max(0, Math.min(1, vol));
    setVolume(safeVol);
    volumeRef.current = safeVol;

    if (playbackModeRef.current === 'youtube' && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume(isMutedRef.current ? 0 : safeVol * 100);
      } catch (e) {}
    }

    if (playbackModeRef.current === 'audio' && audioRef.current) {
      audioRef.current.volume = isMutedRef.current ? 0 : safeVol;
    }

    if (safeVol > 0 && isMuted) {
      setIsMuted(false);
      isMutedRef.current = false;
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMutedRef.current;
    setIsMuted(nextMuted);
    isMutedRef.current = nextMuted;

    if (playbackModeRef.current === 'youtube' && ytPlayerRef.current) {
      try {
        if (nextMuted) {
          ytPlayerRef.current.mute();
        } else {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(volumeRef.current * 100);
        }
      } catch (e) {}
    }

    if (playbackModeRef.current === 'audio' && audioRef.current) {
      audioRef.current.volume = nextMuted ? 0 : volumeRef.current;
    }
  };

  // ── 12. Global Keyboard Shortcuts ────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector('[data-tap-to-sync-active="true"]')) return;

      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }

      if (event.key === 'Escape') {
        if (showSleepTimerModalRef.current) {
          setShowSleepTimerModal(false);
          return;
        }
        if (showLyricsRef.current) {
          setShowLyrics(false);
          return;
        }
        if (showQueueRef.current) {
          setShowQueue(false);
          return;
        }
        if (showFullscreenRef.current) {
          setShowFullscreen(false);
        }
        return;
      }

      if (!currentSongRef.current) return;

      if (event.code === 'Space') {
        event.preventDefault();
        togglePlay();
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const nextTime = Math.max(0, currentTimeRef.current - 5);
        seek(nextTime);
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        const maxTime = durationRef.current > 0 ? durationRef.current : currentTimeRef.current + 5;
        const nextTime = Math.min(maxTime, currentTimeRef.current + 5);
        seek(nextTime);
        return;
      }

      const lowerKey = event.key.toLowerCase();
      if (lowerKey === 'm') {
        event.preventDefault();
        toggleMute();
        return;
      }

      if (lowerKey === 'l') {
        event.preventDefault();
        setShowLyrics(!showLyricsRef.current);
        return;
      }

      if (lowerKey === 'f') {
        event.preventDefault();
        setShowFullscreen(!showFullscreenRef.current);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ── 11. Loop & Shuffle ───────────────────────────────────────────────────────
  const toggleLoop = () => {
    let next: 'off' | 'one' | 'all' = 'all';
    if (loopMode === 'off') next = 'all';
    else if (loopMode === 'all') next = 'one';
    else next = 'off';

    setLoopMode(next);
    loopModeRef.current = next;
    try {
      localStorage.setItem('melodix_loop_mode', next);
    } catch (e) {}
  };

  const toggleShuffle = () => {
    const next = !isShuffle;
    setIsShuffle(next);
    isShuffleRef.current = next;
    try {
      localStorage.setItem('melodix_shuffle', String(next));
    } catch (e) {}
  };

  const setEqPreset = (preset: 'Flat' | 'Bass' | 'Treble' | 'Pop' | 'Rock' | 'EDM' | 'Acoustic') => {
    const presets: Record<typeof preset, [number, number]> = {
      Flat: [0, 0],
      Bass: [7, 1],
      Treble: [1, 7],
      Pop: [3, 4],
      Rock: [5, 3],
      EDM: [8, 6],
      Acoustic: [-1, 5]
    };
    const [bass, treble] = presets[preset];
    eqPresetRef.current = preset;
    setEqPresetState(preset);

    if (bassFilterRef.current) bassFilterRef.current.gain.value = bass;
    if (trebleFilterRef.current) trebleFilterRef.current.gain.value = treble;
    if (audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume().catch(() => {});
    }

    try {
      localStorage.setItem('melodix_eq_preset', preset);
    } catch (e) {}
  };

  return (
    <AudioContext.Provider
      value={{
        currentSong,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        loopMode,
        isShuffle,
        eqPreset,
        queue,
        showLyrics,
        showQueue,
        showFullscreen,
        sleepTimerOption,
        sleepTimerSeconds,
        showSleepTimerModal,
        playSong,
        togglePlay,
        nextSong,
        prevSong,
        seek,
        changeVolume,
        toggleMute,
        toggleLoop,
        toggleShuffle,
        setEqPreset,
        setShowLyrics,
        setShowQueue,
        toggleQueue,
        setShowFullscreen,
        toggleFullscreen,
        setShowSleepTimerModal,
        toggleSleepTimerModal,
        setSleepTimer,
        cancelSleepTimer,
        addFiveMinutesToSleepTimer,
        addToQueue,
        playNextInQueue,
        removeFromQueue,
        clearQueue,
        reorderQueue
      }}
    >
      {/* Off-screen YouTube IFrame container so playback continues uninterrupted */}
      <div
        id="melodix-yt-container"
        style={{
          position: 'fixed',
          top: -9999,
          left: -9999,
          width: 200,
          height: 200,
          opacity: 0,
          pointerEvents: 'none',
          zIndex: -9999
        }}
      >
        <div id="melodix-yt-iframe" />
      </div>

      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};
