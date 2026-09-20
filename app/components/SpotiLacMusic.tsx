'use client';

import { useState } from 'react';
import { Search, Play, HardDrive, Loader2, Music } from 'lucide-react';

export default function SpotiLacMusic({ onPlay }: { onPlay: (list: any[], index: number) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const searchMusic = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setHasSearched(true);

    try {
      // Gọi API tìm kiếm nhạc miễn phí của Apple (iTunes)
      // limit=20: Lấy 20 kết quả
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=20`);
      const data = await res.json();
      
      setResults(data.results || []);
    } catch (error) {
      console.error("Lỗi khi tìm nhạc:", error);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 min-h-[500px]">
      
      {/* Header & Thanh tìm kiếm */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2 text-slate-800">
            <HardDrive className="text-indigo-600" size={24} />
            Thư viện SpotiLAC
          </h2>
          <p className="text-sm text-slate-500 mt-1">Tìm kiếm hàng triệu bài hát trực tuyến</p>
        </div>

        <form onSubmit={searchMusic} className="flex gap-2">
          <div className="relative w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Nhập tên bài hát hoặc nghệ sĩ..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
            />
          </div>
          <button 
            type="submit"
            disabled={isSearching}
            className="px-6 py-2.5 bg-indigo-600 text-white rounded-full font-medium hover:bg-indigo-700 transition disabled:opacity-70 flex items-center gap-2"
          >
            {isSearching ? <Loader2 size={18} className="animate-spin" /> : 'Tìm'}
          </button>
        </form>
      </div>

      {/* Kết quả tìm kiếm */}
      <div>
        {isSearching ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Loader2 size={40} className="animate-spin text-indigo-300 mb-4" />
            <p>Đang tìm kiếm trên SpotiLAC...</p>
          </div>
        ) : hasSearched && results.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            Không tìm thấy bài hát nào khớp với "{query}".
          </div>
        ) : !hasSearched ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Search size={48} className="text-slate-200 mb-4" />
            <p>Gõ tên bài hát vào ô tìm kiếm để bắt đầu</p>
          </div>
        ) : (
          <div className="space-y-2">
            {results.map((song, index) => (
              <div 
                key={song.trackId} 
                className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl group transition cursor-pointer border border-transparent hover:border-slate-100"
                onClick={() => {
                    // 1. Chuyển đổi dữ liệu SpotiLAC thành chuẩn chung Song[]
                    const formattedPlaylist = results.map(s => ({
                      url: s.previewUrl,
                      title: s.trackName,
                      artist: s.artistName,
                      cover: s.artworkUrl100
                    }));
                    // 2. Gửi Playlist và index
                    onPlay(formattedPlaylist, index);
                 }}
              >
                <div className="flex items-center gap-4 w-1/2">
                  <span className="text-slate-400 w-6 text-right font-medium">{index + 1}</span>
                  
                  {/* Ảnh bìa bài hát */}
                  <div className="relative w-12 h-12 rounded-md overflow-hidden bg-slate-200 shadow-sm flex-shrink-0">
                    {song.artworkUrl100 ? (
                      <img src={song.artworkUrl100} alt="cover" className="w-full h-full object-cover" />
                    ) : (
                      <Music className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-400" />
                    )}
                    
                    {/* Nút Play đè lên ảnh khi hover */}
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play size={20} fill="white" className="text-white" />
                    </div>
                  </div>

                  <div className="truncate">
                    <p className="font-bold text-slate-800 truncate">{song.trackName}</p>
                    <p className="text-xs text-slate-500 truncate">{song.artistName}</p>
                  </div>
                </div>

                <div className="w-1/4 text-sm text-slate-500 truncate">
                  {song.collectionName || 'Single'}
                </div>

                <div className="w-1/4 flex justify-end">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-green-100 text-green-700">
                    320kbps
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}