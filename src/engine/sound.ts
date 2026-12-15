type SoundName =
  | 'cast'
  | 'splash'
  | 'jump'
  | 'biteAlert'
  | 'reelTick'
  | 'catchCommon'
  | 'catchRare'
  | 'catchLegendary'
  | 'catchApex'
  | 'fail'
  | 'upgrade'
  | 'coin'

class SoundEngine {
  private ctx: AudioContext | null = null
  private muted = false

  setMuted(muted: boolean): void {
    this.muted = muted
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainVal: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration)
    gain.gain.setValueAtTime(gainVal, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + duration)
  }

  play(name: SoundName): void {
    if (this.muted) return
    switch (name) {
      case 'cast':
        this.tone(240, 680, 0.16, 'sine', 0.12)
        break
      case 'splash':
        this.tone(360, 110, 0.22, 'triangle', 0.14)
        break
      case 'jump':
        this.tone(260, 560, 0.12, 'sine', 0.11)
        break
      case 'biteAlert':
        this.tone(740, 980, 0.09, 'square', 0.11, 0)
        this.tone(980, 1280, 0.12, 'square', 0.11, 0.08)
        break
      case 'reelTick':
        this.tone(420, 480, 0.035, 'triangle', 0.04)
        break
      case 'catchCommon':
        this.tone(523, 523, 0.1, 'triangle', 0.12, 0)
        this.tone(659, 659, 0.1, 'triangle', 0.12, 0.08)
        this.tone(784, 880, 0.2, 'triangle', 0.14, 0.16)
        break
      case 'catchRare':
        this.tone(587, 587, 0.09, 'triangle', 0.13, 0)
        this.tone(740, 740, 0.09, 'triangle', 0.13, 0.07)
        this.tone(880, 1175, 0.24, 'sine', 0.15, 0.14)
        break
      case 'catchLegendary':
        this.tone(392, 392, 0.1, 'sawtooth', 0.09, 0)
        this.tone(523, 523, 0.1, 'triangle', 0.14, 0.08)
        this.tone(659, 659, 0.12, 'triangle', 0.14, 0.16)
        this.tone(784, 1046, 0.34, 'sine', 0.17, 0.24)
        break
      case 'catchApex':
        this.tone(392, 392, 0.1, 'triangle', 0.14, 0)
        this.tone(523, 523, 0.1, 'triangle', 0.15, 0.08)
        this.tone(659, 659, 0.1, 'sine', 0.15, 0.16)
        this.tone(784, 784, 0.12, 'sine', 0.16, 0.24)
        this.tone(1046, 1568, 0.42, 'triangle', 0.18, 0.34)
        break
      case 'fail':
        this.tone(340, 130, 0.28, 'sawtooth', 0.1)
        break
      case 'upgrade':
        this.tone(440, 880, 0.18, 'triangle', 0.12, 0)
        this.tone(660, 1100, 0.2, 'sine', 0.12, 0.1)
        break
      case 'coin':
        this.tone(988, 1318, 0.14, 'sine', 0.11)
        break
    }
  }
}

export const sound = new SoundEngine()
