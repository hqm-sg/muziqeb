'use client';

import { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Music, Repeat, Repeat1, Shuffle, Search, Disc, ChevronDown } from 'lucide-react';
import OneDriveMusic from './components/OneDriveMusic';
import SpotiLacMusic from './components/SpotiLacMusic';
import dynamic from 'next/dynamic';
const TelegramMusic = dynamic(() => import('./components/TelegramMusic'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center text-slate-500 animate-pulse">Đang tải module Telegram...</div>
});

export interface Song { url: string; title: string; artist: string; cover?: string; }

export default function MusicApp() {
  const [activeSource, setActiveSource] = useState('onedrive'); 
  const [showNowPlaying, setShowNowPlaying] = useState(false);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [playlist, setPlaylist] = useState<Song[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [playMode, setPlayMode] = useState<number>(1); 
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  // STATE MỚI: Quản lý ảnh bìa hiển thị (Từ API hoặc Trích xuất từ File)
  const [displayCover, setDisplayCover] = useState<string | null>(null);
  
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

  // Xử lý Audio Phát nhạc
  useEffect(() => {
    if (audioRef.current && currentSong?.url) {
      audioRef.current.pause();
      audioRef.current.load();
      const p = audioRef.current.play();
      if (p !== undefined) p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [currentIndex]);

  // HỆ THỐNG TRÍCH XUẤT ẢNH BÌA TỪ FILE NHẠC
  useEffect(() => {
    if (!currentSong) return;

    // 1. Nếu nguồn đã cung cấp sẵn ảnh (như SpotiLAC), dùng luôn cho nhanh
    if (currentSong.cover) {
      setDisplayCover(currentSong.cover);
      return;
    }

    // 2. Reset ảnh cũ khi vừa chuyển bài
    setDisplayCover(null);
    let objectUrl = "";

    // 3. Trích xuất metadata từ file gốc (Dành cho OneDrive & Telegram)
    const fetchTags = async () => {
      try {
        // Import động để tránh lỗi SSR của Next.js
        await import('jsmediatags/dist/jsmediatags.min.js');
        const jsmediatags = (window as any).jsmediatags;
        
        jsmediatags.read(currentSong.url, {
          onSuccess: (tag) => {
            const picture = tag.tags.picture;
            if (picture) {
              // Chuyển đổi siêu tốc Dữ liệu ảnh thành URL hiển thị
              const data = new Uint8Array(picture.data);
              const blob = new Blob([data], { type: picture.format });
              objectUrl = URL.createObjectURL(blob);
              setDisplayCover(objectUrl);
            }
          },
          onError: (error) => {
            console.log("Bài hát này không có ảnh bìa gốc");
          }
        });
      } catch (err) {
        console.error("Lỗi khi đọc metadata", err);
      }
    };

    fetchTags();

    // Dọn dẹp bộ nhớ RAM khi chuyển sang bài khác
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [currentSong]);

  const formatTime = (s: number) => { if (isNaN(s)) return "0:00"; return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`; };

  return (
    <div className="relative h-[100dvh] bg-white text-slate-800 font-sans overflow-hidden">
      
      {/* MÀN HÌNH 1: DANH SÁCH NHẠC */}
      <div className="flex flex-col w-full h-full relative z-10">
        <div className="p-4 md:p-6 pb-2 max-w-3xl mx-auto w-full flex items-center justify-between">
          <h1 className="text-2xl font-bold text-indigo-600 flex items-center gap-2"><Music size={28} /> MuzikWeb</h1>
        </div>

        <div className="px-4 pt-2 pb-3 max-w-3xl mx-auto w-full">
           <div className="flex p-1 bg-slate-100 rounded-xl">
             <button onClick={() => setActiveSource('onedrive')} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeSource === 'onedrive' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>OneDrive</button>
             <button onClick={() => setActiveSource('telegram')} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeSource === 'telegram' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Telegram</button>
             <button onClick={() => setActiveSource('spotilac')} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeSource === 'spotilac' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>SpotiLAC</button>
           </div>
        </div>

        <div className="px-4 py-2 pb-4 border-b border-slate-100 max-w-3xl mx-auto w-full">
           <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
             <input type="text" placeholder="Tìm bài hát..." className="w-full pl-10 pr-4 py-2.5 bg-slate-50 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all" />
           </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pb-28 max-w-3xl mx-auto w-full relative">
            <div className={activeSource === 'onedrive' ? 'block animate-in fade-in duration-300' : 'hidden'}><OneDriveMusic onPlay={playSongList} /></div>
            <div className={activeSource === 'telegram' ? 'block animate-in fade-in duration-300' : 'hidden'}><TelegramMusic onPlay={playSongList} /></div>
            <div className={activeSource === 'spotilac' ? 'block animate-in fade-in duration-300' : 'hidden'}><SpotiLacMusic onPlay={playSongList} /></div>
        </div>
      </div>

      {/* THẺ AUDIO CỐ ĐỊNH */}
      <audio ref={audioRef} src={currentSong?.url} preload="auto" onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)} onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)} onEnded={() => handleNext(true)} />
      
      {/* MINI PLAYER */}
      <div 
        className={`fixed bottom-0 left-0 w-full bg-white/80 backdrop-blur-xl border-t border-slate-200 z-40 transition-transform duration-500 ease-in-out cursor-pointer shadow-[0_-10px_30px_rgba(0,0,0,0.1)] ${currentSong && !showNowPlaying ? 'translate-y-0' : 'translate-y-full'}`}
        onClick={() => setShowNowPlaying(true)}
      >
        <div className="max-w-3xl mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3 flex-1 overflow-hidden">
            <div className="w-12 h-12 bg-slate-100 rounded-lg overflow-hidden shrink-0 shadow-sm border border-slate-200">
               {/* SỬ DỤNG ẢNH BÌA ĐÃ TRÍCH XUẤT */}
               {displayCover ? <img src={displayCover} className="w-full h-full object-cover"/> : <Music className="w-full h-full p-2 text-slate-400"/>}
            </div>
            <div className="truncate pr-4">
               <div className="font-bold text-slate-800 text-sm truncate">{currentSong?.title}</div>
               <div className="text-xs text-slate-500 truncate mt-0.5">{currentSong?.artist}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button onClick={(e) => { e.stopPropagation(); togglePlayPause(); }} className="w-10 h-10 flex items-center justify-center bg-indigo-600 text-white rounded-full shadow-md active:scale-95 transition-transform">
               {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-1" />}
            </button>
          </div>
        </div>
      </div>

      {/* MÀN HÌNH 2: NOW PLAYING */}
      <div className={`fixed inset-0 z-50 bg-slate-50 flex flex-col transition-transform duration-500 ease-out ${showNowPlaying ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="flex items-center justify-between p-6 shrink-0 max-w-lg mx-auto w-full relative z-10">
          <button onClick={() => setShowNowPlaying(false)} className="p-2 text-slate-600 hover:bg-slate-200 rounded-full transition-colors active:bg-slate-300">
            <ChevronDown size={28} />
          </button>
          <span className="text-xs font-bold tracking-widest text-slate-400 uppercase flex items-center gap-2">
            <Disc size={14} className={isPlaying ? "animate-spin" : ""} /> Đang phát
          </span>
          <div className="w-12"></div>
        </div>

        <div className="flex-1 overflow-y-auto flex flex-col w-full max-w-lg mx-auto relative z-10">
          
          <div className="flex-1 flex flex-col items-center justify-center min-h-[350px] p-6">
             <div 
               className="relative w-64 h-64 md:w-80 md:h-80 rounded-full bg-slate-900 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.4)] border-[4px] border-slate-800 flex items-center justify-center animate-[spin_5s_linear_infinite] transition-transform" 
               style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
             >
                <div className="absolute inset-2 rounded-full border border-slate-700/40"></div>
                <div className="absolute inset-8 rounded-full border border-slate-700/30"></div>
                <div className="absolute inset-14 rounded-full border border-slate-700/40"></div>
                
                <div className="w-20 h-20 md:w-28 md:h-28 rounded-full overflow-hidden border-2 border-slate-400 z-10 bg-slate-200 shadow-inner">
                  {/* SỬ DỤNG ẢNH BÌA ĐÃ TRÍCH XUẤT CHO ĐĨA THAN */}
                  {displayCover ? (
                    <img src={displayCover} alt="cover" className="w-full h-full object-cover" />
                  ) : (
                    <Music size={32} className="w-full h-full p-6 text-slate-400 bg-slate-100" />
                  )}
                </div>
                <div className="absolute w-3 h-3 bg-slate-100 rounded-full z-20 shadow-inner"></div>
             </div>

             <div className="mt-10 text-center w-full px-6">
               <h2 className="text-2xl font-bold text-slate-800 line-clamp-2">{currentSong?.title}</h2>
               <p className="text-lg text-slate-500 mt-2 line-clamp-1">{currentSong?.artist}</p>
             </div>
          </div>

          <div className="p-6 shrink-0 pb-12 w-full">
            <div className="w-full flex items-center gap-3 text-xs text-slate-500 font-medium mb-8">
              <span className="w-8 text-right">{formatTime(currentTime)}</span>
              <input type="range" min={0} max={duration || 100} value={currentTime} onChange={(e) => {
                  if (audioRef.current) { audioRef.current.currentTime = Number(e.target.value); setCurrentTime(Number(e.target.value)); }
                }} disabled={!currentSong} className="flex-1 h-1.5 accent-indigo-600 bg-slate-200 rounded-full cursor-pointer" />
              <span className="w-8">{formatTime(duration)}</span>
            </div>

            <div className="flex items-center justify-between px-2">
              <button onClick={() => setPlayMode((p) => (p + 1) % 4)} className="w-10 h-10 flex items-center justify-center hover:scale-110 transition-transform">
                {playMode === 0 && <Repeat size={22} className="text-slate-300" />}
                {playMode === 1 && <Repeat size={22} className="text-indigo-600" />}
                {playMode === 2 && <Repeat1 size={22} className="text-indigo-600" />}
                {playMode === 3 && <Shuffle size={22} className="text-indigo-600" />}
              </button>
              
              <button onClick={handlePrev} className="w-12 h-12 flex items-center justify-center text-slate-700 hover:text-indigo-600 active:scale-95 transition-all">
                <SkipBack size={28} fill="currentColor" />
              </button>
              
              <button onClick={togglePlayPause} disabled={!currentSong} className="w-16 h-16 flex items-center justify-center rounded-full bg-indigo-600 text-white shadow-[0_10px_20px_rgba(79,70,229,0.3)] hover:scale-105 active:scale-95 transition-all">
                {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-2" />}
              </button>
              
              <button onClick={() => handleNext(false)} className="w-12 h-12 flex items-center justify-center text-slate-700 hover:text-indigo-600 active:scale-95 transition-all">
                <SkipForward size={28} fill="currentColor" />
              </button>
              
              <div className="w-10 h-10"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}