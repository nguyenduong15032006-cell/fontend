'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MagnifyingGlassIcon,
  BellIcon,
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  UserCircleIcon,
  IdentificationIcon,
  ShieldCheckIcon,
  MicrophoneIcon as MicrophoneOutlineIcon,
  Bars3Icon,
  MusicalNoteIcon
} from '@heroicons/react/24/outline';
import { BoltIcon, MicrophoneIcon, SparklesIcon, CheckBadgeIcon } from '@heroicons/react/24/solid';

interface HeaderProps {
  onOpenMobileMenu?: () => void;
}

interface NotificationItem {
  id: string;
  title: string;
  desc: string;
  href: string;
  tag: string;
  isVip?: boolean;
}

const Header = ({ onOpenMobileMenu }: HeaderProps) => {
  const router = useRouter();
  const { user, logout, isAuthenticated, isVip, premiumExpiresAt } = useAuth();
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'songs' | 'artists' | 'albums'>('all');
  const [searchSongs, setSearchSongs] = useState<any[]>([]);
  const [searchArtists, setSearchArtists] = useState<any[]>([]);
  const [searchAlbums, setSearchAlbums] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
  const avatarSrc = user?.avatar?.startsWith('/')
    ? `${apiUrl}${user.avatar}`
    : user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80';

  useEffect(() => {
    const keyword = searchTerm.trim();
    if (!keyword) {
      setSearchSongs([]);
      setSearchArtists([]);
      setSearchAlbums([]);
      setSearchError('');
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    setSearchError('');
    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      const normalizeText = (value: string) => value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/gi, 'd')
        .toLocaleLowerCase('vi');

      try {
        const shouldFetchSongs = activeFilter === 'all' || activeFilter === 'songs';
        const shouldFetchArtists = activeFilter === 'all' || activeFilter === 'artists';
        const shouldFetchAlbums = activeFilter === 'all' || activeFilter === 'albums';

        const [songsResponse, artistsResponse, albumsResponse] = await Promise.all([
          shouldFetchSongs
            ? fetch(`${apiUrl}/songs?keyword=${encodeURIComponent(keyword)}&limit=5`, {
                signal: controller.signal
              })
            : Promise.resolve(null),
          shouldFetchArtists
            ? fetch(`${apiUrl}/artists?keyword=${encodeURIComponent(keyword)}&limit=5`, {
                signal: controller.signal
              })
            : Promise.resolve(null),
          shouldFetchAlbums
            ? fetch(`${apiUrl}/albums`, { signal: controller.signal })
            : Promise.resolve(null)
        ]);

        if (songsResponse && !songsResponse.ok) {
          throw new Error('Không thể tìm bài hát lúc này.');
        }
        if (artistsResponse && !artistsResponse.ok) {
          throw new Error('Không thể tìm nghệ sĩ lúc này.');
        }
        if (albumsResponse && !albumsResponse.ok) {
          throw new Error('Không thể tìm album lúc này.');
        }

        const songsData = songsResponse ? await songsResponse.json() : null;
        const artistsData = artistsResponse ? await artistsResponse.json() : [];
        const albumsData = albumsResponse ? await albumsResponse.json() : [];
        const normalizedKeyword = normalizeText(keyword);

        const matchingArtists = Array.isArray(artistsData)
          ? artistsData.filter((artist: any) =>
              normalizeText(`${artist.name || ''} ${artist.stageName || ''}`).includes(normalizedKeyword)
            ).slice(0, 5)
          : [];

        const matchingAlbums = Array.isArray(albumsData)
          ? albumsData.filter((album: any) => {
              const artistNames = Array.isArray(album.artistIds)
                ? album.artistIds.map((artist: any) =>
                    typeof artist === 'string' ? artist : artist?.name
                  ).filter(Boolean).join(' ')
                : '';
              return normalizeText(`${album.title || ''} ${artistNames}`).includes(normalizedKeyword);
            }).slice(0, 5)
          : [];

        if (!controller.signal.aborted) {
          setSearchSongs(songsData?.songs || []);
          setSearchArtists(matchingArtists);
          setSearchAlbums(matchingAlbums);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Không thể tìm kiếm:', error);
        setSearchSongs([]);
        setSearchArtists([]);
        setSearchAlbums([]);
        setSearchError(error instanceof Error ? error.message : 'Không thể tìm kiếm lúc này.');
      } finally {
        if (!controller.signal.aborted) setSearchLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [activeFilter, apiUrl, searchTerm]);

  // Fetch real notification feed (latest releases + VIP status)
  useEffect(() => {
    let isMounted = true;
    const loadNotifications = async () => {
      const items: NotificationItem[] = [];

      if (isVip) {
        items.push({
          id: `vip_active_${user?.id || 'member'}`,
          title: '👑 Đặc quyền VIP Hoàng Gia đang bật',
          desc: premiumExpiresAt
            ? `Gói của bạn có hiệu lực đến ${new Date(premiumExpiresAt).toLocaleDateString('vi-VN')}.`
            : 'Bạn đang nghe nhạc chất lượng Lossless không quảng cáo.',
          href: '/thong-tin-ca-nhan',
          tag: 'Hội viên VIP',
          isVip: true
        });
      } else {
        items.push({
          id: 'vip_promo_notice',
          title: '⚡ Trải nghiệm Lossless 24-bit',
          desc: 'Nâng cấp gói VIP chỉ từ 29.000đ/tháng để mở khóa âm thanh Hi-Res.',
          href: '/goi-cuoc',
          tag: 'Ưu đãi VIP',
          isVip: true
        });
      }

      try {
        const res = await fetch(`${apiUrl}/songs?limit=3`);
        if (res.ok) {
          const data = await res.json();
          const latestSongs = Array.isArray(data?.songs) ? data.songs : [];
          latestSongs.slice(0, 3).forEach((song: any) => {
            const artist = song.artist || song.artistIds?.[0];
            const artistName = typeof artist === 'string' ? artist : artist?.name || 'Melodix Studio';
            items.push({
              id: `song_release_${song._id}`,
              title: `Bài hát mới: ${song.title}`,
              desc: `${artistName} • Bấm để nghe và hát Karaoke ngay.`,
              href: `/bai-hat/${song._id}`,
              tag: 'Mới phát hành'
            });
          });
        }
      } catch {
        // Keep VIP notice if network fails
      }

      if (!isMounted) return;
      setNotifications(items);

      try {
        const seenSignature = localStorage.getItem('melodix_notifications_seen');
        const currentSignature = items.map((i) => i.id).join('|');
        setHasUnreadNotifications(Boolean(currentSignature && seenSignature !== currentSignature));
      } catch {
        setHasUnreadNotifications(items.length > 0);
      }
    };

    loadNotifications();
    return () => {
      isMounted = false;
    };
  }, [apiUrl, isVip, premiumExpiresAt, user?.id]);

  const markNotificationsRead = () => {
    setHasUnreadNotifications(false);
    try {
      const signature = notifications.map((i) => i.id).join('|');
      if (signature) {
        localStorage.setItem('melodix_notifications_seen', signature);
      }
    } catch {}
  };

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!searchContainerRef.current?.contains(target)) {
        setShowSearchResults(false);
      }
      if (!notificationRef.current?.contains(target)) {
        setShowNotifications(false);
      }
      if (!userMenuRef.current?.contains(target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setShowSearchResults(true);
      searchInputRef.current?.focus();
      return;
    }

    setShowSearchResults(false);
    const q = encodeURIComponent(searchTerm.trim());
    const typeParam = activeFilter !== 'all' ? `&type=${activeFilter}` : '';
    router.push(`/tim-kiem?q=${q}${typeParam}`);
  };

  const handleFilterChange = (filter: 'all' | 'songs' | 'artists' | 'albums') => {
    setActiveFilter(filter);
    setShowSearchResults(true);
    searchInputRef.current?.focus();
  };

  const toggleVoiceSearch = () => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast('Trình duyệt của bạn chưa hỗ trợ tìm kiếm bằng giọng nói (hãy dùng Chrome hoặc Edge).', 'info');
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = 'vi-VN';
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
        setShowSearchResults(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');
        if (transcript) {
          setSearchTerm(transcript);
          setShowSearchResults(true);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          showToast('Vui lòng cho phép quyền Micro trong trình duyệt để tìm kiếm bằng giọng nói!', 'error');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 bg-[#090d11]/85 backdrop-blur-xl border-b border-[#17202b] px-4 sm:px-6 lg:px-8 py-3 sm:py-3.5 flex items-center justify-between gap-2.5 sm:gap-4">
      {/* Mobile Hamburger + Search Bar + Filter Pills */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3 max-w-2xl">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Mở menu điều hướng"
            className="lg:hidden p-2 rounded-xl bg-[#101720] border border-[#1b2533] text-[#8b9bb0] hover:text-white hover:border-[#0df580]/40 transition shrink-0 cursor-pointer"
          >
            <Bars3Icon className="w-5 h-5" />
          </button>
        )}
        <div ref={searchContainerRef} className="relative min-w-0 flex-1">
        <form onSubmit={handleSearch} className="relative min-w-0 flex-1">
          <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b7c93]" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setShowSearchResults(true);
            }}
            onFocus={() => setShowSearchResults(true)}
            aria-label="Tìm bài hát, nghệ sĩ hoặc album"
            placeholder={isListening ? '🎤 Đang lắng nghe... Hãy nói tên bài hát!' : 'Tìm bài hát, nghệ sĩ, album...'}
            className={`w-full pl-10 pr-10 py-2 bg-[#101720] border rounded-full text-xs text-white placeholder-[#55657a] focus:outline-none transition ${
              isListening
                ? 'border-red-500 ring-2 ring-red-500/30 placeholder-red-400 bg-red-950/20'
                : 'border-[#1b2533] focus:border-[#0df580] focus:ring-1 focus:ring-[#0df580]'
            }`}
          />
          {/* Voice Search Button */}
          <button
            type="button"
            onClick={toggleVoiceSearch}
            title={isListening ? 'Dừng lắng nghe' : 'Tìm kiếm bằng giọng nói'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#7d8f9f] hover:text-[#0df580] hover:bg-[#182330] transition cursor-pointer"
          >
            {isListening ? (
              <span className="relative flex items-center justify-center">
                <span className="absolute -inset-1 rounded-full bg-red-500/40 animate-ping" />
                <MicrophoneIcon className="w-4 h-4 text-red-500 relative z-10" />
              </span>
            ) : (
              <MicrophoneOutlineIcon className="w-4 h-4" />
            )}
          </button>
        </form>
        {showSearchResults && (
          <div
            role="region"
            aria-label="Kết quả tìm kiếm"
            className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(70vh,28rem)] overflow-y-auto rounded-2xl border border-[#1d2938] bg-[#101720] p-2 shadow-2xl"
          >
            {/* Active Voice Search Banner */}
            {isListening && (
              <div className="flex items-center gap-2.5 px-4 py-2.5 bg-red-500/10 border-b border-red-500/20 text-xs font-bold text-red-400 rounded-xl mb-2 animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
                <span>Đang lắng nghe tiếng Việt... Hãy nói: &quot;Sơn Tùng&quot;, &quot;Lạc Trôi&quot;, &quot;Ánh Đèn&quot;...</span>
              </div>
            )}
            {!searchTerm.trim() ? (
              <p className="px-3 py-4 text-xs text-[#6b7c93]">
                Nhập từ khóa để tìm{' '}
                {activeFilter === 'albums'
                  ? 'album'
                  : activeFilter === 'songs'
                  ? 'bài hát'
                  : activeFilter === 'artists'
                  ? 'nghệ sĩ'
                  : 'bài hát, nghệ sĩ và album'}.
              </p>
            ) : searchLoading ? (
              <p className="px-3 py-4 text-xs text-[#6b7c93]">Đang tìm kiếm...</p>
            ) : searchError ? (
              <p role="alert" className="px-3 py-4 text-xs text-rose-400">{searchError}</p>
            ) : searchSongs.length === 0 && searchArtists.length === 0 && searchAlbums.length === 0 ? (
              <p className="px-3 py-4 text-xs text-[#6b7c93]">Không tìm thấy kết quả phù hợp.</p>
            ) : (
              <>
                {searchSongs.length > 0 && (
                  <div>
                    <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-[#6b7c93]">
                      Bài hát
                    </p>
                    {searchSongs.map((song: any) => {
                      const artist = song.artist || song.artistIds?.[0];
                      const artistName = typeof artist === 'string'
                        ? artist
                        : artist?.name || 'Đang cập nhật';
                      return (
                        <Link
                          key={song._id}
                          href={`/bai-hat/${song._id}`}
                          onClick={() => setShowSearchResults(false)}
                          className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[#182330]"
                        >
                          <img
                            src={song.coverImage || ''}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-lg bg-[#1b2533] object-cover"
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold text-white">{song.title}</span>
                            <span className="mt-0.5 block truncate text-[11px] text-[#6b7c93]">{artistName}</span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
                {searchArtists.length > 0 && (
                  <div>
                    <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-[#6b7c93]">
                      Nghệ sĩ
                    </p>
                    {searchArtists.map((artist: any) => (
                      <Link
                        key={artist._id}
                        href={`/nghe-si/${artist._id}`}
                        onClick={() => setShowSearchResults(false)}
                        className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[#182330]"
                      >
                        <img
                          src={artist.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80'}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-full bg-[#1b2533] object-cover"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1 truncate text-xs font-semibold text-white">
                            <span className="truncate">{artist.name}</span>
                            {artist.isVerified && <CheckBadgeIcon className="h-3.5 w-3.5 shrink-0 text-[#0df580]" />}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-[#6b7c93]">Nghệ sĩ</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
                {searchAlbums.length > 0 && (
                  <div>
                    <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-[#6b7c93]">
                      Album
                    </p>
                    {searchAlbums.map((album: any) => {
                      const artists = Array.isArray(album.artistIds)
                        ? album.artistIds.map((artist: any) =>
                            typeof artist === 'string' ? artist : artist?.name
                          ).filter(Boolean).join(', ')
                        : '';
                      return (
                        <Link
                          key={album._id}
                          href={`/album/${album._id}`}
                          onClick={() => setShowSearchResults(false)}
                          className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[#182330]"
                        >
                          <img
                            src={album.coverImage || ''}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-lg bg-[#1b2533] object-cover"
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold text-white">{album.title}</span>
                            <span className="mt-0.5 block truncate text-[11px] text-[#6b7c93]">{artists || 'Album'}</span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {searchTerm.trim() && (
              <div className="pt-2 border-t border-[#182330] mt-1">
                <Link
                  href={`/tim-kiem?q=${encodeURIComponent(searchTerm.trim())}${activeFilter !== 'all' ? `&type=${activeFilter}` : ''}`}
                  onClick={() => setShowSearchResults(false)}
                  className="flex items-center justify-between rounded-xl border border-[#203248] bg-[#131d2b] px-3.5 py-2.5 text-xs font-bold text-[#0df580] hover:bg-[#1a283b] transition group"
                >
                  <span className="truncate">
                    Xem tất cả kết quả cho &quot;{searchTerm.trim()}&quot;
                  </span>
                  <span className="shrink-0 pl-2 group-hover:translate-x-0.5 transition-transform">➔</span>
                </Link>
              </div>
            )}
          </div>
        )}
        </div>

        {/* Filter Pills */}
        <div className="hidden shrink-0 items-center gap-1.5 text-[11px] font-bold xl:flex">
          <button
            type="button"
            onClick={() => handleFilterChange('all')}
            aria-pressed={activeFilter === 'all'}
            className={`px-3 py-1.5 rounded-full transition cursor-pointer ${
              activeFilter === 'all'
                ? 'bg-[#1a2432] text-white border border-[#273549]'
                : 'text-[#6b7c93] hover:text-white'
            } whitespace-nowrap`}
          >
            Tất cả
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange('songs')}
            aria-pressed={activeFilter === 'songs'}
            className={`px-3 py-1.5 rounded-full transition cursor-pointer ${
              activeFilter === 'songs'
                ? 'bg-[#1a2432] text-white border border-[#273549]'
                : 'text-[#6b7c93] hover:text-white'
            } whitespace-nowrap`}
          >
            Bài hát
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange('artists')}
            aria-pressed={activeFilter === 'artists'}
            className={`whitespace-nowrap px-3 py-1.5 rounded-full transition cursor-pointer ${
              activeFilter === 'artists'
                ? 'bg-[#1a2432] text-white border border-[#273549]'
                : 'text-[#6b7c93] hover:text-white'
            }`}
          >
            Nghệ sĩ
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange('albums')}
            aria-pressed={activeFilter === 'albums'}
            className={`px-3 py-1.5 rounded-full transition cursor-pointer ${
              activeFilter === 'albums'
                ? 'bg-[#1a2432] text-white border border-[#273549]'
                : 'text-[#6b7c93] hover:text-white'
            } whitespace-nowrap`}
          >
            Album
          </button>
        </div>
      </div>

      {/* Right Controls: NÂNG CẤP VIP + Bell + User Pill */}
      <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
        {/* NÂNG CẤP VIP Button (VIP badge if subscribed, Upgrade button if normal) */}
        {isVip ? (
          <Link
            href="/goi-cuoc"
            className="flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-slate-950 text-[11px] font-black uppercase tracking-wider transition shadow-lg shadow-amber-500/25 border border-amber-300/40 whitespace-nowrap"
          >
            <SparklesIcon className="w-3.5 h-3.5 text-amber-950 animate-pulse" />
            <span className="hidden sm:inline">👑 HỘI VIÊN VIP</span>
            <span className="sm:hidden">👑 VIP</span>
          </Link>
        ) : (
          <Link
            href="/goi-cuoc"
            className="flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-full bg-[#0df580] hover:bg-[#38f895] text-[#080c10] text-[11px] font-black uppercase tracking-wider transition shadow-lg shadow-[#0df580]/20 whitespace-nowrap"
          >
            <BoltIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">NÂNG CẤP VIP</span>
            <span className="sm:hidden">VIP</span>
          </Link>
        )}

        {/* Notification Bell */}
        <div ref={notificationRef} className="relative">
          <button
            type="button"
            title="Thông báo"
            aria-label="Thông báo"
            aria-expanded={showNotifications}
            aria-controls="notifications-panel"
            onClick={() => {
              const nextOpen = !showNotifications;
              setShowNotifications(nextOpen);
              setShowDropdown(false);
              if (nextOpen && hasUnreadNotifications) {
                markNotificationsRead();
              }
            }}
            className={`relative rounded-full border border-transparent p-2 transition hover:border-[#1d2938] hover:bg-[#131b24] hover:text-white cursor-pointer ${
              showNotifications ? 'bg-[#131b24] text-white' : 'text-[#7d8f9f]'
            }`}
          >
            <BellIcon className="h-4 w-4" />
            {hasUnreadNotifications && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#0df580] shadow-[0_0_8px_#0df580]" />
            )}
          </button>

          {showNotifications && (
            <section
              id="notifications-panel"
              aria-label="Thông báo"
              className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-[#1d2938] bg-[#101720] shadow-2xl sm:w-80"
            >
              <div className="flex items-center justify-between border-b border-[#1d2938] px-4 py-3">
                <h2 className="text-sm font-bold text-white">Thông báo</h2>
                <button
                  type="button"
                  onClick={markNotificationsRead}
                  className="text-[10px] font-bold text-[#0df580] hover:underline cursor-pointer"
                >
                  {hasUnreadNotifications ? 'Đánh dấu đã đọc' : 'Mới nhất'}
                </button>
              </div>
              {notifications.length > 0 ? (
                <div className="max-h-80 divide-y divide-[#17202b] overflow-y-auto">
                  {notifications.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setShowNotifications(false)}
                      className="flex items-start gap-3 px-4 py-3 transition hover:bg-[#16202c]"
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                          item.isVip
                            ? 'border-amber-400/30 bg-amber-400/15 text-amber-300'
                            : 'border-[#0df580]/25 bg-[#0df580]/10 text-[#0df580]'
                        }`}
                      >
                        {item.isVip ? <SparklesIcon className="h-4 w-4" /> : <MusicalNoteIcon className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                            item.isVip
                              ? 'bg-amber-400/15 text-amber-300'
                              : 'bg-[#0df580]/10 text-[#0df580]'
                          }`}
                        >
                          {item.tag}
                        </span>
                        <p className="mt-1 truncate text-xs font-bold text-white">{item.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#7e8f9f]">{item.desc}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="px-5 py-8 text-center">
                  <BellIcon className="mx-auto h-7 w-7 text-[#55657a]" />
                  <p className="mt-3 text-sm font-semibold text-[#c2ccda]">Chưa có thông báo mới</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#6b7c93]">
                    Thông báo về tài khoản và hoạt động nghe nhạc sẽ hiển thị tại đây.
                  </p>
                </div>
              )}
            </section>
          )}
        </div>

        {/* User Profile Pill */}
        {isAuthenticated && user ? (
          <div ref={userMenuRef} className="relative">
            <button
              onClick={() => {
                setShowDropdown((isOpen) => !isOpen);
                setShowNotifications(false);
              }}
              className={`flex items-center gap-2.5 p-1 pl-3 pr-1.5 rounded-full bg-[#101720] hover:bg-[#151f2b] transition border ${
                isVip ? 'border-amber-400/50 shadow-md shadow-amber-500/20' : 'border-[#1b2533]'
              }`}
            >
              <div className="text-left hidden md:block">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-white truncate max-w-[100px]">
                    {user.name || 'Minh Nguyễn'}
                  </span>
                  {isVip ? (
                    <span className="px-1.5 py-0.2 text-[9px] font-black uppercase bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 rounded shadow-sm">
                      👑 VIP
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.2 text-[9px] font-black uppercase bg-[#1e293b] text-[#94a3b8] rounded border border-slate-700">
                      FREE
                    </span>
                  )}
                </div>
                <p className={`text-[9px] font-semibold -mt-0.5 ${isVip ? 'text-amber-400' : 'text-[#6b7c93]'}`}>
                  {isVip ? '👑 Thành viên VIP' : 'Tài khoản thường'}
                </p>
              </div>

              <img
                src={avatarSrc}
                alt={user.name}
                className={`w-7 h-7 rounded-full object-cover ring-2 ${
                  isVip ? 'ring-amber-400 shadow-md shadow-amber-400/40' : 'ring-[#0df580]/40'
                }`}
              />
            </button>

            {/* Dropdown Menu */}
            {showDropdown && (
              <div className="absolute right-0 mt-2 w-52 bg-[#101720] border border-[#1d2938] rounded-2xl shadow-2xl py-1 z-50 animate-in fade-in">
                <div className="px-4 py-2 border-b border-[#1d2938]">
                  <p className="text-[10px] text-[#6b7c93]">Đăng nhập với</p>
                  <p className="text-xs font-bold text-white truncate">{user.email}</p>
                  {isVip && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full w-fit">
                      <span>👑 Gói VIP Hoàng Gia</span>
                    </div>
                  )}
                </div>

                <Link
                  href="/thong-tin-ca-nhan"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-[#8b9bb0] hover:text-white hover:bg-[#16202c] transition"
                >
                  <IdentificationIcon className="w-4 h-4 text-[#0df580]" />
                  Thông tin cá nhân
                </Link>

                <Link
                  href="/thu-vien"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-[#8b9bb0] hover:text-white hover:bg-[#16202c] transition"
                >
                  <UserCircleIcon className="w-4 h-4 text-[#0df580]" />
                  Thư viện cá nhân
                </Link>

                <Link
                  href="/goi-cuoc"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-[#0df580] hover:bg-[#16202c] transition font-bold"
                >
                  <BoltIcon className="w-4 h-4" />
                  Gói Hội Viên VIP
                </Link>

                <button
                  onClick={() => {
                    logout();
                    setShowDropdown(false);
                    router.push('/');
                  }}
                  className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-red-400 hover:bg-[#16202c] transition cursor-pointer"
                >
                  <ArrowRightOnRectangleIcon className="w-4 h-4" />
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="px-3.5 py-1.5 text-xs font-semibold text-[#8b9bb0] hover:text-white transition"
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="px-4 py-1.5 text-xs font-bold text-[#080c10] bg-[#0df580] hover:bg-[#38f895] rounded-full transition shadow-md shadow-[#0df580]/20"
            >
              Đăng ký
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
