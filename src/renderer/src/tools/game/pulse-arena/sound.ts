import { grounded, reloadTicks, speed, type Match } from '@shared/pulseArena'

export function createSound() {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const noise = ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.32),ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1

  function play(hz: number,volume: number,duration: number,pan: number,delay=0,tone=false) {
    const start = ctx.currentTime+delay
    const gain = ctx.createGain(), stereo = ctx.createStereoPanner()
    stereo.pan.value = Math.min(1,Math.max(-1,pan))
    gain.gain.setValueAtTime(volume,start)
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
    gain.connect(stereo).connect(ctx.destination)
    if (tone) {
      const osc = ctx.createOscillator()
      osc.frequency.setValueAtTime(hz,start)
      osc.frequency.exponentialRampToValueAtTime(hz*.32,start+duration)
      osc.connect(gain)
      osc.start(start)
      osc.stop(start+duration)
    } else {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
      source.buffer = noise
      filter.frequency.value = hz
      source.connect(filter).connect(gain)
      source.start(start)
      source.stop(start+duration)
    }
  }

  function shot(v=1,pan=0) {
    play(6400,.34*v,.094,pan)
    play(880,.64*v,.3,pan,.008)
    play(148,.19*v,.16,pan,0,true)
    play(1700,.12*v,.24,-pan,.08)
  }

  function update(before: Match,after: Match,side: number,yaw: number, predicted: boolean) {
    const me = after.players[side]
    after.players.forEach((p,i) => {
      const prev = before.players[i]
      const dx = p.x-me.x, dy = p.y-me.y, d = Math.hypot(dx,dy)
      const pan = (dy*Math.cos(yaw)-dx*Math.sin(yaw))/Math.max(1,d)
      const v = 1/(1+d*.15)
      if (p.swing>prev.swing) {
        play(1750,.22*v,.19,pan)
        play(530,.14*v,.15,pan,.035)
      }
      if (p.knife!==prev.knife || (p.knife && p.inspect>prev.inspect)) play(5400,.11*v,.12,pan)
      if (p.ammo<prev.ammo && !(i===side && predicted)) shot(v,pan)
      if (p.reload && (!prev.reload || (prev.reload>reloadTicks*.42 && p.reload<=reloadTicks*.42))) {
        play(3100,.17*v,.13,pan)
        play(1300,.21*v,.1,pan,.09)
      }
      if (Math.floor(prev.stride/1.5)!==Math.floor(p.stride/1.5) && speed(p)>2.6 && grounded(p)) {
        play(620,.23*v,.15,pan)
        play(2700,.06*v,.12,pan,.033)
      }
      if (i!==side && p.hp<prev.hp) play(p.headshot?2200:880,.07,.11,0,0,true)
    })
  }
  return { shot, update, resume: () => ctx.resume(), dispose: () => ctx.close() }
}
