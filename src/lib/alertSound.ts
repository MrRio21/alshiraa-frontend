/**
 * Loud, distinct alert for drivers while the app is open: a rising three-note
 * chime played twice, plus vibration. Synthesized with Web Audio, so there is
 * no file to load. Browsers only allow sound after the first tap, so the
 * audio is unlocked on the first interaction with the page.
 */

let context: AudioContext | null = null
let unlockBound = false

function audioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  context ??= new Ctor()
  return context
}

/** Call once at start-up: the first tap anywhere unlocks sound. */
export function bindAlertSoundUnlock(): void {
  if (unlockBound || typeof window === 'undefined') return
  unlockBound = true
  const unlock = () => {
    const ctx = audioContext()
    if (ctx && ctx.state === 'suspended') void ctx.resume()
  }
  window.addEventListener('pointerdown', unlock, { passive: true })
  window.addEventListener('keydown', unlock)
}

function tone(ctx: AudioContext, frequency: number, start: number, duration: number): void {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.9, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + duration + 0.05)
}

export function playDriverAlert(): void {
  const ctx = audioContext()
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume()
    const now = ctx.currentTime + 0.05
    // C6 → E6 → G6, twice.
    for (const offset of [0, 0.9]) {
      tone(ctx, 1046.5, now + offset, 0.22)
      tone(ctx, 1318.5, now + offset + 0.22, 0.22)
      tone(ctx, 1568, now + offset + 0.44, 0.4)
    }
  }
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate([400, 150, 400, 150, 800])
  }
}
