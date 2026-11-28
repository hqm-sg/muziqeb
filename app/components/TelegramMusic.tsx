'use client';

import { useState, useEffect } from 'react';
import { Play, RefreshCw, Send, Music } from 'lucide-react';
import { TelegramClient, Api } from 'telegram';
import { StringSession } from 'telegram/sessions';

export default function TelegramMusic({ onPlay }: { onPlay: (list: any[], index: number) => void }) {
  const [songs, setSongs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [client, setClient] = useState<TelegramClient | null>(null);

  // 1. Khởi tạo MTProto Client khi vào trang
  useEffect(() => {
    const initMTProto = async () => {
      const apiId = Number(process.env.NEXT_TELEGRAM_API_ID);
      const apiHash = process.env.NEXT_TELEGRAM_API_HASH || '';
      const botToken = process.env.NEXT_TELEGRAM_BOT_TOKEN || '';

      if (!apiId || !apiHash || !botToken) {
        console.error("Thiếu cấu hình MTProto trong file .env");
        return;
      }

      // StringSession rỗng vì Bot không cần lưu phiên đăng nhập SMS
      const tgClient = new TelegramClient(new StringSession(''), apiId, apiHash, {
        connectionRetries: 5,
        useWSS: true, // Bắt buộc dùng WebSocket Secure trên web (Vercel)
      });

      await tgClient.start({
        botAuthToken: botToken,
      });

      setClient(tgClient);
      fetchMusicViaMTProto(tgClient);
    };

    initMTProto();
  }, []);

  // 2. Quét tin nhắn bằng MTProto (Không bị giới hạn 20MB)
  const fetchMusicViaMTProto = async (tgClient: TelegramClient) => {
    setIsLoading(true);
    try {
      // Lấy lịch sử chat của Bot (Bạn có thể cấu hình chat ID cụ thể nếu cần)
      const dialogs = await tgClient.getDialogs();
      if (dialogs.length === 0) return;

      // Lấy đoạn chat đầu tiên (ví dụ chat giữa bạn và bot)
      const chat = dialogs[0].entity; 
      const messages = await tgClient.getMessages(chat, { limit: 50 });

      const audioFiles = messages.filter(
        (m) => m.media instanceof Api.MessageMediaDocument && m.document?.mimeType.includes('audio')
      );

      const formattedSongs = audioFiles.map((msg) => {
        const doc = msg.document as Api.Document;
        // Tìm tên file trong các thuộc tính của Document
        const fileAttr = doc.attributes.find(a => a instanceof Api.DocumentAttributeFilename) as Api.DocumentAttributeFilename;
        const audioAttr = doc.attributes.find(a => a instanceof Api.DocumentAttributeAudio) as Api.DocumentAttributeAudio;

        return {
          id: msg.id,
          title: fileAttr?.fileName?.replace(/\.[^/.]+$/, "") || 'Audio File',
          artist: audioAttr?.performer || 'Telegram MTProto',
          size: doc.size,
          // Lưu lại object message gốc để TẢI BUFFER khi người dùng bấm Play
          mtprotoMessage: msg,
          url: '', // Chưa có URL ngay, sẽ tạo Blob khi phát
        };
      });

      setSongs(formattedSongs);
    } catch (error) {
      console.error("Lỗi MTProto:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Xử lý khi nhấn nút Play (Tải Buffer -> Blob URL)
  const handlePlaySong = async (index: number) => {
    if (!client) return;
    
    // Đổi icon thành trạng thái Đang tải (nếu file 50MB sẽ mất vài giây)
    const songToPlay = songs[index];
    if (songToPlay.url) {
      // Nếu đã tải rồi thì phát luôn
      onPlay(songs, index);
      return;
    }

    try {
      console.log(`Đang tải file >20MB qua MTProto...`);
      // Lệnh này sẽ kéo toàn bộ file (dù 50MB hay 100MB) về RAM máy tính
      const buffer = await client.downloadMedia(songToPlay.mtprotoMessage);
      
      if (buffer) {
        // Chuyển Buffer thành URL ảo
        const blob = new Blob([buffer], { type: 'audio/mpeg' });
        const objectUrl = URL.createObjectURL(blob);
        
        // Cập nhật lại danh sách với URL mới
        const newSongs = [...songs];
        newSongs[index].url = objectUrl;
        setSongs(newSongs);

        // Truyền cho Player phát
        onPlay(newSongs, index);
      }
    } catch (error) {
      console.error("Lỗi tải nhạc:", error);
      alert("Tải file thất bại!");
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Send className="text-blue-500" size={24}/> Telegram MTProto
        </h2>
        <button 
          onClick={() => client && fetchMusicViaMTProto(client)} 
          disabled={isLoading || !client} 
          className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-50 text-blue-600 rounded-full"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          Làm mới
        </button>
      </div>

      <div className="space-y-2">
        {songs.map((song, index) => (
          <div key={song.id} className="flex items-center p-3 hover:bg-slate-50 rounded-xl cursor-pointer"
               onClick={() => handlePlaySong(index)}>
            <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mr-4">
              <Play size={18} fill="currentColor" />
            </div>
            <div className="flex-1 truncate pr-4">
              <p className="font-medium text-slate-800">{song.title}</p>
              <p className="text-xs text-slate-500">{song.artist}</p>
            </div>
            <div className="text-xs text-slate-400">
              {(Number(song.size) / 1024 / 1024).toFixed(2)} MB
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}