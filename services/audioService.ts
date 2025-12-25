
export type SFXType = 'click' | 'item' | 'success';

class AudioService {
  private bgm: HTMLAudioElement | null = null;
  private sfx: Record<SFXType, HTMLAudioElement | null> = {
    click: null,
    item: null,
    success: null,
  };
  private isMuted: boolean = false;
  private targetBgmVolume: number = 0.3; // 玩家或場景設定的目標音量
  private isLoopFading: boolean = false;
  private monitorId: number | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      // 初始化背景音樂
      this.bgm = new Audio('https://cdn1.suno.ai/0c44557d-d4ee-49be-9847-8d7c4525c101.mp3');
      // 關閉原生 loop，改用手動監控以實現淡出過渡
      this.bgm.loop = false;
      this.bgm.volume = this.targetBgmVolume;

      // 初始化音效
      this.sfx.click = new Audio('https://cdn.pixabay.com/audio/2022/03/15/audio_7653245452.mp3');
      this.sfx.item = new Audio('https://cdn.pixabay.com/audio/2021/08/04/audio_0625350710.mp3');
      this.sfx.success = new Audio('https://cdn.pixabay.com/audio/2021/08/04/audio_12b0a94435.mp3');

      this.startLoopMonitor();
    }
  }

  private startLoopMonitor() {
    const check = () => {
      if (this.bgm && !this.bgm.paused && !this.isMuted) {
        const remaining = this.bgm.duration - this.bgm.currentTime;
        const fadeThreshold = 5; // 剩餘 5 秒時開始淡出

        // 接近結束且尚未進入循環淡出狀態
        if (remaining <= fadeThreshold && !this.isLoopFading && remaining > 0) {
          this.isLoopFading = true;
          this.fadeBGM(0, fadeThreshold * 1000);
        }

        // 播放結束或極度接近結束
        if (this.bgm.ended || remaining <= 0.2) {
          this.bgm.currentTime = 0;
          this.bgm.play().catch(() => {});
          this.isLoopFading = false;
          // 重新淡入至當前的目標音量
          this.fadeBGM(this.targetBgmVolume, 2000);
        }
      }
      this.monitorId = requestAnimationFrame(check);
    };
    this.monitorId = requestAnimationFrame(check);
  }

  public playBGM() {
    if (!this.bgm) return;
    this.bgm.play().catch(err => console.log('BGM play blocked:', err));
  }

  public stopBGM() {
    if (!this.bgm) return;
    this.bgm.pause();
    this.bgm.currentTime = 0;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.bgm) {
      this.bgm.muted = muted;
    }
    Object.values(this.sfx).forEach(audio => {
      if (audio) audio.muted = muted;
    });
  }

  public playSFX(type: SFXType) {
    if (this.isMuted) return;
    const audio = this.sfx[type];
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  }

  /**
   * 平滑調整音量
   * @param targetVolume 目標音量 (0.0 到 1.0)
   * @param duration 持續時間 (毫秒)
   */
  public fadeBGM(targetVolume: number, duration: number = 1000) {
    if (!this.bgm || this.isMuted) {
      if (!this.isLoopFading) this.targetBgmVolume = targetVolume;
      return;
    }
    
    // 如果不是因為循環而觸發的 fade，則更新目標音量（記憶場景音量設定）
    if (!this.isLoopFading) {
      this.targetBgmVolume = targetVolume;
    }

    const startVolume = this.bgm.volume;
    const distance = targetVolume - startVolume;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      if (this.bgm) {
        this.bgm.volume = startVolume + distance * progress;
      }

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  }

  public setBGMVolume(volume: number) {
    this.targetBgmVolume = volume;
    if (this.bgm && !this.isMuted) {
      this.bgm.volume = volume;
    }
  }
}

export const audioService = new AudioService();
