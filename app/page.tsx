'use client';

import { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Music, Repeat, Repeat1, Shuffle, Search, Disc } from 'lucide-react';
import OneDriveMusic from './components/OneDriveMusic';
import SpotiLacMusic from './components/SpotiLacMusic';
import TelegramMusic from './components/TelegramMusic';

export interface Song { url: string; title: string; artist: string; cover?: string; }

export default function MusicApp() {
  const [activeSource, setActiveSource] = useState('onedrive'); 
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [playlist, setPlaylist] = useState<Song[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [playMode, setPlayMode] = useState<number>(1); 
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const currentSong = playlist[currentIndex] || null;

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
    <div className="flex flex-col md:flex-row h-[100dvh] bg-slate-50 text-slate-800 font-sans overflow-hidden">
      
      {/* 1. CỘT TRÁI: THANH SEGMENTS & DANH SÁCH NHẠC */}
      <aside className="w-full md:w-[400px] xl:w-[450px] flex flex-col bg-white md:border-r border-slate-200 z-10 shrink-0 shadow-[2px_0_15px_rgba(0,0,0,0.03)] order-2 md:order-1 h-full md:h-auto flex-1 md:flex-none">
        
        {/* Header Logo (Hiện trên Desktop, Mobile sẽ ẩn bớt cho gọn) */}
        <div className="hidden md:flex p-6 pb-2">
          <h1 className="text-2xl font-bold text-indigo-600 flex items-center gap-2"><Music size={28} /> MuzikWeb</h1>
        </div>

        {/* Thanh Segments (Tabs) thay thế cho Sidebar cũ */}
        <div className="px-4 pt-4 md:pt-2 pb-3 border-b border-slate-50">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button 
              onClick={() => setActiveSource('onedrive')} 
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeSource === 'onedrive' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              OneDrive
            </button>
            <button 
              onClick={() => setActiveSource('telegram')} 
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeSource === 'telegram' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Telegram
            </button>
            <button 
              onClick={() => setActiveSource('spotilac')} 
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeSource === 'spotilac' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              SpotiLAC
            </button>
          </div>
        </div>

        {/* Thanh tìm kiếm */}
        <div className="px-4 py-2 border-b border-slate-50">
           <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
             <input type="text" placeholder="Tìm bài hát..." className="w-full pl-10 pr-4 py-2 bg-slate-50 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all" />
           </div>
        </div>

        {/* Danh sách nhạc (Các Component hiển thị theo Tab) */}
        <div className="flex-1 overflow-y-auto p-4 pb-32 relative">
            <div className={activeSource === 'onedrive' ? 'block animate-in fade-in duration-300' : 'hidden'}><OneDriveMusic onPlay={playSongList} /></div>
            <div className={activeSource === 'telegram' ? 'block animate-in fade-in duration-300' : 'hidden'}><TelegramMusic onPlay={playSongList} /></div>
            <div className={activeSource === 'spotilac' ? 'block animate-in fade-in duration-300' : 'hidden'}><SpotiLacMusic onPlay={playSongList} /></div>
        </div>
      </aside>

      {/* 2. CỘT PHẢI / TRÊN CÙNG: ĐĨA THAN */}
      <main className={`flex-col items-center justify-center flex-1 bg-slate-50/50 transition-all order-1 md:order-2 shrink-0 md:shrink border-b border-slate-200 md:border-none ${currentSong ? 'flex py-6 md:py-0' : 'hidden md:flex'}`}>
         {currentSong ? (
           <>
             {/* Hiệu ứng Đĩa than */}
             <div className="relative w-40 h-40 md:w-80 md:h-80 rounded-full bg-slate-900 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.4)] border-[4px] border-slate-800 flex items-center justify-center animate-[spin_5s_linear_infinite]" style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}>
                <div className="absolute inset-2 rounded-full border border-slate-700/40"></div>
                <div className="absolute inset-6 rounded-full border border-slate-700/30"></div>
                <div className="absolute inset-10 rounded-full border border-slate-700/40"></div>
                <div className="absolute inset-14 rounded-full border border-slate-700/30"></div>
                <div className="absolute inset-20 rounded-full border border-slate-700/20 hidden md:block"></div>
                
                <div className="w-14 h-14 md:w-28 md:h-28 rounded-full overflow-hidden border-2 border-slate-400 z-10 bg-slate-200 shadow-inner">
                  {currentSong?.cover ? (
                    <img src={currentSong.cover} alt="cover" className="w-full h-full object-cover" />
                  ) : (
                    <Music size={32} className="w-full h-full p-4 md:p-8 text-slate-400 bg-slate-100" />
                  )}
                </div>
                <div className="absolute w-2 h-2 md:w-3 md:h-3 bg-slate-100 rounded-full z-20 shadow-inner"></div>
             </div>
             
             {/* Tên bài hát */}
             <div className="mt-4 md:mt-10 text-center px-4 max-w-md">
               <h2 className="text-base md:text-2xl font-bold text-slate-800 line-clamp-1 md:line-clamp-2">{currentSong.title}</h2>
               <p className="text-xs md:text-base text-slate-500 mt-1 md:mt-2 line-clamp-1">{currentSong.artist}</p>
             </div>
           </>
         ) : (
           <div className="flex flex-col items-center text-slate-400">
             <Disc size={80} className="mb-4 opacity-20" />
             <p className="font-medium text-sm md:text-base">Chọn bài hát từ danh sách để phát</p>
           </div>
         )}
      </main>

      {/* THẺ AUDIO ẨN */}
      <audio ref={audioRef} src={currentSong?.url} preload="auto" onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)} onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)} onEnded={() => handleNext(true)} />
      
      {/* 3. BOTTOM PLAYER CONTROLS */}
      <div className="fixed bottom-0 w-full bg-white border-t border-slate-200 flex flex-col md:flex-row items-center px-4 md:px-6 py-2 md:py-0 md:h-24 justify-between z-50 shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
        {/* Cột trái */}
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
          {/* Nút điều khiển Mobile */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button onClick={() => setPlayMode((p) => (p + 1) % 4)} className="w-8 h-8 flex items-center justify-center transition-transform active:scale-95">
              {playMode === 0 && <Repeat size={18} className="text-slate-300" />}
              {playMode === 1 && <Repeat size={18} className="text-indigo-600" />}
              {playMode === 2 && <Repeat1 size={18} className="text-indigo-600" />}
              {playMode === 3 && <Shuffle size={18} className="text-indigo-600" />}
            </button>
            <button onClick={togglePlayPause} disabled={!currentSong} className="w-9 h-9 flex items-center justify-center bg-indigo-600 text-white rounded-full active:scale-95 transition-transform shadow-md">
              {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={() => handleNext(false)} className="text-slate-700 p-1 active:text-indigo-600"><SkipForward size={20} /></button>
          </div>
        </div>

        {/* Cột giữa */}
        <div className="flex flex-col items-center gap-1 md:gap-2 w-full md:w-1/3">
          <div className="hidden md:flex items-center gap-6">
            <button onClick={() => setPlayMode((p) => (p + 1) % 4)} className="w-8 h-8 flex items-center justify-center hover:scale-110 transition-transform">
              {playMode === 0 && <Repeat size={20} className="text-slate-300" />}
              {playMode === 1 && <Repeat size={20} className="text-indigo-600" />}
              {playMode === 2 && <Repeat1 size={20} className="text-indigo-600" />}
              {playMode === 3 && <Shuffle size={20} className="text-indigo-600" />}
            </button>
            <button onClick={handlePrev} className="text-slate-700 hover:text-indigo-600"><SkipBack size={24} /></button>
            <button onClick={togglePlayPause} disabled={!currentSong} className={`w-12 h-12 flex items-center justify-center rounded-full transition-all ${currentSong ? 'bg-indigo-600 text-white shadow-lg hover:shadow-indigo-500/30 hover:scale-105' : 'bg-slate-200 text-slate-400'}`}>
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={() => handleNext(false)} className="text-slate-700 hover:text-indigo-600"><SkipForward size={24} /></button>
          </div>
          <div className="w-full flex items-center gap-2 text-[10px] md:text-xs text-slate-400">
            <span className="w-7 text-right">{formatTime(currentTime)}</span>
            <input type="range" min={0} max={duration || 100} value={currentTime} onChange={(e) => {
              if (audioRef.current) { audioRef.current.currentTime = Number(e.target.value); setCurrentTime(Number(e.target.value)); }
            }} disabled={!currentSong} className="flex-1 h-1 md:h-1.5 accent-indigo-600 bg-slate-200 rounded-full cursor-pointer" />
            <span className="w-7">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Cột phải (Dành cho Volume) */}
        <div className="hidden md:flex w-1/3 justify-end"></div>
      </div>
    </div>
  );
}