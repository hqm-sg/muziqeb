'use client';

import { useState, useEffect } from 'react';
import { useMsal, useIsAuthenticated } from "@azure/msal-react";
import { loginRequest } from "../lib/authConfig";
import { Cloud, Play, RefreshCw } from 'lucide-react';

export default function OneDriveMusic({ onPlay }: { onPlay: (list: any[], index: number) => void }) {
  const { instance, accounts } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const [songs, setSongs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Hàm Đăng nhập
  const handleLogin = () => {
    instance.loginRedirect(loginRequest).catch(e => console.error(e));
  };
  const handleLogout = () => {
    instance.logoutRedirect().catch(e => console.error(e));
  };
  // Hàm Lấy nhạc
  const fetchOneDriveMusic = async () => {
    if (accounts.length === 0) return;
    setIsLoading(true);

    try {
      const response = await instance.acquireTokenSilent({
        ...loginRequest,
        account: accounts[0]
      });
      const accessToken = response.accessToken;
      const traverseFolder = async (folderId: string): Promise<any[]> => {
        // Nếu là root thì gọi API root, ngược lại gọi API theo ID thư mục
        const url = folderId === 'root'
          ? "https://graph.microsoft.com/v1.0/me/drive/root:/musics:/children"
          : `https://graph.microsoft.com/v1.0/me/drive/items/${folderId}/children`;

        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        const data = await res.json();
        if (!data.value) return [];

        let currentLevelAudioFiles: any[] = [];
        let subFolderPromises: Promise<any[]>[] = [];

        for (const item of data.value) {
          if (item.folder) {
            // NẾU LÀ THƯ MỤC -> Gọi lại chính hàm này để quét tiếp bên trong
            // Thêm vào mảng Promise để quét nhiều thư mục cùng lúc cho nhanh
            subFolderPromises.push(traverseFolder(item.id));
          } else {
            // NẾU LÀ FILE -> Kiểm tra xem có phải file nhạc không
            const isAudioMime = item.file?.mimeType?.startsWith('audio/');
            const isAudioExt = /\.(mp3|wav|flac|m4a|aac|ogg)$/i.test(item.name);
            
            if (isAudioMime || isAudioExt) {
              currentLevelAudioFiles.push(item);
            }
          }
        }

        // Chờ tất cả các thư mục con quét xong
        const subFolderResults = await Promise.all(subFolderPromises);
        
        // Gộp nhạc ở thư mục hiện tại và nhạc ở tất cả thư mục con lại với nhau
        return currentLevelAudioFiles.concat(...subFolderResults);
      };

      // BẮT ĐẦU QUÉT TỪ THƯ MỤC GỐC CỦA ONEDRIVE
      // Nếu bạn chỉ muốn quét trong thư mục "Music", bạn có thể tạo hàm lấy ID của thư mục Music trước, 
      // nhưng để mặc định 'root' nó sẽ quét toàn bộ OneDrive của bạn (hơi mất thời gian nếu OneDrive quá nhiều file).
      const allAudioFiles = await traverseFolder('root');
      //const audioFiles = data.value;
      /*
      const audioFiles = data.value?.filter((file: any) => {
        // 1. Kiểm tra bằng MIME Type của Microsoft
        const isAudioMime = file.file?.mimeType?.startsWith('audio/');
        
        // 2. Kiểm tra bằng Đuôi file (phòng trường hợp Microsoft nhận diện sai)
        const isAudioExt = /\.(mp3|wav|flac|m4a|aac|ogg)$/i.test(file.name);
        
        // Chỉ cần thoả mãn 1 trong 2 điều kiện là lấy
        return isAudioMime || isAudioExt;
      }) || [];
       */
      console.log(allAudioFiles);
      setSongs(allAudioFiles);
    } catch (error) {
      console.error("Lỗi khi lấy nhạc:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // TỰ ĐỘNG LẤY NHẠC KHI ĐÃ ĐĂNG NHẬP
  useEffect(() => {
    if (isAuthenticated && accounts.length > 0) {
      fetchOneDriveMusic();
    }
  }, [isAuthenticated, accounts]);

  // GIAO DIỆN CHƯA ĐĂNG NHẬP
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-white rounded-2xl border border-slate-200">
        <Cloud size={64} className="text-indigo-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 mb-2">OneDrive Music</h2>
        <p className="text-slate-500 mb-6 text-center max-w-sm">
          Đăng nhập vào tài khoản Microsoft để đồng bộ và nghe kho nhạc cá nhân của bạn.
        </p>
        <button 
          onClick={handleLogin}
          className="px-8 py-3 bg-indigo-600 text-white rounded-full font-medium hover:bg-indigo-700 transition shadow-md"
        >
          Đăng nhập Microsoft
        </button>
      </div>
    );
  }

  // GIAO DIỆN ĐÃ ĐĂNG NHẬP (Hiện danh sách nhạc)
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold">Kho nhạc OneDrive</h2>
          <p className="text-sm text-slate-500">Tài khoản: {accounts[0]?.name}</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={fetchOneDriveMusic}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 transition disabled:opacity-70 disabled:cursor-not-allowed font-medium"
          >
            {/* Hiệu ứng animate-spin sẽ làm icon xoay vòng khi isLoading = true */}
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
            {isLoading ? 'Đang tìm...' : 'Tải lại'}
          </button>

          <button 
            onClick={handleLogout}
            className="px-4 py-2 text-sm border border-red-200 text-red-600 rounded-full hover:bg-red-50 transition"
          >
            Đăng xuất
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12 text-slate-400">Đang đồng bộ nhạc từ OneDrive...</div>
      ) : songs.length === 0 ? (
        <div className="text-center py-12 text-slate-400">Không tìm thấy file nhạc nào trong OneDrive của bạn.</div>
      ) : (
        <div className="space-y-2">
          {songs.map((song, index) => (
            <div key={song.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl group transition cursor-pointer"
                 onClick={() => {
                    const formattedPlaylist = songs.map(s => ({
                        url: s['@microsoft.graph.downloadUrl'],
                        title: s.name.replace(/\.[^/.]+$/, ""),
                        artist: 'OneDrive'
                      }));
                      // 2. Gọi hàm onPlay truyền vào Playlist và vị trí (index)
                      onPlay(formattedPlaylist, index);
                    }
                 }>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition">
                  <Play size={18} fill="currentColor" />
                </div>
                <div>
                  {/* Bỏ phần đuôi file (VD: .mp3) khi hiển thị */}
                  <p className="font-medium text-slate-800 line-clamp-1">{song.name.replace(/\.[^/.]+$/, "")}</p>
                  <p className="text-xs text-slate-500">{(song.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}