
import React, { useState, useEffect } from 'react';
import VisualEditor from './components/VisualEditor';
import { RichMenuArea, ActionType, Bounds, RichMenuAction, RichMenuConfig, RichMenuDraft } from './types';

// Icons
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>;
const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>;
const UploadCloudIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M12 12v9"/><path d="m16 16-4-4-4 4"/></svg>;
const AlertCircleIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>;
const PlusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/></svg>;
const LayersIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>;

const LINE_GREEN = "#06C755";
const CORS_PROXY = "https://corsproxy.io/?";

export default function App() {
  // --- Global State ---
  const [token, setToken] = useState(() => localStorage.getItem('line_channel_token') || '');
  const [useProxy, setUseProxy] = useState(true);
  const [status, setStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error', msg: string }>({ type: 'idle', msg: '' });

  // --- Draft Management State ---
  const [drafts, setDrafts] = useState<RichMenuDraft[]>([
    {
      id: 'draft-1',
      name: '主選單',
      aliasId: 'menu-a',
      chatBarText: '開啟選單',
      imageUrl: null,
      imageFile: null,
      imageDimensions: { w: 0, h: 0 },
      areas: [],
      selectedAreaId: null
    }
  ]);
  const [currentDraftId, setCurrentDraftId] = useState<string>('draft-1');

  // Helper to get current draft safely
  const currentDraft = drafts.find(d => d.id === currentDraftId) || drafts[0];

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('line_channel_token', token);
  }, [token]);

  // Cleanup object URLs when drafts are removed
  useEffect(() => {
    return () => {
      drafts.forEach(d => {
        if (d.imageUrl) URL.revokeObjectURL(d.imageUrl);
      });
    };
  }, []); // Run on unmount

  // --- State Updaters ---

  const updateCurrentDraft = (updates: Partial<RichMenuDraft>) => {
    setDrafts(prev => prev.map(d => 
      d.id === currentDraftId ? { ...d, ...updates } : d
    ));
  };

  const createNewDraft = () => {
    const newId = `draft-${Date.now()}`;
    const newDraft: RichMenuDraft = {
      id: newId,
      name: `新選單 ${drafts.length + 1}`,
      aliasId: `menu-${String.fromCharCode(97 + drafts.length)}`, // menu-b, menu-c...
      chatBarText: '開啟選單',
      imageUrl: null,
      imageFile: null,
      imageDimensions: { w: 0, h: 0 },
      areas: [],
      selectedAreaId: null
    };
    setDrafts([...drafts, newDraft]);
    setCurrentDraftId(newId);
  };

  const deleteDraft = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (drafts.length <= 1) {
      setStatus({ type: 'error', msg: '至少需要保留一個選單' });
      return;
    }
    
    // Revoke URL if exists
    const draftToDelete = drafts.find(d => d.id === id);
    if (draftToDelete?.imageUrl) URL.revokeObjectURL(draftToDelete.imageUrl);

    const newDrafts = drafts.filter(d => d.id !== id);
    setDrafts(newDrafts);
    if (currentDraftId === id) {
      setCurrentDraftId(newDrafts[0].id);
    }
  };

  // --- Editor Handlers ---

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      
      // Revoke old url if exists
      if (currentDraft.imageUrl) URL.revokeObjectURL(currentDraft.imageUrl);

      updateCurrentDraft({
        imageFile: file,
        imageUrl: url,
        areas: [], // Reset areas
        selectedAreaId: null
      });
    }
  };

  const handleAreaAdd = (bounds: Bounds) => {
    const newArea: RichMenuArea = {
      id: crypto.randomUUID(),
      bounds,
      action: { type: ActionType.URI, uri: '', label: 'Tap Area' }
    };
    updateCurrentDraft({
      areas: [...currentDraft.areas, newArea],
      selectedAreaId: newArea.id
    });
  };

  const handleAreaDelete = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const newAreas = currentDraft.areas.filter(a => a.id !== id);
    updateCurrentDraft({
      areas: newAreas,
      selectedAreaId: currentDraft.selectedAreaId === id ? null : currentDraft.selectedAreaId
    });
  };

  const handleActionChange = (areaId: string, updates: Partial<RichMenuAction>) => {
    const newAreas = currentDraft.areas.map(area => 
      area.id === areaId ? { ...area, action: { ...area.action, ...updates } } : area
    );
    updateCurrentDraft({ areas: newAreas });
  };

  const setSelectedAreaId = (id: string | null) => {
    updateCurrentDraft({ selectedAreaId: id });
  };

  const selectedArea = currentDraft.areas.find(a => a.id === currentDraft.selectedAreaId);

  // --- API / Export ---

  const generateConfig = (draft: RichMenuDraft): RichMenuConfig => {
    // 1. Clamp bounds to ensure they fit within image dimensions and are integers
    // LINE API errors often come from x + width > imageWidth
    const areas = draft.areas.map(a => {
      // Ensure no negative values
      const x = Math.max(0, Math.floor(a.bounds.x));
      const y = Math.max(0, Math.floor(a.bounds.y));
      
      // Ensure width/height are at least 1
      let width = Math.max(1, Math.floor(a.bounds.width));
      let height = Math.max(1, Math.floor(a.bounds.height));

      // Clamp to image dimensions
      if (x + width > draft.imageDimensions.w) {
        width = draft.imageDimensions.w - x;
      }
      if (y + height > draft.imageDimensions.h) {
        height = draft.imageDimensions.h - y;
      }

      const safeBounds = { x, y, width, height };

      return {
        bounds: safeBounds,
        action: {
          type: a.action.type,
          ...(a.action.type === ActionType.URI ? { uri: a.action.uri?.trim() } : {}),
          ...(a.action.type === ActionType.MESSAGE ? { text: a.action.text?.trim() } : {}),
          ...(a.action.type === ActionType.RICHMENUSWITCH ? { 
            richMenuAliasId: a.action.richMenuAliasId?.trim(),
            data: a.action.data || 'switch'
          } : {})
        }
      };
    });

    return {
      size: { width: draft.imageDimensions.w, height: draft.imageDimensions.h },
      selected: true,
      name: draft.name,
      chatBarText: draft.chatBarText,
      areas: areas
    };
  };

  const validateDraft = (draft: RichMenuDraft): string | null => {
    if (!draft.imageFile) return '請上傳圖片';
    if (draft.imageDimensions.w === 0 || draft.imageDimensions.h === 0) return '圖片尺寸讀取失敗，請重新上傳';
    if (!draft.name) return '請輸入選單名稱';
    if (!draft.chatBarText) return '請輸入聊天列文字';
    if (draft.areas.length === 0) return '請至少設定一個點擊區域';

    for (let i = 0; i < draft.areas.length; i++) {
      const area = draft.areas[i];
      const idx = i + 1;
      if (area.action.type === ActionType.URI) {
        if (!area.action.uri || !area.action.uri.trim()) return `區域 ${idx} 的網址不能為空`;
      }
      if (area.action.type === ActionType.MESSAGE) {
        if (!area.action.text || !area.action.text.trim()) return `區域 ${idx} 的訊息內容不能為空`;
      }
      if (area.action.type === ActionType.RICHMENUSWITCH) {
        if (!area.action.richMenuAliasId || !area.action.richMenuAliasId.trim()) return `區域 ${idx} 未選擇要切換的選單或未輸入 Alias ID`;
      }
    }
    return null; // Valid
  };

  const downloadJson = () => {
    const error = validateDraft(currentDraft);
    if (error) {
      setStatus({ type: 'error', msg: error });
      return;
    }

    const config = generateConfig(currentDraft);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(config, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `${currentDraft.aliasId || 'richmenu'}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const getApiUrl = (path: string, isDataApi = false) => {
    const domain = isDataApi ? 'api-data.line.me' : 'api.line.me';
    const targetUrl = `https://${domain}/v2/bot/${path}`;
    return useProxy ? `${CORS_PROXY}${targetUrl}` : targetUrl;
  };

  const publishToLine = async () => {
    if (!token) return setStatus({ type: 'error', msg: '請輸入 Channel Access Token' });
    
    // Validation
    const validationError = validateDraft(currentDraft);
    if (validationError) {
      setStatus({ type: 'error', msg: validationError });
      return;
    }

    setStatus({ type: 'loading', msg: `正在發布「${currentDraft.name}」...` });

    try {
      const config = generateConfig(currentDraft);
      
      // 1. Create Rich Menu
      const createRes = await fetch(getApiUrl('richmenu'), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });

      if (!createRes.ok) {
        const errData = await createRes.json();
        console.error("Create API Error:", errData);
        // Translate common errors
        let errMsg = errData.message || '建立選單失敗';
        if (errMsg.includes('size must be one of')) errMsg = '圖片尺寸不符 LINE 規範 (例如: 2500x1686, 2500x843)';
        if (errMsg.includes('request body has')) errMsg = `資料格式錯誤: ${errData.details?.[0]?.message || '請檢查所有欄位與區域是否正確'}`;
        throw new Error(errMsg);
      }

      const { richMenuId } = await createRes.json();
      
      // 2. Upload Image
      setStatus({ type: 'loading', msg: '正在上傳圖片...' });
      // LINE API requires the image to be uploaded to api-data.line.me
      const imageRes = await fetch(getApiUrl(`richmenu/${richMenuId}/content`, true), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': currentDraft.imageFile!.type },
        body: currentDraft.imageFile
      });

      if (!imageRes.ok) {
        const errData = await imageRes.json().catch(() => ({ message: imageRes.statusText }));
        throw new Error(`圖片上傳失敗: ${errData.message || imageRes.status} (請確認 Token 權限或圖片格式)`);
      }

      // 3. Create Alias (if specified)
      if (currentDraft.aliasId) {
        setStatus({ type: 'loading', msg: `正在設定 Alias: ${currentDraft.aliasId}...` });
        
        // Note: LINE API returns 409 if alias exists. We'll ignore 409 but log it.
        // To be safe, we could try to delete it first, but let's just try to create.
        const aliasRes = await fetch(getApiUrl('richmenu/alias'), {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ richMenuAliasId: currentDraft.aliasId, richMenuId: richMenuId })
        });
        
        if (!aliasRes.ok && aliasRes.status !== 409) {
             const aliasErr = await aliasRes.json();
             console.warn("Alias creation failed", aliasErr);
             // Don't throw here, main menu is created, just alias failed
             setStatus({ type: 'error', msg: `選單已建立，但 Alias 設定失敗: ${aliasErr.message}` });
             return;
        } else if (aliasRes.status === 409) {
            // Alias exists, we update it
             const updateAliasRes = await fetch(getApiUrl(`richmenu/alias/${currentDraft.aliasId}`), {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ richMenuId: richMenuId })
            });
            if (!updateAliasRes.ok) console.warn("Failed to update existing alias");
        }
      }

      // 4. Set as Default
      setStatus({ type: 'loading', msg: '正在設為預設...' });
      const defaultRes = await fetch(getApiUrl(`user/all/richmenu/${richMenuId}`), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!defaultRes.ok) throw new Error('設定預設選單失敗');

      setStatus({ type: 'success', msg: `發布成功！已設為預設選單 (Alias: ${currentDraft.aliasId})` });

    } catch (error: any) {
      console.error(error);
      if (error.message && error.message.includes('Failed to fetch')) {
        setStatus({ type: 'error', msg: '連線錯誤 (CORS)：請確認是否開啟 Proxy，或嘗試重新整理頁面。' });
      } else {
        setStatus({ type: 'error', msg: `錯誤: ${error.message}` });
      }
    }
  };

  return (
    <div className="min-h-screen pb-12 bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xl" style={{ backgroundColor: LINE_GREEN }}>L</div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">LINE 圖文選單 <span className="text-slate-500 font-normal">產生器</span></h1>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={downloadJson}
              className="hidden sm:flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
            >
              <DownloadIcon /> 下載 JSON
            </button>
            <button 
              onClick={publishToLine}
              disabled={status.type === 'loading'}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-md shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: LINE_GREEN }}
            >
              {status.type === 'loading' ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              ) : (
                <UploadCloudIcon />
              )}
              {status.type === 'loading' ? '處理中...' : '發布到 LINE'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Status Messages */}
        {status.msg && (
          <div className={`mb-6 p-4 rounded-lg flex items-start gap-3 border ${
            status.type === 'error' ? 'bg-red-50 text-red-700 border-red-200' :
            status.type === 'success' ? 'bg-green-50 text-green-700 border-green-200' :
            'bg-blue-50 text-blue-700 border-blue-200'
          }`}>
            {status.type === 'error' && <AlertCircleIcon />}
            <div className="flex-1 text-sm font-medium whitespace-pre-wrap">{status.msg}</div>
            <button onClick={() => setStatus({ type: 'idle', msg: '' })} className="text-current opacity-60 hover:opacity-100">&times;</button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT COLUMN: Menu Manager & Settings (3 cols) */}
          <div className="lg:col-span-3 space-y-6">
             {/* Draft Manager */}
             <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                  <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                    <LayersIcon /> 我的選單
                  </h2>
                  <button 
                    onClick={createNewDraft} 
                    className="p-1.5 bg-white border border-slate-300 rounded-md hover:bg-slate-50 text-slate-600 transition-colors"
                    title="新增選單"
                  >
                    <PlusIcon />
                  </button>
                </div>
                <div className="max-h-[300px] overflow-y-auto p-2 space-y-1">
                  {drafts.map(draft => (
                    <div 
                      key={draft.id}
                      onClick={() => setCurrentDraftId(draft.id)}
                      className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer text-sm transition-all border ${
                        currentDraftId === draft.id 
                          ? 'bg-green-50 border-green-200 shadow-sm' 
                          : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <div className={`w-2 h-2 rounded-full ${currentDraftId === draft.id ? 'bg-green-500' : 'bg-slate-300'}`}></div>
                        <span className={`truncate font-medium ${currentDraftId === draft.id ? 'text-green-800' : 'text-slate-600'}`}>
                          {draft.name}
                        </span>
                      </div>
                      <button 
                        onClick={(e) => deleteDraft(draft.id, e)}
                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 p-1"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  ))}
                </div>
             </section>

             {/* API Token */}
             <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-800 mb-2">API 設定</h3>
                <input 
                  type="password" 
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Channel Access Token"
                  className="bg-white w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-green-500 outline-none text-sm transition-all mb-3"
                />
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={useProxy} 
                    onChange={(e) => setUseProxy(e.target.checked)}
                    className="rounded border-slate-300 text-green-600 focus:ring-green-500"
                  />
                  使用 CORS Proxy (解決 Failed to fetch)
                </label>
             </section>
          </div>

          {/* MIDDLE COLUMN: Editor (6 cols) */}
          <div className="lg:col-span-6 space-y-6">
            
            {/* Basic Info */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">1</span>
                選單資訊
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">選單名稱 (後台管理用)</label>
                  <input 
                    type="text" 
                    value={currentDraft.name}
                    onChange={(e) => updateCurrentDraft({ name: e.target.value })}
                    className="bg-white w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Alias ID (選單別名)</label>
                  <input 
                    type="text" 
                    value={currentDraft.aliasId}
                    onChange={(e) => updateCurrentDraft({ aliasId: e.target.value })}
                    placeholder="例如: menu-a"
                    className="bg-white w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all text-sm"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">切換選單時需使用的唯一代號</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">聊天列文字 (Chat Bar)</label>
                  <input 
                    type="text" 
                    value={currentDraft.chatBarText}
                    onChange={(e) => updateCurrentDraft({ chatBarText: e.target.value })}
                    placeholder="例如: 點擊開啟選單"
                    className="bg-white w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all text-sm"
                  />
                </div>
              </div>
            </section>

            {/* Visual Editor */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">2</span>
                  圖片與觸控區
                </h2>
                <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 bg-slate-800 text-white text-xs font-medium rounded-lg hover:bg-slate-700 transition-colors">
                  <UploadCloudIcon /> {currentDraft.imageUrl ? '更換圖片' : '上傳圖片'}
                  <input type="file" className="hidden" accept="image/png, image/jpeg" onChange={handleImageUpload} />
                </label>
              </div>
              
              <div className="">
                <VisualEditor 
                  imageUrl={currentDraft.imageUrl}
                  areas={currentDraft.areas}
                  selectedAreaId={currentDraft.selectedAreaId}
                  onAreaAdd={handleAreaAdd}
                  onAreaSelect={setSelectedAreaId}
                  onImageLoaded={(w, h) => updateCurrentDraft({ imageDimensions: { w, h } })}
                />
                
                {currentDraft.imageDimensions.w > 0 && (
                   <p className="text-xs text-slate-400 mt-2 text-right">
                      原始尺寸: {currentDraft.imageDimensions.w} x {currentDraft.imageDimensions.h} px
                   </p>
                )}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Action Details (3 cols) */}
          <div className="lg:col-span-3 space-y-6">
            <div className="sticky top-24">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                  <h3 className="font-semibold text-slate-800 text-sm">
                    {selectedArea ? `編輯區域 ${currentDraft.areas.findIndex(a => a.id === selectedArea.id) + 1}` : '動作設定'}
                  </h3>
                  {selectedArea && (
                    <button 
                      onClick={(e) => handleAreaDelete(selectedArea.id, e)}
                      className="text-red-500 hover:text-red-600 p-1 rounded hover:bg-red-50"
                      title="刪除此區域"
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
                
                <div className="p-4">
                  {selectedArea ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">動作類型</label>
                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => handleActionChange(selectedArea.id, { type: ActionType.URI })}
                            className={`px-3 py-2 text-sm rounded-md border text-left transition-all ${
                              selectedArea.action.type === ActionType.URI 
                                ? 'bg-green-50 border-green-500 text-green-700 font-medium' 
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            開啟網址
                          </button>
                          <button
                            onClick={() => handleActionChange(selectedArea.id, { type: ActionType.MESSAGE })}
                            className={`px-3 py-2 text-sm rounded-md border text-left transition-all ${
                              selectedArea.action.type === ActionType.MESSAGE 
                                ? 'bg-green-50 border-green-500 text-green-700 font-medium' 
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            傳送訊息
                          </button>
                          <button
                            onClick={() => handleActionChange(selectedArea.id, { type: ActionType.RICHMENUSWITCH })}
                            className={`px-3 py-2 text-sm rounded-md border text-left transition-all ${
                              selectedArea.action.type === ActionType.RICHMENUSWITCH
                                ? 'bg-green-50 border-green-500 text-green-700 font-medium' 
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            切換選單 (Switch Menu)
                          </button>
                        </div>
                      </div>

                      {selectedArea.action.type === ActionType.URI && (
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">連結網址</label>
                          <input 
                            type="url" 
                            value={selectedArea.action.uri || ''}
                            onChange={(e) => handleActionChange(selectedArea.id, { uri: e.target.value })}
                            placeholder="https://example.com"
                            className="bg-white w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
                          />
                        </div>
                      )}

                      {selectedArea.action.type === ActionType.MESSAGE && (
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">訊息內容</label>
                          <textarea 
                            value={selectedArea.action.text || ''}
                            onChange={(e) => handleActionChange(selectedArea.id, { text: e.target.value })}
                            placeholder="使用者點擊後會發送的文字"
                            rows={3}
                            className="bg-white w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-green-500 focus:border-green-500 outline-none text-sm resize-none"
                          />
                        </div>
                      )}

                      {selectedArea.action.type === ActionType.RICHMENUSWITCH && (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">選擇目標選單</label>
                            <select
                              className="bg-white w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-green-500 outline-none text-sm"
                              onChange={(e) => {
                                const targetDraft = drafts.find(d => d.id === e.target.value);
                                if (targetDraft) {
                                  handleActionChange(selectedArea.id, { 
                                    richMenuAliasId: targetDraft.aliasId,
                                    data: 'switch-to-' + targetDraft.aliasId
                                  });
                                }
                              }}
                              value={drafts.find(d => d.aliasId === selectedArea.action.richMenuAliasId)?.id || ''}
                            >
                              <option value="">-- 請選擇 --</option>
                              {drafts
                                .filter(d => d.id !== currentDraft.id)
                                .map(d => (
                                  <option key={d.id} value={d.id}>{d.name} ({d.aliasId})</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Alias ID (或手動輸入)</label>
                            <input 
                              type="text" 
                              value={selectedArea.action.richMenuAliasId || ''}
                              onChange={(e) => handleActionChange(selectedArea.id, { richMenuAliasId: e.target.value })}
                              className="bg-white w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-green-500 focus:border-green-500 outline-none text-sm font-mono text-slate-600"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-400 text-sm">
                      <p>請點擊左側圖片框選區域</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Area List (Mini) */}
              {currentDraft.areas.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                  <h4 className="text-sm font-semibold text-slate-700 mb-3">已設定區域</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {currentDraft.areas.map((area, idx) => (
                      <div 
                        key={area.id}
                        onClick={() => setSelectedAreaId(area.id)}
                        className={`flex items-center justify-between p-2 rounded-md border cursor-pointer text-sm transition-colors ${
                          selectedArea?.id === area.id ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-transparent hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <span className={`w-5 h-5 flex items-center justify-center rounded-full text-xs text-white font-bold ${selectedArea?.id === area.id ? 'bg-green-500' : 'bg-slate-400'}`}>
                            {idx + 1}
                          </span>
                          <span className="truncate text-slate-600">
                            {area.action.type === ActionType.URI ? '開啟網址' : 
                             area.action.type === ActionType.MESSAGE ? '傳送訊息' : 
                             '切換選單'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
