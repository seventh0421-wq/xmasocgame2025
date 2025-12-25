
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { GameState, Position, Entity, Item, WeatherType } from './types';
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT, INITIAL_ENTITIES, ITEMS } from './constants';
import { getHuoQuanResponse } from './services/geminiService';
import { audioService } from './services/audioService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('START');
  const [masterName, setMasterName] = useState('');
  const [playerPos, setPlayerPos] = useState<Position>({ x: 2, y: 5 });
  const [playerDir, setPlayerDir] = useState<'UP' | 'DOWN' | 'LEFT' | 'RIGHT'>('RIGHT');
  const [affection, setAffection] = useState<number>(30);
  const [inventory, setInventory] = useState<string[]>([]);
  const [pickedItems, setPickedItems] = useState<string[]>([]); 
  const [givenItems, setGivenItems] = useState<string[]>([]); 
  const [usedAdvices, setUsedAdvices] = useState<string[]>([]); 
  const [activeDialogue, setActiveDialogue] = useState<{ entity: Entity, step: number, observation?: string, isSpecial?: boolean } | null>(null);
  const [inputText, setInputText] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isRepairing, setIsRepairing] = useState(false);
  const [endingData, setEndingData] = useState<{ score: number, comment: string } | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  
  const [weather, setWeather] = useState<WeatherType>('SUNNY');
  const [gameTime, setGameTime] = useState<number>(15 * 60); 
  const [stepCount, setStepCount] = useState(0);

  const [isMuted, setIsMuted] = useState(false);
  const [unlockedNotified, setUnlockedNotified] = useState<string[]>([]);
  const [unlockBanner, setUnlockBanner] = useState<string | null>(null);

  const [idleHint, setIdleHint] = useState<string | null>(null);
  const [huoQuanIdleSpeech, setHuoQuanIdleSpeech] = useState<string | null>(null);
  const lastActionTime = useRef<number>(Date.now());
  const idleCycleRef = useRef<number>(0);

  const yanYuanIdleLines = useMemo(() => [
    "喂，你聽我解釋……。",
    "原本都準備好要做什麼了。",
    "你可是我重要的人啊。"
  ], []);

  const huoQuanIdleLines = useMemo(() => {
    const lines = ["還不快來哄我！", "鳶是大笨蛋！", "什麼時候才要給我一個抱抱……"];
    if (givenItems.includes('gloves')) {
      return lines.filter(line => !line.includes("手") && !line.includes("冷"));
    }
    return lines;
  }, [givenItems]);

  useEffect(() => {
    const locations = INITIAL_ENTITIES.filter(e => e.type === 'SPOT' || e.type === 'ITEM');
    locations.forEach(loc => {
      if (affection >= (loc.unlockAffection || 0) && !unlockedNotified.includes(loc.id)) {
        if (loc.unlockAffection && loc.unlockAffection > 0) {
          setUnlockBanner(`✨ 新地點解鎖：${loc.name} ✨`);
          setTimeout(() => setUnlockBanner(null), 5000);
        }
        setUnlockedNotified(prev => [...prev, loc.id]);
      }
    });
  }, [affection, unlockedNotified]);

  useEffect(() => {
    if (gameState === 'DIALOGUE' || gameState === 'ENDING') {
      audioService.fadeBGM(0.1, 1500);
    } else if (gameState === 'PLAYING') {
      audioService.fadeBGM(0.3, 1500);
    }
  }, [gameState]);

  const handleStartGame = () => {
    audioService.playSFX('click');
    audioService.playBGM();
    setGameState('NAME_INPUT');
  };

  const toggleMute = () => {
    audioService.playSFX('click');
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    audioService.setMuted(newMuted);
  };

  const handleRestart = () => {
    audioService.playSFX('click');
    setGameState('START');
    setMasterName('');
    setPlayerPos({ x: 2, y: 5 });
    setPlayerDir('RIGHT');
    setAffection(30);
    setInventory([]);
    setPickedItems([]);
    setGivenItems([]);
    setUsedAdvices([]);
    setActiveDialogue(null);
    setInputText('');
    setIsAiLoading(false);
    setIsRepairing(false);
    setEndingData(null);
    setIsPanelOpen(false);
    setGameTime(15 * 60);
    setStepCount(0);
    setIdleHint(null);
    setHuoQuanIdleSpeech(null);
    setUnlockedNotified([]);
    setUnlockBanner(null);
    lastActionTime.current = Date.now();
    idleCycleRef.current = 0;
    audioService.stopBGM();
  };

  const presetAdviceOptions = useMemo(() => {
    const base = affection < 40 
      ? ["誠懇地低頭道歉", "詢問掛飾對他的意義", "保持沉默並遞上熱飲", "你到底有完沒完", "這不過是個廉價裝飾"]
      : affection < 75
      ? ["提起第一次聖誕節的回憶", "稱讚他今天的裝扮", "保證會親手修好掛飾", "你就不能自己修嗎", "這點小事也要吵"]
      : ["許下相守一生的聖誕願望", "霸氣地將他擁入懷中", "在雪地中跳一段滑稽的舞", "其實我也累了，別煩我", "你就不能大方點原諒我嗎"];
    return base;
  }, [affection]);

  const timeStr = useMemo(() => {
    const h = Math.floor(gameTime / 60) % 24;
    const m = gameTime % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  }, [gameTime]);

  const isNight = useMemo(() => (gameTime % 1440) >= 17 * 60 + 30, [gameTime]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const interval = setInterval(() => {
      const now = Date.now();
      const diff = now - lastActionTime.current;
      if (diff > 10000) {
        idleCycleRef.current += 1;
        const yanYuan = INITIAL_ENTITIES.find(e => e.id === 'yan_yuan');
        let distance = 0;
        if (yanYuan) distance = Math.max(Math.abs(playerPos.x - yanYuan.pos.x), Math.abs(playerPos.y - yanYuan.pos.y));
        
        if (idleCycleRef.current % 4 === 1) { 
          if (distance > 5 && Math.random() < 0.7) setIdleHint("大師，走近一點！我聽不到指令！");
          else setIdleHint(yanYuanIdleLines[Math.floor(Math.random() * yanYuanIdleLines.length)]);
          setHuoQuanIdleSpeech(null);
        } else if (idleCycleRef.current % 4 === 3) { 
          setHuoQuanIdleSpeech(huoQuanIdleLines[Math.floor(Math.random() * huoQuanIdleLines.length)]);
          setIdleHint(null);
        } else if (idleCycleRef.current % 2 === 0) { 
          setIdleHint(null);
          setHuoQuanIdleSpeech(null);
        }
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [gameState, inventory, affection, huoQuanIdleLines, yanYuanIdleLines, givenItems, playerPos]);

  const resetIdleTimer = useCallback(() => {
    lastActionTime.current = Date.now();
    idleCycleRef.current = 0;
    setIdleHint(null);
    setHuoQuanIdleSpeech(null);
  }, []);

  const closeDialogue = () => {
    audioService.playSFX('click');
    setGameState('PLAYING');
    setActiveDialogue(null);
    resetIdleTimer();
  };

  const startDialogue = useCallback((entity: Entity) => {
    if (entity.type === 'DECORATION') return;
    const dx = Math.abs(playerPos.x - entity.pos.x);
    const dy = Math.abs(playerPos.y - entity.pos.y);
    if (dx <= 1 && dy <= 1) {
      audioService.playSFX('click');
      resetIdleTimer();
      setGameTime(t => t + 5);
      setActiveDialogue({ entity, step: 0 });
      setGameState('DIALOGUE');
    } else {
      audioService.playSFX('click');
      setIdleHint("大師，得再走近一點才能對話呢！");
      setTimeout(() => setIdleHint(null), 2000);
    }
  }, [playerPos, resetIdleTimer]);

  const handleNextDialogue = useCallback(() => {
    audioService.playSFX('click');
    resetIdleTimer();
    if (!activeDialogue) return;
    
    if (activeDialogue.isSpecial) {
      setInventory(prev => prev.includes('broken_charm') ? prev : [...prev, 'broken_charm']);
      closeDialogue();
      return;
    }

    if (activeDialogue.observation) {
        closeDialogue();
        return;
    }

    if (activeDialogue.entity.dialogue && activeDialogue.step < activeDialogue.entity.dialogue.length - 1) {
      setActiveDialogue({ ...activeDialogue, step: activeDialogue.step + 1 });
    } else {
      if (activeDialogue.entity.id !== 'yan_yuan') closeDialogue();
    }
  }, [activeDialogue, resetIdleTimer, closeDialogue]);

  const checkInteraction = useCallback(() => {
    resetIdleTimer();
    const targetPos = { ...playerPos };
    if (playerDir === 'UP') targetPos.y -= 1;
    if (playerDir === 'DOWN') targetPos.y += 1;
    if (playerDir === 'LEFT') targetPos.x -= 1;
    if (playerDir === 'RIGHT') targetPos.x += 1;
    const entity = INITIAL_ENTITIES.find(ent => 
      ((ent.pos.x === targetPos.x && ent.pos.y === targetPos.y) || 
      (ent.pos.x === playerPos.x && ent.pos.y === playerPos.y)) && 
      ent.type !== 'DECORATION' && affection >= (ent.unlockAffection || 0)
    );
    if (entity) startDialogue(entity);
  }, [playerPos, playerDir, startDialogue, resetIdleTimer, affection]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === ' ' && (e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault();
    resetIdleTimer();
    if (gameState === 'DIALOGUE') {
      if (e.key === 'Escape') closeDialogue();
      if (e.key === 'e' || e.key === ' ' || e.key === 'Enter') {
        if ((e.target as HTMLElement).tagName === 'INPUT') return;
        handleNextDialogue();
      }
      return;
    }
    if (gameState !== 'PLAYING') return;
    const key = e.key.toLowerCase();
    let nextPos = { ...playerPos };
    let nextDir = playerDir;
    if (key === 'w') { nextPos.y -= 1; nextDir = 'UP'; }
    else if (key === 's') { nextPos.y += 1; nextDir = 'DOWN'; }
    else if (key === 'a') { nextPos.x -= 1; nextDir = 'LEFT'; }
    else if (key === 'd') { nextPos.x += 1; nextDir = 'RIGHT'; }
    else if (key === 'e' || key === ' ') { checkInteraction(); return; }
    else return;
    setPlayerDir(nextDir);
    if (nextPos.x >= 0 && nextPos.x < MAP_WIDTH && nextPos.y >= 0 && nextPos.y < MAP_HEIGHT) {
      const collision = INITIAL_ENTITIES.find(ent => 
        ent.pos.x === nextPos.x && ent.pos.y === nextPos.y && ent.type !== 'DECORATION' && affection >= (ent.unlockAffection || 0)
      );
      if (!collision) {
        setPlayerPos(nextPos);
        setStepCount(s => {
          if (s + 1 >= 5) {
            setGameTime(t => t + 1);
            return 0;
          }
          return s + 1;
        });
      }
    }
  }, [gameState, playerPos, playerDir, handleNextDialogue, resetIdleTimer, checkInteraction, closeDialogue, affection]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handlePickItem = (itemId: string) => {
    audioService.playSFX('item');
    resetIdleTimer();
    if (!pickedItems.includes(itemId)) {
      setInventory(prev => [...prev, itemId]);
      setPickedItems(prev => [...prev, itemId]);
      closeDialogue();
    }
  };

  const handleInventoryItemClick = (id: string) => {
    if (id === 'broken_charm') {
      if (inventory.includes('glue')) {
        audioService.playSFX('click');
        setIsRepairing(true);
        setTimeout(() => {
          setIsRepairing(false);
          setEndingData({ 
            score: affection, 
            comment: `在 ${masterName} 大師的精妙指引下，黛鳶成功修好了吊飾。這份心意感動了禍泉，兩人終於在聖誕夜冰釋前嫌。這不僅修復了物品，更修復了彼此的信賴。` 
          });
          setGameState('ENDING');
          audioService.playSFX('success');
        }, 3000);
      } else {
        audioService.playSFX('click');
        setActiveDialogue({
          entity: INITIAL_ENTITIES.find(e => e.id === 'yan_yuan')!,
          step: 0,
          observation: "黛鳶：「大師，雖然找回了吊飾碎片，但沒膠水修不起來啊……或許聖誕商店有賣那種『完好如初的神奇膠水』？」"
        });
        setGameState('DIALOGUE');
      }
    }
  };

  const submitMasterAdvice = async (advice: string, giftId?: string) => {
    audioService.playSFX('click');
    resetIdleTimer();
    if (!advice && !giftId) return;
    setIsAiLoading(true);
    
    if (presetAdviceOptions.includes(advice)) {
      setUsedAdvices(prev => [...prev, advice]);
    }

    const giftItem = giftId ? ITEMS[giftId] : null;
    if (giftId) {
      setGivenItems(prev => [...prev, giftId]);
      setInventory(prev => prev.filter(id => id !== giftId));
    }
    const result = await getHuoQuanResponse(masterName, advice || "(安靜陪伴)", giftItem?.name || null, affection, weather, timeStr, giftId ? [...givenItems, giftId] : givenItems);
    const newAffection = Math.min(100, Math.max(0, affection + result.affectionChange));
    if (result.affectionChange > 5) audioService.playSFX('success');
    setAffection(newAffection);

    if (newAffection >= 100) {
      setInventory(prev => prev.includes('broken_charm') ? prev : [...prev, 'broken_charm']);
    }

    if (newAffection <= 0) {
      setIsAiLoading(false);
      setTimeout(() => {
        setEndingData({ 
          score: 0, 
          comment: `禍泉咬著牙，淚水終於奪眶而出：「我再也不想見到你了！」他推開黛鳶，轉身奔入冷冽的風雪之中，只留下破碎的掛飾。黛鳶愣在原地一秒，隨即驚慌失措地追了上去... 這場聖誕夜，以最遺憾的方式落幕了。` 
        });
        setGameState('ENDING');
      }, 3000);
      return;
    }

    if (newAffection >= 100) {
       setActiveDialogue({
         entity: INITIAL_ENTITIES.find(e => e.id === 'hu_quan')!,
         step: 0,
         observation: "「我原諒你了……但也只有今天喔！還有，這個摔壞的吊飾你要負責修好，不然我就把它丟進雪堆裡！」\n\n（禍泉雖然語氣依舊傲嬌，但眼神中的冰霜已經融化，將手中的碎片塞到了你的手中。）",
         isSpecial: true
       });
       setGameState('DIALOGUE');
    } else {
      setActiveDialogue({
        entity: { ...activeDialogue!.entity, name: `現場觀察` },
        step: 0,
        observation: `【黛鳶行動】：${result.yanYuanAction}\n\n【禍泉反應】：${result.response}`
      });
      if (result.isEnding) {
        setTimeout(() => {
          setEndingData({ score: newAffection, comment: result.comment || `${masterName}，這就是最後的結局了。` });
          setGameState('ENDING');
        }, 5000);
      }
    }
    setInputText('');
    setIsAiLoading(false);
  };

  const renderWeatherEffect = () => {
    if (weather === 'SUNNY') return null;
    return (
      <div className="absolute inset-0 pointer-events-none z-40 overflow-hidden">
        {[...Array(100)].map((_, i) => (
          <div key={i} className={`absolute ${weather === 'RAINY' ? 'bg-blue-400 w-0.5 h-6' : 'bg-white rounded-full w-3 h-3'} opacity-60`}
            style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}></div>
        ))}
      </div>
    );
  };

  const renderSprite = (entity: Entity) => {
    const isImage = entity.sprite.startsWith('http');
    const isTree = entity.id === 'tree_main';
    const content = isImage ? (
      <img 
        src={entity.sprite} 
        alt={entity.name} 
        className={`${isTree ? 'w-[95px] h-[144px] translate-y-[40px]' : 'w-full h-full'} object-contain`} 
        style={{ imageRendering: 'pixelated' }} 
      />
    ) : (
      <span className={`${isTree ? 'text-7xl' : 'text-4xl'} drop-shadow-lg`}>{entity.sprite}</span>
    );
    return (
      <div className={`w-full h-full flex items-center justify-center transition-all ${entity.type !== 'DECORATION' ? 'hover:scale-110 active:scale-95' : ''}`}>
        {content}
      </div>
    );
  };

  const nearbyInteractable = useMemo(() => {
    if (gameState !== 'PLAYING') return null;
    return INITIAL_ENTITIES.find(ent => 
      Math.abs(ent.pos.x - playerPos.x) <= 1 && 
      Math.abs(ent.pos.y - playerPos.y) <= 1 && 
      ent.type !== 'DECORATION' && 
      affection >= (ent.unlockAffection || 0)
    );
  }, [playerPos, affection, gameState]);

  if (gameState === 'START') {
    return (
      <div className="flex h-screen bg-slate-900 text-white overflow-hidden relative">
        <div className="w-1/2 h-full flex items-center justify-center bg-black/20 border-r-4 border-slate-800 p-8">
          <img 
            src="https://i.meee.com.tw/HH99mC7.gif" 
            alt="Romance Animation" 
            className="max-h-full max-w-full object-contain drop-shadow-[0_0_20px_rgba(239,68,68,0.3)] rounded-lg"
          />
        </div>
        <div className="w-1/2 h-full flex flex-col items-center justify-center p-12 bg-slate-900/50 backdrop-blur-sm relative">
          <button 
            onClick={toggleMute} 
            className="absolute top-8 right-8 bg-slate-800/80 p-4 rounded-full border-2 border-white/20 text-white hover:bg-slate-700 transition-all text-xl w-14 h-14 flex items-center justify-center shadow-lg group"
            title={isMuted ? "取消靜音" : "靜音"}
          >
            <i className={`fas ${isMuted ? 'fa-volume-mute' : 'fa-volume-up'} group-hover:scale-110 transition-transform`}></i>
          </button>

          <h1 className="text-7xl mb-12 text-red-500 font-bold pixel-text z-10 text-center text-shadow-lg leading-tight">聖誕戀愛<br/>大作戰</h1>
          <div className="max-w-md w-full bg-slate-800 p-10 rounded-lg pixel-border text-center shadow-2xl z-10">
            <p className="mb-10 text-2xl leading-relaxed">這是關於智慧與真心的考驗。<br/>黛鳶正陷入戀愛危機。<br/><span className="text-yellow-400 font-bold italic mt-4 block text-lg">（開啟音量以獲得最佳體驗）</span></p>
            <button onClick={handleStartGame} className="bg-red-600 hover:bg-red-700 text-white px-12 py-5 rounded-full text-3xl font-bold transition-all shadow-lg hover:scale-105 active:scale-95">啟動諮商程序</button>
            <p className="mt-8 text-slate-400 text-sm flex items-center justify-center gap-2">
              <i className="fas fa-desktop"></i> ✨ 推薦使用電腦瀏覽器遊玩 ✨
            </p>
          </div>
        </div>
        <footer className="absolute bottom-4 w-full text-center text-slate-500 text-sm pointer-events-none opacity-60 z-[200]">
          版權所有 作者:@nemuri0927_ / @Lusurious666
        </footer>
      </div>
    );
  }

  if (gameState === 'NAME_INPUT') {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-900 text-white p-4 relative overflow-hidden">
        <div className="max-w-xl w-full bg-slate-800 p-10 rounded-lg pixel-border text-center shadow-2xl z-10">
          <h2 className="text-4xl mb-8 font-bold text-red-400">請問諮商大師的名諱？</h2>
          <input autoFocus type="text" value={masterName} onChange={(e) => setMasterName(e.target.value)} className="w-full bg-slate-700 border-4 border-white p-4 text-3xl text-center rounded-xl mb-8 outline-none focus:border-red-500" placeholder="輸入大師尊號"
            onKeyDown={(e) => { if (e.key === 'Enter' && masterName.trim()) { audioService.playSFX('click'); setGameState('PROLOGUE'); }}} />
          <button disabled={!masterName.trim()} onClick={() => { audioService.playSFX('click'); setGameState('PROLOGUE'); }} className="bg-green-600 hover:bg-green-700 text-white px-12 py-4 rounded-full text-2xl font-bold transition-all disabled:opacity-50">我準備好了</button>
        </div>
        <footer className="absolute bottom-4 w-full text-center text-slate-500 text-sm pointer-events-none opacity-60 z-[200]">
          版權所有 作者:@nemuri0927_ / @Lusurious666
        </footer>
      </div>
    );
  }

  if (gameState === 'PROLOGUE') {
    return (
      <div className="flex h-screen bg-slate-900 text-white overflow-hidden relative">
        <div className="w-1/2 h-full flex items-center justify-center bg-black/20 border-r-4 border-slate-800 p-8">
          <img 
            src="https://i.meee.com.tw/HH99mC7.gif" 
            alt="Prologue Illustration" 
            className="max-h-full max-w-full object-contain drop-shadow-[0_0_20px_rgba(239,68,68,0.3)] rounded-lg"
          />
        </div>
        <div className="w-1/2 h-full flex flex-col items-center justify-center p-8 overflow-y-auto bg-slate-900/40 backdrop-blur-sm relative">
          <div className="max-w-xl bg-slate-800/90 p-10 rounded-lg pixel-border shadow-2xl z-10">
            <h2 className="text-3xl font-bold mb-8 text-center text-red-400 pixel-text">【前情提要】</h2>
            <div className="text-xl leading-relaxed space-y-6 text-slate-100">
              <p>這是發生在聖誕前夜的意外。<br/>鳶本已經準備好送給禍泉的禮物了，在看到於廣場的聖誕樹前等待自己的禍泉，他迫不及待地往前奔去，想著對方若收到禮物會多開心時。</p>
              <p>——意外發生了。<br/>不知是絆到了石頭還是雪地或過於濕滑，他差點滑倒，然而手卻往前死死抓住了對方的包包，但也就是這一下，將對方拉鍊上的粉色吊飾給扯壞，隨之落地而碎裂。</p>
              <p>禍泉只能眼睜睜看著心愛的吊飾摔碎，露出同樣心碎的表情，語帶顫抖與哽咽。<br/><span className="italic text-red-300">「那是……你以前約會送我的，我最珍惜的吊飾。」</span></p>
              <p className="font-bold">黛鳶知道，自己搞砸了，必須哄對方才行……。</p>
            </div>
            <div className="mt-10 text-center">
              <button onClick={() => { audioService.playSFX('click'); setGameState('TUTORIAL'); }} className="bg-white text-slate-900 px-10 py-4 rounded-full text-xl font-bold hover:bg-gray-200 transition-all shadow-lg">進入故事</button>
            </div>
          </div>
        </div>
        <footer className="absolute bottom-4 w-full text-center text-slate-500 text-sm pointer-events-none opacity-60 z-[200]">
          版權所有 作者:@nemuri0927_ / @Lusurious666
        </footer>
      </div>
    );
  }

  if (gameState === 'TUTORIAL') {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-900 text-white p-4 relative overflow-hidden">
        <div className="max-w-4xl bg-slate-800 p-12 rounded-lg pixel-border shadow-2xl z-10">
          <h2 className="text-4xl font-bold mb-10 text-center text-red-400 pixel-text">{masterName} 大師遊戲手冊</h2>
          <div className="space-y-6 text-slate-200">
            <h3 className="text-2xl font-bold text-white border-b-2 border-white/20 pb-2">🎮 基本操作</h3>
            <ul className="list-disc list-inside space-y-4 text-xl">
              <li><span className="text-yellow-400 font-bold">W A S D</span>：控制角色在公園內移動。</li>
              <li><span className="text-yellow-400 font-bold">E / 空白鍵</span>：與人物（黛鳶、禍泉）或地點（商店、長椅）進行交互。</li>
              <li><span className="text-yellow-400 font-bold">給予建議</span>：與黛鳶對話時，輸入你的戰術或直接點擊策略按鈕。</li>
              <li><span className="text-yellow-400 font-bold">解鎖與進展</span>：提升好感度可以解鎖地圖上的新地點與劇情。</li>
            </ul>
          </div>
          <div className="mt-12 pt-8 border-t border-white/10 text-center">
            <p className="mb-8 italic text-slate-400 text-xl">「{masterName}，這對伴侶的未來就在您手中。」</p>
            <button onClick={() => { audioService.playSFX('click'); setGameState('PLAYING'); resetIdleTimer(); }} className="bg-green-600 hover:bg-green-700 text-white px-10 py-4 rounded-full text-2xl font-bold transition-all shadow-lg">開始遊戲</button>
          </div>
        </div>
        <footer className="absolute bottom-4 w-full text-center text-slate-500 text-sm pointer-events-none opacity-60 z-[200]">
          版權所有 作者:@nemuri0927_ / @Lusurious666
        </footer>
      </div>
    );
  }

  if (gameState === 'ENDING') {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-900 text-white p-4 relative overflow-hidden">
        <div className="max-w-2xl p-12 rounded-xl pixel-border text-center bg-slate-800 shadow-2xl z-10">
          <h2 className={`text-6xl mb-6 font-bold pixel-text ${endingData?.score === 0 ? 'text-red-500' : 'text-yellow-400'}`}>
            {masterName} 的諮商成果
          </h2>
          <div className="mb-6 flex justify-center">
              {endingData?.score === 0 ? (
                <div className="text-8xl p-8 bg-red-900/20 rounded-full border-4 border-red-500 animate-pulse">💔</div>
              ) : (
                <img src="https://i.meee.com.tw/knpdfRz.gif" alt="修好的吊飾" className="w-64 h-64 object-contain drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]" />
              )}
          </div>
          <div className="text-5xl mb-4">最終評分：{endingData?.score} 分</div>
          <p className="text-2xl italic mb-10 text-slate-300 leading-relaxed">"{endingData?.comment}"</p>
          <button onClick={handleRestart} className="bg-white text-slate-900 px-10 py-3 rounded-full text-2xl font-bold hover:bg-gray-200 transition-all shadow-lg hover:scale-105 active:scale-95">重新挑戰</button>
        </div>
        <footer className="absolute bottom-4 w-full text-center text-slate-500 text-sm pointer-events-none opacity-60 z-[200]">
          版權所有 作者:@nemuri0927_ / @Lusurious666
        </footer>
      </div>
    );
  }

  return (
    <div className={`relative h-screen w-screen flex flex-col items-center justify-center bg-slate-950 transition-colors duration-1000 ${isNight ? 'brightness-75' : ''}`} onMouseMove={resetIdleTimer}>
      {renderWeatherEffect()}

      {isRepairing && (
        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-[200]">
          <div className="w-24 h-24 border-8 border-pink-500 border-t-transparent rounded-full animate-spin mb-8"></div>
          <div className="text-3xl font-bold text-white pixel-text animate-pulse">神奇膠水作用中... 修復回憶...</div>
        </div>
      )}

      {unlockBanner && (
        <div className="absolute top-10 left-1/2 -translate-x-1/2 bg-yellow-400 text-slate-900 px-8 py-4 rounded-full font-bold text-2xl shadow-[0_0_20px_rgba(250,204,21,0.5)] z-[60]">
          {unlockBanner}
        </div>
      )}

      <button onClick={toggleMute} className="absolute bottom-8 right-8 z-50 bg-slate-800/80 p-4 rounded-full border-2 border-white/20 text-white hover:bg-slate-700 transition-all text-2xl w-14 h-14 flex items-center justify-center shadow-lg">
        <i className={`fas ${isMuted ? 'fa-volume-mute' : 'fa-volume-up'}`}></i>
      </button>

      <div className={`fixed top-0 right-0 h-full transition-transform duration-500 z-[150] flex ${isPanelOpen ? 'translate-x-0' : 'translate-x-[calc(100%-48px)]'}`}>
        <button 
          onClick={() => setIsPanelOpen(!isPanelOpen)}
          className="w-12 h-40 mt-20 bg-slate-800 border-l-4 border-y-4 border-white text-white rounded-l-2xl flex flex-col items-center justify-center gap-4 hover:bg-slate-700 shadow-2xl group"
        >
          <i className={`fas ${isPanelOpen ? 'fa-chevron-right' : 'fa-chevron-left'} text-xl transition-transform`}></i>
          <span className="[writing-mode:vertical-lr] font-bold tracking-widest text-lg">大師狀態系統</span>
        </button>
        
        <div className="w-80 bg-slate-900/95 border-l-4 border-white p-6 shadow-2xl flex flex-col gap-8 overflow-y-auto">
          <div>
            <span className="text-xl font-bold text-red-200 block mb-4 border-b-2 border-white/10 pb-2">禍泉的好感度</span>
            <div className="w-full h-8 bg-black/40 rounded-full mt-1 overflow-hidden border-2 border-red-400">
              <div className="h-full bg-red-500 transition-all duration-700 ease-out shadow-[0_0_15px_rgba(239,68,68,0.8)]" style={{ width: `${affection}%` }}></div>
            </div>
            <div className="text-right text-lg mt-2 font-bold text-red-400">{affection} / 100</div>
          </div>

          <div>
            <span className="text-sm font-bold text-slate-400 uppercase tracking-widest block mb-4">大師背包</span>
            <div className="grid grid-cols-3 gap-3">
              {inventory.length === 0 ? <span className="text-sm text-slate-500 italic col-span-3">目前空空如也</span> :
                inventory.map(id => (
                  <div key={id} 
                   onClick={() => handleInventoryItemClick(id)}
                   className={`bg-white/10 p-2 rounded-xl border-2 border-white/20 w-16 h-16 flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${id === 'broken_charm' ? 'border-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.5)] animate-pulse' : ''}`} 
                   title={ITEMS[id].name}>
                   {ITEMS[id].sprite.startsWith('http') ? <img src={ITEMS[id].sprite} className="w-full h-full object-contain" /> : <span className="text-3xl">{ITEMS[id].sprite}</span>}
                  </div>
                ))}
            </div>
          </div>
          
          <div className="mt-auto pt-6 border-t border-white/10 text-slate-400 text-xs italic text-center">
            「大師，您的每一個選擇都至關重要。」
          </div>
        </div>
      </div>

      <div className="relative flex flex-col items-center justify-center z-10">
        {/* 移動提示 */}
        <div className="absolute -top-12 left-0 w-full flex justify-center pointer-events-none opacity-50">
           <span className="bg-black/60 px-4 py-1 rounded-full text-white text-sm font-bold animate-pulse">W A S D 移動 | E 交互</span>
        </div>

        <div className="grid gap-0 bg-slate-950/90 rounded-xl overflow-hidden border-[6px] border-slate-800 shadow-[0_0_60px_rgba(0,0,0,0.8)] relative"
          style={{ gridTemplateColumns: `repeat(${MAP_WIDTH}, ${TILE_SIZE}px)`, width: MAP_WIDTH * TILE_SIZE, height: MAP_HEIGHT * TILE_SIZE }}>
          
          {/* 地圖背景圖層 */}
          <div 
            className="absolute inset-0 pointer-events-none opacity-80"
            style={{ 
              backgroundImage: 'url("https://i.meee.com.tw/YkbD4NY.gif")',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              zIndex: 0
            }}
          />

          {[...Array(MAP_WIDTH * MAP_HEIGHT)].map((_, i) => {
            const x = i % MAP_WIDTH; const y = Math.floor(i / MAP_WIDTH);
            const isPlayer = playerPos.x === x && playerPos.y === y;
            const entitiesAtPos = INITIAL_ENTITIES.filter(e => e.pos.x === x && e.pos.y === y && affection >= (e.unlockAffection || 0));
            
            return (
              <div key={i} className={`relative flex items-center justify-center border border-white/5 ${(x + y) % 2 === 0 ? 'bg-white/5' : 'bg-transparent'}`} style={{ width: TILE_SIZE, height: TILE_SIZE }}>
                {entitiesAtPos.map(entity => (
                  (entity.type === 'ITEM' && pickedItems.includes(entity.items?.[0] || '')) ? null :
                  <div key={entity.id} className={`z-10 w-full h-full p-1 flex items-center justify-center group pointer-events-auto transition-all cursor-pointer ${entity.type !== 'DECORATION' ? 'animate-bounce' : ''}`} 
                    onClick={(e) => { e.stopPropagation(); if (entity.type !== 'DECORATION') startDialogue(entity); }}>
                    {renderSprite(entity)}
                    {entity.id === 'yan_yuan' && idleHint && <div className="absolute -top-24 left-1/2 -translate-x-1/2 bg-white text-slate-900 px-4 py-2 rounded-2xl border-2 border-slate-900 text-xs font-bold whitespace-nowrap shadow-xl z-50">{idleHint}</div>}
                    {entity.id === 'hu_quan' && huoQuanIdleSpeech && <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 bg-pink-100 text-pink-900 px-4 py-2 rounded-2xl border-2 border-pink-400 text-xs font-bold whitespace-nowrap shadow-xl z-50">{huoQuanIdleSpeech}</div>}
                  </div>
                ))}
                {isPlayer && (
                  <div className="z-20 text-5xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] select-none relative">
                    🕵️‍♂️
                    {nearbyInteractable && (
                      <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white text-black text-[10px] px-2 py-1 rounded border-2 border-black font-bold animate-pulse whitespace-nowrap">
                         [E] {nearbyInteractable.name}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        <div className="w-full mt-6 bg-slate-900/90 px-10 py-4 rounded-2xl border-4 border-white/20 text-white shadow-xl flex items-center justify-between">
           <div className="flex flex-col">
             <span className="text-xs font-bold opacity-70 uppercase tracking-tighter">12月25日 聖誕節</span>
             <span className="text-xl font-bold text-blue-300">諮商師：{masterName} 大師</span>
           </div>
           <div className="text-4xl font-bold tracking-widest font-mono text-yellow-400 drop-shadow-md">{timeStr}</div>
           <div className="text-lg font-bold flex items-center gap-3 bg-white/5 px-4 py-2 rounded-xl">
             {weather === 'SUNNY' ? '☀️ 晴天' : weather === 'RAINY' ? '🌧️ 下雨' : '❄️ 下雪'}
           </div>
        </div>
      </div>

      {gameState === 'DIALOGUE' && activeDialogue && (
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/95 to-transparent flex items-end justify-center pb-8 z-[100] px-10"
          onClick={() => { if (activeDialogue.isSpecial || activeDialogue.observation || activeDialogue.entity.id !== 'yan_yuan') handleNextDialogue(); }}>
          <div className="w-full max-w-6xl bg-slate-900 border-4 border-white p-8 rounded-2xl text-white relative shadow-2xl pointer-events-auto" onClick={(e) => e.stopPropagation()}>
            <button onClick={closeDialogue} className="absolute -top-5 -right-5 bg-red-600 text-white w-10 h-10 rounded-full border-4 border-white flex items-center justify-center font-bold">✕</button>
            <div className="absolute -top-8 left-10 bg-white text-slate-900 px-6 py-2 font-bold rounded-t-xl text-xl">{activeDialogue.entity.name}</div>
            <div className="text-2xl mb-6 min-h-[6rem] leading-relaxed whitespace-pre-wrap">{activeDialogue.observation || activeDialogue.entity.dialogue?.[activeDialogue.step]}</div>
            {activeDialogue.entity.id === 'yan_yuan' && !activeDialogue.observation && !activeDialogue.isSpecial && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  {presetAdviceOptions.map((opt, idx) => {
                    const isUsed = usedAdvices.includes(opt);
                    return (
                      <button 
                        key={idx} 
                        disabled={isAiLoading || isUsed} 
                        onClick={() => submitMasterAdvice(opt)} 
                        className={`${isUsed ? 'bg-slate-700 text-slate-400 border-slate-800' : 'bg-blue-600 hover:bg-blue-500 border-blue-900 text-white'} px-4 py-3 rounded-xl text-lg font-bold border-b-4 text-left transition-all overflow-hidden whitespace-nowrap text-ellipsis`}
                      >
                        策略：{opt} {isUsed && '(已執行)'}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                  {inventory.map(id => (id === 'broken_charm' || id === 'glue') ? null : <button key={id} disabled={isAiLoading} onClick={() => submitMasterAdvice(`把 ${ITEMS[id].name} 送給他`, id)} className="bg-pink-600 hover:bg-pink-700 px-4 py-2 rounded-xl text-sm font-bold border-b-4 border-pink-800">送出 {ITEMS[id].name}</button>)}
                </div>
                <div className="flex gap-3">
                  <input autoFocus type="text" value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder="輸入你的大師戰術指令..." className="flex-1 bg-white/10 border-2 border-white/20 rounded-xl px-6 py-3 text-xl focus:border-blue-400 outline-none" onKeyDown={(e) => { if (e.key === 'Enter' && !isAiLoading) submitMasterAdvice(inputText); }} />
                  <button disabled={isAiLoading} onClick={() => submitMasterAdvice(inputText)} className="bg-white text-slate-900 px-10 py-3 rounded-xl text-xl font-bold disabled:opacity-50">{isAiLoading ? '模擬中...' : '提交'}</button>
                </div>
              </div>
            )}
            {activeDialogue.entity.type === 'SPOT' && activeDialogue.entity.items && !activeDialogue.observation && (
              <div className="flex gap-6">
                {activeDialogue.entity.items.filter(id => !pickedItems.includes(id)).map(id => (
                  <button key={id} onClick={() => handlePickItem(id)} className="flex-1 bg-blue-600 hover:bg-blue-700 p-6 rounded-2xl flex flex-col items-center border-b-4 border-blue-800"><span className="text-5xl mb-3">{ITEMS[id].sprite.startsWith('http') ? <img src={ITEMS[id].sprite} className="w-16 h-16 object-contain" /> : ITEMS[id].sprite}</span><span className="text-xl font-bold">收集 {ITEMS[id].name}</span></button>
                ))}
                <button onClick={closeDialogue} className="flex-1 bg-slate-700 hover:bg-slate-600 p-6 rounded-2xl font-bold border-b-4 border-slate-900 text-xl">離開此地</button>
              </div>
            )}
            <div className="absolute bottom-2 right-4 text-[10px] opacity-40 text-white italic">按 [E] 繼續對話</div>
          </div>
        </div>
      )}
      <footer className="absolute bottom-4 w-full text-center text-slate-500 text-sm pointer-events-none opacity-60 z-[200]">
        版權所有 作者:@nemuri0927_ / @Lusurious666
      </footer>
    </div>
  );
};

export default App;
