import type { SoundName } from './engine'

export class LightkeeperAudio {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private ambience: GainNode | null = null
  muted = false

  async resume() {
    if (!this.context) {
      this.context = new AudioContext()
      this.master = this.context.createGain()
      this.master.gain.value = this.muted ? 0 : 0.42
      this.master.connect(this.context.destination)
      this.startAmbience()
    }
    if (this.context.state === 'suspended') await this.context.resume()
  }

  private startAmbience() {
    if (!this.context || !this.master) return
    const ctx = this.context
    this.ambience = ctx.createGain()
    this.ambience.gain.value = 0.055
    this.ambience.connect(this.master)
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      last = last * 0.985 + white * 0.015
      data[i] = last * 3
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 520
    noise.connect(filter).connect(this.ambience)
    noise.start()
    const hum = ctx.createOscillator()
    const humGain = ctx.createGain()
    hum.type = 'sine'
    hum.frequency.value = 55
    humGain.gain.value = 0.018
    hum.connect(humGain).connect(this.ambience)
    hum.start()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : 0.42, this.context.currentTime, 0.04)
  }

  private tone(frequency: number, duration: number, volume: number, type: OscillatorType = 'sine', delay = 0) {
    if (!this.context || !this.master || this.muted) return
    const ctx = this.context
    const now = ctx.currentTime + delay
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.018)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    oscillator.connect(gain).connect(this.master)
    oscillator.start(now)
    oscillator.stop(now + duration + 0.03)
  }

  play(name: SoundName) {
    if (!this.context || this.muted) return
    if (name === 'wake') {
      this.tone(523.25, 0.65, 0.12)
      this.tone(659.25, 0.8, 0.09, 'sine', 0.1)
      this.tone(987.77, 1.1, 0.06, 'sine', 0.2)
    } else if (name === 'banish') {
      this.tone(740, 0.16, 0.045, 'triangle')
      this.tone(1108, 0.34, 0.035, 'sine', 0.04)
    } else if (name === 'hit') {
      this.tone(170, 0.07, 0.018, 'triangle')
    } else if (name === 'hurt') {
      this.tone(130, 0.5, 0.1, 'sawtooth')
      this.tone(92, 0.7, 0.07, 'sine', 0.08)
    } else if (name === 'chapter') {
      ;[392, 523.25, 659.25, 783.99].forEach((note, i) => this.tone(note, 1.1, 0.07, 'sine', i * 0.12))
    } else if (name === 'switch') {
      this.tone(260, 0.055, 0.045, 'square')
    } else if (name === 'boss') {
      this.tone(65.4, 1.8, 0.14, 'sawtooth')
      this.tone(98, 1.6, 0.08, 'sine', 0.12)
    } else if (name === 'victory') {
      ;[261.63, 329.63, 392, 523.25, 659.25].forEach((note, i) => this.tone(note, 2.2, 0.08, 'sine', i * 0.16))
    }
  }
}

export const audio = new LightkeeperAudio()
