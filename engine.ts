export type Vec3 = { x: number; y: number; z: number }
export type Lens = 'bloom' | 'focus' | 'aurora'
export type Phase = 'intro' | 'playing' | 'chapterComplete' | 'victory' | 'gameover'
export type SeedKind = 'pine' | 'cabin' | 'bloom' | 'pond' | 'orrery'
export type EnemyKind = 'moth' | 'siphon' | 'stalker'

export type Seed = {
  id: number
  kind: SeedKind
  position: Vec3
  growth: number
  health: number
  alive: boolean
  chapter: number
  rotation: number
}

export type Enemy = {
  id: number
  kind: EnemyKind
  position: Vec3
  velocity: Vec3
  hp: number
  maxHp: number
  age: number
  charge: number
  cooldown: number
  targetSeed: number
  revealed: number
  hurtWhileCharging: number
  seed: number
}

export type Boss = {
  position: Vec3
  hp: number
  maxHp: number
  shield: number
  maxShield: number
  phase: number
  attack: 'none' | 'snuff' | 'pulse' | 'summon'
  attackTime: number
  attackDuration: number
  attackTarget: number
  idleTime: number
  interrupted: number
  interruptDamage: number
  rotation: number
}

export type Particle = {
  id: number
  position: Vec3
  velocity: Vec3
  life: number
  maxLife: number
  color: string
  size: number
}

export type InputState = {
  active: boolean
  target: Vec3
}

export type Snapshot = {
  phase: Phase
  mode: 'story' | 'endless'
  paused: boolean
  chapter: number
  energy: number
  warmth: number
  wonder: number
  lens: Lens
  unlockedLens: number
  focus: number
  active: boolean
  target: Vec3
  seeds: Seed[]
  enemies: Enemy[]
  boss: Boss | null
  particles: Particle[]
  kills: number
  chapterKills: number
  chapterTime: number
  totalTime: number
  message: string
  messageId: number
  endlessBest: number
  storyCompleted: boolean
  wave: number
}

export type SoundName = 'wake' | 'hit' | 'banish' | 'hurt' | 'chapter' | 'switch' | 'boss' | 'victory'

const SOURCE: Vec3 = { x: -2.25, y: 2.72, z: 1.22 }
const CHAPTER_NAMES = ['The First Thaw', 'The Long Night', 'The Night Collector']
const KINDS: SeedKind[] = ['pine', 'bloom', 'cabin', 'pond', 'pine', 'orrery', 'bloom', 'cabin', 'pine', 'pond']
const POSITIONS: Array<[number, number]> = [
  [-0.75, 0.5], [0.35, -0.5], [1.15, 0.65], [-1.25, -0.8], [0.1, 1.35],
  [1.75, -0.55], [-0.25, -1.65], [-1.9, 0.55], [1.25, 1.65], [0.2, 0.25],
]

const v = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z })
const copy = (a: Vec3): Vec3 => ({ x: a.x, y: a.y, z: a.z })
const distance = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const distanceXZ = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.z - b.z)
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n))

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function loadBoolean(key: string) {
  try { return localStorage.getItem(key) === 'true' } catch { return false }
}
function loadNumber(key: string) {
  try { return Number(localStorage.getItem(key) || 0) } catch { return 0 }
}

export class LightkeeperEngine {
  private listeners = new Set<() => void>()
  private random = mulberry32((Date.now() ^ 0x51a7) >>> 0)
  private nextId = 1
  private publishClock = 0
  private spawnClock = 3
  private hitSoundClock = 0
  private previousActive = false
  private depleted = false
  snapshot: Snapshot
  soundHandler: (name: SoundName) => void = () => {}

  constructor() {
    this.snapshot = {
      phase: 'intro', mode: 'story', paused: false, chapter: 0,
      energy: 100, warmth: 100, wonder: 0, lens: 'bloom', unlockedLens: 0,
      focus: 0.38, active: false, target: v(0, 0.05, 0), seeds: this.makeSeeds(),
      enemies: [], boss: null, particles: [], kills: 0, chapterKills: 0,
      chapterTime: 0, totalTime: 0, message: '', messageId: 0,
      endlessBest: loadNumber('lightkeeper-endless-best'),
      storyCompleted: loadBoolean('lightkeeper-story-complete'), wave: 1,
    }
  }

  private makeSeeds(): Seed[] {
    return POSITIONS.map(([x, z], id) => ({
      id, kind: KINDS[id], position: v(x, 0.06, z), growth: 0.06,
      health: 100, alive: false, chapter: id < 4 ? 0 : 1, rotation: this.random() * Math.PI * 2,
    }))
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  getSnapshot = () => this.snapshot

  private emit(force = true) {
    if (!force && this.publishClock < 0.075) return
    this.publishClock = 0
    const s = this.snapshot
    this.snapshot = {
      ...s,
      target: copy(s.target),
      seeds: s.seeds.map(seed => ({ ...seed, position: copy(seed.position) })),
      enemies: s.enemies.map(enemy => ({ ...enemy, position: copy(enemy.position), velocity: copy(enemy.velocity) })),
      boss: s.boss ? { ...s.boss, position: copy(s.boss.position) } : null,
      particles: s.particles.map(p => ({ ...p, position: copy(p.position), velocity: copy(p.velocity) })),
    }
    this.listeners.forEach(listener => listener())
  }

  private sound(name: SoundName) { this.soundHandler(name) }

  private notify(message: string) {
    this.snapshot.message = message
    this.snapshot.messageId += 1
  }

  startStory() {
    const completed = this.snapshot.storyCompleted
    const best = this.snapshot.endlessBest
    this.random = mulberry32((Date.now() ^ 0x51a7) >>> 0)
    this.snapshot = {
      ...this.snapshot, phase: 'playing', mode: 'story', paused: false, chapter: 0,
      energy: 100, warmth: 100, wonder: 0, lens: 'bloom', unlockedLens: 0,
      seeds: this.makeSeeds(), enemies: [], boss: null, particles: [], kills: 0,
      chapterKills: 0, chapterTime: 0, totalTime: 0, active: false, wave: 1,
      storyCompleted: completed, endlessBest: best,
    }
    this.spawnClock = 3
    this.depleted = false
    this.previousActive = false
    this.notify('Hold the light over a sleeping wonder')
    this.sound('switch')
    this.emit()
  }

  startEndless() {
    if (!this.snapshot.storyCompleted) return
    this.startStory()
    this.snapshot.mode = 'endless'
    this.snapshot.chapter = 2
    this.snapshot.unlockedLens = 2
    this.snapshot.lens = 'aurora'
    this.snapshot.seeds.forEach((seed, i) => {
      seed.chapter = 0
      if (i < 8) { seed.alive = true; seed.growth = 1 }
    })
    this.notify('Endless night — every shadow makes the next wave bolder')
    this.emit()
  }

  continueStory() {
    const s = this.snapshot
    if (s.phase !== 'chapterComplete') return
    s.chapter = Math.min(2, s.chapter + 1)
    s.phase = 'playing'
    s.chapterTime = 0
    s.chapterKills = 0
    s.enemies = []
    s.energy = 100
    s.warmth = Math.min(100, s.warmth + 25)
    this.spawnClock = 4
    if (s.chapter === 1) {
      s.unlockedLens = Math.max(s.unlockedLens, 1)
      s.lens = 'focus'
      this.notify('Focus lens unlocked — narrow the beam to banish shadows')
    } else if (s.chapter === 2) {
      s.unlockedLens = 2
      s.lens = 'aurora'
      s.seeds.forEach(seed => { seed.chapter = 0 })
      s.boss = this.makeBoss()
      this.notify('Aurora lens unlocked — its light arcs between nearby shadows')
      this.sound('boss')
    }
    this.emit()
  }

  retryChapter() {
    const s = this.snapshot
    const chapter = s.chapter
    const mode = s.mode
    s.seeds = this.makeSeeds()
    if (chapter > 0 || mode === 'endless') {
      s.seeds.forEach((seed, i) => {
        if (i < (chapter === 1 ? 4 : 8)) { seed.alive = true; seed.growth = 1 }
        if (chapter === 2 || mode === 'endless') seed.chapter = 0
      })
    }
    s.phase = 'playing'
    s.paused = false
    s.energy = 100
    s.warmth = 100
    s.enemies = []
    s.particles = []
    s.boss = chapter === 2 && mode === 'story' ? this.makeBoss() : null
    s.chapterKills = 0
    s.chapterTime = 0
    this.spawnClock = 4
    s.unlockedLens = chapter
    s.lens = chapter === 2 ? 'aurora' : chapter === 1 ? 'focus' : 'bloom'
    this.notify(mode === 'endless' ? 'The night begins again' : `${CHAPTER_NAMES[chapter]} — try again`)
    this.emit()
  }

  returnToIntro() {
    this.snapshot.phase = 'intro'
    this.snapshot.mode = 'story'
    this.snapshot.chapter = 0
    this.snapshot.paused = false
    this.snapshot.active = false
    this.snapshot.energy = 100
    this.snapshot.warmth = 100
    this.snapshot.lens = 'bloom'
    this.snapshot.seeds = this.makeSeeds()
    this.snapshot.particles = []
    this.snapshot.enemies = []
    this.snapshot.boss = null
    this.emit()
  }

  private makeBoss(): Boss {
    return {
      position: v(0.25, 0.95, -0.25), hp: 210, maxHp: 210, shield: 70, maxShield: 70,
      phase: 1, attack: 'none', attackTime: 0, attackDuration: 0, attackTarget: 0,
      idleTime: 3.5, interrupted: 0, interruptDamage: 0, rotation: 0,
    }
  }

  setPaused(paused: boolean) {
    if (this.snapshot.phase !== 'playing') return
    this.snapshot.paused = paused
    this.snapshot.active = false
    this.emit()
  }

  setLens(lens: Lens) {
    const rank = lens === 'bloom' ? 0 : lens === 'focus' ? 1 : 2
    const s = this.snapshot
    if (rank > s.unlockedLens) {
      this.notify(rank === 1 ? 'The Focus lens wakes after the First Thaw' : 'The Aurora lens waits beyond the Long Night')
      this.emit()
      return
    }
    if (s.lens !== lens) {
      s.lens = lens
      this.sound('switch')
      this.notify(lens === 'bloom' ? 'Bloom — broad light nurtures sleeping wonders' : lens === 'focus' ? 'Focus — concentrated light breaks shadow and shield' : 'Aurora — balanced light chains between nearby shadows')
      this.emit()
    }
  }

  cycleLens() {
    const order: Lens[] = ['bloom', 'focus', 'aurora']
    const next = (order.indexOf(this.snapshot.lens) + 1) % (this.snapshot.unlockedLens + 1)
    this.setLens(order[next])
  }

  setFocus(focus: number) {
    this.snapshot.focus = clamp(focus, 0, 1)
  }

  get source() { return SOURCE }

  beamRadius() {
    const s = this.snapshot
    if (s.lens === 'bloom') return 1.28 - s.focus * 0.53
    if (s.lens === 'focus') return 0.56 - s.focus * 0.35
    return 0.92 - s.focus * 0.48
  }

  lightAt(point: Vec3, input: InputState) {
    if (!input.active || this.snapshot.energy <= 0) return 0
    const dx = input.target.x - SOURCE.x
    const dy = input.target.y - SOURCE.y
    const dz = input.target.z - SOURCE.z
    const lengthSq = dx * dx + dy * dy + dz * dz
    if (lengthSq < 0.01) return 0
    const px = point.x - SOURCE.x
    const py = point.y - SOURCE.y
    const pz = point.z - SOURCE.z
    const t = clamp((px * dx + py * dy + pz * dz) / lengthSq, 0, 1.25)
    if (t <= 0.04) return 0
    const closest = v(SOURCE.x + dx * t, SOURCE.y + dy * t, SOURCE.z + dz * t)
    const d = distance(point, closest)
    const radius = 0.1 + this.beamRadius() * t
    return clamp(1 - d / Math.max(0.05, radius))
  }

  private burst(position: Vec3, color: string, count = 12, speed = 0.7) {
    for (let i = 0; i < count; i++) {
      const angle = this.random() * Math.PI * 2
      const lift = 0.25 + this.random() * 0.8
      const life = 0.6 + this.random() * 0.8
      this.snapshot.particles.push({
        id: this.nextId++, position: copy(position),
        velocity: v(Math.cos(angle) * speed * this.random(), lift, Math.sin(angle) * speed * this.random()),
        life, maxLife: life, color, size: 0.025 + this.random() * 0.04,
      })
    }
    if (this.snapshot.particles.length > 260) this.snapshot.particles.splice(0, this.snapshot.particles.length - 260)
  }

  private spawnEnemy(kind?: EnemyKind) {
    const s = this.snapshot
    if (s.enemies.length >= (s.mode === 'endless' ? 18 : 11)) return
    const angle = this.random() * Math.PI * 2
    const radius = 3.15 + this.random() * 0.35
    const roll = this.random()
    const selected = kind || (s.chapterTime < 16 ? 'moth' : roll < 0.48 ? 'moth' : roll < 0.76 ? 'siphon' : 'stalker')
    const maxHp = selected === 'moth' ? 28 : selected === 'siphon' ? 52 : 76
    const living = s.seeds.filter(seed => seed.alive)
    const target = living.length ? living[Math.floor(this.random() * living.length)].id : 0
    s.enemies.push({
      id: this.nextId++, kind: selected,
      position: v(Math.cos(angle) * radius, selected === 'moth' ? 0.6 : 0.35, Math.sin(angle) * radius),
      velocity: v(), hp: maxHp, maxHp, age: 0, charge: 0, cooldown: 1.5 + this.random() * 2,
      targetSeed: target, revealed: selected === 'stalker' ? 0 : 1, hurtWhileCharging: 0, seed: this.random() * 20,
    })
  }

  private nearestLivingSeed(position: Vec3) {
    const living = this.snapshot.seeds.filter(seed => seed.alive)
    if (!living.length) return null
    return living.reduce((best, seed) => distanceXZ(seed.position, position) < distanceXZ(best.position, position) ? seed : best, living[0])
  }

  private killSeed(seed: Seed) {
    if (!seed.alive) return
    seed.alive = false
    seed.growth = 0.28
    seed.health = 0
    this.snapshot.warmth = Math.max(0, this.snapshot.warmth - 11)
    this.burst(seed.position, '#8091ad', 20, 0.55)
    this.notify(`The ${seed.kind === 'cabin' ? 'little house' : seed.kind === 'pond' ? 'frozen pond' : seed.kind} went dark — relight it`)
    this.sound('hurt')
  }

  private damageEnemy(enemy: Enemy, amount: number) {
    if (amount <= 0) return
    const armor = enemy.kind === 'stalker' && enemy.charge < 0.55 ? 0.35 : 1
    enemy.hp -= amount * armor
    if (enemy.kind === 'siphon' && enemy.charge > 0) enemy.hurtWhileCharging += amount * armor
    if (this.hitSoundClock <= 0) {
      this.sound('hit')
      this.hitSoundClock = 0.12
    }
  }

  private updateEnemies(dt: number, input: InputState) {
    const s = this.snapshot
    const dead = new Set<number>()
    for (const enemy of s.enemies) {
      enemy.age += dt
      enemy.cooldown -= dt
      enemy.revealed = enemy.kind === 'stalker' ? Math.max(0, enemy.revealed - dt * 0.22) : 1
      const light = this.lightAt(enemy.position, input)
      if (light > 0) {
        if (s.lens === 'focus') this.damageEnemy(enemy, 31 * light * dt)
        else if (s.lens === 'aurora') {
          this.damageEnemy(enemy, 20 * light * dt)
          let neighbor: Enemy | undefined
          let nearest = 1.45
          for (const other of s.enemies) {
            if (other.id === enemy.id || dead.has(other.id)) continue
            const d = distance(other.position, enemy.position)
            if (d < nearest) { nearest = d; neighbor = other }
          }
          if (neighbor) this.damageEnemy(neighbor, 7 * light * dt)
        } else {
          this.damageEnemy(enemy, 1.4 * light * dt)
          if (enemy.kind === 'stalker') enemy.revealed = Math.min(1, enemy.revealed + dt * 2.5)
        }
      }
      if (enemy.hp <= 0) { dead.add(enemy.id); continue }

      let targetSeed = s.seeds.find(seed => seed.id === enemy.targetSeed && seed.alive) || this.nearestLivingSeed(enemy.position)
      if (targetSeed) enemy.targetSeed = targetSeed.id
      const target = enemy.kind === 'stalker' && input.active ? input.target : targetSeed?.position || v(0, 0, 0)
      let dx = target.x - enemy.position.x
      let dz = target.z - enemy.position.z
      const d = Math.max(0.001, Math.hypot(dx, dz))
      dx /= d; dz /= d

      if (enemy.kind === 'moth') {
        const speed = (s.lens === 'bloom' && light > 0 ? 0.2 : 0.43) * (s.mode === 'endless' ? 1 + s.wave * 0.035 : 1)
        if (d > 0.28) {
          enemy.position.x += dx * speed * dt
          enemy.position.z += dz * speed * dt
        } else if (targetSeed) {
          targetSeed.health -= 7.5 * dt
          s.warmth = Math.max(0, s.warmth - 0.36 * dt)
          enemy.position.y = 0.34 + Math.sin(enemy.age * 9) * 0.06
          if (targetSeed.health <= 0) this.killSeed(targetSeed)
        }
        enemy.position.y = 0.48 + Math.sin(enemy.age * 5 + enemy.seed) * 0.16
      } else if (enemy.kind === 'siphon') {
        if (d > 1.5) {
          enemy.position.x += dx * 0.26 * dt
          enemy.position.z += dz * 0.26 * dt
          if (enemy.charge > 0) {
            enemy.charge = Math.max(0, enemy.charge - dt * 0.45)
            if (enemy.charge === 0) enemy.hurtWhileCharging = 0
          }
        } else {
          enemy.position.x += -dz * 0.12 * dt
          enemy.position.z += dx * 0.12 * dt
          if (enemy.cooldown <= 0) {
            enemy.charge += dt / 2.2
            if (enemy.hurtWhileCharging > 14) {
              enemy.charge = 0
              enemy.cooldown = 3
              enemy.hurtWhileCharging = 0
              this.notify('Siphon interrupted')
              this.burst(enemy.position, '#8ee7ff', 8, 0.4)
            } else if (enemy.charge >= 1) {
              s.energy = Math.max(0, s.energy - 20)
              if (targetSeed) targetSeed.health -= 14
              s.warmth = Math.max(0, s.warmth - 3)
              this.notify('A siphon drank the lamp’s charge')
              this.sound('hurt')
              enemy.charge = 0
              enemy.cooldown = 3.5
              enemy.hurtWhileCharging = 0
              if (targetSeed && targetSeed.health <= 0) this.killSeed(targetSeed)
            }
          }
        }
        enemy.position.y = 0.6 + Math.sin(enemy.age * 2 + enemy.seed) * 0.1
      } else {
        if (enemy.cooldown <= 0 && d < 1.65) {
          enemy.charge += dt / 1.25
          if (enemy.charge >= 1) {
            enemy.position.x += dx * 0.8
            enemy.position.z += dz * 0.8
            s.warmth = Math.max(0, s.warmth - 8)
            s.energy = Math.max(0, s.energy - 9)
            if (targetSeed && distanceXZ(enemy.position, targetSeed.position) < 1.2) targetSeed.health -= 22
            enemy.charge = 0
            enemy.cooldown = 4.5
            this.notify('A gloam stalker struck the light')
            this.sound('hurt')
            if (targetSeed && targetSeed.health <= 0) this.killSeed(targetSeed)
          }
        } else {
          enemy.position.x += dx * 0.29 * dt
          enemy.position.z += dz * 0.29 * dt
        }
        enemy.position.y = 0.32 + Math.sin(enemy.age * 3 + enemy.seed) * 0.07
      }
    }

    for (const id of dead) {
      const enemy = s.enemies.find(item => item.id === id)
      if (!enemy) continue
      this.burst(enemy.position, enemy.kind === 'stalker' ? '#b69cff' : '#8ee7ff', 18, 0.85)
      s.wonder += enemy.kind === 'moth' ? 35 : enemy.kind === 'siphon' ? 60 : 85
      s.kills += 1
      s.chapterKills += 1
      this.sound('banish')
    }
    if (dead.size) s.enemies = s.enemies.filter(enemy => !dead.has(enemy.id))
  }

  private beginBossAttack(boss: Boss) {
    const s = this.snapshot
    const living = s.seeds.filter(seed => seed.alive)
    const roll = this.random()
    boss.attack = boss.phase === 1 ? (roll < 0.58 ? 'snuff' : 'pulse') : boss.phase === 2 ? (roll < 0.4 ? 'summon' : roll < 0.75 ? 'snuff' : 'pulse') : (roll < 0.35 ? 'summon' : roll < 0.62 ? 'pulse' : 'snuff')
    boss.attackDuration = boss.attack === 'snuff' ? Math.max(1.55, 2.65 - boss.phase * 0.25) : boss.attack === 'pulse' ? 2.15 : 1.8
    boss.attackTime = boss.attackDuration
    boss.interruptDamage = 0
    boss.attackTarget = living.length ? living[Math.floor(this.random() * living.length)].id : -1
    this.notify(boss.attack === 'snuff' ? 'SNUFF — focus the Collector to interrupt' : boss.attack === 'pulse' ? 'ECLIPSE PULSE — break its concentration' : 'The Collector is calling shadows')
  }

  private updateBoss(dt: number, input: InputState) {
    const s = this.snapshot
    const boss = s.boss
    if (!boss) return
    boss.rotation += dt * (0.22 + boss.phase * 0.13)
    boss.position.x = 0.25 + Math.sin(boss.rotation * 0.55) * 0.42
    boss.position.z = -0.25 + Math.cos(boss.rotation * 0.55) * 0.35
    boss.position.y = 0.95 + Math.sin(boss.rotation * 2) * 0.09
    const wasInterrupted = boss.interrupted > 0
    if (wasInterrupted) boss.interrupted -= dt
    const light = this.lightAt(boss.position, input)
    if (light > 0 && input.active) {
      let damage = s.lens === 'focus' ? 25 : s.lens === 'aurora' ? 17 : 0.8
      damage *= light * dt
      if (boss.shield > 0) {
        if (s.lens === 'bloom') damage *= 0.1
        boss.shield = Math.max(0, boss.shield - damage)
        if (boss.shield === 0) {
          boss.phase = 2
          boss.interrupted = 2.4
          boss.idleTime = 2.5
          this.notify('The eclipse shield shattered — the heart is exposed')
          this.burst(boss.position, '#ffd68a', 40, 1.25)
          this.sound('chapter')
        }
      } else {
        boss.hp = Math.max(0, boss.hp - damage)
        if (boss.hp < 70 && boss.phase === 2) {
          boss.phase = 3
          boss.interrupted = 1.8
          this.notify('Final phase — the Collector attacks faster')
          this.sound('boss')
        }
        if (boss.hp <= 0) {
          this.burst(boss.position, '#fff0ba', 80, 1.7)
          s.wonder += 1500
          s.boss = null
          s.enemies = []
          if (s.mode === 'story') {
            s.phase = 'victory'
            s.storyCompleted = true
            try { localStorage.setItem('lightkeeper-story-complete', 'true') } catch {}
            this.notify('Dawn returns to the little world')
            this.sound('victory')
          }
          return
        }
      }
      if (boss.attack !== 'none') {
        boss.interruptDamage += damage
        const needed = boss.attack === 'summon' ? 18 : 12 + boss.phase * 3
        if (boss.interruptDamage >= needed) {
          this.notify('Attack interrupted — the Collector is stunned')
          boss.attack = 'none'
          boss.attackTime = 0
          boss.interrupted = 1.5
          boss.idleTime = 2.2
          s.wonder += 75
          this.burst(boss.position, '#8ee7ff', 20, 0.8)
          this.sound('banish')
          return
        }
      }
    }

    if (wasInterrupted) return
    if (boss.attack === 'none') {
      boss.idleTime -= dt
      if (boss.idleTime <= 0) this.beginBossAttack(boss)
    } else {
      boss.attackTime -= dt
      if (boss.attackTime <= 0) {
        if (boss.attack === 'snuff') {
          const seed = s.seeds.find(item => item.id === boss.attackTarget && item.alive)
          if (seed) {
            seed.health -= 34
            if (seed.health <= 0) this.killSeed(seed)
          }
          s.warmth = Math.max(0, s.warmth - 5)
          this.notify('The Collector smothered a wonder')
          this.sound('hurt')
        } else if (boss.attack === 'pulse') {
          s.energy = Math.max(0, s.energy - (18 + boss.phase * 4))
          s.warmth = Math.max(0, s.warmth - (3 + boss.phase * 2))
          this.burst(boss.position, '#a792dc', 30, 1.4)
          this.notify('Eclipse pulse drained the lamp')
          this.sound('hurt')
        } else {
          this.spawnEnemy('moth')
          this.spawnEnemy(boss.phase === 3 ? 'stalker' : 'siphon')
          if (boss.phase === 3) this.spawnEnemy('moth')
        }
        boss.attack = 'none'
        boss.idleTime = Math.max(1.4, 4 - boss.phase * 0.65)
      }
    }
  }

  private completeChapter() {
    const s = this.snapshot
    if (s.phase !== 'playing') return
    s.phase = 'chapterComplete'
    s.active = false
    s.wonder += 300 * (s.chapter + 1)
    this.sound('chapter')
    this.notify(s.chapter === 0 ? 'The first lights are awake' : 'The little world survives the Long Night')
    this.emit()
  }

  update(rawDt: number, input: InputState) {
    const s = this.snapshot
    const dt = Math.min(rawDt, 0.05)
    this.publishClock += rawDt
    this.hitSoundClock -= dt
    if (s.phase !== 'playing' || s.paused) {
      if (this.previousActive) { s.active = false; this.previousActive = false }
      this.emit(false)
      return
    }
    s.totalTime += dt
    s.chapterTime += dt
    s.wave = s.mode === 'endless' ? 1 + Math.floor(s.chapterTime / 30) : 1
    s.target = copy(input.target)
    if (!input.active) this.depleted = false
    const wantsLight = input.active && !this.depleted && s.energy > 0.2
    s.active = wantsLight
    if (wantsLight && !this.previousActive) this.sound('switch')
    this.previousActive = wantsLight
    const effectiveInput = { active: wantsLight, target: input.target }
    const drain = s.lens === 'bloom' ? 5.2 : s.lens === 'focus' ? 9.5 : 12.5
    s.energy = clamp(s.energy + (wantsLight ? -drain : 15) * dt, 0, 100)
    if (s.energy <= 0.2 && wantsLight) {
      this.depleted = true
      this.notify('The lamp needs a moment — release to recharge')
    }

    let activeSeeds = 0
    for (const seed of s.seeds) {
      if (seed.alive) activeSeeds++
      const light = this.lightAt(seed.position, effectiveInput)
      if (light > 0 && seed.chapter <= s.chapter) {
        if (!seed.alive) {
          const rate = s.lens === 'bloom' ? 0.46 : s.lens === 'aurora' ? 0.28 : 0.045
          seed.growth = clamp(seed.growth + rate * light * dt)
          if (seed.growth >= 1) {
            seed.alive = true
            seed.health = 100
            activeSeeds++
            s.wonder += 120
            this.burst(v(seed.position.x, 0.35, seed.position.z), '#ffd68a', 24, 0.8)
            this.notify(`A ${seed.kind === 'orrery' ? 'tiny orrery' : seed.kind} awakened`)
            this.sound('wake')
          }
        } else if (s.lens === 'bloom' || s.lens === 'aurora') {
          seed.health = Math.min(100, seed.health + 3.5 * light * dt)
        }
      }
    }

    if (s.chapter >= 1) this.updateEnemies(dt, effectiveInput)
    if (s.chapter === 2 && s.mode === 'story') this.updateBoss(dt, effectiveInput)

    if ((s.chapter === 1 || s.mode === 'endless') && s.phase === 'playing') {
      this.spawnClock -= dt
      if (this.spawnClock <= 0) {
        this.spawnEnemy()
        const base = s.mode === 'endless' ? Math.max(1.25, 5.2 - s.wave * 0.32) : Math.max(2.5, 5.4 - s.chapterTime * 0.035)
        this.spawnClock = base * (0.75 + this.random() * 0.5)
      }
    }

    if (s.enemies.length === 0 && activeSeeds >= 4) s.warmth = Math.min(100, s.warmth + 0.5 * dt)

    for (const p of s.particles) {
      p.life -= dt
      p.velocity.y -= 0.65 * dt
      p.position.x += p.velocity.x * dt
      p.position.y += p.velocity.y * dt
      p.position.z += p.velocity.z * dt
    }
    s.particles = s.particles.filter(p => p.life > 0)

    if (s.phase === 'playing' && s.mode === 'story') {
      const livingNow = s.seeds.filter(seed => seed.alive).length
      if (s.chapter === 0 && livingNow >= 4) this.completeChapter()
      if (s.chapter === 1 && livingNow >= 8 && s.chapterKills >= 8) this.completeChapter()
    }
    if (s.warmth <= 0 && s.phase === 'playing') {
      s.phase = 'gameover'
      s.active = false
      if (s.mode === 'endless' && s.wonder > s.endlessBest) {
        s.endlessBest = Math.floor(s.wonder)
        try { localStorage.setItem('lightkeeper-endless-best', String(s.endlessBest)) } catch {}
      }
      this.sound('hurt')
      this.emit()
      return
    }
    this.emit(false)
  }

  get objective() {
    const s = this.snapshot
    if (s.mode === 'endless') return `Wave ${s.wave} · ${Math.floor(s.chapterTime / 60)}:${String(Math.floor(s.chapterTime % 60)).padStart(2, '0')} · keep the world alight`
    if (s.chapter === 0) return `Awaken the sleeping wonders · ${s.seeds.filter(seed => seed.alive).length}/4`
    if (s.chapter === 1) return `Keep 8 wonders alight (${s.seeds.filter(seed => seed.alive).length}/8) · Banish shadows (${s.chapterKills}/8)`
    if (s.boss) return s.boss.shield > 0 ? 'Break the eclipse shield · Focus or Aurora light' : `Expose the Collector’s heart · Phase ${s.boss.phase}/3`
    return 'Hold fast until dawn'
  }

  get chapterName() { return this.snapshot.mode === 'endless' ? 'Endless Night' : CHAPTER_NAMES[this.snapshot.chapter] }
}

export const engine = new LightkeeperEngine()
