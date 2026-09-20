'use client';
import { useMsal } from "@azure/msal-react";
import { loginRequest } from "./lib/authConfig"; // File chứa scopes (quyền) ta tạo ở phần trước
import OneDriveMusic from './components/OneDriveMusic';
import SpotiLacMusic from './components/SpotiLacMusic';
import { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Search, Music, Shuffle, Repeat, Repeat1, Cloud, HardDrive } from 'lucide-react';

export interface Song {
  url: string;
  title: string;
  artist: string;
  cover?: string;
}

export default function MusicApp() {
  const { instance } = useMsal();
  const [activeSource, setActiveSource] = useState('onedrive');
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
    <div className="flex h-screen bg-slate-50 text-slate-800 font-sans">
      
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-indigo-600 flex items-center gap-2">
            <Music size={28} />
            Muziqeb
          </h1>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          <button 
            onClick={() => setActiveSource('onedrive')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeSource === 'onedrive' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-slate-100'}`}
          >
            <Cloud size={20} />
            OneDrive
          </button>
          <button 
            onClick={() => setActiveSource('spotilac')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeSource === 'spotilac' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-slate-100'}`}
          >
            <HardDrive size={20} />
            SpotiLAC
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-slate-50/50">
        <div className="flex-1 overflow-y-auto p-8 pb-32"> 
          {activeSource === 'onedrive' && <OneDriveMusic onPlay={playSongList} />}
          {activeSource === 'spotilac' && <SpotiLacMusic onPlay={playSongList} />}
        </div>
      </main>

      {/* Bottom Player */}
      <audio 
        ref={audioRef}
        src={currentSong?.url}
        autoPlay
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => handleNext(true)}
      />
      {/* BOTTOM PLAYER */}
      <div className="fixed bottom-0 w-full h-24 bg-white border-t border-slate-200 flex items-center px-6 justify-between shadow-[0_-4px_20px_-15px_rgba(0,0,0,0.1)] z-50">
        
        {/* Thông tin bài hát */}
        <div className="flex items-center gap-4 w-1/3">
          <div className="w-14 h-14 bg-slate-100 rounded-lg overflow-hidden flex items-center justify-center text-slate-400">
            {currentSong?.cover ? (
              <img src={currentSong.cover} alt="cover" className="w-full h-full object-cover" />
            ) : (
              <Music size={24} className={currentSong ? "text-indigo-500" : ""} />
            )}
          </div>
          <div>
            <div className="font-bold text-slate-800 line-clamp-1">{currentSong ? currentSong.title : 'Chưa chọn bài...'}</div>
            <div className="text-sm text-slate-500">{currentSong ? currentSong.artist : '--'}</div>
          </div>
        </div>

        {/* Nút điều khiển */}
        <div className="flex flex-col items-center gap-2 w-1/3">
          <div className="flex items-center gap-6">
            
            {/* NÚT SHUFFLE */}
            <button 
              onClick={() => setPlayMode((prev) => (prev + 1) % 4)}
              className="transition-all hover:scale-110 flex items-center justify-center w-8 h-8"
              title={
                playMode === 0 ? "Tắt auto chuyển" : 
                playMode === 1 ? "Phát tuần tự" : 
                playMode === 2 ? "Lặp lại 1 bài" : "Phát ngẫu nhiên"
              }
            >
              {playMode === 0 && <Repeat size={20} className="text-slate-300" />}
              {playMode === 1 && <Repeat size={20} className="text-indigo-600 drop-shadow-sm" />}
              {playMode === 2 && <Repeat1 size={20} className="text-indigo-600 drop-shadow-sm" />}
              {playMode === 3 && <Shuffle size={20} className="text-indigo-600 drop-shadow-sm" />}
            </button>

            {/* PREV */}
            <button onClick={handlePrev} className="text-slate-700 hover:text-indigo-600 transition-colors">
              <SkipBack size={24} />
            </button>
            
            {/* PLAY/PAUSE */}
            <button 
              onClick={togglePlayPause}
              disabled={!currentSong}
              className={`w-12 h-12 flex items-center justify-center rounded-full transition-transform shadow-md
                ${currentSong ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
            </button>
            
            {/* NEXT */}
            <button onClick={() => handleNext(false)} className="text-slate-700 hover:text-indigo-600 transition-colors">
              <SkipForward size={24} />
            </button>
          </div>
          
          {/* Thanh thời gian */}
          <div className="w-full flex items-center gap-3 text-xs text-slate-400 font-medium">
            <span className="w-8 text-right">{formatTime(currentTime)}</span>
            <input 
              type="range" min={0} max={duration || 100} value={currentTime} onChange={handleSeek}
              disabled={!currentSong}
              className="flex-1 h-1.5 accent-indigo-600 bg-slate-200 rounded-full cursor-pointer"
            />
            <span className="w-8">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="w-1/3 flex justify-end"></div>
      </div>
    </div>
  );
}