'use client';
import { useMsal } from "@azure/msal-react";
import { loginRequest } from "./lib/authConfig"; // File chứa scopes (quyền) ta tạo ở phần trước
import OneDriveMusic from './components/OneDriveMusic';
import SpotiLacMusic from './components/SpotiLacMusic';
import { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Search, Music, Shuffle, Repeat, Repeat1, Cloud, HardDrive, Menu, X } from 'lucide-react';

export interface Song {
  url: string;
  title: string;
  artist: string;
  cover?: string;
}

export default function MusicApp() {
  const { instance } = useMsal();
  const [activeSource, setActiveSource] = useState('onedrive');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // --- STATES CHO PLAYER ---
  const [isPlaying, setIsPlaying] = useState(false);
  const [playlist, setPlaylist] = useState<Song[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  // 0: Tắt auto chuyển, 1: Tuần tự, 2: Lặp 1 bài, 3: Shuffle
  const [playMode, setPlayMode] = useState<number>(1);  
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  

  // Hàm gọi khi nhấn nút
  const handleLogin = async () => {
    try {
      // Gọi loginPopup để mở cửa sổ đăng nhập của Microsoft
      const response = await instance.loginPopup(loginRequest);
      
      console.log("Đăng nhập thành công:", response.account?.username);
      // Lúc này thư viện sẽ tự động lưu token và trạng thái đăng nhập vào session
      
    } catch (error) {
      console.error("Lỗi khi đăng nhập Microsoft:", error);
    }
  };
  // Ref để điều khiển thẻ <audio> HTML5
  const audioRef = useRef<HTMLAudioElement>(null);

  // Bài hát đang phát được lấy từ playlist dựa vào currentIndex
  const currentSong = playlist[currentIndex] || null;
  // --- HÀM XỬ LÝ PLAYLIST ---
  // Gọi hàm này khi click vào 1 bài hát (Nhận vào cả danh sách và vị trí bài được click)
  const playSongList = (list: Song[], index: number) => {
    setPlaylist(list);
    setCurrentIndex(index);
    setIsPlaying(true);
  };

  const handleNext = (isAuto = false) => {
    if (playlist.length === 0) return;

    // TRẠNG THÁI 0: Tắt auto chuyển -> Nếu hết bài (isAuto) thì dừng nhạc
    if (isAuto && playMode === 0) {
      setIsPlaying(false);
      if (audioRef.current) audioRef.current.currentTime = 0;
      return;
    }

    // TRẠNG THÁI 2: Lặp 1 bài -> Nếu hết bài (isAuto) thì phát lại bài hiện tại
    if (isAuto && playMode === 2) {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
      }
      return;
    }

    // TRẠNG THÁI 3: Shuffle -> Random bài mới (áp dụng cho cả Auto và Manual)
    if (playMode === 3) {
      let randomIndex = currentIndex;
      while (randomIndex === currentIndex && playlist.length > 1) {
        randomIndex = Math.floor(Math.random() * playlist.length);
      }
      setCurrentIndex(randomIndex);
    } 
    // TRẠNG THÁI 1: Tuần tự -> Hoặc khi bấm Next thủ công ở mode 0 và 2
    else {
      setCurrentIndex((prev) => (prev + 1) % playlist.length);
    }
  };

  const handlePrev = () => {
    if (playlist.length === 0) return;
    // Lùi bài (Nếu đang ở bài 1 thì quay về bài cuối)
    setCurrentIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
  };
  const togglePlayPause = () => {
    if (!audioRef.current || !currentSong) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  // Cập nhật thanh tiến trình mỗi giây
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  // Lấy tổng thời gian bài hát khi load xong
  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  // Kéo thả thanh tiến trình
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  // Format giây thành phút:giây (VD: 225s -> 3:45)
  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return "0:00";
    const m = Math.floor(timeInSeconds / 60);
    const s = Math.floor(timeInSeconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Tự động play khi chọn bài mới
  useEffect(() => {
    
    if (audioRef.current && currentSong?.url) {
      audioRef.current.pause();
      audioRef.current.load();
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
  }, [currentSong]);
  
  // --- STATES GIAO DIỆN ---
  //const [activeSource, setActiveSource] = useState('onedrive');
  return (
    <div className="flex h-[100dvh] bg-slate-50 text-slate-800 font-sans overflow-hidden">
      
      {/* 1. SIDEBAR TRÊN DESKTOP (Ẩn trên mobile) */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200 flex-col z-10">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-indigo-600 flex items-center gap-2">
            <Music size={28} /> MuzikWeb
          </h1>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          <button onClick={() => setActiveSource('onedrive')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeSource === 'onedrive' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-slate-100'}`}>OneDrive</button>
          <button onClick={() => setActiveSource('spotilac')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeSource === 'spotilac' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-slate-100'}`}>SpotiLAC</button>
        </nav>
      </aside>

      {/* 2. MENU TRƯỢT TRÊN MOBILE */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-black/50 md:hidden flex" onClick={() => setIsMobileMenuOpen(false)}>
          <aside className="w-64 bg-white h-full flex flex-col shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 flex items-center justify-between border-b border-slate-100">
              <h1 className="text-xl font-bold text-indigo-600 flex items-center gap-2"><Music size={24} /> MuzikWeb</h1>
              <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-full"><X size={20} /></button>
            </div>
            <nav className="flex-1 px-4 py-4 space-y-2">
              <button onClick={() => { setActiveSource('onedrive'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${activeSource === 'onedrive' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-slate-100'}`}>OneDrive</button>
              <button onClick={() => { setActiveSource('spotilac'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${activeSource === 'spotilac' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-slate-100'}`}>SpotiLAC</button>
            </nav>
          </aside>
        </div>
      )}

      {/* 3. MAIN CONTENT (Header + Nội dung) */}
      <main className="flex-1 flex flex-col min-w-0 bg-slate-50/50">
        
        {/* Header Responsive */}
        <header className="h-16 md:h-20 px-4 md:px-8 flex items-center justify-between border-b border-slate-200 bg-white gap-4 shrink-0 relative z-40">
          <button className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg relative z-50 cursor-pointer" onClick={() => setIsMobileMenuOpen(true)}>
          
           <Menu size={24} className="pointer-events-none" />
          </button>
          
          <div className="flex-1 md:w-96 md:flex-none">
            {/* Input tìm kiếm giả lập trên Header - (Tuỳ bạn có muốn giữ không vì SpotiLac có ô tìm kiếm riêng) */}
            <div className="relative w-full max-w-md hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input type="text" placeholder="Tìm kiếm nhanh..." className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
        </header>

        {/* Nội dung danh sách nhạc */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-32 md:pb-32"> 
          {activeSource === 'onedrive' && <OneDriveMusic onPlay={playSongList} />}
          {activeSource === 'spotilac' && <SpotiLacMusic onPlay={playSongList} />}
        </div>
      </main>

      {/* THẺ AUDIO ẨN */}
      <audio 
        ref={audioRef} src={currentSong?.url} autoPlay preload="auto"
        onTimeUpdate={handleTimeUpdate} onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => handleNext(true)} 
      />

      {/* 4. BOTTOM PLAYER RESPONSIVE */}
      <div className="fixed bottom-0 w-full bg-white border-t border-slate-200 flex flex-col md:flex-row items-center px-4 md:px-6 py-2 md:py-0 md:h-24 justify-between shadow-[0_-4px_20px_-15px_rgba(0,0,0,0.1)] z-50">
        
        {/* Hàng 1 (Mobile) / Cột Trái (Desktop): Thông tin & Nút Play nhỏ */}
        <div className="flex items-center justify-between w-full md:w-1/3 mb-2 md:mb-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 md:w-14 md:h-14 bg-slate-100 rounded-lg overflow-hidden flex items-center justify-center text-slate-400 shrink-0">
              {currentSong?.cover ? <img src={currentSong.cover} alt="cover" className="w-full h-full object-cover" /> : <Music size={20} className={currentSong ? "text-indigo-500" : ""} />}
            </div>
            <div className="truncate">
              <div className="font-bold text-slate-800 text-sm md:text-base truncate">{currentSong ? currentSong.title : 'Chưa chọn bài...'}</div>
              <div className="text-xs md:text-sm text-slate-500 truncate">{currentSong ? currentSong.artist : '--'}</div>
            </div>
          </div>

          {/* Cụm nút Play chỉ hiện trên Mobile */}
          <div className="flex md:hidden items-center gap-3 shrink-0 ml-2">
            <button onClick={() => setPlayMode((p) => (p + 1) % 4)} className="w-8 h-8 flex items-center justify-center transition-transform active:scale-95">
              {playMode === 0 && <Repeat size={18} className="text-slate-300" />}
              {playMode === 1 && <Repeat size={18} className="text-indigo-600" />}
              {playMode === 2 && <Repeat1 size={18} className="text-indigo-600" />}
              {playMode === 3 && <Shuffle size={18} className="text-indigo-600" />}
            </button>
            <button onClick={togglePlayPause} disabled={!currentSong} className="w-10 h-10 flex items-center justify-center bg-indigo-600 text-white rounded-full shadow-md">
              {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={() => handleNext(false)} className="text-slate-600 p-2">
              <SkipForward size={20} />
            </button>
          </div>
        </div>

        {/* Cột Giữa: Nút điều khiển Desktop & Thanh thời gian */}
        <div className="flex flex-col items-center gap-1 md:gap-2 w-full md:w-1/3">
          
          {/* Cụm nút điều khiển to chỉ hiện trên Desktop */}
          <div className="hidden md:flex items-center gap-6">
            <button onClick={() => setPlayMode((prev) => (prev + 1) % 4)} className="transition-all hover:scale-110 flex items-center justify-center w-8 h-8">
              {playMode === 0 && <Repeat size={20} className="text-slate-300" />}
              {playMode === 1 && <Repeat size={20} className="text-indigo-600" />}
              {playMode === 2 && <Repeat1 size={20} className="text-indigo-600" />}
              {playMode === 3 && <Shuffle size={20} className="text-indigo-600" />}
            </button>
            <button onClick={handlePrev} className="text-slate-700 hover:text-indigo-600"><SkipBack size={24} /></button>
            <button onClick={togglePlayPause} disabled={!currentSong} className={`w-12 h-12 flex items-center justify-center rounded-full shadow-md ${currentSong ? 'bg-indigo-600 text-white hover:scale-105' : 'bg-slate-200 text-slate-400'}`}>
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={() => handleNext(false)} className="text-slate-700 hover:text-indigo-600"><SkipForward size={24} /></button>
          </div>
          
          {/* Thanh thời gian (Hiện trên cả Mobile & Desktop) */}
          <div className="w-full flex items-center gap-2 md:gap-3 text-[10px] md:text-xs text-slate-400 font-medium">
            <span className="w-7 md:w-8 text-right">{formatTime(currentTime)}</span>
            <input type="range" min={0} max={duration || 100} value={currentTime} onChange={handleSeek} disabled={!currentSong} className="flex-1 h-1 md:h-1.5 accent-indigo-600 bg-slate-200 rounded-full cursor-pointer" />
            <span className="w-7 md:w-8">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Cột Phải (Desktop): Có thể nhét thanh Volume vào đây sau */}
        <div className="hidden md:flex w-1/3 justify-end"></div>
      </div>
    </div>
  );
}