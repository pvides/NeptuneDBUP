// ============================================================
// DBUP: Crashland on Neptune
// Donkys Beat Up People
// ============================================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.focus();

const W = canvas.width;
const H = canvas.height;

// ============================================================
// GAME STATE MACHINE
// ============================================================
const State = {
    TITLE: 'TITLE',
    SELECT: 'SELECT',
    LEVEL_INTRO: 'LEVEL_INTRO',
    FIGHT: 'FIGHT',
    LEVEL_CLEAR: 'LEVEL_CLEAR',
    SHOP: 'SHOP',
    BOSS_RETRY: 'BOSS_RETRY',
    GAME_OVER: 'GAME_OVER',
    CUTSCENE: 'CUTSCENE',
    VICTORY: 'VICTORY',
    POST_CREDITS: 'POST_CREDITS',
};
let gameState = State.TITLE;
let selectedDonkey = 0;
let currentLevel = 1;
const MAX_LEVEL = 75;
let winner = '';
let titleBlink = 0;
let introTimer = 0;
let clearTimer = 0;

// ============================================================
// INPUT
// ============================================================
const keys = {};
const keysJustPressed = {};

window.addEventListener('keydown', (e) => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','Enter','Escape'].includes(e.code)) {
        e.preventDefault();
    }
    if (!keys[e.code]) keysJustPressed[e.code] = true;
    keys[e.code] = true;
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function justPressed(code) { return !!keysJustPressed[code]; }
function clearJustPressed() { for (const k in keysJustPressed) delete keysJustPressed[k]; }

// ============================================================
// PLAYER DONKEY DEFINITIONS
// ============================================================
const DONKEYS = [
    {
        name: 'Stan Donkey', desc: 'Balanced fighter',
        color: '#4a90d9', earColor: '#3a70b0',
        hp: 100, speed: 280, damage: 12,
        specialName: 'Aggressive Kicking', specialType: 'aggro_kick',
        width: 50, height: 70, attackRange: 65, specialRange: 100,
        attackStartup: 0.08, attackActive: 0.12, attackRecovery: 0.2,
        specialStartup: 0.1, specialActive: 0.6, specialRecovery: 0.3,
        blockReduction: 0.7, isPlayerDonkey: true,
    },
    {
        name: 'Big Donkey', desc: 'Slow but powerful',
        color: '#8B4513', earColor: '#6B3410',
        hp: 110, speed: 180, damage: 18,
        specialName: 'Spit Tidal Wave', specialType: 'tidal_wave',
        width: 65, height: 85, attackRange: 75, specialRange: 500,
        attackStartup: 0.12, attackActive: 0.15, attackRecovery: 0.3,
        specialStartup: 0.3, specialActive: 0.8, specialRecovery: 0.4,
        blockReduction: 0.8, isPlayerDonkey: true,
    },
    {
        name: 'Nom Nom Donkey', desc: 'Kicks rocks at foes',
        color: '#2ecc71', earColor: '#1ea055',
        hp: 105, speed: 250, damage: 10,
        specialName: 'Kick Rock', specialType: 'kick_rock',
        width: 52, height: 72, attackRange: 60, specialRange: 400,
        attackStartup: 0.08, attackActive: 0.12, attackRecovery: 0.2,
        specialStartup: 0.15, specialActive: 0.5, specialRecovery: 0.3,
        blockReduction: 0.7, isPlayerDonkey: true,
    },
    {
        name: 'Tiny Donkey', desc: 'Fast and evasive',
        color: '#e74c3c', earColor: '#c0392b',
        hp: 150, speed: 400, damage: 9,
        specialName: 'Disturbing Knives', specialType: 'knives',
        width: 38, height: 52, attackRange: 55, specialRange: 350,
        attackStartup: 0.05, attackActive: 0.8, attackRecovery: 0.15,
        specialStartup: 0.05, specialActive: 0.7, specialRecovery: 0.2,
        blockReduction: 0.5, isPlayerDonkey: true,
    },
];

// Secret 5th donkey - unlocked via search bar cheat
const ELVEN_DONKY_DEF = {
    name: 'Elven Donky', desc: 'Secret ancient warrior',
    color: '#9b59b6', earColor: '#8e44ad',
    hp: 300, speed: 600, damage: 50,
    specialName: 'The Multispear', specialType: 'multispear',
    width: 45, height: 65, attackRange: 70, specialRange: 450,
    attackStartup: 0.04, attackActive: 0.1, attackRecovery: 0.12,
    specialStartup: 0.05, specialActive: 0.5, specialRecovery: 0.2,
    blockReduction: 0.6, isPlayerDonkey: true, isElven: true,
};
let elvenUnlocked = false;

// ============================================================
// BOSS DEFINITIONS (Levels 25, 50, 75)
// ============================================================
const BOSS_GOD_OSTRICH = {
    name: '🦃 God Ostrich',
    desc: 'BOSS - Divine Moon Tyrant',
    color: '#ffd700', earColor: '#f0f0f0',
    hp: 350, speed: 280, damage: 22, specialDamage: 50,
    specialName: 'Divine Stomp', specialCooldown: 1.2, specialType: 'divine_stomp',
    width: 110, height: 170, attackRange: 95, specialRange: 220,
    attackStartup: 0.08, attackActive: 0.14, attackRecovery: 0.22,
    specialStartup: 0.25, specialActive: 0.25, specialRecovery: 0.35,
    blockReduction: 0.8,
    isBoss: true, isMiniBoss: false, isGodOstrich: true, level: 25,
    stompOnly: true,
};

const BOSS_EVIL_DONKY = {
    name: '💀 Evil Donky',
    desc: 'BOSS - Returned from the void',
    color: '#111111', earColor: '#222222',
    hp: 450, speed: 320, damage: 28, specialDamage: 60,
    specialName: 'Dark Annihilation', specialCooldown: 2.5, specialType: 'dark',
    width: 80, height: 100, attackRange: 85, specialRange: 200,
    attackStartup: 0.06, attackActive: 0.15, attackRecovery: 0.2,
    specialStartup: 0.18, specialActive: 0.3, specialRecovery: 0.3,
    blockReduction: 0.85,
    isBoss: true, isMiniBoss: false, isEvil: true, level: 50,
};

const GOO_MINION_DEF = {
    name: 'Goo Minion',
    desc: 'Helper',
    color: '#0a0a0a', earColor: '#042b18',
    hp: 100, speed: 220, damage: 10, specialDamage: 20,
    specialName: 'Goo Spit', specialCooldown: 2.8, specialType: 'goo_spit',
    width: 35, height: 50, attackRange: 45, specialRange: 60,
    attackStartup: 0.08, attackActive: 0.12, attackRecovery: 0.2,
    specialStartup: 0.15, specialActive: 0.18, specialRecovery: 0.26,
    blockReduction: 0.55,
    isBoss: false, isMiniBoss: false, isGooMinion: true, level: 50,
};

const BOSS_GOO_DONKY = {
    name: '🟢 Goo Donky',
    desc: 'FINAL BOSS - Neptune\'s true nightmare',
    color: '#0a1a0a', earColor: '#00ff88',
    hp: 500, speed: 350, damage: 30, specialDamage: 65,
    specialName: 'Goo Tsunami', specialCooldown: 2.0, specialType: 'goo',
    width: 100, height: 120, attackRange: 90, specialRange: 250,
    attackStartup: 0.06, attackActive: 0.16, attackRecovery: 0.2,
    specialStartup: 0.16, specialActive: 0.35, specialRecovery: 0.28,
    blockReduction: 0.88,
    isBoss: true, isMiniBoss: false, isGooBoss: true, level: 75,
};

// Smaller goo donky spawned after Goo Donky splits
const GOO_SPLIT_DEF = {
    name: '🟢 Mini Goo',
    desc: 'Split fragment',
    color: '#0a1a0a', earColor: '#00ff88',
    hp: 150, speed: 380, damage: 18, specialDamage: 30,
    specialName: 'Goo Spit', specialCooldown: 2.5, specialType: 'goo_spit',
    width: 55, height: 65, attackRange: 55, specialRange: 80,
    attackStartup: 0.06, attackActive: 0.12, attackRecovery: 0.18,
    specialStartup: 0.12, specialActive: 0.18, specialRecovery: 0.22,
    blockReduction: 0.6,
    isBoss: false, isMiniBoss: false, isGooMinion: true, level: 75,
};
let gooSplitDone = false;

// ============================================================
// ENEMY DONKEY GENERATOR (regular levels)
// ============================================================
const ENEMY_FIRST_NAMES = [
    'Cosmic','Stellar','Nebula','Void','Astral','Solar','Lunar','Comet','Meteor','Plasma',
    'Gravity','Orbital','Quasar','Pulsar','Nova','Warp','Phase','Quantum','Dark','Neutron',
    'Photon','Galactic','Saturn','Jupiter','Mercury','Venus','Mars','Pluto','Eclipse','Zenith',
    'Nadir','Axis','Prism','Helix','Vortex','Flux','Ion','Neon','Xenon','Argon',
    'Helium','Hydrogen','Carbon','Titan','Europa','Triton','Callisto','Ganymede','Oberon','Miranda',
    'Charon','Ceres','Pallas','Juno','Vesta','Eros','Io','Rhea','Dione','Tethys',
    'Mimas','Iapetus','Hyperion','Ariel','Umbriel','Proteus','Nereid','Larissa','Galatea','Despina',
    'Thalassa','Naiad',
];

const ENEMY_COLORS = [
    '#1f4ed8','#312e81','#0f766e','#7c3aed','#2563eb',
    '#0891b2','#4338ca','#0ea5e9','#10b981','#9333ea',
    '#0f172a','#7f1d1d','#db2777','#14b8a6','#60a5fa',
    '#a855f7','#22d3ee','#2dd4bf','#4f46e5','#06b6d4',
];

const ENEMY_SPECIALS = [
    { name: 'Meteor Strike', type: 'attack', dmgMult: 1.8, rangeMult: 1.0 },
    { name: 'Gravity Slam', type: 'attack', dmgMult: 1.7, rangeMult: 1.2 },
    { name: 'Solar Flare', type: 'attack', dmgMult: 1.6, rangeMult: 1.35 },
    { name: 'Void Blast', type: 'attack', dmgMult: 2.0, rangeMult: 1.1 },
    { name: 'Cosmic Charge', type: 'dash', dmgMult: 1.8, rangeMult: 1.9 },
    { name: 'Plasma Bolt', type: 'attack', dmgMult: 1.5, rangeMult: 1.45 },
    { name: 'Neutron Slam', type: 'attack', dmgMult: 2.15, rangeMult: 0.9 },
    { name: 'Dark Matter', type: 'attack', dmgMult: 2.2, rangeMult: 1.0 },
    { name: 'Warp Strike', type: 'dash', dmgMult: 1.7, rangeMult: 1.8 },
    { name: 'Ion Beam', type: 'attack', dmgMult: 2.3, rangeMult: 1.2 },
];

function seededRandom(seed) {
    let s = seed;
    return function() {
        s = (s * 16807 + 0) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

function generateEnemyDonkey(level) {
    if (level === 25) return BOSS_GOD_OSTRICH;
    if (level === 50) return BOSS_EVIL_DONKY;
    if (level === 75) return BOSS_GOO_DONKY;

    const rng = seededRandom(level * 7919 + 31);
    const isMiniBoss = level % 10 === 0;
    const t = (level - 1) / (MAX_LEVEL - 1);
    const difficultyMult = 1 + t * 2.5;

    const colorIdx = Math.floor(rng() * ENEMY_COLORS.length);
    const specialIdx = Math.floor(rng() * ENEMY_SPECIALS.length);
    const special = ENEMY_SPECIALS[specialIdx];

    let widthBase = 42 + rng() * 25;
    let heightBase = 55 + rng() * 35;
    if (isMiniBoss) { widthBase *= 1.2; heightBase *= 1.15; }

    const baseHp = 50 + rng() * 30;
    const baseSpeed = 160 + rng() * 150;
    const baseDmg = 6 + rng() * 6;

    const nameSeed = (level - 1) % ENEMY_FIRST_NAMES.length;
    const prefix = isMiniBoss ? '✦ ' : '';
    const name = prefix + ENEMY_FIRST_NAMES[nameSeed] + ' Donkey';
    const color = ENEMY_COLORS[(colorIdx + level) % ENEMY_COLORS.length];
    const earColor = darkenColor(color, 0.32);
    const mbMult = isMiniBoss ? 1.5 : 1.0;

    return {
        name, desc: isMiniBoss ? 'Cosmic Mini-Boss' : `Sector ${level}`,
        color, earColor,
        hp: Math.round(baseHp * difficultyMult * mbMult),
        speed: Math.round(Math.min(baseSpeed * (1 + t * 0.8), 450)),
        damage: Math.round(baseDmg * difficultyMult * (isMiniBoss ? 1.3 : 1)),
        specialDamage: Math.round(baseDmg * special.dmgMult * difficultyMult * (isMiniBoss ? 1.3 : 1)),
        specialName: special.name, specialType: special.type,
        specialCooldown: Math.max(1.0, 2.6 - t * 1.1),
        width: Math.round(widthBase), height: Math.round(heightBase),
        attackRange: Math.round(55 + rng() * 20 + (isMiniBoss ? 12 : 0)),
        specialRange: Math.round(65 * special.rangeMult + (isMiniBoss ? 10 : 0)),
        attackStartup: Math.max(0.05, 0.12 - t * 0.04),
        attackActive: 0.12 + rng() * 0.05,
        attackRecovery: Math.max(0.15, 0.3 - t * 0.1),
        specialStartup: Math.max(0.08, 0.25 - t * 0.1),
        specialActive: 0.15 + rng() * 0.1,
        specialRecovery: Math.max(0.15, 0.4 - t * 0.15),
        blockReduction: 0.5 + rng() * 0.3,
        isBoss: false, isMiniBoss, level,
    };
}

function darkenColor(hex, amount) {
    const r = Math.max(0, Math.round(parseInt(hex.slice(1,3), 16) * (1 - amount)));
    const g = Math.max(0, Math.round(parseInt(hex.slice(3,5), 16) * (1 - amount)));
    const b = Math.max(0, Math.round(parseInt(hex.slice(5,7), 16) * (1 - amount)));
    return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
}

const ENEMIES = [];
for (let i = 1; i <= MAX_LEVEL; i++) {
    ENEMIES.push(generateEnemyDonkey(i));
}

const STAR_FIELD = Array.from({ length: 120 }, (_, i) => {
    const rng = seededRandom(4000 + i * 97);
    const colors = ['#ffffff', '#99ddff', '#bb99ff', '#88ffee'];
    return {
        x: rng() * W,
        y: rng() * (H - 90),
        size: 1 + rng() * 2.5,
        phase: rng() * Math.PI * 2,
        color: colors[Math.floor(rng() * colors.length)],
    };
});

const COSMIC_DUST = Array.from({ length: 30 }, (_, i) => {
    const rng = seededRandom(8000 + i * 131);
    return {
        x: rng() * W,
        y: rng() * (H - 120),
        w: 60 + rng() * 160,
        h: 15 + rng() * 50,
        drift: 0.2 + rng() * 0.8,
    };
});

function drawStarField(time, brightness = 1) {
    for (const star of STAR_FIELD) {
        const alpha = (0.35 + 0.65 * (0.5 + Math.sin(time * 1.4 + star.phase) * 0.5)) * brightness;
        ctx.fillStyle = star.color + Math.floor(Math.max(0, Math.min(255, alpha * 255))).toString(16).padStart(2, '0');
        ctx.fillRect(star.x, star.y, star.size, star.size);
    }
}

function drawNebulaBands(time, palette) {
    for (let i = 0; i < COSMIC_DUST.length; i++) {
        const dust = COSMIC_DUST[i];
        const color = palette[i % palette.length];
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(dust.x + Math.sin(time * dust.drift + i) * 18, dust.y, dust.w, dust.h, Math.sin(i) * 0.3, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawAurora(alpha, time) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 4; i++) {
        const y = 90 + i * 35;
        const grad = ctx.createLinearGradient(0, y, W, y + 60);
        grad.addColorStop(0, 'rgba(0, 255, 180, 0)');
        grad.addColorStop(0.3, 'rgba(0, 255, 180, 0.22)');
        grad.addColorStop(0.65, 'rgba(140, 90, 255, 0.24)');
        grad.addColorStop(1, 'rgba(0, 255, 180, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, y + Math.sin(time * 1.5 + i) * 12);
        for (let x = 0; x <= W; x += 40) {
            ctx.lineTo(x, y + Math.sin(time * 1.7 + i + x * 0.01) * 16 + Math.cos(time + x * 0.015) * 8);
        }
        ctx.lineTo(W, y + 80);
        ctx.lineTo(0, y + 80);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
}

function drawNeptuneGround(theme, time = 0) {
    let base = '#145f73';
    let line = '#0b9eb1';
    let ridge = '#7be9ff';
    if (theme === 'ostrich') {
        base = '#74652c';
        line = '#ffdf88';
        ridge = '#fff1bd';
    } else if (theme === 'evil') {
        base = '#1c1230';
        line = '#7d36ff';
        ridge = '#40245f';
    } else if (theme === 'goo') {
        base = '#0a1d0f';
        line = '#00ff88';
        ridge = '#11361a';
    }

    ctx.fillStyle = base;
    ctx.fillRect(0, H - 80, W, 80);
    ctx.fillStyle = line;
    ctx.fillRect(0, H - 80, W, 4);

    ctx.fillStyle = ridge;
    for (let i = 0; i < 9; i++) {
        const x = i * 120 + Math.sin(time + i) * 10;
        ctx.beginPath();
        ctx.moveTo(x, H - 80);
        ctx.lineTo(x + 40, H - 95 - (i % 2) * 10);
        ctx.lineTo(x + 85, H - 80);
        ctx.closePath();
        ctx.globalAlpha = theme === 'goo' ? 0.18 : 0.28;
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = theme === 'goo' ? 'rgba(0,255,136,0.22)' : 'rgba(220,255,255,0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 130 + 20, H - 35);
        ctx.lineTo(i * 130 + 40, H - 48);
        ctx.lineTo(i * 130 + 68, H - 38);
        ctx.stroke();
    }
}

function drawSpaceBackdrop(theme, time = 0) {
    const gradients = {
        regular: ['#030816', '#0b1f4d', '#241049'],
        title: ['#020712', '#10214a', '#27114e'],
        select: ['#020712', '#10214a', '#1d275b'],
        ostrich: ['#190d21', '#5c2f72', '#aa8b2b'],
        evil: ['#02010a', '#160026', '#2c0d4f'],
        goo: ['#020704', '#07170d', '#13331b'],
        clear: ['#06142b', '#0e3f73', '#40357c'],
    };
    const nebula = {
        regular: ['rgba(0, 180, 255, 0.08)', 'rgba(120, 80, 255, 0.08)', 'rgba(0, 255, 180, 0.05)'],
        title: ['rgba(0, 220, 255, 0.09)', 'rgba(120, 80, 255, 0.10)', 'rgba(255, 255, 255, 0.04)'],
        select: ['rgba(0, 220, 255, 0.08)', 'rgba(140, 80, 255, 0.09)', 'rgba(40, 120, 255, 0.05)'],
        ostrich: ['rgba(255, 215, 0, 0.13)', 'rgba(255, 255, 255, 0.08)', 'rgba(255, 160, 0, 0.05)'],
        evil: ['rgba(128, 0, 255, 0.14)', 'rgba(210, 0, 255, 0.06)', 'rgba(0, 0, 0, 0.08)'],
        goo: ['rgba(0, 255, 136, 0.08)', 'rgba(20, 80, 30, 0.12)', 'rgba(0, 0, 0, 0.12)'],
        clear: ['rgba(0, 255, 180, 0.05)', 'rgba(140, 90, 255, 0.08)', 'rgba(255, 255, 255, 0.04)'],
    };
    const stops = gradients[theme] || gradients.regular;
    const grad = ctx.createLinearGradient(0, 0, 0, H - 80);
    grad.addColorStop(0, stops[0]);
    grad.addColorStop(0.6, stops[1]);
    grad.addColorStop(1, stops[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H - 80);

    drawNebulaBands(time, nebula[theme] || nebula.regular);
    drawStarField(time, theme === 'ostrich' ? 1.3 : theme === 'goo' ? 0.8 : 1.0);

    ctx.fillStyle = theme === 'goo' ? 'rgba(0,0,0,0.18)' : 'rgba(120,180,255,0.08)';
    ctx.beginPath();
    ctx.arc(W - 140, 110, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme === 'goo' ? 'rgba(0,255,136,0.08)' : 'rgba(90, 170, 255, 0.14)';
    ctx.beginPath();
    ctx.arc(W - 140, 110, 62, 0, Math.PI * 2);
    ctx.fill();

    if (theme === 'ostrich') {
        for (let i = 0; i < 5; i++) {
            ctx.fillStyle = `rgba(255, 215, 0, ${0.05 + i * 0.02})`;
            ctx.beginPath();
            ctx.moveTo(W * 0.5, H - 82);
            ctx.lineTo(W * 0.15 + i * 90, 20);
            ctx.lineTo(W * 0.22 + i * 90, 20);
            ctx.closePath();
            ctx.fill();
        }
    }

    if (theme === 'evil') {
        for (let i = 0; i < 7; i++) {
            const x = 90 + i * 120;
            const y = 80 + (i % 2) * 55;
            ctx.strokeStyle = 'rgba(128, 0, 255, 0.22)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, 12, 24);
            ctx.beginPath();
            ctx.moveTo(x + 6, y - 8);
            ctx.lineTo(x + 12, y + 4);
            ctx.lineTo(x + 6, y + 12);
            ctx.stroke();
        }
    }

    if (theme === 'goo') {
        for (let i = 0; i < 12; i++) {
            const x = i * 86 + 20;
            const drip = 10 + Math.sin(time * 2 + i) * 14;
            ctx.fillStyle = 'rgba(0, 255, 136, 0.18)';
            ctx.fillRect(x, 0, 10, 18 + drip);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath();
            ctx.arc(x + 5, 18 + drip, 8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = 'rgba(0, 255, 136, 0.08)';
        ctx.fillRect(0, H - 120, W, 40);
    }

    drawNeptuneGround(theme, time);
}

// ============================================================
// FIGHTER CLASS
// ============================================================
class Fighter {
    constructor(def, x, facing, isCPU) {
        this.def = def;
        this.x = x;
        this.y = 0;
        this.facing = facing;
        this.isCPU = isCPU;
        this.hp = def.hp;
        this.maxHp = def.hp;
        this.vy = 0;
        this.grounded = true;

        this.action = 'idle';
        this.actionTimer = 0;
        this.actionPhase = '';

        this.specialCooldownTimer = 0;
        this.specialUsed = false; // Once-per-level for player donkeys
        this.hitStun = 0;
        this.invincible = 0;

        this.flashTimer = 0;
        this.shakeX = 0;
        this.shakeY = 0;
        this.dashVx = 0;

        // For multi-hit specials (aggressive kicking, knives)
        this.specialHitTimer = 0;
    }

    get groundY() { return H - 80 - this.def.height; }
    get centerX() { return this.x + this.def.width / 2; }

    canAct() {
        return (this.action === 'idle' || this.action === 'walk' || this.action === 'block') && this.hitStun <= 0;
    }

    startAttack() {
        if (!this.canAct()) return;
        // God Ostrich only stomps
        if (this.def.stompOnly) { this.startSpecial(); return; }
        this.action = 'attack';
        this.actionPhase = 'startup';
        this.actionTimer = this.def.attackStartup;
    }

    startSpecial() {
        if (!this.canAct()) return;
        // Player donkeys: once per level, no cooldown
        if (this.def.isPlayerDonkey) {
            if (this.specialUsed) return;
            this.specialUsed = true;
        } else {
            // CPU enemies still use cooldown
            if (this.specialCooldownTimer > 0) return;
            this.specialCooldownTimer = this.def.specialCooldown;
        }
        this.action = 'special';
        this.actionPhase = 'startup';
        this.actionTimer = this.def.specialStartup;
        this.specialHitTimer = 0;
        if (this.def.specialType === 'dash' || this.def.name === 'Tiny Donkey') {
            this.dashVx = this.facing * 600;
        }
    }

    takeHit(damage, knockback) {
        if (this.invincible > 0) return;

        // God Ostrich height-based damage: hits at Big Donkey standing level or lower
        // deal 0.75x damage; hits above that (jumping attacks) deal 1.25x damage
        if (this.def.isGodOstrich) {
            const bigDonkeyStandY = H - 80 - 85; // Big Donkey's standing head position
            // Find attacker Y from player position
            const attackerY = player ? player.y : bigDonkeyStandY;
            if (attackerY >= bigDonkeyStandY) {
                damage = Math.round(damage * 0.75);
            } else {
                damage = Math.round(damage * 1.25);
            }
        }

        // Speed-based dodge: faster = higher chance to avoid damage entirely
        // Speed 400 = ~40% dodge, Speed 280 = ~20%, Speed 180 = ~5%
        if (!this.isCPU) {
            const dodgeChance = Math.min(0.5, (this.def.speed - 100) / 750);
            if (Math.random() < dodgeChance) {
                // Dodged! Quick flash but no damage
                this.flashTimer = 0.05;
                this.invincible = 0.1;
                return;
            }
        }

        let actualDamage = damage + Math.floor(Math.random() * 31) - 15; // ±15 variance
        actualDamage = Math.max(1, actualDamage); // minimum 1 damage
        if (this.action === 'block') {
            actualDamage = Math.round(damage * (1 - this.def.blockReduction));
            knockback *= 0.3;
        }
        this.hp = Math.max(0, this.hp - actualDamage);
        this.flashTimer = 0.15;
        if (this.action !== 'block') {
            this.action = 'hit';
            this.actionTimer = 0.25;
            this.hitStun = 0.25;
        }
        this.x += knockback;
        this.invincible = 0.15;
        if (this.hp <= 0) this.action = 'ko';
    }

    update(dt, opponent) {
        if (this.specialCooldownTimer > 0) this.specialCooldownTimer -= dt;
        if (this.hitStun > 0) this.hitStun -= dt;
        if (this.invincible > 0) this.invincible -= dt;
        if (this.flashTimer > 0) this.flashTimer -= dt;
        this.shakeX *= 0.9;
        this.shakeY *= 0.9;

        if (this.action === 'ko') return;

        if (this.canAct() && opponent) {
            this.facing = opponent.centerX > this.centerX ? 1 : -1;
        }

        if (this.action === 'attack' || this.action === 'special' || this.action === 'hit') {
            this.actionTimer -= dt;
            if (this.actionTimer <= 0) {
                if (this.actionPhase === 'startup') {
                    this.actionPhase = 'active';
                    if (this.action === 'attack') {
                        this.actionTimer = this.def.attackActive;
                        this.tryHit(opponent, this.def.damage, this.def.attackRange, 15 * this.facing);
                    } else if (this.action === 'special') {
                        this.actionTimer = this.def.specialActive;
                        if (this.def.isPlayerDonkey) {
                            // Player specials: 3x damage, launch projectiles
                            spawnPlayerSpecial(this);
                        } else if (this.def.specialHeal) {
                            this.hp = Math.min(this.maxHp, this.hp + this.def.specialHeal);
                            this.flashTimer = 0.3;
                        } else {
                            this.tryHit(opponent, this.def.specialDamage, this.def.specialRange, 25 * this.facing);
                        }
                    }
                } else if (this.actionPhase === 'active') {
                    this.actionPhase = 'recovery';
                    this.actionTimer = this.action === 'attack' ? this.def.attackRecovery : this.def.specialRecovery;
                } else {
                    this.action = 'idle';
                    this.dashVx = 0;
                }
            }
        }

        if (this.action === 'hit' && this.actionTimer <= 0) {
            this.action = 'idle';
        }

        if (this.dashVx !== 0 && this.action === 'special') {
            this.x += this.dashVx * dt;
        }

        if (!this.grounded) {
            this.vy += 1200 * dt;
            this.y += this.vy * dt;
            if (this.y >= this.groundY) {
                this.y = this.groundY;
                this.vy = 0;
                this.grounded = true;
            }
        } else {
            this.y = this.groundY;
        }

        this.x = Math.max(10, Math.min(W - this.def.width - 10, this.x));
    }

    tryHit(opponent, damage, range, knockback) {
        if (!opponent || opponent.action === 'ko') return;
        // Distance from attacker center to nearest edge of opponent
        const oppLeft = opponent.x;
        const oppRight = opponent.x + opponent.def.width;
        const dist = (this.centerX < oppLeft) ? oppLeft - this.centerX :
                     (this.centerX > oppRight) ? this.centerX - oppRight : 0;
        const inFront = (this.facing === 1 && opponent.centerX >= this.centerX) ||
                        (this.facing === -1 && opponent.centerX <= this.centerX);
        if (dist < range && inFront) {
            opponent.takeHit(damage, knockback);
            screenShake(4, 0.1);
            hitPause(0.05);
        }
    }

    // Hits all opponents in range (for player hitting multiple enemies)
    tryHitAll(opponents, damage, range, knockback) {
        for (const opp of opponents) {
            this.tryHit(opp, damage, range, knockback);
        }
    }

    draw() {
        if (this.action === 'ko') { this.drawKO(); return; }

        // Custom draw for Neptune bosses
        if (this.def.isGodOstrich) { this.drawGodOstrich(); return; }
        if (this.def.isGooMinion) { this.drawGooMinion(); return; }
        if (this.def.isEvil) { this.drawEvil(); return; }
        if (this.def.isGooBoss) { this.drawGooDonky(); return; }

        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;

        const flash = this.flashTimer > 0;
        const baseColor = flash ? '#ffffff' : this.def.color;
        const earColor = flash ? '#dddddd' : this.def.earColor;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;

        ctx.save();

        // Body
        ctx.fillStyle = baseColor;
        ctx.fillRect(x, y + h * 0.3, w, h * 0.7);

        // Head
        const headW = w * 0.7;
        const headH = h * 0.35;
        const headX = this.facing === 1 ? x + w * 0.2 : x + w * 0.1;
        const headY = y;
        ctx.fillRect(headX, headY, headW, headH);

        // Snout
        ctx.fillStyle = earColor;
        const snoutW = w * 0.35;
        const snoutX = this.facing === 1 ? headX + headW - snoutW * 0.3 : headX - snoutW * 0.7;
        ctx.fillRect(snoutX, headY + headH * 0.5, snoutW, h * 0.15);

        // Ears
        const earW = w * 0.12;
        const earH = h * 0.22;
        ctx.fillStyle = earColor;
        ctx.fillRect(headX + headW * 0.2, headY - earH + 2, earW, earH);
        ctx.fillRect(headX + headW * 0.6, headY - earH + 2, earW, earH);

        // Evil Donky horns
        if (this.def.isEvil) {
            ctx.fillStyle = flash ? '#ffffff' : '#cc0000';
            const hornW = w * 0.08;
            const hornH = h * 0.18;
            ctx.fillRect(headX + headW * 0.15, headY - earH - hornH + 2, hornW, hornH);
            ctx.fillRect(headX + headW * 0.65, headY - earH - hornH + 2, hornW, hornH);
        }

        // Elven Donky pointy ears
        if (this.def.isElven) {
            ctx.fillStyle = flash ? '#ffffff' : '#8e44ad';
            ctx.beginPath();
            ctx.moveTo(headX + headW * 0.15, headY - earH + 5);
            ctx.lineTo(headX - w * 0.1, headY - earH - h * 0.2);
            ctx.lineTo(headX + headW * 0.25, headY - earH + 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(headX + headW * 0.65, headY - earH + 5);
            ctx.lineTo(headX + headW + w * 0.1, headY - earH - h * 0.2);
            ctx.lineTo(headX + headW * 0.72, headY - earH + 2);
            ctx.fill();
        }

        // Eye
        ctx.fillStyle = '#fff';
        const eyeX = this.facing === 1 ? headX + headW * 0.55 : headX + headW * 0.25;
        ctx.fillRect(eyeX, headY + headH * 0.3, 6, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(eyeX + (this.facing === 1 ? 3 : -1), headY + headH * 0.3 + 2, 3, 3);

        // Mini-boss star
        if (this.def.isMiniBoss) {
            ctx.fillStyle = '#e67e22';
            const starX = headX + headW * 0.3;
            const starY = headY - earH - 6;
            ctx.fillRect(starX, starY, headW * 0.4, 5);
            ctx.fillRect(starX + headW * 0.15, starY - 4, headW * 0.1, 4);
        }

        // Legs
        ctx.fillStyle = baseColor;
        const legW = w * 0.18;
        const legH = h * 0.2;
        ctx.fillRect(x + w * 0.1, y + h, legW, legH);
        ctx.fillRect(x + w * 0.65, y + h, legW, legH);

        // Tail
        ctx.fillStyle = earColor;
        ctx.fillRect(this.facing === 1 ? x - 4 : x + w, y + h * 0.35, 5, h * 0.15);

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    drawAttackEffects(x, y, w, h) {
        if (this.action === 'attack' && this.actionPhase === 'active') {
            ctx.fillStyle = 'rgba(255, 255, 100, 0.7)';
            const atkX = this.facing === 1 ? x + w : x - 25;
            ctx.fillRect(atkX, y + h * 0.3, 25, 15);
        }
        if (this.action === 'special' && (this.actionPhase === 'active' || this.actionPhase === 'startup')) {
            if (this.def.specialType === 'tidal_wave') {
                ctx.fillStyle = 'rgba(30, 100, 200, 0.6)';
                const mx = this.facing === 1 ? x + w * 0.7 : x;
                ctx.fillRect(mx, y + h * 0.15, w * 0.3, h * 0.15);
            } else if (this.def.specialType === 'kick_rock') {
                ctx.fillStyle = 'rgba(46, 204, 113, 0.6)';
                const lx = this.facing === 1 ? x + w * 0.6 : x;
                ctx.fillRect(lx, y + h * 0.8, w * 0.4, h * 0.3);
            } else if (this.def.specialType === 'knives') {
                ctx.fillStyle = 'rgba(231, 76, 60, 0.3)';
                ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
            } else if (this.def.specialType === 'aggro_kick') {
                ctx.fillStyle = 'rgba(74, 144, 217, 0.5)';
                const kickX = this.facing === 1 ? x + w : x - 30;
                for (let i = 0; i < 3; i++) ctx.fillRect(kickX, y + h * 0.4 + i * 12, 25, 8);
            } else if (this.def.specialType === 'multispear') {
                ctx.fillStyle = 'rgba(155, 89, 182, 0.4)';
                ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
                ctx.fillStyle = 'rgba(155, 89, 182, 0.7)';
                const armX = this.facing === 1 ? x + w * 0.7 : x;
                ctx.fillRect(armX, y + h * 0.3, w * 0.3, h * 0.15);
            } else if (this.def.specialType === 'dark') {
                const dkX = this.facing === 1 ? x + w : x - 120;
                for (let i = 0; i < 12; i++) {
                    const dx2 = dkX + Math.random() * 120;
                    const dy2 = y - 20 + Math.random() * (h + 40);
                    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(80,0,160,0.7)' : 'rgba(200,0,255,0.45)';
                    ctx.fillRect(dx2, dy2, 6 + Math.random() * 8, 3 + Math.random() * 6);
                }
            } else if (this.def.specialType === 'divine_stomp') {
                // Stomp visual is handled in drawGodOstrich
                // Show ground impact warning zone
                const stompX = this.facing === 1 ? x + w * 0.3 : x - w * 0.5;
                ctx.fillStyle = 'rgba(255, 215, 0, 0.15)';
                ctx.fillRect(stompX, y + h * 0.8, w * 1.2, H - (y + h * 0.8));
                // Impact lines from above
                ctx.strokeStyle = 'rgba(255, 200, 50, 0.4)';
                ctx.lineWidth = 2;
                for (let i = 0; i < 4; i++) {
                    const lx = stompX + 10 + i * w * 0.3;
                    ctx.beginPath();
                    ctx.moveTo(lx, y);
                    ctx.lineTo(lx + 3, y + h * 0.6);
                    ctx.stroke();
                }
            } else if (this.def.specialType === 'goo_spit') {
                for (let i = 0; i < 5; i++) {
                    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,255,136,0.7)' : 'rgba(0,0,0,0.8)';
                    const px = this.facing === 1 ? x + w + i * 10 : x - i * 10;
                    ctx.beginPath();
                    ctx.arc(px, y + h * 0.35 + Math.sin(i + performance.now() * 0.01) * 4, 4 + i * 0.8, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else if (this.def.specialType === 'goo') {
                ctx.fillStyle = 'rgba(0,255,136,0.12)';
                ctx.fillRect(x - 30, y - 10, w + 60, h + 30);
                const waveX = this.facing === 1 ? x + w : x - 130;
                ctx.fillStyle = 'rgba(0,0,0,0.8)';
                ctx.fillRect(waveX, y + h * 0.3, 130, h * 0.55);
                ctx.fillStyle = 'rgba(0,255,136,0.35)';
                ctx.fillRect(waveX + (this.facing === 1 ? 100 : 0), y + h * 0.25, 30, h * 0.5);
            } else if (this.def.specialType === 'dash') {
                ctx.fillStyle = `${this.def.color}66`;
                const trailX = this.facing === 1 ? x - 40 : x + w;
                ctx.fillRect(trailX, y + 5, 40, h - 10);
            } else {
                ctx.fillStyle = 'rgba(255, 200, 100, 0.7)';
                const atkX = this.facing === 1 ? x + w : x - 35;
                ctx.fillRect(atkX, y + h * 0.35, 35, 20);
            }
        }
        if (this.action === 'block') {
            ctx.strokeStyle = 'rgba(100, 255, 255, 0.8)';
            ctx.lineWidth = 3;
            ctx.strokeRect(x - 3, y - 3, w + 6, h * 1.2 + 6);
        }
    }

    drawGodOstrich() {
        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;
        const flash = this.flashTimer > 0;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;
        const isStomp = this.action === 'special' && this.actionPhase === 'active';

        ctx.save();

        // Divine golden aura
        ctx.fillStyle = 'rgba(255, 215, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.85, h * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        // Outer halo ring
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.9, h * 0.7, 0, 0, Math.PI * 2);
        ctx.stroke();

        // === LARGE BODY (oval, feathered) ===
        // Main body - large egg shape
        ctx.fillStyle = flash ? '#fff' : '#c2a24d';
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, y + h * 0.65, w * 0.38, h * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();
        // Feathered body overlay (darker brown-gold plumage)
        ctx.fillStyle = flash ? '#f8f8f0' : '#8a6e2f';
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, y + h * 0.63, w * 0.35, h * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        // Feather texture lines on body
        ctx.strokeStyle = flash ? '#eee' : '#6b5520';
        ctx.lineWidth = 1;
        for (let i = 0; i < 6; i++) {
            const fy = y + h * 0.52 + i * h * 0.04;
            ctx.beginPath();
            ctx.moveTo(x + w * 0.22, fy);
            ctx.quadraticCurveTo(x + w * 0.5, fy + 3 + (i % 2) * 2, x + w * 0.78, fy);
            ctx.stroke();
        }

        // === WING (folded on side, fluffy white/cream feathers) ===
        const wingDir = this.facing;
        const wingX = wingDir === 1 ? x + w * 0.15 : x + w * 0.45;
        ctx.fillStyle = flash ? '#fff' : '#f5eed6';
        ctx.beginPath();
        ctx.ellipse(wingX + w * 0.2, y + h * 0.6, w * 0.22, h * 0.18, wingDir * 0.2, 0, Math.PI * 2);
        ctx.fill();
        // Wing feather tips (white plumes)
        ctx.fillStyle = flash ? '#fff' : '#ffffff';
        for (let i = 0; i < 4; i++) {
            const tipX = wingX + w * 0.05 + i * w * 0.1;
            ctx.beginPath();
            ctx.ellipse(tipX, y + h * 0.72, w * 0.04, h * 0.06, 0.15 * (i - 1.5), 0, Math.PI * 2);
            ctx.fill();
        }

        // === TAIL FEATHERS (fluffy plume at rear) ===
        const tailX = wingDir === 1 ? x - w * 0.05 : x + w * 0.85;
        ctx.fillStyle = flash ? '#fff' : '#f0ead0';
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.ellipse(tailX + (wingDir === 1 ? -i * 4 : i * 4), y + h * 0.5 - i * 5, w * 0.06, h * 0.08, -wingDir * 0.3 * i, 0, Math.PI * 2);
            ctx.fill();
        }
        // Pure white tail tips
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.ellipse(tailX + (wingDir === 1 ? -12 - i * 4 : 12 + i * 4), y + h * 0.42 - i * 6, w * 0.035, h * 0.05, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // === LONG NECK (realistic curved) ===
        const neckBaseX = x + w * 0.5;
        const neckBaseY = y + h * 0.43;
        const headY = y + h * 0.02;
        const neckTopX = neckBaseX + wingDir * w * 0.08;
        // Neck - thick, pinkish-tan, curved
        ctx.fillStyle = flash ? '#fff' : '#d4a87a';
        ctx.beginPath();
        ctx.moveTo(neckBaseX - w * 0.05, neckBaseY);
        ctx.quadraticCurveTo(neckTopX - w * 0.07, y + h * 0.22, neckTopX - w * 0.04, headY + h * 0.12);
        ctx.lineTo(neckTopX + w * 0.04, headY + h * 0.12);
        ctx.quadraticCurveTo(neckTopX + w * 0.07, y + h * 0.22, neckBaseX + w * 0.05, neckBaseY);
        ctx.closePath();
        ctx.fill();
        // Neck feather transition (fluffy at base)
        ctx.fillStyle = flash ? '#f8f8f0' : '#b08050';
        ctx.beginPath();
        ctx.ellipse(neckBaseX, neckBaseY - h * 0.02, w * 0.08, h * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();

        // === HEAD (small relative to body, realistic) ===
        const headX = neckTopX;
        const headW = w * 0.18;
        const headH = h * 0.1;
        // Head shape (slightly flat on top)
        ctx.fillStyle = flash ? '#fff' : '#d4a87a';
        ctx.beginPath();
        ctx.ellipse(headX, headY + headH * 0.5, headW * 0.55, headH * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Large dark eye with white ring (ostriches have huge eyes)
        const eyeX = headX + wingDir * headW * 0.15;
        const eyeY = headY + headH * 0.3;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(eyeX - 1, eyeY - 1, 1, 0, Math.PI * 2);
        ctx.fill();
        // Eyelashes (top)
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.moveTo(eyeX + i * 2, eyeY - 4);
            ctx.lineTo(eyeX + i * 3, eyeY - 7);
            ctx.stroke();
        }

        // Flat wide beak
        const beakX = headX + wingDir * headW * 0.4;
        ctx.fillStyle = flash ? '#ffe0a0' : '#e8a030';
        ctx.beginPath();
        if (wingDir === 1) {
            ctx.moveTo(beakX, headY + headH * 0.2);
            ctx.lineTo(beakX + w * 0.12, headY + headH * 0.45);
            ctx.lineTo(beakX, headY + headH * 0.7);
        } else {
            ctx.moveTo(beakX, headY + headH * 0.2);
            ctx.lineTo(beakX - w * 0.12, headY + headH * 0.45);
            ctx.lineTo(beakX, headY + headH * 0.7);
        }
        ctx.closePath();
        ctx.fill();
        // Beak line (nostril area)
        ctx.strokeStyle = '#b07818';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(beakX, headY + headH * 0.45);
        ctx.lineTo(beakX + wingDir * w * 0.08, headY + headH * 0.45);
        ctx.stroke();

        // === GOLDEN CROWN (divine boss) ===
        ctx.fillStyle = flash ? '#fff' : '#ffd700';
        const crownX = headX - headW * 0.4;
        const crownY = headY - h * 0.06;
        const crownW = headW * 0.8;
        const crownH = h * 0.05;
        ctx.fillRect(crownX, crownY + crownH * 0.4, crownW, crownH * 0.6);
        // Crown points
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            const px = crownX + (crownW / 5) * (i + 0.5);
            ctx.moveTo(px - 3, crownY + crownH * 0.4);
            ctx.lineTo(px, crownY - crownH * 0.3 - (i === 2 ? 4 : 0));
            ctx.lineTo(px + 3, crownY + crownH * 0.4);
            ctx.fill();
        }
        // Crown gems
        ctx.fillStyle = '#ff3333';
        ctx.beginPath();
        ctx.arc(crownX + crownW * 0.5, crownY + crownH * 0.6, 2, 0, Math.PI * 2);
        ctx.fill();

        // === LEGS (long, thick, powerful - built for stomping) ===
        const legW = w * 0.06;
        const legH = h * 0.3;
        const legY = y + h * 0.82;
        const lLegX = x + w * 0.32;
        const rLegX = x + w * 0.58;

        // Stomp animation: one leg raised high
        let lLegOffsetY = 0;
        let rLegOffsetY = 0;
        if (isStomp) {
            // Front leg (facing dir) raises high then slams down
            const stompProgress = 1 - (this.actionTimer / this.def.specialActive);
            if (wingDir === 1) {
                rLegOffsetY = stompProgress < 0.5 ? -h * 0.25 * (stompProgress * 2) : -h * 0.25 * (1 - (stompProgress - 0.5) * 2);
            } else {
                lLegOffsetY = stompProgress < 0.5 ? -h * 0.25 * (stompProgress * 2) : -h * 0.25 * (1 - (stompProgress - 0.5) * 2);
            }
        }

        // Left leg
        ctx.fillStyle = flash ? '#fff' : '#b8956a';
        ctx.fillRect(lLegX, legY + lLegOffsetY, legW, legH - lLegOffsetY);
        // Left knee joint
        ctx.fillStyle = flash ? '#eee' : '#9a7a55';
        ctx.beginPath();
        ctx.arc(lLegX + legW / 2, legY + legH * 0.45 + lLegOffsetY * 0.3, legW * 0.6, 0, Math.PI * 2);
        ctx.fill();
        // Left lower leg (thinner)
        ctx.fillStyle = flash ? '#fff' : '#b8956a';
        ctx.fillRect(lLegX + legW * 0.15, legY + legH * 0.5 + lLegOffsetY * 0.3, legW * 0.7, legH * 0.5);
        // Left foot (big, 3-toed, for stomping)
        const lFootY = legY + legH + lLegOffsetY;
        ctx.fillStyle = flash ? '#eee' : '#8a7050';
        ctx.fillRect(lLegX - w * 0.04, lFootY, w * 0.14, h * 0.03);
        // 3 toes
        for (let t = 0; t < 3; t++) {
            ctx.fillRect(lLegX - w * 0.04 + t * w * 0.05, lFootY + h * 0.02, w * 0.035, h * 0.025);
        }
        // Talon claws
        ctx.fillStyle = flash ? '#ddd' : '#555';
        for (let t = 0; t < 3; t++) {
            ctx.beginPath();
            const tx = lLegX - w * 0.025 + t * w * 0.05;
            ctx.moveTo(tx, lFootY + h * 0.04);
            ctx.lineTo(tx + w * 0.015, lFootY + h * 0.06);
            ctx.lineTo(tx + w * 0.03, lFootY + h * 0.04);
            ctx.fill();
        }

        // Right leg (same structure)
        ctx.fillStyle = flash ? '#fff' : '#b8956a';
        ctx.fillRect(rLegX, legY + rLegOffsetY, legW, legH - rLegOffsetY);
        ctx.fillStyle = flash ? '#eee' : '#9a7a55';
        ctx.beginPath();
        ctx.arc(rLegX + legW / 2, legY + legH * 0.45 + rLegOffsetY * 0.3, legW * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = flash ? '#fff' : '#b8956a';
        ctx.fillRect(rLegX + legW * 0.15, legY + legH * 0.5 + rLegOffsetY * 0.3, legW * 0.7, legH * 0.5);
        const rFootY = legY + legH + rLegOffsetY;
        ctx.fillStyle = flash ? '#eee' : '#8a7050';
        ctx.fillRect(rLegX - w * 0.04, rFootY, w * 0.14, h * 0.03);
        for (let t = 0; t < 3; t++) {
            ctx.fillRect(rLegX - w * 0.04 + t * w * 0.05, rFootY + h * 0.02, w * 0.035, h * 0.025);
        }
        ctx.fillStyle = flash ? '#ddd' : '#555';
        for (let t = 0; t < 3; t++) {
            ctx.beginPath();
            const tx = rLegX - w * 0.025 + t * w * 0.05;
            ctx.moveTo(tx, rFootY + h * 0.04);
            ctx.lineTo(tx + w * 0.015, rFootY + h * 0.06);
            ctx.lineTo(tx + w * 0.03, rFootY + h * 0.04);
            ctx.fill();
        }

        // Stomp shockwave effect
        if (isStomp) {
            const stompProgress = 1 - (this.actionTimer / this.def.specialActive);
            if (stompProgress > 0.4) {
                const shockAlpha = Math.max(0, 1 - (stompProgress - 0.4) * 2.5);
                const shockRadius = (stompProgress - 0.4) * 200;
                ctx.strokeStyle = `rgba(255, 215, 0, ${shockAlpha * 0.7})`;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.ellipse(x + w * 0.5, y + h + h * 0.15, shockRadius, shockRadius * 0.25, 0, 0, Math.PI * 2);
                ctx.stroke();
                // Ground cracks
                ctx.strokeStyle = `rgba(255, 200, 50, ${shockAlpha * 0.5})`;
                ctx.lineWidth = 2;
                for (let i = 0; i < 6; i++) {
                    const angle = (Math.PI * 2 / 6) * i;
                    ctx.beginPath();
                    ctx.moveTo(x + w * 0.5, y + h + h * 0.15);
                    ctx.lineTo(x + w * 0.5 + Math.cos(angle) * shockRadius * 0.8, y + h + h * 0.15 + Math.sin(angle) * shockRadius * 0.15);
                    ctx.stroke();
                }
                // Debris particles
                ctx.fillStyle = `rgba(180, 160, 120, ${shockAlpha})`;
                for (let i = 0; i < 8; i++) {
                    const debrisAngle = (Math.PI * 2 / 8) * i + stompProgress * 2;
                    const debrisDist = shockRadius * 0.6;
                    ctx.fillRect(
                        x + w * 0.5 + Math.cos(debrisAngle) * debrisDist - 2,
                        y + h + h * 0.1 - shockRadius * 0.1 * Math.abs(Math.sin(debrisAngle)),
                        4, 4
                    );
                }
            }
        }

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    drawGooMinion() {
        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;
        const flash = this.flashTimer > 0;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;

        ctx.save();
        ctx.fillStyle = 'rgba(0, 255, 136, 0.12)';
        ctx.fillRect(x - 6, y - 6, w + 12, h + 20);

        ctx.fillStyle = flash ? '#ffffff' : '#0a0a0a';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.18, y + h * 0.2);
        ctx.quadraticCurveTo(x + w * 0.5, y - h * 0.08, x + w * 0.82, y + h * 0.18);
        ctx.lineTo(x + w, y + h * 0.78);
        ctx.quadraticCurveTo(x + w * 0.8, y + h, x + w * 0.65, y + h);
        ctx.lineTo(x + w * 0.62, y + h * 1.12);
        ctx.lineTo(x + w * 0.42, y + h * 1.12);
        ctx.lineTo(x + w * 0.38, y + h);
        ctx.lineTo(x + w * 0.2, y + h * 1.12);
        ctx.lineTo(x + 4, y + h * 0.78);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#00ff88';
        const eyeY = y + h * 0.26;
        const eyeX1 = this.facing === 1 ? x + w * 0.48 : x + w * 0.22;
        const eyeX2 = eyeX1 + 10;
        ctx.fillRect(eyeX1, eyeY, 4, 4);
        ctx.fillRect(eyeX2, eyeY, 4, 4);

        ctx.fillStyle = 'rgba(0, 255, 136, 0.35)';
        ctx.fillRect(x + w * 0.2, y + h * 0.45, w * 0.55, 3);
        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = flash ? '#fff' : '#0a0a0a';
            ctx.fillRect(x + 4 + i * 8, y + h * 0.95, 3, 6 + (i % 2) * 5);
        }

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    drawEvil() {
        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;
        const flash = this.flashTimer > 0;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;

        ctx.save();
        ctx.fillStyle = 'rgba(90, 0, 180, 0.18)';
        ctx.fillRect(x - 14, y - 18, w + 28, h + 34);

        ctx.fillStyle = flash ? '#fff' : '#111111';
        ctx.fillRect(x, y + h * 0.3, w, h * 0.7);
        ctx.fillStyle = flash ? '#ddd' : '#1a0a2e';
        ctx.fillRect(x + w * 0.18, y + h * 0.42, w * 0.22, h * 0.08);
        ctx.fillRect(x + w * 0.58, y + h * 0.56, w * 0.18, h * 0.08);

        ctx.fillStyle = '#8000ff';
        ctx.fillRect(x + w * 0.24, y + h * 0.45, 3, 18);
        ctx.fillRect(x + w * 0.38, y + h * 0.58, 14, 3);
        ctx.fillRect(x + w * 0.62, y + h * 0.5, 3, 18);
        ctx.fillRect(x + w * 0.18, y + h * 0.74, w * 0.6, 2);

        const headW = w * 0.72;
        const headH = h * 0.35;
        const headX = this.facing === 1 ? x + w * 0.18 : x + w * 0.1;
        const headY = y;
        ctx.fillStyle = flash ? '#fff' : '#111111';
        ctx.fillRect(headX, headY, headW, headH);

        ctx.fillStyle = flash ? '#eee' : '#0b0611';
        const snoutW = w * 0.35;
        const snoutX = this.facing === 1 ? headX + headW - snoutW * 0.22 : headX - snoutW * 0.78;
        ctx.fillRect(snoutX, headY + headH * 0.52, snoutW, h * 0.14);

        ctx.fillStyle = '#8000ff';
        const hornH = h * 0.28;
        ctx.fillRect(headX + headW * 0.08, headY - hornH, 5, hornH);
        ctx.fillRect(headX + headW * 0.02, headY - hornH, 10, 4);
        ctx.fillRect(headX + headW * 0.72, headY - hornH, 5, hornH);
        ctx.fillRect(headX + headW * 0.68, headY - hornH, 10, 4);

        const eyeX1 = this.facing === 1 ? headX + headW * 0.46 : headX + headW * 0.18;
        const eyeX2 = eyeX1 + 16;
        ctx.fillStyle = '#ff3366';
        ctx.fillRect(eyeX1, headY + headH * 0.25, 8, 6);
        ctx.fillRect(eyeX2, headY + headH * 0.25, 8, 6);
        ctx.fillStyle = 'rgba(190, 80, 255, 0.4)';
        ctx.fillRect(eyeX1 - 4, headY + headH * 0.18, 32, 14);

        ctx.fillStyle = 'rgba(120, 0, 255, 0.65)';
        ctx.fillRect(x - 8, y + h * 0.22, 14, h * 0.82);
        ctx.fillRect(x + w - 6, y + h * 0.3, 12, h * 0.75);

        ctx.fillStyle = flash ? '#fff' : '#111111';
        ctx.fillRect(x + w * 0.12, y + h, w * 0.18, h * 0.22);
        ctx.fillRect(x + w * 0.67, y + h, w * 0.18, h * 0.22);
        ctx.fillStyle = '#8f6bff';
        ctx.fillRect(x + w * 0.1, y + h + h * 0.2, w * 0.22, 3);
        ctx.fillRect(x + w * 0.65, y + h + h * 0.2, w * 0.22, 3);

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    drawGooDonky() {
        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;
        const flash = this.flashTimer > 0;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.04;

        ctx.save();
        ctx.fillStyle = 'rgba(0, 255, 136, 0.14)';
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, y + h * 0.55, w * 0.8, h * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = flash ? '#ffffff' : '#071407';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.12, y + h * 0.35);
        ctx.quadraticCurveTo(x + w * 0.24, y + h * 0.02, x + w * 0.44, y + h * 0.08);
        ctx.quadraticCurveTo(x + w * 0.58, y - h * 0.02, x + w * 0.78, y + h * 0.1);
        ctx.quadraticCurveTo(x + w * 0.98, y + h * 0.24, x + w * 0.92, y + h * 0.74);
        ctx.quadraticCurveTo(x + w * 0.78, y + h * 1.05, x + w * 0.62, y + h * 0.98);
        ctx.lineTo(x + w * 0.58, y + h * 1.18);
        ctx.lineTo(x + w * 0.42, y + h * 1.18);
        ctx.lineTo(x + w * 0.38, y + h * 0.98);
        ctx.quadraticCurveTo(x + w * 0.18, y + h * 1.06, x + w * 0.08, y + h * 0.74);
        ctx.quadraticCurveTo(x + 0, y + h * 0.52, x + w * 0.12, y + h * 0.35);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(0, 255, 136, 0.18)';
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, y + h * 0.55, w * 0.26 * pulse, h * 0.34 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#00ff88';
        const eyeY = y + h * 0.25;
        const eyeLeft = this.facing === 1 ? x + w * 0.42 : x + w * 0.18;
        const eyeRight = eyeLeft + 22;
        ctx.fillRect(eyeLeft, eyeY, 10, 8);
        ctx.fillRect(eyeRight, eyeY, 10, 8);
        ctx.fillStyle = 'rgba(0,255,136,0.25)';
        ctx.fillRect(eyeLeft - 6, eyeY - 4, 42, 16);

        ctx.fillStyle = flash ? '#ffffff' : '#00aa55';
        ctx.fillRect(x + w * 0.22, y + h * 0.46, w * 0.52, 4);
        ctx.fillRect(x + w * 0.3, y + h * 0.62, w * 0.42, 3);

        ctx.fillStyle = flash ? '#ffffff' : '#071407';
        for (let i = 0; i < 5; i++) {
            const tx = x + w * (0.1 + i * 0.18);
            const th = 12 + Math.sin(performance.now() * 0.01 + i) * 6;
            ctx.fillRect(tx, y + h * 0.95, 6, 14 + th);
        }
        ctx.fillStyle = 'rgba(0,255,136,0.45)';
        for (let i = 0; i < 4; i++) {
            const tx = this.facing === 1 ? x + w + i * 8 : x - 8 - i * 8;
            ctx.fillRect(tx, y + h * (0.45 + i * 0.08), 5, 20);
        }

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    drawKO() {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = this.def.color;
        ctx.fillRect(this.x, H - 80 - 20, this.def.width + 20, 20);
        ctx.restore();
    }
}

// ============================================================
// SCREEN EFFECTS
// ============================================================
let screenShakeAmount = 0;
let screenShakeTimer = 0;
let hitPauseTimer = 0;

function screenShake(amount, duration) {
    screenShakeAmount = amount;
    screenShakeTimer = duration;
}
function hitPause(duration) {
    hitPauseTimer = duration;
}

// ============================================================
// PROJECTILES (Player Special Attacks)
// ============================================================
let projectiles = [];

function spawnPlayerSpecial(fighter) {
    const type = fighter.def.specialType;
    const dmg = fighter.def.damage * 3; // 3x damage
    const dir = fighter.facing;
    const cx = fighter.centerX;
    const y = fighter.y + fighter.def.height * 0.3;

    screenShake(8, 0.3);
    hitPause(0.1);

    // Always hit ALL alive enemies
    for (const c of cpuFighters) {
        if (c.action === 'ko') continue;
        const kb = (c.centerX > cx ? 1 : -1) * 30;
        c.takeHit(dmg, kb);
    }

    // Spawn visual-only projectiles (hit flag pre-set so they don't double-damage)
    switch (type) {
        case 'tidal_wave':
            projectiles.push({
                type: 'tidal_wave', x: cx, y: H - 80 - 120, w: 80, h: 120,
                vx: dir * 350, damage: 0, knockback: 0,
                life: 2.5, hit: true, dir,
            });
            break;

        case 'kick_rock':
            projectiles.push({
                type: 'kick_rock', x: cx + dir * 20, y: y, w: 28, h: 24,
                vx: dir * 500, vy: -200, damage: 0, knockback: 0,
                life: 3.0, hit: true, dir, bounced: false,
            });
            break;

        case 'knives':
            for (let i = 0; i < 12; i++) {
                const angle = (dir === 1 ? -0.5 : Math.PI - 0.5) + (Math.random() - 0.5) * 1.2;
                const speed = 350 + Math.random() * 250;
                projectiles.push({
                    type: 'knife', x: cx, y: y + Math.random() * fighter.def.height * 0.4,
                    w: 14, h: 4,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    damage: 0, knockback: 0,
                    life: 1.5, hit: true, dir, rotation: angle,
                });
            }
            break;

        case 'aggro_kick':
            for (let i = 0; i < 6; i++) {
                projectiles.push({
                    type: 'kick_burst',
                    x: cx + dir * (30 + i * 12), y: y - 10 + Math.random() * 30,
                    w: 20, h: 15,
                    vx: dir * 100, vy: 0,
                    damage: 0, knockback: 0,
                    life: 0.15 + i * 0.1, delay: i * 0.08,
                    hit: true, dir,
                });
            }
            break;

        case 'multispear':
            projectiles.push({
                type: 'multispear', x: cx + dir * 20, y: y,
                w: 60, h: 12,
                vx: dir * 600, vy: 0,
                damage: 0, knockback: 0,
                life: 2.0, hit: true, dir,
                rotation: 0,
            });
            break;
    }
}

function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];

        // Handle delayed projectiles (for kick burst timing)
        if (p.delay && p.delay > 0) {
            p.delay -= dt;
            continue;
        }

        p.life -= dt;
        if (p.life <= 0) { projectiles.splice(i, 1); continue; }

        p.x += p.vx * dt;
        if (p.vy !== undefined) {
            p.vy += (p.type === 'kick_rock' ? 600 : 0) * dt; // gravity for rock
            p.y += p.vy * dt;
        }

        // Rock bounces off ground
        if (p.type === 'kick_rock' && p.y > H - 80 - p.h) {
            p.y = H - 80 - p.h;
            if (!p.bounced) {
                p.vy = -250;
                p.bounced = true;
            } else {
                p.vy = 0;
            }
        }

        // Tidal wave grows
        if (p.type === 'tidal_wave') {
            p.w += 60 * dt;
            p.y = H - 80 - p.h;
        }

        // Remove if off screen
        if (p.x < -100 || p.x > W + 100 || p.y > H + 50) {
            projectiles.splice(i, 1);
            continue;
        }

        // Hit check against all CPU fighters
        if (!p.hit || p.type === 'tidal_wave') {
            for (const c of cpuFighters) {
                if (c.action === 'ko') continue;
                if (p.type === 'tidal_wave' && p['hit_' + cpuFighters.indexOf(c)]) continue;

                const px = p.x - p.w / 2;
                const overlapX = Math.max(0, Math.min(px + p.w, c.x + c.def.width) - Math.max(px, c.x));
                const overlapY = Math.max(0, Math.min(p.y + p.h, c.y + c.def.height) - Math.max(p.y, c.y));
                if (overlapX > 0 && overlapY > 0) {
                    c.takeHit(p.damage, p.knockback);
                    screenShake(5, 0.1);
                    hitPause(0.04);
                    if (p.type === 'tidal_wave') {
                        p['hit_' + cpuFighters.indexOf(c)] = true;
                    } else {
                        p.hit = true;
                        if (p.type !== 'kick_burst') { projectiles.splice(i, 1); break; }
                    }
                }
            }
        }
    }
}

function drawProjectiles() {
    for (const p of projectiles) {
        if (p.delay && p.delay > 0) continue;

        ctx.save();
        switch (p.type) {
            case 'tidal_wave': {
                // Big blue/brown water wave
                const waveX = p.x - p.w / 2;
                // Water body
                ctx.fillStyle = 'rgba(30, 100, 200, 0.7)';
                ctx.fillRect(waveX, p.y, p.w, p.h);
                // Foam/crest
                ctx.fillStyle = 'rgba(200, 230, 255, 0.8)';
                ctx.fillRect(waveX + (p.dir === 1 ? p.w - 15 : 0), p.y, 15, p.h * 0.7);
                // Spray particles
                ctx.fillStyle = 'rgba(150, 200, 255, 0.6)';
                for (let j = 0; j < 6; j++) {
                    ctx.fillRect(
                        waveX + Math.random() * p.w,
                        p.y - 5 + Math.random() * 20,
                        3 + Math.random() * 5, 3
                    );
                }
                // Spit drool detail
                ctx.fillStyle = 'rgba(180, 255, 180, 0.4)';
                ctx.fillRect(waveX + p.w * 0.3, p.y + 5, p.w * 0.2, p.h * 0.3);
                break;
            }
            case 'kick_rock': {
                // Grey-brown rock
                const rx = p.x - p.w / 2;
                ctx.fillStyle = '#777';
                ctx.fillRect(rx, p.y, p.w, p.h);
                ctx.fillStyle = '#999';
                ctx.fillRect(rx + 3, p.y + 3, p.w * 0.4, p.h * 0.4);
                ctx.fillStyle = '#555';
                ctx.fillRect(rx + p.w * 0.5, p.y + p.h * 0.5, p.w * 0.3, p.h * 0.3);
                // Impact lines
                if (p.bounced) {
                    ctx.fillStyle = 'rgba(200,200,200,0.5)';
                    ctx.fillRect(rx - 5, p.y + p.h, p.w + 10, 3);
                }
                break;
            }
            case 'knife': {
                // Disturbing knife — small, sharp, menacing
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation || 0);
                // Blade
                ctx.fillStyle = '#c0c0c0';
                ctx.fillRect(-7, -2, 14, 4);
                // Edge
                ctx.fillStyle = '#e0e0e0';
                ctx.fillRect(-7, -1, 14, 1);
                // Handle
                ctx.fillStyle = '#8B0000';
                ctx.fillRect(-10, -3, 4, 6);
                // Blood drip (disturbing!)
                ctx.fillStyle = 'rgba(180, 0, 0, 0.7)';
                ctx.fillRect(3, 2, 2, 3 + Math.random() * 3);
                break;
            }
            case 'kick_burst': {
                // Aggressive kick shockwave
                const kx = p.x - p.w / 2;
                ctx.fillStyle = 'rgba(74, 144, 217, 0.8)';
                ctx.fillRect(kx, p.y, p.w, p.h);
                ctx.fillStyle = 'rgba(255, 255, 100, 0.6)';
                ctx.fillRect(kx + (p.dir === 1 ? p.w - 6 : 0), p.y, 6, p.h);
                // Impact star
                ctx.fillStyle = 'rgba(255, 255, 200, 0.7)';
                ctx.fillRect(kx + p.w / 2 - 3, p.y - 3, 6, 6);
                break;
            }
            case 'multispear': {
                // Elven spear with 6 points
                ctx.translate(p.x, p.y);
                const spearLen = 60;
                const d = p.dir;
                // Main shaft
                ctx.fillStyle = '#8B5A2B';
                ctx.fillRect(d === 1 ? -spearLen * 0.3 : -spearLen * 0.7, -2, spearLen, 4);
                // Central spearhead
                ctx.fillStyle = '#c0c0ff';
                const tipX = d === 1 ? spearLen * 0.7 : -spearLen * 0.7;
                ctx.beginPath();
                ctx.moveTo(tipX, 0);
                ctx.lineTo(tipX - d * 18, -6);
                ctx.lineTo(tipX - d * 18, 6);
                ctx.fill();
                // 6 side points (3 per side)
                ctx.fillStyle = '#9b59b6';
                for (let i = 0; i < 3; i++) {
                    const px = tipX - d * (8 + i * 12);
                    const pointLen = 10 - i * 2;
                    // Top point
                    ctx.beginPath();
                    ctx.moveTo(px, -3);
                    ctx.lineTo(px + d * 4, -3 - pointLen);
                    ctx.lineTo(px - d * 3, -3);
                    ctx.fill();
                    // Bottom point
                    ctx.beginPath();
                    ctx.moveTo(px, 3);
                    ctx.lineTo(px + d * 4, 3 + pointLen);
                    ctx.lineTo(px - d * 3, 3);
                    ctx.fill();
                }
                // Glow trail
                ctx.fillStyle = `rgba(155, 89, 182, ${0.3 + Math.sin(p.life * 15) * 0.15})`;
                ctx.fillRect(d === 1 ? -spearLen * 0.5 : -spearLen * 0.1, -4, spearLen * 0.4, 8);
                break;
            }
        }
        ctx.restore();
    }
}

// ============================================================
// CPU AI
// ============================================================
class CPUAI {
    constructor(fighter, level) {
        this.fighter = fighter;
        this.thinkTimer = 0;
        this.decision = 'approach';
        const t = (level - 1) / (MAX_LEVEL - 1);
        this.reactionDelay = Math.max(0.05, 0.2 - t * 0.15);
        this.aggressiveness = 0.4 + t * 0.4;
        this.blockChance = 0.1 + t * 0.35;
    }

    update(dt, opponent) {
        const f = this.fighter;
        if (f.action === 'ko' || !f.canAct()) return;

        this.thinkTimer -= dt;
        if (this.thinkTimer <= 0) {
            this.thinkTimer = this.reactionDelay + Math.random() * 0.2;
            this.decide(opponent);
        }

        const dist = Math.abs(f.centerX - opponent.centerX);

        switch (this.decision) {
            case 'approach':
                if (dist > f.def.attackRange * 0.8) {
                    f.x += f.facing * f.def.speed * dt;
                    f.action = 'walk';
                } else {
                    this.decision = 'attack';
                }
                break;
            case 'attack':
                if (dist < f.def.attackRange) {
                    f.startAttack();
                    this.thinkTimer = 0.3;
                    this.decision = 'wait';
                } else {
                    this.decision = 'approach';
                }
                break;
            case 'special':
                if (f.specialCooldownTimer <= 0) {
                    if (f.def.specialRange === 0 || dist < f.def.specialRange) {
                        f.startSpecial();
                        this.thinkTimer = 0.5;
                        this.decision = 'wait';
                    } else {
                        this.decision = 'approach';
                    }
                } else {
                    this.decision = 'approach';
                }
                break;
            case 'block':
                f.action = 'block';
                this.thinkTimer = 0.2 + Math.random() * 0.3;
                this.decision = 'approach';
                break;
            case 'retreat':
                f.x -= f.facing * f.def.speed * 0.7 * dt;
                f.action = 'walk';
                break;
            case 'wait':
                this.decision = 'approach';
                break;
        }
    }

    decide(opponent) {
        const f = this.fighter;
        const dist = Math.abs(f.centerX - opponent.centerX);
        const hpRatio = f.hp / f.maxHp;
        const roll = Math.random();

        // God Ostrich: only approach and stomp, never block or retreat
        if (f.def.stompOnly) {
            if (dist < f.def.specialRange && f.specialCooldownTimer <= 0) {
                this.decision = 'special'; return;
            }
            this.decision = 'approach'; return;
        }

        if (hpRatio < 0.3 && f.def.specialHeal && f.specialCooldownTimer <= 0) {
            if (dist > 100) { this.decision = 'special'; return; }
            this.decision = 'retreat'; return;
        }

        if (dist < f.def.attackRange * 1.2) {
            if (opponent.action === 'attack' && opponent.actionPhase === 'startup' && roll < this.blockChance) {
                this.decision = 'block'; return;
            }
            if (roll < 0.2 && f.specialCooldownTimer <= 0) { this.decision = 'special'; return; }
            if (roll < this.aggressiveness + 0.3) { this.decision = 'attack'; return; }
            if (roll < this.aggressiveness + 0.5) { this.decision = 'block'; return; }
            this.decision = 'retreat'; return;
        }

        if (dist < 200) {
            if (roll < 0.3 && f.specialCooldownTimer <= 0) { this.decision = 'special'; return; }
            this.decision = 'approach'; return;
        }

        this.decision = 'approach';
    }
}

// ============================================================
// FIGHT STATE
// ============================================================
let player = null;
let cpuFighters = [];   // Array of all CPU fighters (supports multi-enemy)
let cpuAIs = [];         // AI for each CPU fighter
let fightTimer = 0;
let roundStartTimer = 0;
let playerCarryHp = -1;
let gold = 0;
let goldEarned = 0; // gold earned from last level clear
let shopSelection = 0;
let shopPhase = 'menu'; // 'menu' or 'pick_donkey'
let shopPickedItem = null; // which item is being assigned
let shopDonkeySelection = 0; // which donkey is highlighted in pick phase
let donkeyBonuses = [
    { hp: 0, dmg: 0, spd: 0 },
    { hp: 0, dmg: 0, spd: 0 },
    { hp: 0, dmg: 0, spd: 0 },
    { hp: 0, dmg: 0, spd: 0 },
];
// Boss retry system
let bossRetries = 0; // retries used in current boss fight
let bossMaxRetries = 0; // max retries allowed for current boss
let bossUsedDonkeys = []; // donkey indices already used/died in this boss fight
let bossSavedHp = []; // saved HP for each CPU fighter to resume
let bossRetrySelection = 0;

function initFight() {
    const pDef = DONKEYS[selectedDonkey];
    player = new Fighter(pDef, 150, 1, false);
    player.specialUsed = false;
    gooSplitDone = false;

    const bonuses = donkeyBonuses[selectedDonkey];
    player.maxHp += bonuses.hp;
    player.hp += bonuses.hp;
    player.def = Object.assign({}, player.def, {
        hp: pDef.hp + bonuses.hp,
        damage: pDef.damage + bonuses.dmg,
        speed: pDef.speed + bonuses.spd,
    });

    if (playerCarryHp > 0) player.hp = playerCarryHp;

    if (bossSavedHp.length > 0) {
        for (let i = 0; i < cpuFighters.length; i++) {
            cpuFighters[i].hp = bossSavedHp[i];
            cpuFighters[i].action = bossSavedHp[i] > 0 ? 'idle' : 'ko';
            cpuFighters[i].actionTimer = 0;
            cpuFighters[i].hitStun = 0;
            cpuFighters[i].invincible = 0;
            cpuFighters[i].flashTimer = 0;
        }
        projectiles = [];
        bossSavedHp = [];
    } else {
        cpuFighters = [];
        cpuAIs = [];
        projectiles = [];

        if (currentLevel === 50) {
            const evil = new Fighter(BOSS_EVIL_DONKY, W - 190, -1, true);
            const goo1 = new Fighter(GOO_MINION_DEF, W - 310, -1, true);
            const goo2 = new Fighter(GOO_MINION_DEF, W - 90, -1, true);
            cpuFighters.push(evil, goo1, goo2);
            cpuAIs.push(new CPUAI(evil, 50), new CPUAI(goo1, 47), new CPUAI(goo2, 47));
        } else {
            const eDef = ENEMIES[currentLevel - 1];
            const cpu = new Fighter(eDef, W - 150 - eDef.width, -1, true);
            cpuFighters.push(cpu);
            cpuAIs.push(new CPUAI(cpu, currentLevel));
        }

        const enemy = ENEMIES[currentLevel - 1];
        if (enemy.isBoss) {
            bossRetries = 0;
            bossUsedDonkeys = [selectedDonkey];
            if (currentLevel === 25) bossMaxRetries = 1;
            else if (currentLevel === 50) bossMaxRetries = 2;
            else if (currentLevel === 75) bossMaxRetries = 3;
            else bossMaxRetries = 0;
        } else {
            bossMaxRetries = 0;
        }
    }

    fightTimer = 0;
    roundStartTimer = 2.0;
    winner = '';
}

// ============================================================
// UPDATE FUNCTIONS
// ============================================================
function updateTitle(dt) {
    titleBlink += dt;
    if (justPressed('Enter') || justPressed('Space')) {
        gameState = State.SELECT;
        selectedDonkey = 0;
    }
}

function updateSelect(dt) {
    if (justPressed('ArrowRight')) selectedDonkey = (selectedDonkey + 1) % DONKEYS.length;
    if (justPressed('ArrowLeft')) selectedDonkey = (selectedDonkey + DONKEYS.length - 1) % DONKEYS.length;
    if (justPressed('Enter') || justPressed('Space')) {
        currentLevel = 1;
        playerCarryHp = -1;
        gold = 0;
        donkeyBonuses = DONKEYS.map(() => ({ hp: 0, dmg: 0, spd: 0 }));
        introTimer = 3.0;
        gameState = State.LEVEL_INTRO;
    }
    if (justPressed('Escape')) gameState = State.TITLE;
}

function updateLevelIntro(dt) {
    introTimer -= dt;
    if (introTimer <= 0 || justPressed('Enter') || justPressed('Space')) {
        initFight();
        gameState = State.FIGHT;
    }
}

function updateFight(dt) {
    if (roundStartTimer > 0) { roundStartTimer -= dt; return; }
    fightTimer += dt;

    // Find nearest alive CPU for player to target
    let nearestCpu = null;
    let nearestDist = Infinity;
    for (const c of cpuFighters) {
        if (c.action === 'ko') continue;
        const d = Math.abs(player.centerX - c.centerX);
        if (d < nearestDist) { nearestDist = d; nearestCpu = c; }
    }

    // Player input
    if (player.action !== 'ko') {
        if (player.canAct()) {
            let moving = false;
            if (keys['ArrowLeft']) { player.x -= player.def.speed * dt; moving = true; }
            if (keys['ArrowRight']) { player.x += player.def.speed * dt; moving = true; }
            if (keys['ArrowUp'] && player.grounded) { player.vy = -500; player.grounded = false; }

            if (moving) {
                player.action = 'walk';
            } else if (player.action === 'walk') {
                player.action = 'idle';
            }

            if (justPressed('Space')) player.startAttack();
            if (justPressed('ShiftLeft') || justPressed('ShiftRight')) player.startSpecial();
        }
    }

    // Player faces nearest enemy
    if (nearestCpu && player.canAct()) {
        player.facing = nearestCpu.centerX > player.centerX ? 1 : -1;
    }

    // Update all CPU AIs and fighters
    for (let i = 0; i < cpuFighters.length; i++) {
        cpuAIs[i].update(dt, player);
        cpuFighters[i].update(dt, player);
    }

    // Player update - hits nearest enemy but check all for active hits
    player.update(dt, nearestCpu);

    // Update projectiles (player specials)
    updateProjectiles(dt);

    // Push fighters apart (only when both on ground — player can jump over enemies)
    for (const c of cpuFighters) {
        if (c.action === 'ko') continue;
        // Skip push if player is airborne (allows jumping over)
        if (!player.grounded) continue;
        const overlap = getOverlap(player, c);
        if (overlap > 0) {
            const push = overlap / 2 + 1;
            if (player.centerX < c.centerX) { player.x -= push; c.x += push; }
            else { player.x += push; c.x -= push; }
        }
    }
    // Push CPUs apart from each other
    for (let i = 0; i < cpuFighters.length; i++) {
        for (let j = i + 1; j < cpuFighters.length; j++) {
            if (cpuFighters[i].action === 'ko' || cpuFighters[j].action === 'ko') continue;
            const overlap = getOverlap(cpuFighters[i], cpuFighters[j]);
            if (overlap > 0) {
                const push = overlap / 2 + 1;
                if (cpuFighters[i].centerX < cpuFighters[j].centerX) {
                    cpuFighters[i].x -= push; cpuFighters[j].x += push;
                } else {
                    cpuFighters[i].x += push; cpuFighters[j].x -= push;
                }
            }
        }
    }

    // Check win/lose
    if (player.hp <= 0 && winner === '') {
        winner = 'enemy';
        donkeyBonuses[selectedDonkey].hp -= 10; // permanent death penalty
        const enemy = ENEMIES[currentLevel - 1];
        if (enemy.isBoss && bossRetries < bossMaxRetries) {
            // Save boss HP for retry
            bossSavedHp = cpuFighters.map(c => c.hp);
            bossRetries++;
            // Find available donkeys (not yet used in this boss fight)
            const available = Array.from({length: DONKEYS.length}, (_, i) => i).filter(i => !bossUsedDonkeys.includes(i));
            bossRetrySelection = available.length > 0 ? available[0] : 0;
            setTimeout(() => { gameState = State.BOSS_RETRY; }, 1500);
        } else {
            setTimeout(() => { gameState = State.GAME_OVER; }, 1500);
        }
    }

    const allCpuDead = cpuFighters.every(c => c.hp <= 0);
    if (allCpuDead && winner === '') {
        // Goo Donky split: when the main boss dies, split into 3 smaller goos
        if (currentLevel === 75 && !gooSplitDone) {
            const mainGoo = cpuFighters.find(c => c.def.isGooBoss);
            if (mainGoo) {
                gooSplitDone = true;
                const splitX = mainGoo.x;
                cpuFighters = [];
                cpuAIs = [];
                projectiles = [];
                for (let i = 0; i < 3; i++) {
                    const sx = Math.max(10, Math.min(W - GOO_SPLIT_DEF.width - 10, splitX - 80 + i * 80));
                    const split = new Fighter(GOO_SPLIT_DEF, sx, -1, true);
                    cpuFighters.push(split);
                    cpuAIs.push(new CPUAI(split, 75));
                }
                screenShake(12, 0.4);
                hitPause(0.15);
                roundStartTimer = 1.5;
                return;
            }
        }

        winner = 'player';
        const missingHp = player.maxHp - player.hp;
        playerCarryHp = Math.min(player.maxHp, player.hp + Math.round(missingHp * 0.5));
        clearTimer = 3.0;
        setTimeout(() => {
            const enemy = ENEMIES[currentLevel - 1];
            if (enemy.isBoss) {
                goldEarned = currentLevel;
            } else {
                goldEarned = Math.floor(currentLevel / 5) + 1;
            }
            gold += goldEarned;
            if (currentLevel >= MAX_LEVEL) {
                cutsceneTimer = 0;
                cutscenePhase = 0;
                cutsceneGooDrops = [];
                cutsceneGoopyDonkeys = [];
                cutsceneShip = { x: W + 100, y: -100 };
                cutsceneTextAlpha = 0;
                cutsceneDialogueIndex = 0;
                gameState = State.CUTSCENE;
            } else {
                gameState = State.LEVEL_CLEAR;
            }
        }, 1500);
    }
}

function getOverlap(a, b) {
    return Math.max(0, Math.min(a.x + a.def.width, b.x + b.def.width) - Math.max(a.x, b.x));
}

function updateLevelClear(dt) {
    clearTimer -= dt;
    if (clearTimer <= 0 || justPressed('Enter') || justPressed('Space')) {
        currentLevel++;
        const nextEnemy = ENEMIES[currentLevel - 1];
        const isShopLevel = (currentLevel - 1) % 5 === 0 && currentLevel - 1 < MAX_LEVEL;
        const isBeforeBoss = nextEnemy && nextEnemy.isBoss;
        if (isShopLevel || isBeforeBoss) {
            shopSelection = 0;
            shopPhase = 'menu';
            gameState = State.SHOP;
        } else {
            introTimer = 3.0;
            gameState = State.LEVEL_INTRO;
        }
    }
}

function getShopItems() {
    const tier = Math.floor((currentLevel - 1) / 5); // 0-based tier
    const hpCost = 3 + tier * 2;
    const dmgCost = 4 + tier * 2;
    const spdCost = 3 + tier * 2;
    return [
        { name: '+15 Max HP', stat: 'hp', amount: 15, cost: hpCost },
        { name: '+3 Strength', stat: 'dmg', amount: 3, cost: dmgCost },
        { name: '+20 Speed', stat: 'spd', amount: 20, cost: spdCost },
    ];
}

function updateShop(dt) {
    const items = getShopItems();
    if (shopPhase === 'menu') {
        if (justPressed('ArrowDown')) shopSelection = (shopSelection + 1) % 5;
        if (justPressed('ArrowUp')) shopSelection = (shopSelection + 4) % 5;
        if (justPressed('Enter') || justPressed('Space')) {
            if (shopSelection === 4) {
                introTimer = 3.0;
                gameState = State.LEVEL_INTRO;
            } else if (shopSelection === 3) {
                selectedDonkey = (selectedDonkey + 1) % DONKEYS.length;
                playerCarryHp = -1;
            } else {
                const item = items[shopSelection];
                if (gold >= item.cost) {
                    shopPickedItem = item;
                    shopDonkeySelection = selectedDonkey;
                    shopPhase = 'pick_donkey';
                }
            }
        }
        if (justPressed('Escape')) {
            introTimer = 3.0;
            gameState = State.LEVEL_INTRO;
        }
    } else if (shopPhase === 'pick_donkey') {
        if (justPressed('ArrowLeft')) shopDonkeySelection = (shopDonkeySelection + DONKEYS.length - 1) % DONKEYS.length;
        if (justPressed('ArrowRight')) shopDonkeySelection = (shopDonkeySelection + 1) % DONKEYS.length;
        if (justPressed('ArrowUp')) shopDonkeySelection = (shopDonkeySelection + DONKEYS.length - 1) % DONKEYS.length;
        if (justPressed('ArrowDown')) shopDonkeySelection = (shopDonkeySelection + 1) % DONKEYS.length;
        if (justPressed('Enter') || justPressed('Space')) {
            gold -= shopPickedItem.cost;
            const b = donkeyBonuses[shopDonkeySelection];
            if (shopPickedItem.stat === 'hp') {
                b.hp += shopPickedItem.amount;
                if (shopDonkeySelection === selectedDonkey && playerCarryHp > 0) playerCarryHp += shopPickedItem.amount;
            } else if (shopPickedItem.stat === 'dmg') {
                b.dmg += shopPickedItem.amount;
            } else if (shopPickedItem.stat === 'spd') {
                b.spd += shopPickedItem.amount;
            }
            shopPhase = 'menu';
        }
        if (justPressed('Escape')) {
            shopPhase = 'menu';
        }
    }
}

function drawShop() {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#f1c40f';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🏪 SHOP', W / 2, 50);

    ctx.fillStyle = '#f1c40f';
    ctx.font = '18px monospace';
    ctx.fillText(`Gold: ${gold}G`, W / 2, 80);

    if (shopPhase === 'pick_donkey') {
        drawShopDonkeyPicker();
        return;
    }

    const items = getShopItems();
    const startY = 120;

    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const y = startY + i * 65;
        const selected = i === shopSelection;
        const canAfford = gold >= item.cost;

        ctx.fillStyle = selected ? '#2a2a4e' : '#151528';
        ctx.fillRect(W / 2 - 200, y - 12, 400, 50);
        if (selected) {
            ctx.strokeStyle = '#f1c40f';
            ctx.lineWidth = 2;
            ctx.strokeRect(W / 2 - 200, y - 12, 400, 50);
        }

        ctx.fillStyle = canAfford ? '#eee' : '#666';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(item.name, W / 2 - 180, y + 12);

        ctx.fillStyle = canAfford ? '#f1c40f' : '#664400';
        ctx.textAlign = 'right';
        ctx.fillText(`${item.cost}G`, W / 2 + 180, y + 12);

        if (!canAfford && selected) {
            ctx.fillStyle = '#e74c3c';
            ctx.font = '11px monospace';
            ctx.textAlign = 'right';
            ctx.fillText('Not enough gold!', W / 2 + 180, y + 28);
        }
    }

    // Switch active donkey option
    const switchY = startY + 3 * 65;
    const switchSelected = shopSelection === 3;
    const pDef = DONKEYS[selectedDonkey];
    ctx.fillStyle = switchSelected ? '#2a2a4e' : '#151528';
    ctx.fillRect(W / 2 - 200, switchY - 12, 400, 50);
    if (switchSelected) {
        ctx.strokeStyle = '#9b59b6';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 200, switchY - 12, 400, 50);
    }
    ctx.fillStyle = '#9b59b6';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`🔄 Switch Donkey (playing: ${pDef.name})`, W / 2, switchY + 12);

    // Leave option
    const leaveY = startY + 4 * 65;
    const leaveSelected = shopSelection === 4;
    ctx.fillStyle = leaveSelected ? '#2a2a4e' : '#151528';
    ctx.fillRect(W / 2 - 200, leaveY - 12, 400, 50);
    if (leaveSelected) {
        ctx.strokeStyle = '#2ecc71';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 200, leaveY - 12, 400, 50);
    }
    ctx.fillStyle = '#2ecc71';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▶ Continue to next level', W / 2, leaveY + 12);

    ctx.fillStyle = '#aaa';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ Select  |  ENTER Buy/Confirm  |  ESC Skip', W / 2, H - 20);
}

function drawShopDonkeyPicker() {
    ctx.fillStyle = '#e0e0e0';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Give "${shopPickedItem.name}" to which donkey?`, W / 2, 110);

    const cardW = DONKEYS.length > 4 ? 150 : 180;
    const cardH = 240;
    const gap = DONKEYS.length > 4 ? 10 : 20;
    const totalW = DONKEYS.length * cardW + (DONKEYS.length - 1) * gap;
    const startX = (W - totalW) / 2;
    const cardY = 140;

    for (let i = 0; i < DONKEYS.length; i++) {
        const x = startX + i * (cardW + gap);
        const def = DONKEYS[i];
        const b = donkeyBonuses[i];
        const selected = i === shopDonkeySelection;

        ctx.fillStyle = selected ? '#2a2a4e' : '#151528';
        ctx.fillRect(x, cardY, cardW, cardH);
        if (selected) {
            ctx.strokeStyle = '#f1c40f';
            ctx.lineWidth = 3;
            ctx.strokeRect(x, cardY, cardW, cardH);
        }

        // Donkey color swatch
        ctx.fillStyle = def.color;
        ctx.fillRect(x + 10, cardY + 10, cardW - 20, 40);

        // Name
        ctx.fillStyle = '#eee';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(def.name, x + cardW / 2, cardY + 70);

        // Stats
        ctx.font = '12px monospace';
        ctx.textAlign = 'left';
        const statX = x + 15;

        ctx.fillStyle = shopPickedItem.stat === 'hp' ? '#2ecc71' : '#aaa';
        ctx.fillText(`HP:  ${def.hp + b.hp}`, statX, cardY + 100);

        ctx.fillStyle = shopPickedItem.stat === 'dmg' ? '#e74c3c' : '#aaa';
        ctx.fillText(`STR: ${def.damage + b.dmg}`, statX, cardY + 120);

        ctx.fillStyle = shopPickedItem.stat === 'spd' ? '#3498db' : '#aaa';
        ctx.fillText(`SPD: ${def.speed + b.spd}`, statX, cardY + 140);

        // Show what it'll become
        if (selected) {
            ctx.fillStyle = '#f1c40f';
            ctx.font = 'bold 12px monospace';
            let newVal = '';
            if (shopPickedItem.stat === 'hp') newVal = `→ ${def.hp + b.hp + shopPickedItem.amount}`;
            if (shopPickedItem.stat === 'dmg') newVal = `→ ${def.damage + b.dmg + shopPickedItem.amount}`;
            if (shopPickedItem.stat === 'spd') newVal = `→ ${def.speed + b.spd + shopPickedItem.amount}`;
            ctx.fillText(newVal, statX + 70, shopPickedItem.stat === 'hp' ? cardY + 100 : shopPickedItem.stat === 'dmg' ? cardY + 120 : cardY + 140);
        }

        // Playing indicator
        if (i === selectedDonkey) {
            ctx.fillStyle = '#2ecc71';
            ctx.font = '11px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('⭐ ACTIVE', x + cardW / 2, cardY + cardH - 15);
        }
    }

    ctx.fillStyle = '#aaa';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('← → Pick donkey  |  ENTER Confirm  |  ESC Cancel', W / 2, H - 20);
}

function updateBossRetry(dt) {
    const available = Array.from({length: DONKEYS.length}, (_, i) => i).filter(i => !bossUsedDonkeys.includes(i));
    if (justPressed('ArrowLeft') || justPressed('ArrowUp')) {
        const idx = available.indexOf(bossRetrySelection);
        bossRetrySelection = available[(idx + available.length - 1) % available.length];
    }
    if (justPressed('ArrowRight') || justPressed('ArrowDown')) {
        const idx = available.indexOf(bossRetrySelection);
        bossRetrySelection = available[(idx + 1) % available.length];
    }
    if (justPressed('Enter') || justPressed('Space')) {
        selectedDonkey = bossRetrySelection;
        bossUsedDonkeys.push(selectedDonkey);
        playerCarryHp = -1;
        initFight();
        gameState = State.FIGHT;
    }
}

function drawBossRetry() {
    ctx.fillStyle = '#1a0a2e';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#e67e22';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('💀 DONKEY DOWN!', W / 2, 50);

    const deadDef = DONKEYS[bossUsedDonkeys[bossUsedDonkeys.length - 1]];
    ctx.fillStyle = '#e74c3c';
    ctx.font = '18px monospace';
    ctx.fillText(`${deadDef.name} has fallen!`, W / 2, 85);

    const retriesLeft = bossMaxRetries - bossRetries;
    ctx.fillStyle = '#f1c40f';
    ctx.font = '16px monospace';
    ctx.fillText(`${retriesLeft} retr${retriesLeft === 1 ? 'y' : 'ies'} remaining`, W / 2, 115);

    // Show boss HP remaining
    ctx.fillStyle = '#e74c3c';
    ctx.font = '14px monospace';
    const bossHpLeft = bossSavedHp.reduce((sum, hp) => sum + Math.max(0, hp), 0);
    const bossHpMax = cpuFighters.reduce((sum, c) => sum + c.maxHp, 0);
    ctx.fillText(`Boss HP: ${bossHpLeft} / ${bossHpMax}`, W / 2, 140);

    ctx.fillStyle = '#eee';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('Choose your next donkey:', W / 2, 175);

    const available = Array.from({length: DONKEYS.length}, (_, i) => i).filter(i => !bossUsedDonkeys.includes(i));
    const cardW = DONKEYS.length > 4 ? 150 : 180;
    const cardH = 220;
    const gap = DONKEYS.length > 4 ? 10 : 20;
    const totalW = DONKEYS.length * cardW + (DONKEYS.length - 1) * gap;
    const startX = (W - totalW) / 2;
    const cardY = 195;

    for (let i = 0; i < DONKEYS.length; i++) {
        const x = startX + i * (cardW + gap);
        const def = DONKEYS[i];
        const b = donkeyBonuses[i];
        const isAvailable = available.includes(i);
        const selected = i === bossRetrySelection && isAvailable;
        const isDead = bossUsedDonkeys.includes(i);

        ctx.fillStyle = isDead ? '#0a0a0a' : selected ? '#2a2a4e' : '#151528';
        ctx.globalAlpha = isDead ? 0.4 : 1.0;
        ctx.fillRect(x, cardY, cardW, cardH);
        if (selected) {
            ctx.strokeStyle = '#f1c40f';
            ctx.lineWidth = 3;
            ctx.strokeRect(x, cardY, cardW, cardH);
        }

        // Donkey color swatch
        ctx.fillStyle = def.color;
        ctx.fillRect(x + 10, cardY + 10, cardW - 20, 40);

        // Name
        ctx.fillStyle = isDead ? '#666' : '#eee';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(def.name, x + cardW / 2, cardY + 70);

        // Stats
        ctx.font = '12px monospace';
        ctx.textAlign = 'left';
        const statX = x + 15;
        ctx.fillStyle = isDead ? '#444' : '#2ecc71';
        ctx.fillText(`HP:  ${def.hp + b.hp}`, statX, cardY + 95);
        ctx.fillStyle = isDead ? '#444' : '#e74c3c';
        ctx.fillText(`STR: ${def.damage + b.dmg}`, statX, cardY + 115);
        ctx.fillStyle = isDead ? '#444' : '#3498db';
        ctx.fillText(`SPD: ${def.speed + b.spd}`, statX, cardY + 135);

        if (isDead) {
            ctx.fillStyle = '#e74c3c';
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('☠ FALLEN', x + cardW / 2, cardY + cardH - 20);
        }

        ctx.globalAlpha = 1.0;
    }

    ctx.fillStyle = '#aaa';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('← → Pick donkey  |  ENTER to fight!', W / 2, H - 20);
}

function updateGameOver(dt) {
    if (justPressed('ArrowLeft')) selectedDonkey = (selectedDonkey + DONKEYS.length - 1) % DONKEYS.length;
    if (justPressed('ArrowRight')) selectedDonkey = (selectedDonkey + 1) % DONKEYS.length;
    if (justPressed('Enter') || justPressed('Space')) {
        // Continue as current donkey on same level
        playerCarryHp = -1;
        introTimer = 3.0;
        gameState = State.LEVEL_INTRO;
    }
    if (justPressed('Escape')) gameState = State.TITLE;
}

// Cutscene variables
let cutsceneTimer = 0;
let cutscenePhase = 0;
let cutsceneGooDrops = [];
let cutsceneGoopyDonkeys = [];
let cutsceneShip = { x: 0, y: 0 };
let cutsceneTextAlpha = 0;
let cutsceneDialogueIndex = 0;
let cutsceneAuroraAlpha = 0;
let cutsceneSkyClearAlpha = 0;

const CUTSCENE_DIALOGUE = [
    "Purple Elven Donky: You did it, warrior...",
    "Purple Elven Donky: The goo has been destroyed forever.",
    "Purple Elven Donky: Neptune is safe. All donkeys are safe.",
    "Purple Elven Donky: You are a legend among donkeys.",
    "Purple Elven Donky: Until the next adventure...",
    "THE END",
];

function updateCutscene(dt) {
    cutsceneTimer += dt;

    if (cutscenePhase === 0) {
        if (cutsceneTimer > 2.5) {
            cutscenePhase = 1;
            cutsceneGooDrops = [];
            for (let i = 0; i < 45; i++) {
                cutsceneGooDrops.push({
                    x: W / 2 - 70 + Math.random() * 140,
                    y: H - 110 + Math.random() * 50,
                    vx: -20 + Math.random() * 40,
                    vy: -40 - Math.random() * 90,
                    size: 4 + Math.random() * 8,
                    life: 1 + Math.random() * 1.8,
                });
            }
        }
    } else if (cutscenePhase === 1) {
        cutsceneSkyClearAlpha = Math.min(0.45, cutsceneSkyClearAlpha + dt * 0.15);
        for (const d of cutsceneGooDrops) {
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.life -= dt * 0.4;
            d.size *= 0.996;
        }
        if (cutsceneTimer > 5.5) cutscenePhase = 2;
    } else if (cutscenePhase === 2) {
        cutsceneSkyClearAlpha = Math.min(1, cutsceneSkyClearAlpha + dt * 0.25);
        cutsceneAuroraAlpha = Math.min(1, cutsceneAuroraAlpha + dt * 0.35);
        if (cutsceneTimer > 8.5) cutscenePhase = 3;
    } else if (cutscenePhase === 3) {
        cutsceneAuroraAlpha = Math.min(1, cutsceneAuroraAlpha + dt * 0.1);
        if (cutsceneTimer > 11) {
            cutscenePhase = 4;
            cutsceneShip = { x: W + 120, y: -80 };
        }
    } else if (cutscenePhase === 4) {
        cutsceneShip.x += (W / 2 - 90 - cutsceneShip.x) * dt * 1.6;
        cutsceneShip.y += (110 - cutsceneShip.y) * dt * 1.6;
        if (cutsceneTimer > 14) {
            cutscenePhase = 5;
            cutsceneTextAlpha = 0;
            cutsceneDialogueIndex = 0;
        }
    } else if (cutscenePhase === 5) {
        cutsceneTextAlpha = Math.min(1, cutsceneTextAlpha + dt * 2);
        if (justPressed('Enter') || justPressed('Space')) {
            cutsceneDialogueIndex++;
            cutsceneTextAlpha = 0;
            if (cutsceneDialogueIndex >= CUTSCENE_DIALOGUE.length) {
                gameState = State.VICTORY;
            }
        }
    }
}

function drawCutscene() {
    drawSpaceBackdrop('goo', cutsceneTimer);
    if (cutsceneSkyClearAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = cutsceneSkyClearAlpha;
        drawSpaceBackdrop('clear', cutsceneTimer);
        ctx.restore();
    }
    drawAurora(cutsceneAuroraAlpha, cutsceneTimer);

    const gooAlpha = cutscenePhase === 0 ? Math.max(0, 1 - cutsceneTimer / 2.5) : Math.max(0, 1 - (cutsceneTimer - 2.5) / 3.0);
    const gooScale = cutscenePhase === 0 ? 1 - cutsceneTimer * 0.12 : Math.max(0.2, 0.7 - (cutsceneTimer - 2.5) * 0.12);
    if (gooAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = gooAlpha;
        const bodyW = 150 * gooScale;
        const bodyH = 46 * gooScale;
        const gx = W / 2 - bodyW / 2;
        const gy = H - 110;
        ctx.fillStyle = '#050d05';
        ctx.fillRect(gx, gy, bodyW, bodyH);
        ctx.fillStyle = 'rgba(0,255,136,0.4)';
        ctx.fillRect(gx + bodyW * 0.2, gy + bodyH * 0.25, bodyW * 0.55, 6 * gooScale);
        for (let i = 0; i < 6; i++) {
            ctx.fillStyle = '#050d05';
            ctx.fillRect(gx + 10 + i * (bodyW / 6), gy + bodyH, 6, 12 + (i % 2) * 10);
        }
        ctx.restore();
    }

    if (cutscenePhase >= 1) {
        for (const d of cutsceneGooDrops) {
            if (d.life <= 0) continue;
            ctx.fillStyle = `rgba(0, 255, 136, ${Math.max(0, d.life * 0.25)})`;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    if (cutscenePhase >= 3) {
        const pDef = player ? player.def : DONKEYS[selectedDonkey];
        drawMiniDonkey(200, H - 175, pDef, 1.45);
        ctx.fillStyle = '#e8fcff';
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('The hero watches Neptune heal...', 230, H - 110);
    }

    if (cutscenePhase >= 4) {
        const sx = cutsceneShip.x;
        const sy = cutsceneShip.y;
        ctx.save();
        ctx.fillStyle = '#4f4f86';
        ctx.beginPath();
        ctx.ellipse(sx + 75, sy + 32, 82, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7d7dc2';
        ctx.beginPath();
        ctx.ellipse(sx + 75, sy + 22, 38, 28, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#b8f8ff';
        ctx.beginPath();
        ctx.ellipse(sx + 75, sy + 17, 18, 14, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = `rgba(155, 89, 182, ${0.25 + Math.sin(cutsceneTimer * 7) * 0.1})`;
        ctx.beginPath();
        ctx.ellipse(sx + 75, sy + 55, 48, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        const pdx = sx + 55;
        const pdy = sy + 54;
        ctx.fillStyle = '#9b59b6';
        ctx.fillRect(pdx, pdy + 16, 42, 30);
        ctx.fillRect(pdx + 8, pdy, 26, 18);
        ctx.fillStyle = '#8e44ad';
        ctx.beginPath();
        ctx.moveTo(pdx + 8, pdy + 5);
        ctx.lineTo(pdx - 6, pdy - 10);
        ctx.lineTo(pdx + 13, pdy + 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(pdx + 28, pdy + 5);
        ctx.lineTo(pdx + 43, pdy - 10);
        ctx.lineTo(pdx + 25, pdy + 2);
        ctx.fill();
        ctx.fillStyle = '#00ffcc';
        ctx.fillRect(pdx + 14, pdy + 6, 4, 4);
        ctx.fillRect(pdx + 24, pdy + 6, 4, 4);
        ctx.restore();
    }

    if (cutscenePhase === 5 && cutsceneDialogueIndex < CUTSCENE_DIALOGUE.length) {
        ctx.save();
        ctx.globalAlpha = cutsceneTextAlpha;
        const text = CUTSCENE_DIALOGUE[cutsceneDialogueIndex];
        const isLastLine = cutsceneDialogueIndex === CUTSCENE_DIALOGUE.length - 1;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(45, H - 145, W - 90, 105);
        ctx.strokeStyle = isLastLine ? '#ffd700' : '#00cccc';
        ctx.lineWidth = 2;
        ctx.strokeRect(45, H - 145, W - 90, 105);
        ctx.fillStyle = isLastLine ? '#ffd700' : '#eefcff';
        ctx.font = isLastLine ? 'bold 22px monospace' : '16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(text, W / 2, H - 92);
        ctx.fillStyle = '#9fb6d6';
        ctx.font = '11px monospace';
        ctx.fillText('ENTER to continue', W / 2, H - 58);
        ctx.restore();
    }

    if (cutscenePhase < 5) {
        ctx.fillStyle = '#9fb6d6';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        const prompts = [
            'Goo Donky dissolves...',
            'The corruption evaporates into space...',
            'Auroras bloom over Neptune...',
            'Peace returns to the moons...',
            'A familiar ship descends...',
        ];
        ctx.fillText(prompts[cutscenePhase] || '...', W / 2, H - 18);
    }
}

function updateVictory(dt) {
    titleBlink += dt;
    if (justPressed('Enter') || justPressed('Space') || justPressed('Escape')) {
        postCreditsTimer = 0;
        postCreditsPhase = 0;
        postOstrichY = -120;
        postOstrichRotation = 0;
        postOstrichLanded = false;
        postOstrichStanding = false;
        postCoughTimer = 0;
        postCoughCount = 0;
        postGooParticles = [];
        postDonkeys = [];
        postZombies = [];
        postBiteEvents = [];
        postDialogueIndex = 0;
        postTextAlpha = 0;
        gameState = State.POST_CREDITS;
    }
}

// ============================================================
// POST-CREDITS CUTSCENE: God Ostrich falls to Earth
// ============================================================
let postCreditsTimer = 0;
let postCreditsPhase = 0;
let postOstrichY = -120;
let postOstrichRotation = 0;
let postOstrichLanded = false;
let postOstrichStanding = false;
let postCoughTimer = 0;
let postCoughCount = 0;
let postGooParticles = [];
let postDonkeys = [];
let postZombies = [];
let postBiteEvents = [];
let postDialogueIndex = 0;
let postTextAlpha = 0;

const POST_CREDITS_TEXT = [
    "Meanwhile, on Earth...",
    "TO BE CONTINUED...?",
];

function updatePostCredits(dt) {
    postCreditsTimer += dt;

    // Phase 0 (0-1.5s): "Meanwhile, on Earth..." text fades in
    if (postCreditsPhase === 0) {
        postTextAlpha = Math.min(1, postCreditsTimer * 1.5);
        if (postCreditsTimer > 2.5) {
            postCreditsPhase = 1;
            postCreditsTimer = 0;
            postTextAlpha = 0;
        }
    }

    // Phase 1 (0-3s): God Ostrich falls from sky, tumbling
    if (postCreditsPhase === 1) {
        postOstrichRotation += dt * 4;
        postOstrichY += 220 * dt;
        if (postOstrichY >= H - 80 - 50) {
            postOstrichY = H - 80 - 50;
            postOstrichLanded = true;
            if (postCreditsTimer > 1.5) {
                postCreditsPhase = 2;
                postCreditsTimer = 0;
            }
        }
    }

    // Phase 2 (0-2s): Ostrich shakes and slowly stands up
    if (postCreditsPhase === 2) {
        const standProgress = Math.min(1, postCreditsTimer / 1.5);
        postOstrichRotation = (Math.PI / 2) * (1 - standProgress);
        if (postCreditsTimer > 2) {
            postOstrichStanding = true;
            postOstrichRotation = 0;
            postCreditsPhase = 3;
            postCreditsTimer = 0;
            postCoughCount = 0;
        }
    }

    // Phase 3 (0-3s): Ostrich coughs green goo onto ground
    if (postCreditsPhase === 3) {
        postCoughTimer += dt;
        if (postCoughCount === 0 && postCoughTimer > 0.8) {
            postCoughCount = 1;
            // First cough: goo splatters on ground
            for (let i = 0; i < 8; i++) {
                postGooParticles.push({
                    x: W / 2 + 30 + Math.random() * 40,
                    y: H - 80 - 5,
                    size: 3 + Math.random() * 5,
                    type: 'ground',
                });
            }
        }
        if (postCoughCount === 1 && postCoughTimer > 2.0) {
            postCoughCount = 2;
            postCreditsPhase = 4;
            postCreditsTimer = 0;
            // Spawn innocent donkeys walking by
            postDonkeys = [
                { x: -60, y: H - 80 - 55, color: '#4a90d9', earColor: '#3a70b0', speed: 60, infected: false, zombieTimer: 0, w: 40, h: 55 },
                { x: -120, y: H - 80 - 50, color: '#e67e22', earColor: '#d35400', speed: 50, infected: false, zombieTimer: 0, w: 38, h: 50 },
                { x: -200, y: H - 80 - 48, color: '#2ecc71', earColor: '#1ea055', speed: 55, infected: false, zombieTimer: 0, w: 36, h: 48 },
                { x: -280, y: H - 80 - 52, color: '#e74c3c', earColor: '#c0392b', speed: 65, infected: false, zombieTimer: 0, w: 34, h: 52 },
                { x: -360, y: H - 80 - 50, color: '#9b59b6', earColor: '#8e44ad', speed: 45, infected: false, zombieTimer: 0, w: 40, h: 50 },
            ];
        }
    }

    // Phase 4 (0-4s): Donkeys walk in, ostrich coughs on the first one
    if (postCreditsPhase === 4) {
        // Move donkeys right
        for (const d of postDonkeys) {
            if (!d.infected) {
                d.x += d.speed * dt;
            }
        }
        // When first donkey gets near ostrich, cough on it
        if (postDonkeys[0] && postDonkeys[0].x > W / 2 - 20 && !postDonkeys[0].infected && postCreditsTimer > 2) {
            postDonkeys[0].infected = true;
            postDonkeys[0].zombieTimer = 0;
            // Cough particles onto donkey
            for (let i = 0; i < 12; i++) {
                postGooParticles.push({
                    x: W / 2 + 20 + Math.random() * 30,
                    y: postDonkeys[0].y + Math.random() * 30,
                    size: 2 + Math.random() * 4,
                    type: 'spray',
                    vx: 40 + Math.random() * 60,
                    vy: -20 + Math.random() * 40,
                    life: 1.0,
                });
            }
            postCreditsPhase = 5;
            postCreditsTimer = 0;
        }
    }

    // Phase 5 (0-3s): First donkey turns green/zombie, then bites others
    if (postCreditsPhase === 5) {
        // Update spray particles
        for (let i = postGooParticles.length - 1; i >= 0; i--) {
            const p = postGooParticles[i];
            if (p.type === 'spray') {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.life -= dt;
                if (p.life <= 0) postGooParticles.splice(i, 1);
            }
        }

        // Infected donkey turns zombie over time
        const victim = postDonkeys[0];
        if (victim && victim.infected) {
            victim.zombieTimer += dt;
            // After 1.5s fully zombie, start chasing others
            if (victim.zombieTimer > 1.5 && !postZombies.includes(0)) {
                postZombies.push(0);
            }
        }

        // Move non-infected donkeys (they keep walking, unaware)
        for (let i = 1; i < postDonkeys.length; i++) {
            const d = postDonkeys[i];
            if (!d.infected) {
                d.x += d.speed * dt;
            }
        }

        // Zombie donkeys chase and bite others
        for (const zi of postZombies) {
            const zombie = postDonkeys[zi];
            if (!zombie) continue;
            // Find nearest non-infected
            let nearest = null;
            let nearIdx = -1;
            let nearDist = Infinity;
            for (let i = 0; i < postDonkeys.length; i++) {
                if (postZombies.includes(i) || postDonkeys[i].infected) continue;
                const dist = Math.abs(postDonkeys[i].x - zombie.x);
                if (dist < nearDist) { nearDist = dist; nearest = postDonkeys[i]; nearIdx = i; }
            }
            if (nearest) {
                // Chase
                const dir = nearest.x > zombie.x ? 1 : -1;
                zombie.x += dir * 120 * dt;
                // Bite when close
                if (nearDist < 25 && !nearest.infected) {
                    nearest.infected = true;
                    nearest.zombieTimer = 0;
                    postBiteEvents.push({ x: nearest.x, y: nearest.y, timer: 0.5 });
                }
            }
        }

        // Newly infected become zombies after their timer
        for (let i = 0; i < postDonkeys.length; i++) {
            const d = postDonkeys[i];
            if (d.infected && !postZombies.includes(i)) {
                d.zombieTimer += dt;
                if (d.zombieTimer > 1.0) {
                    postZombies.push(i);
                }
            }
        }

        // Update bite flash events
        for (let i = postBiteEvents.length - 1; i >= 0; i--) {
            postBiteEvents[i].timer -= dt;
            if (postBiteEvents[i].timer <= 0) postBiteEvents.splice(i, 1);
        }

        // When all donkeys are zombies, go to phase 6
        if (postDonkeys.every(d => d.infected) && postZombies.length === postDonkeys.length && postCreditsTimer > 3) {
            postCreditsPhase = 6;
            postCreditsTimer = 0;
            postTextAlpha = 0;
        }
    }

    // Phase 6: "TO BE CONTINUED...?" text
    if (postCreditsPhase === 6) {
        postTextAlpha = Math.min(1, postCreditsTimer * 0.8);
        // Zombies keep shuffling around
        for (const zi of postZombies) {
            const z = postDonkeys[zi];
            if (z) z.x += (Math.sin(postCreditsTimer * 2 + zi) * 30) * dt;
        }
        if (justPressed('Enter') || justPressed('Space') || justPressed('Escape')) {
            gameState = State.TITLE;
        }
    }
}

function drawPostCredits() {
    // Earth scene: blue sky, green ground
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H - 80);
    skyGrad.addColorStop(0, '#1a3a5c');
    skyGrad.addColorStop(1, '#4a8ab5');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H - 80);

    // Clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    for (let i = 0; i < 5; i++) {
        const cx = 80 + i * 200 + Math.sin(postCreditsTimer * 0.3 + i) * 20;
        ctx.beginPath();
        ctx.ellipse(cx, 60 + i * 15, 60 + i * 10, 20, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // Stars (faint, it's dusk)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let i = 0; i < 20; i++) {
        ctx.fillRect(50 + i * 47, 10 + (i * 37) % 80, 2, 2);
    }

    // Green grass ground
    ctx.fillStyle = '#2d5a1e';
    ctx.fillRect(0, H - 80, W, 80);
    ctx.fillStyle = '#3a7a28';
    ctx.fillRect(0, H - 80, W, 4);
    // Grass tufts
    ctx.fillStyle = '#4a8a30';
    for (let i = 0; i < 20; i++) {
        ctx.fillRect(10 + i * 50, H - 83, 8, 6);
    }

    // Phase 0: Title text
    if (postCreditsPhase === 0) {
        ctx.save();
        ctx.globalAlpha = postTextAlpha;
        ctx.fillStyle = '#eee';
        ctx.font = 'bold 36px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Meanwhile, on Earth...', W / 2, H / 2);
        ctx.restore();
        return;
    }

    // Draw goo puddles on ground
    for (const p of postGooParticles) {
        if (p.type === 'ground') {
            ctx.fillStyle = 'rgba(0, 180, 80, 0.7)';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, p.size * 1.5, p.size * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (p.type === 'spray' && p.life > 0) {
            ctx.fillStyle = `rgba(0, 200, 80, ${p.life})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Draw God Ostrich
    ctx.save();
    const ostrichX = W / 2 - 30;
    const ostrichW = 60;
    const ostrichH = 90;

    if (postCreditsPhase === 1 && !postOstrichLanded) {
        // Falling and tumbling
        ctx.translate(ostrichX + ostrichW / 2, postOstrichY + ostrichH / 2);
        ctx.rotate(postOstrichRotation);
        ctx.translate(-ostrichW / 2, -ostrichH / 2);
        // Simplified ostrich while falling
        ctx.fillStyle = '#8a6e2f';
        ctx.beginPath();
        ctx.ellipse(ostrichW / 2, ostrichH * 0.6, ostrichW * 0.4, ostrichH * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d4a87a';
        ctx.fillRect(ostrichW * 0.42, ostrichH * 0.1, ostrichW * 0.16, ostrichH * 0.35);
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(ostrichW * 0.38, 0, ostrichW * 0.24, ostrichH * 0.06);
        // Fire trail
        ctx.fillStyle = 'rgba(255, 100, 0, 0.6)';
        ctx.fillRect(ostrichW * 0.2, -20, ostrichW * 0.6, 15);
        ctx.fillStyle = 'rgba(255, 200, 0, 0.4)';
        ctx.fillRect(ostrichW * 0.3, -35, ostrichW * 0.4, 18);
    } else {
        // Landed / standing
        const standY = postOstrichStanding ? (H - 80 - ostrichH - 20) : (H - 80 - 50);
        ctx.translate(ostrichX + ostrichW / 2, standY + ostrichH / 2);
        ctx.rotate(postOstrichRotation);
        ctx.translate(-ostrichW / 2, -ostrichH / 2);

        // Body
        ctx.fillStyle = '#8a6e2f';
        ctx.beginPath();
        ctx.ellipse(ostrichW / 2, ostrichH * 0.6, ostrichW * 0.38, ostrichH * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        // White wing feathers
        ctx.fillStyle = '#f0ead0';
        ctx.beginPath();
        ctx.ellipse(ostrichW * 0.35, ostrichH * 0.58, ostrichW * 0.18, ostrichH * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        // Neck
        ctx.fillStyle = '#d4a87a';
        ctx.fillRect(ostrichW * 0.42, ostrichH * 0.12, ostrichW * 0.16, ostrichH * 0.38);
        // Head
        ctx.beginPath();
        ctx.ellipse(ostrichW * 0.5, ostrichH * 0.08, ostrichW * 0.12, ostrichH * 0.07, 0, 0, Math.PI * 2);
        ctx.fill();
        // Eye
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(ostrichW * 0.55, ostrichH * 0.07, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Beak
        ctx.fillStyle = '#e8a030';
        ctx.beginPath();
        ctx.moveTo(ostrichW * 0.62, ostrichH * 0.05);
        ctx.lineTo(ostrichW * 0.82, ostrichH * 0.08);
        ctx.lineTo(ostrichW * 0.62, ostrichH * 0.11);
        ctx.closePath();
        ctx.fill();
        // Dented crown
        ctx.fillStyle = '#c0a800';
        ctx.fillRect(ostrichW * 0.38, -2, ostrichW * 0.24, ostrichH * 0.04);
        // Legs
        ctx.fillStyle = '#b8956a';
        ctx.fillRect(ostrichW * 0.33, ostrichH * 0.78, ostrichW * 0.08, ostrichH * 0.22);
        ctx.fillRect(ostrichW * 0.58, ostrichH * 0.78, ostrichW * 0.08, ostrichH * 0.22);

        // Coughing animation
        if ((postCreditsPhase === 3 || postCreditsPhase === 4) && postCoughCount >= 1) {
            // Mouth open, green drip
            const coughPulse = Math.sin(postCreditsTimer * 12) > 0;
            if (coughPulse || postCreditsPhase === 4) {
                ctx.fillStyle = '#00cc55';
                ctx.beginPath();
                ctx.arc(ostrichW * 0.78, ostrichH * 0.09, 4, 0, Math.PI * 2);
                ctx.fill();
                // Drip
                ctx.fillStyle = 'rgba(0, 200, 80, 0.7)';
                ctx.fillRect(ostrichW * 0.76, ostrichH * 0.1, 3, 8 + Math.sin(postCreditsTimer * 5) * 3);
            }
        }
    }
    ctx.restore();

    // Impact crater (after landing)
    if (postOstrichLanded) {
        ctx.fillStyle = 'rgba(80, 60, 30, 0.4)';
        ctx.beginPath();
        ctx.ellipse(ostrichX + ostrichW / 2, H - 80, 40, 8, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw donkeys (phases 4-6)
    if (postCreditsPhase >= 4) {
        for (let i = postDonkeys.length - 1; i >= 0; i--) {
            const d = postDonkeys[i];
            ctx.save();

            // Zombie color transition
            let bodyColor = d.color;
            let earCol = d.earColor;
            if (d.infected) {
                const t = Math.min(1, d.zombieTimer / 1.0);
                // Lerp to green-grey zombie color
                const r1 = parseInt(d.color.slice(1, 3), 16);
                const g1 = parseInt(d.color.slice(3, 5), 16);
                const b1 = parseInt(d.color.slice(5, 7), 16);
                const r2 = 40, g2 = 100, b2 = 40;
                const r = Math.round(r1 + (r2 - r1) * t);
                const g = Math.round(g1 + (g2 - g1) * t);
                const b = Math.round(b1 + (b2 - b1) * t);
                bodyColor = `rgb(${r},${g},${b})`;
                earCol = `rgb(${Math.max(0, r - 30)},${Math.max(0, g - 20)},${Math.max(0, b - 20)})`;
            }

            // Body
            ctx.fillStyle = bodyColor;
            ctx.fillRect(d.x, d.y + d.h * 0.3, d.w, d.h * 0.7);
            // Head
            const headW = d.w * 0.7;
            const headH = d.h * 0.35;
            const headX = d.x + d.w * 0.15;
            const headY = d.y;
            ctx.fillRect(headX, headY, headW, headH);
            // Snout
            ctx.fillStyle = earCol;
            ctx.fillRect(headX + headW * 0.7, headY + headH * 0.5, d.w * 0.3, d.h * 0.12);
            // Ears
            ctx.fillRect(headX + headW * 0.2, headY - d.h * 0.15, d.w * 0.1, d.h * 0.17);
            ctx.fillRect(headX + headW * 0.6, headY - d.h * 0.15, d.w * 0.1, d.h * 0.17);
            // Eye
            if (d.infected && d.zombieTimer > 0.5) {
                // Zombie eyes: green glowing
                ctx.fillStyle = '#00ff44';
                ctx.fillRect(headX + headW * 0.55, headY + headH * 0.3, 5, 5);
                // Drool
                ctx.fillStyle = 'rgba(0, 200, 80, 0.6)';
                ctx.fillRect(headX + headW * 0.8, headY + headH * 0.7, 2, 6 + Math.sin(postCreditsTimer * 4 + i) * 2);
            } else {
                ctx.fillStyle = '#fff';
                ctx.fillRect(headX + headW * 0.55, headY + headH * 0.3, 5, 5);
                ctx.fillStyle = '#000';
                ctx.fillRect(headX + headW * 0.55 + 2, headY + headH * 0.3 + 1, 3, 3);
            }
            // Legs
            ctx.fillStyle = bodyColor;
            ctx.fillRect(d.x + d.w * 0.1, d.y + d.h, d.w * 0.15, d.h * 0.15);
            ctx.fillRect(d.x + d.w * 0.65, d.y + d.h, d.w * 0.15, d.h * 0.15);

            ctx.restore();
        }

        // Bite flash effects
        for (const be of postBiteEvents) {
            ctx.fillStyle = `rgba(255, 0, 0, ${be.timer})`;
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('CHOMP!', be.x + 20, be.y - 10);
        }
    }

    // Phase 6: "TO BE CONTINUED...?" text
    if (postCreditsPhase === 6) {
        ctx.save();
        ctx.globalAlpha = postTextAlpha;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, H / 2 - 50, W, 100);
        ctx.fillStyle = '#ff3333';
        ctx.font = 'bold 42px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TO BE CONTINUED...?', W / 2, H / 2 + 12);
        ctx.restore();

        ctx.fillStyle = '#999';
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Press ENTER', W / 2, H - 20);
    }

    // Phase label
    if (postCreditsPhase > 0 && postCreditsPhase < 6) {
        ctx.fillStyle = '#555';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('...', W / 2, H - 18);
    }
}

// ============================================================
// DRAW HELPERS
// ============================================================
function drawMiniDonkey(x, y, def, scale) {
    ctx.save();
    const w = def.width * scale;
    const h = def.height * scale;

    if (def.isGodOstrich) { drawMiniOstrich(x, y, def, scale); ctx.restore(); return; }
    if (def.isEvil) { drawMiniEvil(x, y, def, scale); ctx.restore(); return; }
    if (def.isGooBoss) { drawMiniGoo(x, y, def, scale); ctx.restore(); return; }
    if (def.isGooMinion) { drawMiniGooMinion(x, y, def, scale); ctx.restore(); return; }

    ctx.fillStyle = def.color;
    ctx.fillRect(x, y, w, h);
    ctx.fillRect(x + w * 0.2, y - h * 0.2, w * 0.6, h * 0.3);
    ctx.fillStyle = def.earColor;
    ctx.fillRect(x + w * 0.25, y - h * 0.35, w * 0.1, h * 0.18);
    ctx.fillRect(x + w * 0.55, y - h * 0.35, w * 0.1, h * 0.18);

    if (def.isBoss) {
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(x + w * 0.2, y - h * 0.45, w * 0.6, h * 0.08);
        for (let i = 0; i < 3; i++) ctx.fillRect(x + w * 0.25 + i * w * 0.2, y - h * 0.52, w * 0.08, h * 0.1);
    }
    ctx.restore();
}

function drawMiniOstrich(x, y, def, scale) {
    const w = def.width * scale;
    const h = def.height * scale;
    // Divine aura
    ctx.fillStyle = 'rgba(255,215,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.55, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body (brown-gold plumage)
    ctx.fillStyle = '#8a6e2f';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.6, w * 0.32, h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing feathers (white)
    ctx.fillStyle = '#f0ead0';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.35, y + h * 0.58, w * 0.15, h * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Neck
    ctx.fillStyle = '#d4a87a';
    ctx.fillRect(x + w * 0.45, y + h * 0.15, w * 0.1, h * 0.35);
    // Head
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.1, w * 0.08, h * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(x + w * 0.53, y + h * 0.09, 2, 0, Math.PI * 2);
    ctx.fill();
    // Beak
    ctx.fillStyle = '#e8a030';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.58, y + h * 0.08);
    ctx.lineTo(x + w * 0.72, y + h * 0.1);
    ctx.lineTo(x + w * 0.58, y + h * 0.12);
    ctx.closePath();
    ctx.fill();
    // Crown
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(x + w * 0.42, y - h * 0.02, w * 0.16, h * 0.04);
    ctx.fillRect(x + w * 0.45, y - h * 0.06, w * 0.04, h * 0.04);
    ctx.fillRect(x + w * 0.51, y - h * 0.07, w * 0.04, h * 0.05);
    // Legs
    ctx.fillStyle = '#b8956a';
    ctx.fillRect(x + w * 0.38, y + h * 0.78, w * 0.05, h * 0.2);
    ctx.fillRect(x + w * 0.57, y + h * 0.78, w * 0.05, h * 0.2);
    // Feet
    ctx.fillStyle = '#8a7050';
    ctx.fillRect(x + w * 0.34, y + h * 0.96, w * 0.12, h * 0.03);
    ctx.fillRect(x + w * 0.53, y + h * 0.96, w * 0.12, h * 0.03);
}

function drawMiniEvil(x, y, def, scale) {
    const w = def.width * scale;
    const h = def.height * scale;
    ctx.fillStyle = 'rgba(128,0,255,0.2)';
    ctx.fillRect(x - 5, y - 8, w + 10, h + 16);
    ctx.fillStyle = '#111111';
    ctx.fillRect(x, y, w, h);
    ctx.fillRect(x + w * 0.2, y - h * 0.2, w * 0.6, h * 0.3);
    ctx.fillStyle = '#8000ff';
    ctx.fillRect(x + w * 0.18, y - h * 0.4, w * 0.08, h * 0.22);
    ctx.fillRect(x + w * 0.65, y - h * 0.4, w * 0.08, h * 0.22);
    ctx.fillRect(x + w * 0.24, y + h * 0.35, w * 0.08, h * 0.18);
    ctx.fillRect(x + w * 0.58, y + h * 0.5, w * 0.08, h * 0.18);
    ctx.fillStyle = '#ff3366';
    ctx.fillRect(x + w * 0.35, y - h * 0.1, w * 0.1, h * 0.06);
    ctx.fillRect(x + w * 0.55, y - h * 0.1, w * 0.1, h * 0.06);
}

function drawMiniGooMinion(x, y, def, scale) {
    const w = def.width * scale;
    const h = def.height * scale;
    ctx.fillStyle = '#0a0a0a';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.15, y + h * 0.2);
    ctx.quadraticCurveTo(x + w * 0.5, y - h * 0.05, x + w * 0.85, y + h * 0.2);
    ctx.lineTo(x + w, y + h * 0.8);
    ctx.lineTo(x + w * 0.75, y + h);
    ctx.lineTo(x + w * 0.25, y + h);
    ctx.lineTo(x, y + h * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(x + w * 0.36, y + h * 0.25, w * 0.08, h * 0.08);
    ctx.fillRect(x + w * 0.56, y + h * 0.25, w * 0.08, h * 0.08);
}

function drawMiniGoo(x, y, def, scale) {
    const w = def.width * scale;
    const h = def.height * scale;
    ctx.fillStyle = 'rgba(0,255,136,0.16)';
    ctx.fillRect(x - 8, y - 10, w + 16, h + 18);
    ctx.fillStyle = '#071407';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.08, y + h * 0.35);
    ctx.quadraticCurveTo(x + w * 0.25, y + h * 0.02, x + w * 0.46, y + h * 0.12);
    ctx.quadraticCurveTo(x + w * 0.7, y - h * 0.04, x + w * 0.9, y + h * 0.18);
    ctx.lineTo(x + w, y + h * 0.82);
    ctx.lineTo(x + w * 0.75, y + h);
    ctx.lineTo(x + w * 0.24, y + h);
    ctx.lineTo(x, y + h * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(x + w * 0.34, y + h * 0.24, w * 0.1, h * 0.07);
    ctx.fillRect(x + w * 0.58, y + h * 0.24, w * 0.1, h * 0.07);
}

function drawHealthBar(x, y, w, h, hp, maxHp, color, name, flip) {
    ctx.fillStyle = '#111';
    ctx.fillRect(x, y, w, h);
    const ratio = Math.max(0, hp / maxHp);
    const hpColor = ratio > 0.5 ? color : ratio > 0.25 ? '#e67e22' : '#e74c3c';
    ctx.fillStyle = hpColor;
    if (flip) ctx.fillRect(x + w * (1 - ratio), y, w * ratio, h);
    else ctx.fillRect(x, y, w * ratio, h);
    ctx.strokeStyle = '#eee';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(name, flip ? x + w - 5 : x + 5, y - 5);
    ctx.font = '12px monospace';
    ctx.fillText(`${Math.ceil(hp)}/${maxHp}`, flip ? x + w - 5 : x + 5, y + h / 2 + 4);
}

function drawCooldown(x, y, fighter) {
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    if (fighter.def.isPlayerDonkey) {
        // Once-per-level special
        if (fighter.specialUsed) {
            ctx.fillStyle = '#666';
            ctx.fillText(`${fighter.def.specialName}: USED`, x, y);
        } else {
            ctx.fillStyle = '#ffd700';
            ctx.font = 'bold 11px monospace';
            ctx.fillText(`[SHIFT] ${fighter.def.specialName}: READY (3x DMG!)`, x, y);
        }
    } else if (fighter.specialCooldownTimer > 0) {
        ctx.fillStyle = '#e74c3c';
        ctx.fillText(`${fighter.def.specialName}: ${fighter.specialCooldownTimer.toFixed(1)}s`, x, y);
    } else {
        ctx.fillStyle = '#2ecc71';
        ctx.fillText(`${fighter.def.specialName}: READY`, x, y);
    }
}

// ============================================================
// DRAW SCREENS
// ============================================================
function drawTitle() {
    drawSpaceBackdrop('title', titleBlink);
    ctx.fillStyle = '#00cccc';
    ctx.font = 'bold 62px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DBUP', W / 2, 130);

    ctx.fillStyle = '#eefcff';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('Crashland on Neptune', W / 2, 170);

    ctx.fillStyle = '#9fdcff';
    ctx.font = '16px monospace';
    ctx.fillText('Donkys Beat Up People', W / 2, 200);

    ctx.fillStyle = '#7aa7c9';
    ctx.font = '14px monospace';
    ctx.fillText('75 levels of cosmic donkey combat await beyond Neptune.', W / 2, 228);

    ctx.fillStyle = 'rgba(0, 255, 255, 0.12)';
    ctx.fillRect(W / 2 - 210, 248, 420, 135);
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.35)';
    ctx.strokeRect(W / 2 - 210, 248, 420, 135);

    drawMiniDonkey(W / 2 - 180, 270, DONKEYS[0], 0.7);
    drawMiniDonkey(W / 2 - 60, 260, DONKEYS[1], 0.9);
    drawMiniDonkey(W / 2 + 50, 270, DONKEYS[2], 0.7);
    drawMiniDonkey(W / 2 + 140, 280, DONKEYS[3], 0.6);

    if (Math.floor(titleBlink * 2) % 2 === 0) {
        ctx.fillStyle = '#eefcff';
        ctx.font = '20px monospace';
        ctx.fillText('Press ENTER to Start', W / 2, 430);
    }

    ctx.fillStyle = '#7aa7c9';
    ctx.font = '14px monospace';
    ctx.fillText('Choose your donkey. Save Neptune. Punch the stars.', W / 2, 480);
}

function drawSelect() {
    drawSpaceBackdrop('select', titleBlink);

    ctx.fillStyle = '#00cccc';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Choose Your Neptune Donkey', W / 2, 60);

    const cardW = DONKEYS.length > 4 ? 160 : 190;
    const gap = DONKEYS.length > 4 ? 15 : 30;
    const startX = (W - (cardW * DONKEYS.length + gap * (DONKEYS.length - 1))) / 2;

    for (let i = 0; i < DONKEYS.length; i++) {
        const d = DONKEYS[i];
        const cx = startX + i * (cardW + gap);
        const cy = 90;
        const selected = i === selectedDonkey;

        ctx.fillStyle = selected ? '#14314a' : '#0d1b2a';
        ctx.fillRect(cx, cy, cardW, 320);

        if (selected) {
            ctx.strokeStyle = '#00cccc';
            ctx.lineWidth = 3;
            ctx.strokeRect(cx, cy, cardW, 320);
            ctx.fillStyle = '#00cccc';
            ctx.font = '12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('▼', cx + cardW / 2, cy - 5);
        }

        drawMiniDonkey(cx + cardW / 2 - d.width * 0.35, cy + 25, d, 0.7);

        ctx.fillStyle = d.color;
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(d.name, cx + cardW / 2, cy + 110);

        ctx.fillStyle = '#a8c6dc';
        ctx.font = '12px monospace';
        ctx.fillText(d.desc, cx + cardW / 2, cy + 130);

        ctx.textAlign = 'left';
        ctx.font = '12px monospace';
        const stats = [
            ['HP', d.hp, 140], ['SPD', d.speed, 400], ['ATK', d.damage, 18],
        ];
        let sy = cy + 155;
        for (const [label, val, max] of stats) {
            ctx.fillStyle = '#89a7ba';
            ctx.fillText(label, cx + 10, sy);
            ctx.fillStyle = '#041018';
            ctx.fillRect(cx + 45, sy - 10, 120, 12);
            ctx.fillStyle = d.color;
            ctx.fillRect(cx + 45, sy - 10, 120 * Math.min(val / max, 1), 12);
            sy += 22;
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#eefcff';
        ctx.font = '11px monospace';
        ctx.fillText('Special:', cx + cardW / 2, sy + 5);
        ctx.fillStyle = '#ffd700';
        ctx.fillText(d.specialName, cx + cardW / 2, sy + 22);
        ctx.fillStyle = '#00cccc';
        ctx.font = '10px monospace';
        ctx.fillText('Once per level | 3x DMG', cx + cardW / 2, sy + 38);
    }

    ctx.fillStyle = '#89a7ba';
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('← → to select  |  ENTER to launch  |  ESC for title', W / 2, H - 30);
}

function drawProgressBar(barX, barY, barW, barH) {
    ctx.fillStyle = '#041018';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#00cccc';
    ctx.fillRect(barX, barY, barW * ((currentLevel - 1) / MAX_LEVEL), barH);
    ctx.strokeStyle = '#4b6b80';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);
    for (const bl of [25, 50, 75]) {
        const mx = barX + barW * (bl / MAX_LEVEL);
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(mx - 1, barY - 3, 3, barH + 6);
    }
}

function drawLevelIntro() {
    const enemy = ENEMIES[currentLevel - 1];
    const isBoss = enemy.isBoss;
    const isMiniBoss = enemy.isMiniBoss;
    const theme = enemy.isGodOstrich ? 'ostrich' : enemy.isEvil ? 'evil' : enemy.isGooBoss ? 'goo' : 'regular';

    drawSpaceBackdrop(theme, titleBlink + currentLevel * 0.1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.fillRect(110, 40, W - 220, H - 110);
    ctx.strokeStyle = isBoss ? '#ffd700' : '#00cccc';
    ctx.lineWidth = 2;
    ctx.strokeRect(110, 40, W - 220, H - 110);

    ctx.fillStyle = isBoss ? '#ffd700' : '#00cccc';
    ctx.font = `bold ${isBoss ? 28 : 22}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${currentLevel} / ${MAX_LEVEL}`, W / 2, 80);

    if (isBoss) {
        let bossLabel = '⚠ BOSS FIGHT ⚠';
        if (enemy.isGodOstrich) bossLabel = '🦃 GOD OSTRICH 🦃';
        if (enemy.isEvil) bossLabel = '💀 EVIL DONKY RETURNS 💀';
        if (enemy.isGooBoss) bossLabel = '🟢 FINAL GOO BOSS 🟢';
        ctx.fillStyle = enemy.isGooBoss ? '#00ff88' : enemy.isEvil ? '#a855f7' : '#ffd700';
        ctx.font = 'bold 34px monospace';
        ctx.fillText(bossLabel, W / 2, 126);
    } else if (isMiniBoss) {
        ctx.fillStyle = '#7be9ff';
        ctx.font = 'bold 28px monospace';
        ctx.fillText('✦ COSMIC MINI-BOSS ✦', W / 2, 130);
    }

    if (currentLevel === 50) {
        drawMiniDonkey(W / 2 - 80, 175, BOSS_EVIL_DONKY, 0.92);
        drawMiniDonkey(W / 2 - 180, 205, GOO_MINION_DEF, 0.9);
        drawMiniDonkey(W / 2 + 105, 205, GOO_MINION_DEF, 0.9);
    } else {
        drawMiniDonkey(W / 2 - enemy.width * 0.5, 170, enemy, 1.0);
    }

    ctx.fillStyle = enemy.color;
    ctx.font = 'bold 26px monospace';
    const nameY = currentLevel === 50 ? 310 : 290;
    ctx.fillText(enemy.name, W / 2, nameY);

    if (currentLevel === 50) {
        ctx.fillStyle = '#00ff88';
        ctx.font = '16px monospace';
        ctx.fillText('+ 2 Goo Minions!', W / 2, nameY + 25);
    }

    ctx.font = '14px monospace';
    ctx.fillStyle = '#d7ecff';
    const statsY = nameY + 40;
    ctx.fillText(`HP: ${enemy.hp}  |  ATK: ${enemy.damage}  |  SPD: ${enemy.speed}`, W / 2, statsY);
    ctx.fillText(`Special: ${enemy.specialName} (${enemy.specialDamage} dmg)`, W / 2, statsY + 25);

    if (playerCarryHp > 0) {
        const pDef = DONKEYS[selectedDonkey];
        const bonuses = donkeyBonuses[selectedDonkey];
        ctx.fillStyle = '#7be9ff';
        ctx.font = '14px monospace';
        ctx.fillText(`Your HP: ${playerCarryHp} / ${pDef.hp + bonuses.hp}`, W / 2, statsY + 60);
    }

    drawProgressBar((W - 400) / 2, H - 80, 400, 16);
    ctx.fillStyle = '#9eb6d3';
    ctx.font = '10px monospace';
    ctx.fillText('Progress (★ = Boss)', W / 2, H - 60);
    ctx.fillStyle = '#d7ecff';
    ctx.font = '16px monospace';
    ctx.fillText('Press ENTER to fight!', W / 2, H - 30);
}

function drawFight() {
    const enemy = ENEMIES[currentLevel - 1];
    const isBoss = enemy.isBoss;
    const theme = enemy.isGodOstrich ? 'ostrich' : enemy.isEvil ? 'evil' : enemy.isGooBoss ? 'goo' : 'regular';

    drawSpaceBackdrop(theme, fightTimer);

    ctx.save();
    if (screenShakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * screenShakeAmount * 2, (Math.random() - 0.5) * screenShakeAmount * 2);
    }

    player.draw();
    for (const c of cpuFighters) c.draw();
    drawProjectiles();
    ctx.restore();

    drawHealthBar(30, 20, 300, 22, player.hp, player.maxHp, player.def.color, player.def.name, false);
    drawCooldown(30, 50, player);

    let hbY = 20;
    for (const c of cpuFighters) {
        const barW = currentLevel === 50 ? 200 : 300;
        drawHealthBar(W - barW - 30, hbY, barW, 22, c.hp, c.maxHp, c.def.color, c.def.name, true);
        hbY += 32;
    }

    ctx.fillStyle = '#eefcff';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`LVL ${currentLevel}`, W / 2, 25);
    ctx.fillStyle = '#ffd700';
    ctx.font = '12px monospace';
    ctx.fillText(`${gold}G`, W / 2, 42);
    ctx.fillStyle = '#b6cfe3';
    ctx.font = '11px monospace';
    ctx.fillText(`${Math.floor(fightTimer)}s`, W / 2, 56);

    if (isBoss) {
        let label = '👑 BOSS';
        if (enemy.isGodOstrich) label = '🦃 DIVINE';
        if (enemy.isEvil) label = '💀 VOID';
        if (enemy.isGooBoss) label = '🟢 FINAL';
        ctx.fillStyle = enemy.isGooBoss ? '#00ff88' : enemy.isEvil ? '#a855f7' : '#ffd700';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(label, W / 2, 70);
    } else if (enemy.isMiniBoss) {
        ctx.fillStyle = '#7be9ff';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('✦ MINI-BOSS', W / 2, 70);
    }

    if (roundStartTimer > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#00cccc';
        ctx.font = 'bold 64px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(roundStartTimer > 1 ? 'READY' : 'FIGHT!', W / 2, H / 2);
        ctx.fillStyle = '#eefcff';
        ctx.font = '20px monospace';
        const vsName = currentLevel === 50 ? `${BOSS_EVIL_DONKY.name} & Goo Minions` : cpuFighters[0].def.name;
        ctx.fillText(`${player.def.name}  vs  ${vsName}`, W / 2, H / 2 + 50);
    }

    if (winner) {
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(0, H / 2 - 50, W, 100);
        ctx.fillStyle = '#00cccc';
        ctx.font = 'bold 48px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('K.O.!', W / 2, H / 2 + 15);
    }

    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('← → Move | ↑ Jump | SPACE Attack | SHIFT Special', W / 2, H - 10);
}

function drawLevelClear() {
    drawSpaceBackdrop('clear', titleBlink + currentLevel);
    drawAurora(0.65, titleBlink + currentLevel);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(120, 70, W - 240, H - 140);
    ctx.strokeStyle = '#00cccc';
    ctx.lineWidth = 2;
    ctx.strokeRect(120, 70, W - 240, H - 140);

    ctx.fillStyle = '#7be9ff';
    ctx.font = 'bold 48px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL CLEAR!', W / 2, 130);

    ctx.fillStyle = '#eefcff';
    ctx.font = '22px monospace';
    ctx.fillText(`Level ${currentLevel} defeated!`, W / 2, 180);

    const enemy = ENEMIES[currentLevel - 1];
    ctx.fillStyle = enemy.color;
    ctx.font = '18px monospace';
    if (currentLevel === 50) ctx.fillText(`${BOSS_EVIL_DONKY.name} & the Goo Minions have fallen!`, W / 2, 220);
    else ctx.fillText(`${enemy.name} has fallen!`, W / 2, 220);

    const pDef = DONKEYS[selectedDonkey];
    const bonuses = donkeyBonuses[selectedDonkey];
    ctx.fillStyle = '#7be9ff';
    ctx.font = '16px monospace';
    ctx.fillText(`HP recovered to ${playerCarryHp} / ${pDef.hp + bonuses.hp}`, W / 2, 270);
    ctx.fillStyle = '#a8c6dc';
    ctx.font = '12px monospace';
    ctx.fillText('(50% of missing HP restored)', W / 2, 290);

    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`+${goldEarned}G earned!  Total: ${gold}G`, W / 2, 315);

    drawProgressBar((W - 400) / 2, 330, 400, 20);
    ctx.fillStyle = '#eefcff';
    ctx.font = '14px monospace';
    ctx.fillText(`${currentLevel} / ${MAX_LEVEL}`, W / 2, 370);

    if (currentLevel < MAX_LEVEL) {
        const next = ENEMIES[currentLevel];
        ctx.fillStyle = '#a8c6dc';
        ctx.font = '14px monospace';
        ctx.fillText('Next opponent:', W / 2, 410);
        ctx.fillStyle = next.color;
        ctx.font = 'bold 16px monospace';
        ctx.fillText(next.name, W / 2, 435);
        if (next.isBoss) {
            ctx.fillStyle = '#ffd700';
            ctx.font = '14px monospace';
            ctx.fillText('⚠ BOSS FIGHT INCOMING! ⚠', W / 2, 458);
        }
    }

    ctx.fillStyle = '#d7ecff';
    ctx.font = '16px monospace';
    ctx.fillText('Press ENTER to continue', W / 2, H - 40);
}

function drawGameOver() {
    drawSpaceBackdrop('evil', titleBlink + currentLevel);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(110, 70, W - 220, H - 140);
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.strokeRect(110, 70, W - 220, H - 140);

    ctx.fillStyle = '#ff6688';
    ctx.font = 'bold 56px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', W / 2, 160);

    ctx.fillStyle = '#eefcff';
    ctx.font = '22px monospace';
    ctx.fillText(`Defeated on Level ${currentLevel}`, W / 2, 220);

    const enemy = ENEMIES[currentLevel - 1];
    ctx.fillStyle = enemy.color;
    ctx.font = '18px monospace';
    ctx.fillText(`${enemy.name} wins!`, W / 2, 260);

    drawMiniDonkey(W / 2 - enemy.width * 0.5, 290, enemy, 1.0);

    ctx.fillStyle = '#a8c6dc';
    ctx.font = '14px monospace';
    ctx.fillText(`You made it through ${currentLevel - 1} of ${MAX_LEVEL} levels`, W / 2, 390);
    const pct = Math.round(((currentLevel - 1) / MAX_LEVEL) * 100);
    ctx.fillText(`${pct}% complete`, W / 2, 415);

    const pDef = DONKEYS[selectedDonkey];
    ctx.fillStyle = '#00cccc';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`Continue as: ${pDef.name}`, W / 2, 460);
    ctx.fillStyle = '#9fb6d6';
    ctx.font = '13px monospace';
    ctx.fillText('← → to switch donkey', W / 2, 480);

    ctx.fillStyle = '#d7ecff';
    ctx.font = '16px monospace';
    ctx.fillText('ENTER to continue  |  ESC for title', W / 2, H - 40);
}

function drawVictory() {
    drawSpaceBackdrop('clear', titleBlink);
    drawAurora(0.9, titleBlink);

    for (let i = 0; i < 30; i++) {
        const sx = (Math.sin(titleBlink * 2 + i * 0.7) + 1) * W / 2;
        const sy = (Math.cos(titleBlink * 1.5 + i * 1.1) + 1) * H / 2;
        ctx.fillStyle = `rgba(0, 255, 255, ${0.08 + Math.sin(titleBlink * 3 + i) * 0.06})`;
        ctx.fillRect(sx - 2, sy - 2, 5, 5);
    }

    ctx.fillStyle = '#00cccc';
    ctx.font = 'bold 52px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🏆 VICTORY! 🏆', W / 2, 120);

    ctx.fillStyle = '#eefcff';
    ctx.font = '20px monospace';
    ctx.fillText('All 75 levels conquered!', W / 2, 170);
    ctx.fillText('Goo Donky has been destroyed!', W / 2, 200);

    const pDef = DONKEYS[selectedDonkey];
    ctx.fillStyle = pDef.color;
    ctx.font = 'bold 24px monospace';
    ctx.fillText(`${pDef.name} is Neptune\'s champion!`, W / 2, 250);

    drawMiniDonkey(W / 2 - pDef.width * 0.7, 280, pDef, 1.4);

    ctx.fillStyle = '#a8c6dc';
    ctx.font = '14px monospace';
    ctx.fillText('Bosses defeated:', W / 2, 400);

    drawMiniDonkey(W / 2 - 220, 420, BOSS_GOD_OSTRICH, 0.55);
    drawMiniDonkey(W / 2 - 40, 420, BOSS_EVIL_DONKY, 0.55);
    drawMiniDonkey(W / 2 + 130, 416, BOSS_GOO_DONKY, 0.5);

    ctx.font = '10px monospace';
    ctx.fillStyle = BOSS_GOD_OSTRICH.color;
    ctx.fillText('God Ostrich', W / 2 - 185, 480);
    ctx.fillStyle = '#a855f7';
    ctx.fillText('Evil Donky', W / 2 - 5, 480);
    ctx.fillStyle = '#00ff88';
    ctx.fillText('Goo Donky', W / 2 + 165, 480);

    ctx.fillStyle = '#d7ecff';
    ctx.font = '16px monospace';
    ctx.fillText('Press ENTER to return to title', W / 2, H - 40);
}

// ============================================================
// GAME LOOP
// ============================================================
let lastTime = performance.now();

function gameLoop(now) {
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    dt = Math.min(dt, 0.05);

    if (hitPauseTimer > 0) { hitPauseTimer -= dt; dt = 0; }
    if (screenShakeTimer > 0) screenShakeTimer -= dt;

    switch (gameState) {
        case State.TITLE:       updateTitle(dt); break;
        case State.SELECT:      updateSelect(dt); break;
        case State.LEVEL_INTRO: updateLevelIntro(dt); break;
        case State.FIGHT:       updateFight(dt); break;
        case State.LEVEL_CLEAR: updateLevelClear(dt); break;
        case State.SHOP:        updateShop(dt); break;
        case State.BOSS_RETRY:  updateBossRetry(dt); break;
        case State.CUTSCENE:    updateCutscene(dt); break;
        case State.GAME_OVER:   updateGameOver(dt); break;
        case State.VICTORY:     updateVictory(dt); break;
        case State.POST_CREDITS: updatePostCredits(dt); break;
    }
    clearJustPressed();

    switch (gameState) {
        case State.TITLE:       drawTitle(); break;
        case State.SELECT:      drawSelect(); break;
        case State.LEVEL_INTRO: drawLevelIntro(); break;
        case State.FIGHT:       drawFight(); break;
        case State.LEVEL_CLEAR: drawLevelClear(); break;
        case State.SHOP:        drawShop(); break;
        case State.BOSS_RETRY:  drawBossRetry(); break;
        case State.CUTSCENE:    drawCutscene(); break;
        case State.GAME_OVER:   drawGameOver(); break;
        case State.VICTORY:     drawVictory(); break;
        case State.POST_CREDITS: drawPostCredits(); break;
    }

    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);

// Search bar cheat code
const searchBar = document.getElementById('searchBar');
searchBar.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
        const val = searchBar.value.trim().toLowerCase();
        if (val === 'link donky' && !elvenUnlocked) {
            elvenUnlocked = true;
            DONKEYS.push(ELVEN_DONKY_DEF);
            donkeyBonuses.push({ hp: 0, dmg: 0, spd: 0 });
            searchBar.value = '';
            searchBar.blur();
            canvas.focus();
        }
        // Level skip cheat: "yiga lvl N"
        const lvlMatch = val.match(/^yiga lvl (\d+)$/);
        if (lvlMatch) {
            const lvl = Math.max(1, Math.min(MAX_LEVEL, parseInt(lvlMatch[1])));
            currentLevel = lvl;
            playerCarryHp = -1;
            introTimer = 3.0;
            gameState = State.LEVEL_INTRO;
            searchBar.value = '';
            searchBar.blur();
            canvas.focus();
        }
    }
});
searchBar.addEventListener('keyup', (e) => { e.stopPropagation(); });
