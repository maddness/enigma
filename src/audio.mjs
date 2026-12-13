// All effects are synthesised locally. The audio context starts on a gesture.
export function makeAudio() {
  let ctx,
    volume,
    noise,
    enabled = false
  function toggle() {
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext
      if (!Context) return null
      ctx = new Context()
      volume = ctx.createGain()
      volume.gain.value = 0.35
      volume.connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    enabled = !enabled
    volume.gain.setTargetAtTime(enabled ? 0.35 : 0, ctx.currentTime, 0.015)
    if (enabled) click()
    return enabled
  }
  function tone(hz, level, duration, lag = 0, kind = 'sine', drop = 0.86) {
    if (!enabled) return
    const start = ctx.currentTime + lag,
      env = ctx.createGain(),
      osc = ctx.createOscillator()
    osc.type = kind
    osc.frequency.setValueAtTime(hz, start)
    osc.frequency.exponentialRampToValueAtTime(hz * drop, start + duration)
    env.gain.setValueAtTime(0.0001, start)
    env.gain.exponentialRampToValueAtTime(level, start + 0.003)
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(env)
    env.connect(volume)
    osc.start(start)
    osc.stop(start + duration + 0.01)
  }
  function rustle(hz, level, duration, lag = 0, q = 1) {
    if (!enabled) return
    const start = ctx.currentTime + lag,
      src = ctx.createBufferSource(),
      env = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    src.buffer = noise
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = q
    env.gain.setValueAtTime(0.0001, start)
    env.gain.exponentialRampToValueAtTime(level, start + 0.003)
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    src.connect(filter)
    filter.connect(env)
    env.connect(volume)
    src.start(start, Math.random() * 0.18, duration + 0.01)
  }
  function click() {
    rustle(3900, 0.62, 0.058)
    tone(641, 0.19, 0.075, 0, 'triangle', 0.29)
    rustle(1250, 0.82, 0.078, 0.024)
    tone(202, 0.41, 0.097, 0.023, 'sine', 0.64)
  }
  function rotate() {
    rustle(1560, 0.49, 0.085)
    tone(380, 0.116, 0.075, 0, 'triangle', 0.57)
    rustle(4090, 0.27, 0.055, 0.054)
    rustle(3800, 0.16, 0.067, 0.096)
  }
  function light() {
    tone(1175, 0.091, 0.314, 0, 'sine', 0.999)
    tone(1760, 0.043, 0.249, 0.01, 'sine', 0.998)
    rustle(3600, 0.17, 0.047)
  }
  function open(rate) {
    click()
    rustle(576, 0.46, 0.74, 0.084)
    tone(162, 0.08, 0.51, 0.08, 'triangle', 1.31)
    rustle(824, 0.38, 0.16, 0.455 / rate)
    tone(153, 0.36, 0.19, 0.59 / rate, 'sine', 0.54)
  }
  return {
    toggle,
    click,
    rotate,
    light,
    open,
    get enabled() {
      return enabled
    },
  }
}
