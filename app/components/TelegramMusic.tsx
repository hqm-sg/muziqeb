'use client';

import { useState, useEffect } from 'react';
import { Play, RefreshCw, Send, Lock, Music } from 'lucide-react';

export default function TelegramMusic({ onPlay }: { onPlay: (list: any[], index: number) => void }) {
  const [botToken, setBotToken] = useState('');
  const [isTokenSaved, setIsTokenSaved] = useState(false);
  const [songs, setSongs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Lấy token từ LocalStorage khi khởi chạy
  useEffect(() => {
    const savedToken = localStorage.getItem('telegram_bot_token');
    if (savedToken) {
      setBotToken(savedToken);
      setIsTokenSaved(true);
    }
  }, []);

  const saveToken = (e: React.FormEvent) => {
    e.preventDefault();
    if (!botToken.trim()) return;
    localStorage.setItem('telegram_bot_token', botToken.trim());
    setIsTokenSaved(true);
    fetchTelegramMusic(botToken.trim());
  };

  const fetchTelegramMusic = async (token: string) => {
    setIsLoading(true);
    try {
      // 1. Lấy danh sách tin nhắn gửi đến Bot
      const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
      const data = await res.json();

      if (!data.ok) throw new Error(data.description);

      // Lọc ra các tin nhắn có chứa file Audio
      const audioMessages = data.result
        .map((update: any) => update.message?.audio)
        .filter((audio: any) => audio !== undefined);

      if (audioMessages.length === 0) {
        setSongs([]);
        setIsLoading(false);
        return;
      }

      // 2. Lấy link tải (file_path) cho từng bài hát
      // Dùng Promise.all để gọi API song song cho nhanh
      const formattedSongs = await Promise.all(
        audioMessages.map(async (audio: any) => {
          const fileRes = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${audio.file_id}`);
          const fileData = await fileRes.json();
          
          return {
            id: audio.file_id,
            title: audio.title || audio.file_name?.replace(/\.[^/.]+$/, "") || 'Unknown Audio',
            artist: audio.performer || 'Telegram',
            url: `https://api.telegram.org/file/bot${token}/${fileData.result.file_path}`,
            duration: audio.duration,
            size: audio.file_size
          };
        })
      );

      // Lọc bỏ các bài trùng lặp (nếu có)
      const uniqueSongs = formattedSongs.filter((song, index, self) =>
        index === self.findIndex((t) => t.id === song.id)
      );

      setSongs(uniqueSongs.reverse()); // Đảo ngược để bài mới gửi lên đầu
    } catch (error) {
      console.error("Lỗi Telegram:", error);
      alert("Không thể lấy nhạc. Vui lòng kiểm tra lại Bot Token.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isTokenSaved) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-white rounded-2xl border border-slate-200 p-6">
        <Send size={64} className="text-blue-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Telegram Music</h2>
        <p className="text-slate-500 mb-6 text-center max-w-md">
          Nhập Bot Token của bạn để kết nối. Hãy gửi các file nhạc (dưới 20MB) vào tin nhắn với Bot trên Telegram.
        </p>
        <form onSubmit={saveToken} className="flex w-full max-w-sm gap-2">
          <div className="relative flex-1">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="password" 
              placeholder="Nhập HTTP API Token..."
              value={botToken}
              onChange={(e) => setBotToken(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              required
            />
          </div>
          <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition shadow-sm">
            Lưu
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 md:p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2"><Send className="text-blue-500" size={24}/> Kho nhạc Telegram</h2>
          <p className="text-sm text-slate-500 mt-1">Gửi nhạc vào Bot của bạn để thêm vào đây</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => fetchTelegramMusic(botToken)} disabled={isLoading} 
            className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-50 text-blue-600 rounded-full font-medium disabled:opacity-70 hover:bg-blue-100"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
            {isLoading ? 'Đang tải...' : 'Làm mới'}
          </button>
          <button 
            onClick={() => { localStorage.removeItem('telegram_bot_token'); setIsTokenSaved(false); setSongs([]); }}
            className="px-4 py-2 text-sm border border-slate-200 text-slate-600 rounded-full hover:bg-slate-50"
          >
            Đổi Bot
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {songs.length === 0 && !isLoading && (
          <div className="text-center py-12 text-slate-400">Bạn chưa gửi bài hát nào cho Bot này.</div>
        )}
        {songs.map((song, index) => (
          <div key={song.id} className="flex items-center p-3 hover:bg-slate-50 rounded-xl group cursor-pointer border border-transparent hover:border-slate-100 transition-colors"
               onClick={() => onPlay(songs, index)}>
            <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mr-4 shrink-0">
              <Play size={18} fill="currentColor" />
            </div>
            <div className="flex-1 truncate pr-4">
              <p className="font-medium text-slate-800 truncate">{song.title}</p>
              <p className="text-xs text-slate-500">{song.artist}</p>
            </div>
            <div className="text-xs text-slate-400">
              {(song.size / 1024 / 1024).toFixed(2)} MB
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}