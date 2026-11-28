'use client';

import { useState, useRef, useEffect } from 'react';
// Bổ sung thêm icon Send (Telegram) và Disc (Đĩa than)
import { Play, Pause, SkipBack, SkipForward, Music, Repeat, Repeat1, Shuffle, Menu, X, Search, Send, Disc } from 'lucide-react';
import OneDriveMusic from './components/OneDriveMusic';
import SpotiLacMusic from './components/SpotiLacMusic';
// Import component mới
import TelegramMusic from './components/TelegramMusic';

export interface Song { url: string; title: string; artist: string; cover?: string; }

export default function MusicApp() {
  // Thêm 'telegram' vào các source
  const [activeSource, setActiveSource] = useState('telegram'); 
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [playlist, setPlaylist] = useState<Song[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [playMode, setPlayMode] = useState<number>(1); 
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const currentSong = playlist[currentIndex] || null;

  // ... (Giữ nguyên toàn bộ các hàm playSongList, handleNext, handlePrev, togglePlayPause, formatTime, useEffect như cũ) ...
  const playSongList = (list: Song[], index: number) => { setPlaylist(list); setCurrentIndex(index); setIsPlaying(true); };
  const handleNext = (isAuto = false) => {
    if (playlist.length === 0) return;
    if (isAuto && playMode === 0) { setIsPlaying(false); if (audioRef.current) audioRef.current.currentTime = 0; return; }
    if (isAuto && playMode === 2) { if (audioRef.current) { audioRef.current.currentTime = 0; audioRef.current.play(); } return; }
    if (playMode === 3) {
      let r = currentIndex;
      while (r === currentIndex && playlist.length > 1) r = Math.floor(Math.random() * playlist.length);
      setCurrentIndex(r);
    } else setCurrentIndex((prev) => (prev + 1) % playlist.length);
  };
  const handlePrev = () => { if (playlist.length === 0) return; setCurrentIndex((prev) => (prev - 1 + playlist.length) % playlist.length); };
  const togglePlayPause = () => { if (!audioRef.current || !currentSong) return; if (isPlaying) audioRef.current.pause(); else audioRef.current.play(); setIsPlaying(!isPlaying); };

  useEffect(() => {
    if (audioRef.current && currentSong?.url) {
      audioRef.current.pause();
      audioRef.current.load();
      const p = audioRef.current.play();
      if (p !== undefined) p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [currentIndex]);

  const formatTime = (s: number) => { if (isNaN(s)) return "0:00"; return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`; };

  return (
    <div className="flex h-[100dvh] bg-slate-50 text-slate-800 font-sans overflow-hidden">
      
      {/* SIDEBAR */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200 flex-col z-10 shrink-0">
        <div className="p-6"><h1 className="text-2xl font-bold text-indigo-600 flex items-center gap-2"><Music size={28} /> MuzikWeb</h1></div>
        <nav className="flex-1 px-4 space-y-2">
          <button onClick={() => setActiveSource('onedrive')} className={`w-full text-left px-4 py-3 rounded-xl ${activeSource === 'onedrive' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-slate-100'}`}>OneDrive</button>
          <button onClick={() => setActiveSource('telegram')} className={`w-full text-left px-4 py-3 rounded-xl flex items-center gap-2 ${activeSource === 'telegram' ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-slate-100'}`}><Send size={18}/> Telegram</button>
          <button onClick={() => setActiveSource('spotilac')} className={`w-full text-left px-4 py-3 rounded-xl ${activeSource === 'spotilac' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-slate-100'}`}>SpotiLAC</button>
        </nav>
      </aside>

      {/* MOBILE MENU TRƯỢT */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-black/50 md:hidden flex" onClick={() => setIsMobileMenuOpen(false)}>
          <aside className="w-64 bg-white h-full flex flex-col shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 flex items-center justify-between border-b">
              <h1 className="text-xl font-bold text-indigo-600"><Music size={24} /> MuzikWeb</h1>
              <button onClick={() => setIsMobileMenuOpen(false)} className="p-2"><X size={20} /></button>
            </div>
            <nav className="p-4 space-y-2">
              <button onClick={() => { setActiveSource('onedrive'); setIsMobileMenuOpen(false); }} className="w-full text-left p-3 rounded-xl hover:bg-slate-100">OneDrive</button>
              <button onClick={() => { setActiveSource('telegram'); setIsMobileMenuOpen(false); }} className="w-full text-left p-3 rounded-xl hover:bg-slate-100 flex items-center gap-2"><Send size={18}/> Telegram</button>
              <button onClick={() => { setActiveSource('spotilac'); setIsMobileMenuOpen(false); }} className="w-full text-left p-3 rounded-xl hover:bg-slate-100">SpotiLAC</button>
            </nav>
          </aside>
        </div>
      )}

      {/* MAIN CONTENT VÀ ĐĨA THAN */}
      <main className="flex-1 flex flex-col md:flex-row min-w-0 bg-slate-50/50">
        
        {/* KHU VỰC DANH SÁCH (TRÁI) */}
        <div className="flex-1 flex flex-col h-full min-w-0">
          <header className="relative z-40 h-16 md:h-20 px-4 md:px-8 flex items-center border-b border-slate-200 bg-white gap-4 shrink-0">
            <button className="md:hidden p-2 text-slate-600 hover:bg-slate-100 active:bg-slate-200 rounded-lg relative z-50 cursor-pointer" onClick={() => setIsMobileMenuOpen(true)}>
              <Menu size={24} className="pointer-events-none" />
            </button>
            <div className="hidden md:flex relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input type="text" placeholder="Tìm kiếm nhanh..." className="w-full pl-10 pr-4 py-2 bg-slate-50 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-32 md:pb-32"> 
            {activeSource === 'onedrive' && <OneDriveMusic onPlay={playSongList} />}
            {activeSource === 'telegram' && <TelegramMusic onPlay={playSongList} />}
            {activeSource === 'spotilac' && <SpotiLacMusic onPlay={playSongList} />}
          </div>
        </div>

        {/* KHU VỰC NOW PLAYING - ĐĨA THAN (PHẢI) - Ẩn trên Mobile */}
        {currentSong && (
          <div className="hidden lg:flex w-80 bg-white border-l border-slate-200 flex-col items-center justify-center p-8 pb-32 shadow-[inset_1px_0_20px_rgba(0,0,0,0.02)]">
            <h3 className="text-sm font-bold text-slate-400 tracking-widest uppercase mb-12 flex items-center gap-2">
              <Disc size={16} /> Đang phát
            </h3>
            
            {/* THIẾT KẾ ĐĨA THAN */}
            {/* Thuộc tính animationPlayState giúp Pause đĩa khi Pause nhạc */}
            <div 
              className="relative w-56 h-56 rounded-full bg-slate-900 shadow-2xl border-[4px] border-slate-800 flex items-center justify-center animate-[spin_5s_linear_infinite]"
              style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
            >
              {/* Các vòng rãnh đĩa (Grooves) */}
              <div className="absolute inset-2 rounded-full border border-slate-700/40"></div>
              <div className="absolute inset-6 rounded-full border border-slate-700/30"></div>
              <div className="absolute inset-10 rounded-full border border-slate-700/40"></div>
              <div className="absolute inset-14 rounded-full border border-slate-700/30"></div>

              {/* Ảnh Cover Tâm đĩa */}
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-slate-400 z-10 bg-slate-200">
                {currentSong?.cover ? (
                  <img src={currentSong.cover} alt="cover" className="w-full h-full object-cover" />
                ) : (
                  <Music size={32} className="w-full h-full p-4 text-slate-400 bg-slate-100" />
                )}
              </div>

              {/* Lỗ tròn nhỏ ở giữa */}
              <div className="absolute w-2.5 h-2.5 bg-white rounded-full z-20 shadow-inner"></div>
            </div>

            <div className="mt-12 text-center">
              <h2 className="text-xl font-bold text-slate-800 line-clamp-2">{currentSong.title}</h2>
              <p className="text-slate-500 mt-2">{currentSong.artist}</p>
            </div>
          </div>
        )}
      </main>

      {/* AUDIO PLAYER & BOTTOM CONTROL BAR GIỮ NGUYÊN (Không đổi code) */}
      <audio ref={audioRef} src={currentSong?.url} preload="auto" onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)} onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)} onEnded={() => handleNext(true)} />
      
      {/* (Phần <div className="fixed bottom-0..."> giữ nguyên code từ phiên bản Mobile & Desktop trước) */}
      <div className="fixed bottom-0 w-full bg-white border-t border-slate-200 flex flex-col md:flex-row items-center px-4 md:px-6 py-2 md:py-0 md:h-24 justify-between z-50 shadow-[0_-4px_20px_-15px_rgba(0,0,0,0.1)]">
        {/* Info Cột Trái */}
        <div className="flex items-center justify-between w-full md:w-1/3 mb-2 md:mb-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 md:w-14 md:h-14 bg-slate-100 rounded-lg overflow-hidden flex items-center justify-center text-slate-400 shrink-0">
              {currentSong?.cover ? <img src={currentSong.cover} alt="cover" className="w-full h-full object-cover" /> : <Music size={20} />}
            </div>
            <div className="truncate pr-2">
              <div className="font-bold text-slate-800 text-sm md:text-base truncate">{currentSong ? currentSong.title : 'Chưa chọn bài'}</div>
              <div className="text-xs md:text-sm text-slate-500 truncate">{currentSong ? currentSong.artist : '--'}</div>
            </div>
          </div>
          {/* Nút Play Mobile */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button onClick={() => setPlayMode((p) => (p + 1) % 4)} className="w-8 h-8 flex items-center justify-center transition-transform active:scale-95">
              {playMode === 0 && <Repeat size={18} className="text-slate-300" />}
              {playMode === 1 && <Repeat size={18} className="text-indigo-600" />}
              {playMode === 2 && <Repeat1 size={18} className="text-indigo-600" />}
              {playMode === 3 && <Shuffle size={18} className="text-indigo-600" />}
            </button>
            <button onClick={togglePlayPause} disabled={!currentSong} className="w-9 h-9 flex items-center justify-center bg-indigo-600 text-white rounded-full active:scale-95 transition-transform">
              {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={() => handleNext(false)} className="text-slate-700 p-1 active:text-indigo-600"><SkipForward size={20} /></button>
          </div>
        </div>

        {/* Controls Cột Giữa */}
        <div className="flex flex-col items-center gap-1 md:gap-2 w-full md:w-1/3">
          <div className="hidden md:flex items-center gap-6">
            <button onClick={() => setPlayMode((p) => (p + 1) % 4)} className="w-8 h-8 flex items-center justify-center hover:scale-110 transition-transform">
              {playMode === 0 && <Repeat size={20} className="text-slate-300" />}
              {playMode === 1 && <Repeat size={20} className="text-indigo-600" />}
              {playMode === 2 && <Repeat1 size={20} className="text-indigo-600" />}
              {playMode === 3 && <Shuffle size={20} className="text-indigo-600" />}
            </button>
            <button onClick={handlePrev} className="text-slate-700 hover:text-indigo-600"><SkipBack size={24} /></button>
            <button onClick={togglePlayPause} disabled={!currentSong} className={`w-12 h-12 flex items-center justify-center rounded-full ${currentSong ? 'bg-indigo-600 text-white shadow-md hover:scale-105' : 'bg-slate-200 text-slate-400'}`}>
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={() => handleNext(false)} className="text-slate-700 hover:text-indigo-600"><SkipForward size={24} /></button>
          </div>
          {/* Thanh Tiến trình */}
          <div className="w-full flex items-center gap-2 text-[10px] md:text-xs text-slate-400">
            <span className="w-7 text-right">{formatTime(currentTime)}</span>
            <input type="range" min={0} max={duration || 100} value={currentTime} onChange={(e) => {
              if (audioRef.current) { audioRef.current.currentTime = Number(e.target.value); setCurrentTime(Number(e.target.value)); }
            }} disabled={!currentSong} className="flex-1 h-1 md:h-1.5 accent-indigo-600 bg-slate-200 rounded-full" />
            <span className="w-7">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="hidden md:flex w-1/3 justify-end"></div>
      </div>
    </div>
  );
}