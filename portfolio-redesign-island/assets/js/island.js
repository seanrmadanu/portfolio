/* Island, the interactive notch on computer.html.
   Timers, sample media and browser speech run within the page. macOS-only
   integrations use sample data, and sample file attachments use names only. */
(function () {
  'use strict';
  const d = document;
  const os = d.getElementById('os');
  const host = d.querySelector('[data-island]');
  if (!os || !host) return;
  const OS = window.SRMOS || null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- helpers ---------------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const glyph = (n) => '<svg class="g" viewBox="0 0 31 31" aria-hidden="true" focusable="false"><use href="#osg_' + n + '"/></svg>';
  const tile = (n, off) => '<span class="i-tile' + (off ? ' is-off' : '') + '">' + glyph(n) + '</span>';
  const ICON = {
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z" fill="currentColor"/><path d="M12 10v4.5M12 17.4v.1" stroke="#000" stroke-width="2.2" stroke-linecap="round"/></svg>',
    grid: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1.3"/><rect x="9" y="2" width="5" height="5" rx="1.3"/><rect x="2" y="9" width="5" height="5" rx="1.3"/><rect x="9" y="9" width="5" height="5" rx="1.3"/></svg>',
    home: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2l6 5.2V14H10v-4H6v4H2V7.2z"/></svg>',
    back: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 10L8 5.5 12.5 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6L8 10.5 12.5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    search: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.4 10.4L14 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    mic: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5"/><path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx="1"/><rect x="9.3" y="2.5" width="3.2" height="11" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M10 3v10L3 8zM18 3v10l-7-5z"/></svg>',
    next: '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M10 3v10l7-5zM2 3v10l7-5z"/></svg>',
    x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    capsule: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="5" width="13" height="6" rx="3"/></svg>',
    sliders: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.5h12M2 11.5h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="5.5" cy="4.5" r="2"/><circle cx="10.5" cy="11.5" r="2"/></svg>',
    radio: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2"/><path d="M4.6 4.6a4.8 4.8 0 0 0 0 6.8M11.4 4.6a4.8 4.8 0 0 1 0 6.8M2.5 2.5a7.8 7.8 0 0 0 0 11M13.5 2.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    bolt: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 1L3 9h4l-1 6 6.5-8h-4z"/></svg>'
  };
  const icon = (n) => '<span class="i-sym">' + ICON[n] + '</span>';

  const KEY = 'srm-island';
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const S = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  S.on = S.on || {}; S.set = S.set || {}; S.number = S.number || {};
  let saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 120); }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const LISTEN_NOTE = 'Listening uses your browser’s speech recognition, and some browsers send the audio to their own servers to recognise it. Island on the Mac does this on-device.';

  /* =====================================================================
     Settings: the same named settings as the Swift tools (ToolSetting),
     so the command parser can reach them.  Choices store an index.
     ===================================================================== */
  const opt = (label, aliases) => ({ label: label, aliases: aliases || [] });
  function toggle(id, tool, path, def, kw) { return { id: id, tool: tool, path: path, keywords: kw || [], type: 'toggle', def: def }; }
  function choice(id, tool, path, options, def, o) {
    o = o || {};
    return { id: id, tool: tool, path: path, keywords: o.kw || [], type: 'choice', ordered: o.ordered !== false,
             options: typeof options === 'function' ? options : options.map((x) => typeof x === 'string' ? opt(x) : opt(x[0], x[1])), def: def };
  }
  const SOUNDS = ['Glass', 'Ping', 'Pop', 'Purr', 'Tink', 'Submarine', 'Hero', 'Funk'];
  const SETTINGS = [
    toggle('awareness.callOuts', 'awareness', ['Casual call-outs'], true, ['callouts', 'greetings', 'hey yo bro']),
    toggle('awareness.knocks', 'awareness', ['Knocks & doorbells'], true, ['knock alerts', 'doorbell alerts', 'door']),
    choice('awareness.knockSensitivity', 'awareness', ['Knocks & doorbells', 'Sensitivity'],
      [['Fewer false alarms', ['strict', 'less sensitive', 'least sensitive']], ['Balanced', ['normal', 'medium', 'default']],
       ['Catch quiet knocks', ['quiet', 'quieter', 'more sensitive', 'most sensitive']]], 1, { kw: ['knock sensitivity', 'sensitive'] }),
    choice('awareness.alertSound', 'awareness', ['Alert sound'], [['None', ['silent', 'no sound']]].concat(SOUNDS), 1, { kw: ['chime'], ordered: false }),
    choice('awareness.alertSeconds', 'awareness', ['Show alert for'], ['3 s', '5 s', '8 s', '12 s'], 1, { kw: ['alert length', 'alert duration'] }),
    choice('awareness.cooldown', 'awareness', ['Ignore repeats for'], ['1.5 s', '2 s', '3 s', '5 s', '10 s'], 2, { kw: ['cooldown', 'repeat alerts'] }),
    choice('awareness.language', 'awareness', ['Speech language'],
      [['US', ['american', 'united states', 'usa']], ['UK', ['british', 'united kingdom', 'england']], ['India', ['indian']],
       ['Australia', ['australian', 'aussie']], ['Canada', ['canadian']]], 0, { kw: ['language', 'accent', 'english'], ordered: false }),

    choice('behindMe.range', 'behind-me', ['Alert when a stranger is'],
      () => [opt('Anywhere', ['any distance', 'anywhere in view'])].concat((get('behindMe.feet') ? ['10 ft', '7 ft', '4 ft'] : ['3 m', '2 m', '1.2 m']).map((l) => opt(l))),
      0, { kw: ['distance', 'range', 'how close'], ordered: false }),
    toggle('behindMe.voice', 'behind-me', ['Speak warnings'], true, ['voice', 'spoken warnings', 'talk']),
    toggle('behindMe.sound', 'behind-me', ['Play sound'], true, ['beep']),
    toggle('behindMe.feet', 'behind-me', ['Use feet'], true, ['imperial units']),
    toggle('behindMe.testMode', 'behind-me', ['Test mode (I’m a stranger)'], false, ['test mode']),
    toggle('behindMe.showKnown', 'behind-me', ['Show them in blue'], true, ['known people', 'friends']),
    choice('behindMe.tolerance', 'behind-me', ['Face matching'], [['Strict', ['stricter']], ['Normal', ['default']], ['Loose', ['looser']]], 1, { kw: ['face recognition', 'face match'] }),

    toggle('aiLimits.resetAlerts', 'ai-limits', ['Alert when a limit resets'], true, ['reset alerts']),
    choice('aiLimits.interval', 'ai-limits', ['Re-read every'], ['1 min', '5 min', '15 min', '30 min'], 1, { kw: ['refresh', 'check every'] }),

    choice('timer.focus', 'timer', ['Focus for'], ['15 min', '25 min', '30 min', '45 min', '50 min', '60 min'], 1, { kw: ['focus length', 'focus time'] }),
    choice('timer.shortBreak', 'timer', ['Short break'], ['3 min', '5 min', '10 min', '15 min'], 1),
    choice('timer.longBreak', 'timer', ['Long break'], ['10 min', '15 min', '20 min', '30 min'], 1),
    choice('timer.rounds', 'timer', ['Long break after'], ['2 rounds', '3 rounds', '4 rounds', '5 rounds', '6 rounds'], 2, { kw: ['rounds'] }),
    toggle('timer.autoContinue', 'timer', ['Start next by itself'], false, ['auto continue', 'autostart']),
    choice('timer.breakReminders', 'timer', ['Break reminders'], ['Off', '20 min', '30 min', '45 min', '60 min', '90 min'], 0, { kw: ['remind me to take breaks'] }),
    choice('timer.sound', 'timer', ['Sound'], [['None', ['silent', 'no sound']], 'Glass', 'Hero', 'Ping', 'Purr', 'Submarine'], 1, { kw: ['timer sound', 'chime'], ordered: false }),

    choice('prompter.textSize', 'prompter', ['Text size'], ['Small', ['Medium', ['normal', 'default']], 'Large', ['Huge', ['biggest', 'largest']]], 1, { kw: ['font size', 'font'] }),

    choice('audioSync.gain', 'audio-sync', ['Volume sent'], ['25%', ['50%', ['half']], '75%', ['100%', ['full']]], 3, { kw: ['stream volume', 'loudness'] }),

    choice('song-gifs.interval', 'song-gifs', ['Refresh every'], ['10 s', '15 s', '30 s', '60 s'], 1, { kw: ['visual refresh rate', 'gif rotation'] }),
    toggle('island.openAtLogin', 'island', ['Open at login'], true, ['launch at login', 'start at login', 'startup', 'login item'])
  ];
  const numberSettings = {
    'awareness.alertSeconds': [1, 60, 's', 2],
    'awareness.cooldown': [0, 300, 's', 2],
    'timer.focus': [1, 600, 'min', 5],
    'timer.shortBreak': [1, 180, 'min', 1],
    'timer.longBreak': [1, 180, 'min', 1],
    'timer.rounds': [1, 12, 'rounds', 1],
    'timer.breakReminders': [1, 480, 'min', 5],
    'prompter.textSize': [10, 60, 'pt', 4],
    'audioSync.gain': [0, 100, '%', 10],
    'song-gifs.interval': [5, 600, 's', 5]
  };
  const SET = {};
  SETTINGS.forEach((s) => { SET[s.id] = s; });
  function optionsOf(s) { return typeof s.options === 'function' ? s.options() : s.options; }
  function get(id) { const s = SET[id]; const v = S.set[id]; return v === undefined ? s.def : v; }
  function put(id, v) { S.set[id] = v; delete S.number[id]; save(); }
  function label(id) {
    const s = SET[id];
    if (Number.isFinite(S.number[id]) && numberSettings[id]) return S.number[id] + ' ' + numberSettings[id][2];
    return s.type === 'toggle' ? (get(id) ? 'On' : 'Off') : (optionsOf(s)[get(id)] || {}).label || '';
  }
  function putNumber(id, value) {
    const [min, max] = numberSettings[id];
    const fixed = clamp(value, min, max);
    S.number[id] = id === 'timer.rounds' ? Math.round(fixed) : fixed;
    save();
  }
  const num = (id) => parseFloat(label(id)) || 0;

  /* =====================================================================
     Tools
     ===================================================================== */
  const appInfo = (id) => (OS && OS.apps && OS.apps[id]) || {};
  const TOOLS = [
    { id: 'awareness', name: 'Awareness', glyph: 'ear', aliases: ['name alerts', 'listening'], live: true, def: false },
    { id: 'timer', name: 'Timer', glyph: 'timer', aliases: ['pomodoro', 'timers'], live: true, def: true },
    { id: 'prompter', name: 'Prompter', glyph: 'prompt', aliases: ['teleprompter'], live: true, def: true },
    { id: 'synctype', name: 'syncType', glyph: 'keys', aliases: ['sync type'], live: true, def: true },
    { id: 'ai-limits', name: 'AI Limits', glyph: 'gauge', aliases: ['limits', 'usage'], def: true },
    { id: 'ai-updates', name: 'AI Updates', glyph: 'bell', aliases: [], def: true },
    { id: 'behind-me', name: 'Behind Me', glyph: 'behind', aliases: ['stranger alerts', 'someone behind me'], def: false },
    { id: 'song-gifs', name: 'Song GIFs', glyph: 'cards', aliases: ['gif', 'gifs', 'visuals', 'song visuals'], def: true },
    { id: 'air-mouse', name: 'Air Mouse', glyph: 'hand', aliases: [], def: false },
    { id: 'nova', name: 'Nova', glyph: 'chat', aliases: ['voice assistant'], def: false },
    { id: 'chatresume', name: 'ChatResume', glyph: 'chat', aliases: [], def: false },
    { id: 'audio-sync', name: 'Audio Sync', glyph: 'wave', aliases: ['stream to iphone'], def: false }
  ];
  const exampleTool = { id: 'battery-warning', name: 'Battery Warning', glyph: 'bell', aliases: ['battery example'], def: false };
  if (S.batteryExample) TOOLS.push(exampleTool);
  const TOOL = {};
  TOOLS.forEach((t) => { TOOL[t.id] = t; });
  const isOn = (id) => S.on[id] === undefined ? TOOL[id].def : !!S.on[id];

  function setToolOn(id, on) {
    const t = TOOL[id];
    if (!t || isOn(id) === on) { refresh(); return; }
    if (id === 'battery-warning' && on && !S.batteryAllowed) { openPage('battery-warning', true); return; }
    S.on[id] = on; save();
    if (id === 'awareness') awareness.apply();
    if (id === 'prompter' && !on) prompter.stop();
    if (id === 'timer' && !on) timer.stop();
    if (id === 'synctype' && !on) sync.end();
    if (id === 'audio-sync' && !on) previewPhone = 'none';
    refresh();
  }

  // the one line under each tool's name: what it's doing right now
  function status(id) {
    if (!isOn(id)) return 'Off';
    switch (id) {
      case 'awareness': return awareness.status();
      case 'timer': return timer.running() ? timer.label() + ' · ' + clock(timer.left()) : 'Ready';
      case 'prompter': return prompter.active ? (prompter.following ? 'Following your voice' : 'Scrolling') : 'Ready';
      case 'synctype': return sync.picked.length ? 'Typing into ' + sync.picked.length + (sync.picked.length === 1 ? ' field' : ' fields') : 'Ready';
      case 'ai-limits': return 'Claude 34% · ChatGPT 0%';
      case 'ai-updates': return 'Watching Claude and ChatGPT';
      case 'behind-me': return 'Watching the camera';
      case 'chatresume': return 'Waiting for the limit to reset';
      case 'audio-sync': return previewPhone === 'allowed' ? 'Sending to Demo iPhone · sample' :
        previewPhone === 'pending' ? 'Demo iPhone wants to listen' : 'No demo phone connected';
      case 'battery-warning': return 'Watching sample battery level';
      case 'song-gifs': return 'Using sample visuals';
      case 'air-mouse': return 'Desktop control preview';
      case 'nova': return 'Launcher preview';
    }
    return 'On';
  }

  /* =====================================================================
     Sound: chimes for alerts and timers, and the demo music, all Web Audio
     ===================================================================== */
  const Audio = {
    ctx: null, out: null, chimeGain: null,
    vol: { music: 1, alerts: 1 },
    init() {
      if (this.ctx) return this.ctx;
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      this.ctx = new C();
      this.out = this.ctx.createDynamicsCompressor();
      this.out.connect(this.ctx.destination);
      this.chimeGain = this.ctx.createGain();
      this.chimeGain.gain.value = this.vol.alerts;
      this.chimeGain.connect(this.out);
      return this.ctx;
    },
    setVol(which, v) {
      this.vol[which] = v;
      if (which === 'alerts' && this.chimeGain) this.chimeGain.gain.value = v;
      const player = players.find((item) => item.source().id === which);
      if (player) player.gain(v);
    }
  };
  if (S.vol) Audio.vol = { ...Audio.vol, ...S.vol };
  // each named sound is a few partials with a decay; close enough to the macOS ones to tell apart
  const CHIME = {
    Glass: [[1568, 0.9, 'sine'], [2349, 0.5, 'sine']], Ping: [[1760, 0.5, 'sine']], Pop: [[600, 0.08, 'triangle']],
    Purr: [[220, 0.5, 'sawtooth', 0.12], [330, 0.4, 'triangle']], Tink: [[3136, 0.15, 'sine']],
    Submarine: [[392, 1.2, 'sine'], [588, 0.9, 'sine']], Hero: [[523, 0.35, 'triangle'], [659, 0.5, 'triangle', 0, 0.12], [784, 0.8, 'triangle', 0, 0.24]],
    Funk: [[180, 0.25, 'square', 0.1], [140, 0.3, 'square', 0.1, 0.1]]
  };
  function chime(name) {
    if (!name || name === 'None' || !CHIME[name]) return;
    const ctx = Audio.init();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    CHIME[name].forEach((p) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = t0 + (p[4] || 0);
      o.type = p[2]; o.frequency.value = p[0];
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(p[3] || 0.28, at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, at + p[1]);
      o.connect(g); g.connect(Audio.chimeGain);
      o.start(at); o.stop(at + p[1] + 0.05);
    });
  }

  /* ---------- the demo music: three short synth loops ---------- */
  const TRACKS = [
    { title: 'Notch Lights', bpm: 96, root: 57, prog: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -1, 2, 5]], hue: 205 },
    { title: 'Late Build', bpm: 84, root: 52, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [2, 5, 9, 12], [-1, 2, 5, 9]], hue: 285 },
    { title: 'Night Drive', bpm: 112, root: 55, prog: [[0, 3, 7, 12], [-2, 2, 5, 10], [-4, 0, 3, 8], [-5, -2, 2, 7]], hue: 15 }
  ];
  const MEDIA = [
    { id: 'music', name: 'Island Music', artist: 'Island synth library', first: 0 },
    { id: 'browser-audio', name: 'Browser Audio', artist: 'Demo browser tab', first: 1 },
    { id: 'studio-audio', name: 'Studio', artist: 'Studio preview', first: 2 }
  ];
  MEDIA.forEach(({ id }) => { Audio.vol[id] = Audio.vol[id] ?? 1; });
  const BARS = 16;
  const playerControls = {
    source() { return this.mediaSource; },
    seek(seconds) {
      const wasPlaying = this.playing;
      if (wasPlaying) this.pause();
      this.elapsedBefore = clamp(seconds, 0, this.dur() - 1);
      if (wasPlaying) this.play(); else paintLive();
    },
    track() { return TRACKS[this.i]; },
    dur() { return BARS * 4 * 60 / this.track().bpm; },
    elapsed() { return this.playing ? this.elapsedBefore + (Audio.ctx.currentTime - this.started) : this.elapsedBefore; },
    gain(v) { if (this.bus) this.bus.gain.setTargetAtTime(v * 0.5, Audio.ctx.currentTime, 0.05); },
    play() {
      if (this.playing) return;
      const ctx = Audio.init();
      if (!ctx) { showAlert({ sym: 'warn', title: 'No sound here', sub: 'This browser can’t play Web Audio' }); return; }
      if (ctx.state === 'suspended') ctx.resume();
      if (!this.bus) { this.bus = ctx.createGain(); this.bus.connect(Audio.out); }
      this.bus.gain.value = Audio.vol[this.source().id] * 0.5;
      this.playing = true;
      this.started = ctx.currentTime;
      this.step = Math.floor(this.elapsedBefore / (60 / this.track().bpm / 4));
      this.nextAt = ctx.currentTime + 0.05;
      clearInterval(this.timer);
      this.timer = setInterval(() => this.schedule(), 25);
      refresh();
    },
    pause() {
      if (!this.playing) return;
      this.elapsedBefore = this.elapsed();
      this.playing = false;
      clearInterval(this.timer);
      if (this.bus) { this.bus.disconnect(); this.bus = null; }
      refresh();
    },
    toggle() { if (this.playing) this.pause(); else this.play(); },
    go(i) {
      const was = this.playing;
      this.pause();
      this.i = (i + TRACKS.length) % TRACKS.length;
      if (this.source().id === 'music') { S.track = this.i; save(); }
      this.elapsedBefore = 0;
      if (was) this.play(); else refresh();
    },
    prev() { if (this.elapsed() > 3) { const was = this.playing; this.pause(); this.elapsedBefore = 0; if (was) this.play(); else refresh(); } else this.go(this.i - 1); },
    next() { this.go(this.i + 1); },
    schedule() {
      const ctx = Audio.ctx, tr = this.track(), sixteenth = 60 / tr.bpm / 4;
      if (this.elapsed() >= this.dur()) { this.next(); return; }
      while (this.nextAt < ctx.currentTime + 0.12) {
        this.note(this.step, this.nextAt, sixteenth, tr);
        this.nextAt += sixteenth;
        this.step++;
      }
    },
    note(step, at, len, tr) {
      const ctx = Audio.ctx, bus = this.bus;
      if (!bus) return;
      const bar = Math.floor(step / 16) % tr.prog.length, chord = tr.prog[bar], s = step % 16;
      const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
      const voice = (freq, type, vol, dur, a) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(vol, at + (a || 0.01));
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g); g.connect(bus);
        o.start(at); o.stop(at + dur + 0.02);
      };
      // arpeggio, up and over the octave
      const seq = [0, 1, 2, 3, 2, 1, 2, 3];
      const n = chord[seq[s % 8]] + (s >= 8 ? 12 : 0);
      voice(hz(tr.root + 12 + n), 'triangle', 0.16, len * 1.8);
      // pad on the bar
      if (s === 0) chord.forEach((c) => voice(hz(tr.root + c), 'sine', 0.05, len * 15, 0.3));
      // bass on the beat
      if (s % 4 === 0) voice(hz(tr.root - 12 + chord[0]), 'sine', 0.3, len * 3);
      // kick
      if (s % 8 === 0) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.14);
        g.gain.setValueAtTime(0.5, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
        o.connect(g); g.connect(bus); o.start(at); o.stop(at + 0.25);
      }
      // hat
      if (s % 2 === 1) {
        const b = ctx.createBuffer(1, 1200, ctx.sampleRate), ch = b.getChannelData(0);
        for (let k = 0; k < ch.length; k++) ch[k] = (Math.random() * 2 - 1) * (1 - k / ch.length);
        const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'highpass'; f.frequency.value = 7000; g.gain.value = 0.05;
        src.buffer = b; src.connect(f); f.connect(g); g.connect(bus); src.start(at);
      }
    }
  };

  const players = MEDIA.map((source, index) => Object.assign(Object.create(playerControls), {
    mediaSource: source, i: index === 0 && TRACKS[S.track] ? S.track : source.first,
    playing: false, step: 0, nextAt: 0, timer: 0, bus: null, started: 0, elapsedBefore: 0
  }));
  let mediaIndex = Math.max(0, MEDIA.findIndex((source) => source.id === S.mediaSource));
  let music = players[mediaIndex];
  const compactPlayer = () => music.playing ? music : players.find((item) => item.playing);

  const visuals = {
    frame: 0,
    favourite() { return (S.visualFavourites || {})[music.track().title]; },
    choose(i) {
      S.visualFavourites = S.visualFavourites || {};
      const key = music.track().title;
      if (this.favourite() === i) delete S.visualFavourites[key];
      else S.visualFavourites[key] = i;
      save();
      refresh();
    },
    ids() {
      const fav = this.favourite();
      const all = Array.from({ length: 5 }, (_, i) => (i + this.frame + music.i) % 5);
      return (fav == null ? all : [fav, ...all.filter((i) => i !== fav)]).slice(0, 3);
    }
  };

  /* =====================================================================
     Timer (FocusTimer): one-tap timers and Pomodoro
     ===================================================================== */
  const timer = {
    kind: null, phase: 'focus', round: 1, total: 0, endAt: 0, paused: null, waiting: null,
    running() { return !!this.kind; },
    left() { return this.paused != null ? this.paused : Math.max(0, (this.endAt - Date.now()) / 1000); },
    label() {
      if (this.kind === 'simple') return clockShort(this.total) + ' timer';
      return this.phase === 'focus' ? 'Focus ' + this.round + ' of ' + (num('timer.rounds')) : this.phase === 'short' ? 'Short break' : 'Long break';
    },
    start(secs) {
      if (!isOn('timer')) { S.on.timer = true; save(); }
      if (!Number.isFinite(secs) || secs <= 0) return;
      this.kind = 'simple'; this.total = secs; this.endAt = Date.now() + secs * 1000; this.paused = null; this.waiting = null;
      this.update();
    },
    pomodoro() {
      if (!isOn('timer')) { S.on.timer = true; save(); }
      this.kind = 'pomo'; this.round = 1; this.begin('focus');
    },
    begin(phase) {
      this.phase = phase; this.waiting = null;
      this.total = num(phase === 'focus' ? 'timer.focus' : phase === 'short' ? 'timer.shortBreak' : 'timer.longBreak') * 60;
      this.endAt = Date.now() + this.total * 1000; this.paused = null;
      this.update();
    },
    update() {
      const { kind, phase, round, total, endAt, paused, waiting } = this;
      S.timer = kind ? { kind, phase, round, total, endAt, paused, waiting } : null;
      save();
      refresh();
    },
    pause() { if (this.kind && this.paused == null) { this.paused = this.left(); this.update(); } },
    resume() { if (this.paused != null && !this.waiting) { this.endAt = Date.now() + this.paused * 1000; this.paused = null; this.update(); } },
    extend(seconds) {
      if (!this.kind || this.waiting) return;
      this.total += seconds;
      if (this.paused != null) this.paused += seconds;
      else this.endAt += seconds * 1000;
      this.update();
    },
    stop() { this.kind = null; this.paused = null; this.waiting = null; this.update(); },
    nextPhase() {
      if (this.phase === 'focus') return this.round >= num('timer.rounds') ? 'long' : 'short';
      this.round = this.phase === 'long' ? 1 : this.round + 1;
      return 'focus';
    },
    skip() { if (this.kind === 'pomo') this.begin(this.waiting || this.nextPhase()); },
    tick() {
      if (!this.kind || this.paused != null || this.waiting || this.left() > 0) return;
      chime(label('timer.sound'));
      if (this.kind === 'simple') {
        showAlert({ glyph: 'timer', title: 'Time’s up', sub: clockShort(this.total) + ' timer', secs: 6 });
        this.stop();
        return;
      }
      const next = this.nextPhase();
      const words = { focus: 'Back to focus', short: 'Take a ' + label('timer.shortBreak') + ' break', long: 'Take a ' + label('timer.longBreak') + ' break' };
      showAlert({ glyph: 'timer', title: this.phase === 'focus' ? 'Focus done' : 'Break’s over', sub: words[next], secs: 6 });
      if (get('timer.autoContinue')) this.begin(next);
      else { this.waiting = next; this.paused = 0; this.update(); }
    }
  };
  if (S.timer && isOn('timer') && ['simple', 'pomo'].includes(S.timer.kind)) {
    const { kind, phase, round, total, endAt, paused, waiting } = S.timer;
    Object.assign(timer, { kind, phase, round, total, endAt, paused, waiting });
  }
  // break reminders: count time this page is in front; five minutes away counts as a break
  const breaks = { used: 0, last: Date.now(), away: 0 };
  function breakTick() {
    const now = Date.now(), dt = (now - breaks.last) / 1000;
    breaks.last = now;
    const every = num('timer.breakReminders');
    if (!every || !isOn('timer')) { breaks.used = 0; return; }
    if (d.hidden) { breaks.away += dt; if (breaks.away > 300) breaks.used = 0; return; }
    breaks.away = 0;
    breaks.used += dt;
    if (breaks.used >= every * 60) {
      breaks.used = 0;
      chime(label('timer.sound'));
      showAlert({ glyph: 'timer', title: 'Time for a break', sub: 'You’ve been on for ' + every + ' min', secs: 6 });
    }
  }

  /* =====================================================================
     Speech: one recogniser at a time.  The Prompter outranks Awareness.
     ===================================================================== */
  const speech = {
    rec: null, owner: null, subs: {},
    claim(owner, o) { this.subs[owner] = o; this.pick(); },
    release(owner) { delete this.subs[owner]; this.pick(); },
    pick() {
      const want = this.subs.prompter ? 'prompter' : this.subs.awareness ? 'awareness' : null;
      if (want === this.owner && this.rec) return;
      this.stopRec();
      this.owner = want;
      if (want) this.startRec();
    },
    startRec() {
      const o = this.subs[this.owner];
      if (!SR || !o) return;
      const r = new SR();
      r.continuous = true; r.interimResults = true; r.lang = o.lang || 'en-US';
      r.onresult = (e) => {
        let txt = '';
        for (let k = e.resultIndex; k < e.results.length; k++) txt += e.results[k][0].transcript + ' ';
        o.onText(txt.trim());
      };
      r.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') {
          r.onend = null;
          const own = this.owner;
          this.rec = null;
          this.release(own);
          if (o.onError) o.onError(e.error);
        }
      };
      r.onend = () => {
        if (this.rec !== r) return;
        this.rec = null;
        setTimeout(() => { if (!this.rec && this.owner) this.startRec(); }, 300);
      };
      this.rec = r;
      try { r.start(); } catch (e) {}
    },
    stopRec() { const r = this.rec; this.rec = null; if (r) { r.onend = null; try { r.abort(); } catch (e) {} } }
  };
  function micBlocked(tool) {
    showAlert({ sym: 'warn', tint: '#ffcc4d', title: 'Microphone blocked', sub: tool + ' needs the microphone. Allow it in the address bar.', secs: 6 });
  }

  /* =====================================================================
     Awareness: listens for your name, "excuse me", and call-outs
     ===================================================================== */
  const LANGS = ['en-US', 'en-GB', 'en-IN', 'en-AU', 'en-CA'];
  const awareness = {
    heard: '', last: 0,
    words() {
      const own = (S.listenFor == null ? 'excuse me, Sean' : S.listenFor).split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);
      const callOuts = (S.callOutWords ?? 'hey, yo, bro').split(',').map((word) => word.trim().toLowerCase()).filter(Boolean);
      return own.concat(get('awareness.callOuts') ? callOuts : []);
    },
    status() {
      if (!SR) return 'Listening needs Chrome, Edge or Safari';
      if (speech.owner === 'prompter') return 'Paused while the Prompter listens';
      const w = this.words();
      return 'Listening for “' + (w[0] || '…') + '”';
    },
    apply() {
      if (isOn('awareness') && SR) {
        speech.claim('awareness', { lang: LANGS[get('awareness.language')] || 'en-US', onText: (t) => this.hear(t), onError: () => { S.on.awareness = false; save(); micBlocked('Awareness'); refresh(); } });
      } else speech.release('awareness');
    },
    hear(text) {
      this.heard = text;
      const live = d.querySelector('[data-live="heard"]');
      if (live) live.textContent = text ? '“' + text + '”' : '';
      const low = ' ' + text.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, ' ') + ' ';
      const hit = this.words().find((w) => low.indexOf(' ' + w + ' ') >= 0);
      const cool = num('awareness.cooldown') * 1000;
      if (hit && Date.now() - this.last > cool) {
        this.last = Date.now();
        this.callOut('Heard “' + hit + '”');
      }
    },
    callOut(sub) {
      chime(label('awareness.alertSound'));
      showAlert({ glyph: 'ear', title: 'Hey, someone’s calling you', sub: sub, secs: num('awareness.alertSeconds') });
    }
  };

  /* =====================================================================
     Prompter: the script hangs under the notch and follows your voice
     ===================================================================== */
  const SAMPLE_SCRIPT = 'Hi, I’m Sean. This is Island’s teleprompter, running in your browser. ' +
    'Read these lines out loud and the script keeps up with you, a word at a time. ' +
    'On my Mac it sits right under the camera, so I can read and still look at the lens. ' +
    'Click any word to jump to it, or stop it with the cross.';
  const prompter = {
    active: false, following: false, pos: 0, words: [], auto: 0, panel: null,
    norm: (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''),
    start() {
      if (!isOn('prompter')) { S.on.prompter = true; save(); }
      const text = (S.script == null ? SAMPLE_SCRIPT : S.script).trim();
      if (!text) { showAlert({ sym: 'warn', tint: '#ffcc4d', title: 'Nothing to read', sub: 'Type or paste a script first' }); return; }
      this.words = text.split(/\s+/);
      this.pos = 0;
      this.active = true;
      this.buildPanel();
      this.listen();
      close();
      refresh();
    },
    listen() {
      clearInterval(this.auto);
      if (SR) {
        this.following = true;
        speech.claim('prompter', { lang: LANGS[get('awareness.language')] || 'en-US', onText: (t) => this.hear(t),
          onError: () => { this.following = false; micBlocked('Prompter'); this.autoScroll(); refresh(); } });
      } else this.autoScroll();
      this.paint();
    },
    pause() {
      clearInterval(this.auto);
      speech.release('prompter');
      this.following = false;
      this.auto = 0;
      this.paint();
    },
    autoScroll() {
      this.following = false;
      clearInterval(this.auto);
      this.auto = setInterval(() => {
        if (this.pos < this.words.length) { this.pos++; this.paint(); }
        else { clearInterval(this.auto); this.auto = 0; this.paint(); }
      }, 60000 / 140);
    },
    stop() {
      if (!this.active) return;
      this.active = false; this.following = false;
      clearInterval(this.auto);
      speech.release('prompter');
      if (this.panel) { this.panel.remove(); this.panel = null; }
      refresh();
    },
    hear(text) {
      const said = text.split(/\s+/).map(this.norm).filter(Boolean).slice(-4);
      if (!said.length) return;
      const last = said[said.length - 1], prev = said[said.length - 2];
      const W = this.words.map(this.norm);
      for (let j = Math.min(W.length - 1, this.pos + 14); j >= this.pos; j--) {
        if (W[j] !== last) continue;
        if (last.length >= 5 || (prev && W[j - 1] === prev) || j === this.pos) { this.pos = j + 1; this.paint(); return; }
      }
      if (said.length < 3) return;
      for (let end = this.pos - 2; end >= Math.max(said.length - 1, this.pos - 40); end--) {
        if (said.every((word, i) => word === W[end - said.length + 1 + i])) {
          this.pos = end + 1;
          this.paint();
          return;
        }
      }
    },
    buildPanel() {
      if (this.panel) this.panel.remove();
      const p = d.createElement('div');
      p.className = 'islp';
      p.setAttribute('role', 'region');
      p.setAttribute('aria-label', 'Prompter script');
      p.innerHTML = '<div class="islp__text"></div><div class="islp__bar"><span class="islp__mode"></span>' +
        '<button type="button" class="islp__btn" data-p="listen"></button>' +
        '<button type="button" class="islp__btn" data-p="restart">Top</button>' +
        '<button type="button" class="islp__btn islp__x" data-p="stop" aria-label="Stop the Prompter">' + ICON.x + '</button></div>';
      p.querySelector('.islp__text').innerHTML = this.words.map((w, i) => '<span data-w="' + i + '">' + esc(w) + '</span>').join(' ');
      p.addEventListener('click', (e) => {
        const w = e.target.closest('[data-w]');
        if (w) { this.pos = +w.getAttribute('data-w'); this.paint(); return; }
        const b = e.target.closest('[data-p]');
        if (!b) return;
        const action = b.getAttribute('data-p');
        if (action === 'stop') this.stop();
        else if (action === 'listen') { if (this.following || this.auto) this.pause(); else this.listen(); }
        else { this.pos = 0; this.paint(); }
      });
      os.appendChild(p);
      this.panel = p;
      this.paint();
    },
    paint() {
      const p = this.panel;
      if (!p) return;
      p.style.setProperty('--p-size', (S.number['prompter.textSize'] ?? [18, 22, 28, 34][get('prompter.textSize')]) + 'px');
      p.querySelector('.islp__mode').textContent = this.following ? 'Following your voice' : this.auto ? 'Scrolling at 140 words a minute' : 'Paused';
      p.querySelector('[data-p="listen"]').textContent = this.following || this.auto ? 'Pause' : SR ? 'Listen' : 'Scroll';
      const box = p.querySelector('.islp__text');
      [].forEach.call(box.children, (s, i) => { s.className = i < this.pos ? 'is-read' : i === this.pos ? 'is-now' : ''; });
      const now = box.children[Math.min(this.pos, this.words.length - 1)];
      if (now) box.scrollTo({ top: Math.max(0, now.offsetTop - box.clientHeight * 0.3), behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  /* =====================================================================
     syncType: type once, into several fields
     ===================================================================== */
  let previewPhone = 'none';
  let behindPreview = false;
  let behindIgnored = false;
  const sync = {
    attachments: [],
    fields: [{ name: 'Messages', sent: [], draft: '' }, { name: 'Notes', sent: [], draft: '' }, { name: 'Mail', sent: [], draft: '' }],
    picked: [],
    open() {
      setToolOn('synctype', true);
      openPage('synctype', true);
      page.querySelector('[data-sy]').focus();
    },
    end() {
      this.picked = [];
      this.attachments = [];
      this.fields.forEach((field) => { field.draft = ''; });
    },
    pick(i, text) {
      const k = this.picked.indexOf(i);
      if (k >= 0) { this.picked.splice(k, 1); this.fields[i].draft = ''; }
      else { this.picked.push(i); this.fields[i].draft = text; }
      refresh();
    },
    type(text) {
      this.picked.forEach((i) => { this.fields[i].draft = text; });
      paintSync();
    },
    send() {
      const sent = this.picked.filter((i) => this.fields[i].draft.trim() || this.attachments.length);
      if (!sent.length) return false;
      sent.forEach((i) => {
        const f = this.fields[i];
        const text = [f.draft.trim(), ...this.attachments.map((name) => 'Attachment: ' + name)].filter(Boolean).join(' · ');
        f.sent = [...f.sent, text].slice(-3);
      });
      const recipients = sent.map((i) => this.fields[i].name).join(', ');
      this.end();
      close();
      showAlert({ glyph: 'keys', title: 'Sent in ' + sent.length + (sent.length === 1 ? ' demo field' : ' demo fields'), sub: recipients });
      return true;
    }
  };
  function paintSync() {
    const box = d.querySelector('.sy');
    if (!box) return;
    sync.fields.forEach((f, i) => {
      const n = box.querySelector('[data-sy="' + i + '"]');
      if (!n) return;
      const k = sync.picked.indexOf(i);
      n.setAttribute('aria-pressed', k >= 0 ? 'true' : 'false');
      n.querySelector('.sy__n').textContent = k >= 0 ? k + 1 : '';
      n.querySelector('.sy__d').textContent = f.draft;
      n.querySelector('.sy__s').innerHTML = f.sent.map((s) => '<i>' + esc(s) + '</i>').join('');
    });
    const fileNames = box.querySelector('[data-sync-files]');
    if (fileNames) fileNames.textContent = sync.attachments.join(', ');
    const st = d.querySelector('[data-live="status-synctype"]');
    if (st) st.textContent = status('synctype');
  }

  /* =====================================================================
     Weather (Los Angeles, Open-Meteo) and the glance pager
     ===================================================================== */
  const weather = {
    data: null, failed: false, loading: false,
    load() {
      if (this.data || this.loading) return;
      try {
        const c = JSON.parse(sessionStorage.getItem('srm-island-wx') || 'null');
        if (c && Date.now() - c.at < 30 * 60000) { this.data = c.data; return; }
      } catch (e) {}
      this.loading = true;
      fetch('https://api.open-meteo.com/v1/forecast?latitude=34.05&longitude=-118.24&current=temperature_2m,weather_code' +
            '&hourly=temperature_2m,weather_code&temperature_unit=fahrenheit&timezone=America%2FLos_Angeles&forecast_days=2')
        .then((r) => r.ok ? r.json() : Promise.reject(r.status))
        .then((j) => {
          this.data = j;
          try { sessionStorage.setItem('srm-island-wx', JSON.stringify({ at: Date.now(), data: j })); } catch (e) {}
        })
        .catch(() => { this.failed = true; })
        .then(() => { this.loading = false; if (view.open && view.page === 'home') paintGlance(); });
    },
    code() { return this.data && this.data.current ? this.data.current.weather_code : 0; },
    hours() {
      const j = this.data;
      if (!j || !j.hourly) return [];
      const now = (j.current.time || '').slice(0, 13);
      const i = j.hourly.time.findIndex((t) => t.slice(0, 13) === now);
      if (i < 0) return [];
      return [1, 2, 3, 4].map((k) => ({ t: j.hourly.time[i + k], temp: j.hourly.temperature_2m[i + k] })).filter((h) => h.t);
    }
  };
  function wxKind(c) {
    if (c === 0 || c === 1) return 'clear';
    if (c === 2) return 'partly';
    if (c === 3) return 'cloudy';
    if (c === 45 || c === 48) return 'fog';
    if (c >= 51 && c <= 57) return 'drizzle';
    if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
    if (c >= 95) return 'storm';
    return 'clear';
  }
  const WX_NAME = { clear: 'Clear', partly: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorms' };

  const GLANCE = ['weather', 'limits', 'reminders', 'calendar'];
  let glanceI = Math.max(0, GLANCE.indexOf(S.glance || 'weather'));
  function glanceHTML(p) {
    if (p === 'weather') {
      if (!weather.data) return '<button type="button" class="ig__msg ig__action" data-weather>' + (weather.failed ? 'Weather unavailable · Open forecast' : 'Loading the weather…') + '</button>';
      const c = weather.data.current, k = wxKind(c.weather_code);
      return '<button type="button" class="ig__wx ig__action" data-weather aria-label="Open Los Angeles weather forecast"><b class="num">' + Math.round(c.temperature_2m) + '°</b><span>' + WX_NAME[k] + '<small>Los Angeles</small></span></button>' +
        '<div class="ig__hrs">' + weather.hours().map((h) => {
          const hr = +h.t.slice(11, 13);
          return '<span><small>' + ((hr % 12) || 12) + (hr < 12 ? 'a' : 'p') + '</small>' + Math.round(h.temp) + '°</span>';
        }).join('') + '</div>';
    }
    if (p === 'limits') {
      return '<div class="ig__lim">' + [['Claude', 34, 21], ['ChatGPT', 0, 12]].map((r) =>
        '<div><b>' + r[0] + '</b><span class="ig__bar"><i style="width:' + r[1] + '%"></i></span><small>' + r[1] + '%</small>' +
        '<span class="ig__bar"><i style="width:' + r[2] + '%"></i></span><small>' + r[2] + '%</small></div>').join('') +
        '<p class="ig__tag">5h · week · sample</p></div>';
    }
    const rows = p === 'reminders'
      ? [['Ship the portfolio computer', 'today', 'ship'], ['Reply to recruiter', '', 'reply'], ['Charge AirPods', '', 'charge']]
        .filter((row) => !(S.remindersDone || []).includes(row[2]))
      : (() => {
          const h = new Date().getHours();
          const list = [[10, 'Standup'], [14, 'Design review'], [19, 'Gym']].filter((x) => x[0] > h);
          return list.length ? list.map((x) => [x[1], ((x[0] % 12) || 12) + (x[0] < 12 ? ' AM' : ' PM')]) : [];
        })();
    if (!rows.length) return '<div class="ig__msg">' + (p === 'reminders' ? 'No reminders' : 'Nothing else today') + '</div>';
    return '<ul class="ig__list">' + rows.map((r) => '<li>' + (r[2] ? '<button type="button" class="ig__done" data-reminder="' + r[2] +
      '" aria-label="Mark done: ' + esc(r[0]) + '">○</button>' : '') + '<span>' + esc(r[0]) + '</span><small>' + esc(r[1]) + '</small></li>').join('') +
      '</ul><p class="ig__tag">' + (p === 'reminders' ? 'Reminders' : 'Calendar') + ' · sample</p>';
  }
  function paintGlance() {
    const g = page.querySelector('[data-glance]');
    if (!g) return;
    g.innerHTML = '<div class="ig__pages">' + GLANCE.map((p) => '<div class="ig__panel">' + glanceHTML(p) + '</div>').join('') + '</div>';
    paintGlancePosition();
  }
  function paintGlancePosition() {
    const g = page.querySelector('[data-glance]');
    if (!g) return;
    g.style.setProperty('--glance-page', glanceI);
    Array.from(g.querySelectorAll('.ig__panel')).forEach((panel, i) => { panel.inert = i !== glanceI; });
    page.querySelectorAll('[data-gdot]').forEach((b) => {
      const selected = Number(b.getAttribute('data-gdot')) === glanceI;
      b.setAttribute('aria-selected', String(selected));
      b.setAttribute('aria-current', String(selected));
      b.tabIndex = selected ? 0 : -1;
    });
  }
  function glanceGo(i) {
    glanceI = clamp(i, 0, GLANCE.length - 1);
    S.glance = GLANCE[glanceI];
    save();
    paintGlancePosition();
  }

  /* =====================================================================
     The sky behind the clock: time of day and the weather
     ===================================================================== */
  function skyPhase(now) {
    const h = now.getHours() + now.getMinutes() / 60;
    const start = new Date(now.getFullYear(), 0, 0);
    const doy = (now - start) / 864e5;
    const c = Math.cos(2 * Math.PI * (doy + 10) / 365);
    const sr = 6.4 + 0.6 * c, ss = 18.4 - 1.5 * c;
    if (h < sr - 0.75) return { p: 'late', k: 0 };
    if (h < sr + 1.5) return { p: 'dawn', k: (h - (sr - 0.75)) / 2.25 };
    if (h < ss - 1.5) return { p: 'day', k: (h - (sr + 1.5)) / (ss - sr - 3) };
    if (h < ss + 0.75) return { p: 'dusk', k: (h - (ss - 1.5)) / 2.25 };
    return { p: 'night', k: (h - (ss + 0.75)) / (24 - ss - 0.75) };
  }
  const SKY = {
    late: ['#07080f', '#05060b', '#04050a'], night: ['#0e1636', '#0b1029', '#070a18'],
    dawn: ['#3b3266', '#7a4a5e', '#8c5434'], day: ['#2468c8', '#1d56ad', '#0f2f66'], dusk: ['#3a2f62', '#7f4352', '#8f4a2a']
  };
  const sky = {
    cv: null, raf: 0, stars: [], drops: [], clouds: [], flash: 0, shoot: null,
    attach(cv) {
      this.cv = cv;
      this.stars = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random() * 0.8, r: Math.random() * 0.9 + 0.3, ph: Math.random() * 6 }));
      this.drops = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: 0.6 + Math.random() * 0.6, ph: Math.random() * 6 }));
      this.clouds = Array.from({ length: 3 }, (_, i) => ({ x: 0.2 + i * 0.35 + Math.random() * 0.1, y: 0.15 + Math.random() * 0.25, s: 0.7 + Math.random() * 0.5, v: 0.006 + Math.random() * 0.006 }));
      this.start();
    },
    start() {
      cancelAnimationFrame(this.raf);
      const loop = (t) => { this.draw(t / 1000); if (!reduce) this.raf = requestAnimationFrame(loop); };
      this.raf = requestAnimationFrame(loop);
    },
    stop() { cancelAnimationFrame(this.raf); this.cv = null; },
    draw(t) {
      const cv = this.cv;
      if (!cv || !cv.isConnected) { this.stop(); return; }
      const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
      if (!W || !H) return;
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const ph = skyPhase(new Date()), kind = wxKind(weather.code());
      const grey = kind === 'cloudy' || kind === 'rain' || kind === 'storm' || kind === 'drizzle' || kind === 'snow' || kind === 'fog';
      const cols = SKY[ph.p];
      const lg = g.createLinearGradient(0, 0, 0, H);
      lg.addColorStop(0, cols[0]); lg.addColorStop(0.55, cols[1]); lg.addColorStop(1, cols[2]);
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
      if (grey) { g.fillStyle = ph.p === 'day' ? 'rgba(70,80,95,.55)' : 'rgba(30,34,44,.4)'; g.fillRect(0, 0, W, H); }
      const night = ph.p === 'night' || ph.p === 'late';
      // stars, twinkling; the odd shooting star
      if (night || ph.p === 'dusk') {
        const a = night ? 1 : Math.max(0, ph.k - 0.5) * 2;
        this.stars.forEach((s) => {
          g.globalAlpha = a * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.7 + s.ph))) * (grey ? 0.35 : 1);
          g.fillStyle = '#fff';
          g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, 7); g.fill();
        });
        g.globalAlpha = 1;
        if (night && !grey) {
          if (!this.shoot && Math.random() < 0.003) this.shoot = { x: Math.random() * W * 0.7 + W * 0.2, y: Math.random() * H * 0.3, t: t };
          if (this.shoot) {
            const k = (t - this.shoot.t) / 0.7;
            if (k > 1) this.shoot = null;
            else {
              const x = this.shoot.x - k * 60, y = this.shoot.y + k * 24;
              const sg = g.createLinearGradient(x, y, x + 26, y - 10);
              sg.addColorStop(0, 'rgba(255,255,255,' + (1 - k) + ')'); sg.addColorStop(1, 'rgba(255,255,255,0)');
              g.strokeStyle = sg; g.lineWidth = 1.2;
              g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y - 10); g.stroke();
            }
          }
        }
      }
      // sun or moon
      if (ph.p === 'day') {
        const x = W * (0.55 + 0.3 * ph.k), y = H * 0.2, r = 11;
        if (!grey) {
          g.save(); g.translate(x, y); g.rotate(t * 0.15);
          g.strokeStyle = 'rgba(255,240,190,.35)'; g.lineWidth = 1.4;
          for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(r + 4, 0); g.lineTo(r + 11, 0); g.stroke(); }
          g.restore();
        }
        const rg = g.createRadialGradient(x, y, 2, x, y, r + 8);
        rg.addColorStop(0, grey ? 'rgba(255,245,215,.55)' : '#fff6d4'); rg.addColorStop(0.55, grey ? 'rgba(255,240,200,.3)' : '#ffe39a'); rg.addColorStop(1, 'rgba(255,220,140,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(x, y, r + 8, 0, 7); g.fill();
      } else if (ph.p === 'dawn' || ph.p === 'dusk') {
        const k = ph.p === 'dawn' ? ph.k : 1 - ph.k;
        const x = ph.p === 'dawn' ? W * 0.15 : W * 0.85, y = H * (0.95 - 0.35 * k);
        const rg = g.createRadialGradient(x, y, 2, x, y, 18);
        rg.addColorStop(0, 'rgba(240,160,70,' + (grey ? 0.4 : 0.9) + ')'); rg.addColorStop(0.6, 'rgba(225,120,50,.45)'); rg.addColorStop(1, 'rgba(225,120,50,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill();
      } else if (ph.p === 'night') {
        const x = W * 0.82, y = H * 0.32;
        g.save();
        g.globalAlpha = grey ? 0.4 : 0.9;
        g.fillStyle = '#d9dcef';
        g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
        g.globalCompositeOperation = 'destination-out';
        g.beginPath(); g.arc(x + 4, y - 3, 7, 0, 7); g.fill();
        g.restore();
      }
      // clouds
      if (kind !== 'clear') {
        const n = kind === 'partly' ? 2 : 3;
        g.fillStyle = ph.p === 'day' ? 'rgba(235,240,248,.55)' : 'rgba(150,156,175,.38)';
        for (let i = 0; i < n; i++) {
          const c = this.clouds[i];
          const x = ((c.x + t * c.v) % 1.4 - 0.2) * W, y = c.y * H, s = c.s * 9;
          g.beginPath();
          g.arc(x, y, s, 0, 7); g.arc(x + s * 1.1, y - s * 0.4, s * 1.15, 0, 7); g.arc(x + s * 2.2, y, s * 0.9, 0, 7);
          g.rect(x, y, s * 2.2, s * 0.9);
          g.fill();
        }
      }
      // rain, drizzle, snow
      if (kind === 'rain' || kind === 'storm' || kind === 'drizzle') {
        g.strokeStyle = 'rgba(200,215,235,.5)'; g.lineWidth = 1;
        const m = kind === 'drizzle' ? 18 : this.drops.length, sp = kind === 'drizzle' ? 0.5 : 1.2;
        g.beginPath();
        for (let i = 0; i < m; i++) {
          const dr = this.drops[i], y = ((dr.y + t * dr.v * sp) % 1) * H, x = ((dr.x - t * 0.05) % 1 + 1) % 1 * W;
          g.moveTo(x, y); g.lineTo(x - 2, y + (kind === 'drizzle' ? 4 : 7));
        }
        g.stroke();
      }
      if (kind === 'snow') {
        g.fillStyle = 'rgba(255,255,255,.8)';
        this.drops.slice(0, 30).forEach((dr) => {
          const y = ((dr.y + t * dr.v * 0.12) % 1) * H, x = (dr.x * W + Math.sin(t + dr.ph) * 4);
          g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill();
        });
      }
      if (kind === 'storm') {
        if (Math.random() < 0.006) this.flash = 1;
        if (this.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + this.flash * 0.35 + ')'; g.fillRect(0, 0, W, H); this.flash -= 0.06; }
      }
      if (kind === 'fog') {
        for (let i = 0; i < 3; i++) {
          const y = H * (0.3 + i * 0.22), x = Math.sin(t * 0.2 + i) * 20;
          const fg = g.createLinearGradient(0, y - 6, 0, y + 6);
          fg.addColorStop(0, 'rgba(200,205,215,0)'); fg.addColorStop(0.5, 'rgba(200,205,215,.22)'); fg.addColorStop(1, 'rgba(200,205,215,0)');
          g.fillStyle = fg; g.fillRect(x - 20, y - 6, W + 40, 12);
        }
      }
    }
  };

  /* =====================================================================
     Command parser: a port of Island's CommandParser.swift
     ===================================================================== */
  const P = (() => {
    const stem = (w) => {
      if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
      if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
      return w;
    };
    const set = (a) => new Set(a.map(stem));
    const stopWords = set(['a', 'an', 'the', 'to', 'for', 'of', 'in', 'on', 'off', 'at', 'and', 'or', 'is', 'are', 'it', 'its', 'be', 'by',
      'i', 'im', 'me', 'my', 'you', 'your', 'please', 'pls', 'plz', 'can', 'could', 'would', 'should', 'will', 'set',
      'turn', 'switch', 'make', 'change', 'want', 'wanna', 'like', 'id', 'so', 'that', 'this', 'them', 'with', 'when',
      'now', 'just', 'jus', 'ts', 'use', 'using', 'island', 'dont', 'do', 'not', 'no', 'never', 'without', 'always',
      'enable', 'enabled', 'disable', 'disabled', 'get', 'from', 'about', 'there', 'up', 'down', 'too']);
    const offWords = set(['off', 'disable', 'disabled', 'stop', 'pause', 'dont', 'never', 'no', 'not', 'without', 'deactivate', 'mute', 'hide', 'kill', 'quit']);
    const onWords = set(['on', 'enable', 'enabled', 'start', 'resume', 'unpause', 'activate', 'use', 'using', 'always', 'unmute']);
    const openWords = set(['open', 'show', 'go', 'find', 'where', 'settings', 'setting', 'options', 'prefs', 'preferences']);
    const upWords = set(['more', 'bigger', 'larger', 'higher', 'longer', 'louder', 'increase', 'raise', 'up', 'big', 'large', 'high', 'long']);
    const downWords = set(['less', 'smaller', 'lower', 'shorter', 'quieter', 'decrease', 'reduce', 'fewer', 'down', 'small', 'low', 'short']);
    const noneLabels = new Set(['off', 'none']);
    const numberWords = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90 };
    const words = (text) => text.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}.]/gu, ' ')
      .split(' ').map((w) => w.replace(/^\.+|\.+$/g, '')).filter(Boolean);
    const stems = (text) => words(text).map(stem);
    const number = (w) => /^\d+(\.\d+)?$/.test(w) ? parseFloat(w) : (numberWords[w] ?? null);
    const find = (phrase, tokens) => {
      if (!phrase.length || phrase.length > tokens.length) return null;
      for (let s = 0; s <= tokens.length - phrase.length; s++) {
        let ok = true;
        for (let k = 0; k < phrase.length; k++) if (tokens[s + k] !== phrase[k]) { ok = false; break; }
        if (ok) return [s, s + phrase.length];
      }
      return null;
    };
    const inR = (r, i) => !!r && i >= r[0] && i < r[1];
    const disjoint = (a, b) => { for (const x of a) if (b.has(x)) return false; return true; };

    function catalog() {
      return {
        tools: TOOLS.map((t) => ({ id: t.id, name: t.name, aliases: t.aliases, isOn: isOn(t.id) })),
        settings: SETTINGS.map((s) => ({ id: s.id, toolID: s.tool, path: s.path, keywords: s.keywords, type: s.type,
          options: s.type === 'choice' ? optionsOf(s) : null, ordered: s.ordered, current: get(s.id), numeric: numberSettings[s.id] }))
      };
    }
    const toolOf = (c, id) => c.tools.find((t) => t.id === id);

    function mentionedTool(c, tokens) {
      let best = null;
      c.tools.forEach((t) => {
        [t.name, t.name.replace(/ /g, '')].concat(t.aliases).forEach((n) => {
          const r = find(stems(n), tokens);
          if (r && (r[1] - r[0]) > (best ? best.r[1] - best.r[0] : 0)) best = { id: t.id, r: r };
        });
      });
      return best;
    }
    function option(options, tokens, numbers) {
      let best = null;
      options.forEach((o, i) => {
        [o.label].concat(o.aliases).forEach((ph) => {
          const p = stems(ph);
          if (p.length === 1 && number(p[0]) != null) return;
          if (find(p, tokens) && p.length > (best ? best.len : 0)) best = { i: i, len: p.length };
        });
      });
      if (best) return best.i;
      for (const n of numbers) {
        const i = options.findIndex((o) => { const w = words(o.label)[0]; return w != null && number(w) === n; });
        if (i >= 0) return i;
      }
      return null;
    }
    function candidates(c, text) {
      const tokens = stems(text);
      const tool = mentionedTool(c, tokens);
      const tr = tool ? tool.r : null;
      const numbers = tokens.filter((_, i) => !inR(tr, i)).map(number).filter((n) => n != null);
      const out = [];
      c.settings.forEach((s) => {
        const tw = new Set(toolOf(c, s.toolID) ? stems(toolOf(c, s.toolID).name) : []);
        const phrases = s.path.concat(s.keywords).map((p) => stems(p).filter((w) => !stopWords.has(w) && !tw.has(w)));
        const own = new Set([].concat.apply([], phrases));
        const meaningful = tokens.filter((w, i) => !inR(tr, i) && !stopWords.has(w));
        const matched = new Set(meaningful.filter((w) => own.has(w)));
        if (!matched.size) return;
        let score = 2 * matched.size;
        if (phrases.some((p) => p.length >= 2 && find(p, meaningful))) score += 3;
        if (tool) { if (tool.id === s.toolID) score += 1.5; else if (s.toolID !== 'island') score -= 2; }
        const rest = tokens.filter((w, i) => !inR(tr, i) && !own.has(w));
        const restSet = new Set(rest);
        const off = !disjoint(restSet, offWords);
        const on = !off && !disjoint(restSet, onWords);
        let cmd = null;
        if (s.type === 'toggle') {
          if (off || on) cmd = { t: 'toggle', id: s.id, on: on };
          else {
            const title = stems(s.path[s.path.length - 1]).filter((w) => !stopWords.has(w) && !tw.has(w));
            const openFirst = rest.length ? openWords.has(rest[0]) : false;
            if (title.length >= 2 && title.every((w) => matched.has(w)) && !openFirst) cmd = { t: 'toggle', id: s.id, on: true };
          }
        } else {
          const pick = option(s.options, tokens, numbers);
          if (pick != null) { cmd = { t: 'choice', id: s.id, i: pick }; score += 2; }
          else if (s.numeric && numbers.length) { cmd = { t: 'number', id: s.id, value: clamp(numbers[0], s.numeric[0], s.numeric[1]) }; score += 2; }
          else if (s.numeric && Number.isFinite(S.number[s.id]) && (!disjoint(restSet, upWords) || !disjoint(restSet, downWords))) {
            cmd = { t: 'number', id: s.id, value: clamp(S.number[s.id] + s.numeric[3] * (disjoint(restSet, upWords) ? -1 : 1), s.numeric[0], s.numeric[1]) };
          }
          else if (s.ordered && s.current != null && !disjoint(restSet, upWords)) cmd = { t: 'choice', id: s.id, i: Math.min(s.current + 1, s.options.length - 1) };
          else if (s.ordered && s.current != null && !disjoint(restSet, downWords)) cmd = { t: 'choice', id: s.id, i: Math.max(s.current - 1, 0) };
          else if (off) {
            const none = s.options.findIndex((o) => noneLabels.has(o.label.toLowerCase()));
            if (none >= 0) cmd = { t: 'choice', id: s.id, i: none };
          }
        }
        out.push({ s: s, score: score, cmd: cmd });
      });
      return out.sort((a, b) => b.score - a.score);
    }

    const units = { min: 60, mins: 60, minute: 60, minutes: 60, m: 60, sec: 1, secs: 1, second: 1, seconds: 1, s: 1, hour: 3600, hours: 3600, hr: 3600, h: 3600 };
    function timerDuration(text, allowBare = true) {
      const direct = text.trim().match(/^(\d+)(?::([0-5]?\d))(?::([0-5]?\d))?$/);
      if (direct) return clamp(direct[3] == null ? Number(direct[1]) * 60 + Number(direct[2]) :
        Number(direct[1]) * 3600 + Number(direct[2]) * 60 + Number(direct[3]), 0, 86400);
      if (allowBare && /^\d+(?:\.\d+)?$/.test(text.trim())) return clamp(Math.round(Number(text) * 60), 0, 86400);
      const w = words(text.replace(/(\d)(?=[a-z])/gi, '$1 '));
      let total = 0;
      for (let i = 0; i < w.length; i++) {
        const n = number(w[i]);
        if (n != null && Object.hasOwn(units, w[i + 1])) total += n * units[w[i + 1]];
      }
      return clamp(Math.round(total), 0, 86400);
    }

    function quickTimer(text) {
      const w = words(text);
      if (!w.some((x) => x === 'timer' || x === 'timers') ||
          w.some((x) => /^(focus|break|breaks|round|rounds|reminder|reminders|sound)$/.test(x))) return 0;
      const clock = /\b\d+:\d+(?::\d+)?\b/.exec(text);
      return timerDuration(clock ? clock[0] : text, false);
    }

    function parse(text) {
      const tokens = stems(text);
      if (!tokens.length) return { none: true };
      const action = ACTIONS.find((entry) => entry.phrases.some((phrase) => phrase === words(text).join(' ')));
      if (action) return { cmd: { t: 'action', id: action.id } };
      const value = text.match(/^(?:set\s+)?(listen for|trigger words|call[- ]out words|prompter script|teleprompter script)\s+(?:(?:to|as)\s+)?(.+)$/is);
      if (value) {
        const setting = value[1].toLowerCase();
        const id = setting.includes('script') ? 'script' : setting.includes('out') ? 'callOutWords' : 'listenFor';
        return { cmd: { t: 'text', id, value: value[2].trim() } };
      }
      const secs = quickTimer(text);
      if (secs) return { cmd: { t: 'timer', secs } };
      const c = catalog();
      const all = candidates(c, text);
      const decided = all.filter((x) => x.cmd);
      if (decided.length && decided[0].score >= (all[0] ? all[0].score : 0) - 0.01) {
        const best = decided[0];
        const tied = decided.filter((x) => best.score - x.score < 1).map((x) => x.cmd);
        return tied.length === 1 ? { cmd: tied[0] } : { choices: tied };
      }
      const tool = mentionedTool(c, tokens);
      const rest = new Set(tokens.filter((_, i) => !inR(tool && tool.r, i)));
      if (tool) {
        if (!disjoint(rest, offWords)) return { cmd: { t: 'tool', id: tool.id, on: false } };
        if (!disjoint(rest, onWords)) return { cmd: { t: 'tool', id: tool.id, on: true } };
        return { cmd: { t: 'open', id: tool.id } };
      }
      if (all[0] && all[0].s.toolID !== 'island' && !disjoint(rest, openWords)) return { cmd: { t: 'open', id: all[0].s.toolID } };
      return { none: true };
    }

    const searchWords = (text) => words(text).filter((w) => { const s = stem(w); return !stopWords.has(s) && !offWords.has(s) && !onWords.has(s) && !openWords.has(s); });
    const covers = (q, hay) => q.every((w) => hay.some((h) => h.startsWith(w) || stem(h) === stem(w)));
    function searchTools(text) {
      const q = searchWords(text);
      if (!q.length) return words(text).length ? [] : TOOLS.slice();
      return TOOLS.filter((t) => [t.name, t.name.replace(/ /g, '')].concat(t.aliases).some((n) => covers(q, words(n))));
    }
    function searchSettings(text) {
      const q = searchWords(text);
      if (!q.length) return words(text).length ? [] : SETTINGS.slice();
      return SETTINGS.filter((s) => covers(q, words(crumb(s).concat(s.keywords).join(' '))));
    }
    return { parse: parse, searchTools: searchTools, searchSettings: searchSettings, words: words, timerDuration };
  })();

  const ACTIONS = [
    { id: 'timer.pause', tool: 'timer', title: 'Pause the timer', phrases: ['pause timer', 'pause the timer', 'pause pomodoro', 'hold timer'], run: () => { timer.pause(); return timer.running() ? 'Timer paused' : 'No timer is running'; } },
    { id: 'timer.resume', tool: 'timer', title: 'Resume the timer', phrases: ['resume timer', 'resume the timer', 'continue timer', 'resume pomodoro'], run: () => {
      if (!timer.running()) return 'No timer is running';
      if (timer.waiting) timer.begin(timer.waiting); else timer.resume();
      return 'Timer resumed';
    } },
    { id: 'timer.stop', tool: 'timer', title: 'Stop the timer', phrases: ['stop timer', 'stop the timer', 'cancel timer', 'end timer', 'stop pomodoro'], run: () => {
      if (!timer.running()) return 'No timer is running';
      timer.stop(); return 'Timer stopped';
    } },
    { id: 'timer.skip', tool: 'timer', title: 'Skip to the next stretch', phrases: ['skip break', 'skip focus', 'skip pomodoro'], run: () => {
      if (timer.kind !== 'pomo') return 'No Pomodoro is running';
      timer.skip(); return timer.label() + ' started';
    } },
    { id: 'timer.pomo', tool: 'timer', title: 'Start a Pomodoro', phrases: ['start pomodoro', 'start a pomodoro', 'start focus', 'begin pomodoro'], run: () => { timer.pomodoro(); return 'Focus started'; } },
    { id: 'timer.new', tool: 'timer', title: 'New timer', phrases: ['start timer', 'new timer', 'set timer', 'create timer'], run: () => openPage('timer', true) },
    { id: 'prompter.start', tool: 'prompter', title: 'Start the Prompter', phrases: ['start prompter', 'start the prompter', 'start teleprompter', 'start script', 'run script'], run: () => prompter.start() },
    { id: 'prompter.stop', tool: 'prompter', title: 'Stop the Prompter', phrases: ['stop prompter', 'stop the prompter', 'stop script', 'stop teleprompter'], run: () => {
      if (!prompter.active) return 'The Prompter isn’t running';
      prompter.stop(); return 'Prompter stopped';
    } },
    { id: 'prompter.top', tool: 'prompter', title: 'Prompter back to the top', phrases: ['restart script', 'restart prompter', 'prompter top'], run: () => {
      if (!prompter.active) return 'The Prompter isn’t running';
      prompter.pos = 0; prompter.paint(); return 'Back to the top';
    } },
    { id: 'awareness.test', tool: 'awareness', title: 'Show an Awareness test alert', phrases: ['test awareness', 'awareness test alert'], run: () => runDemo('callout') },
    { id: 'behind-me.camera', tool: 'behind-me', title: 'Show the camera preview', phrases: ['show camera', 'camera view', 'open camera', 'show camera view'],
      run: () => { behindPreview = true; openPage('behind-me', true); } },
    { id: 'behind-me.ignore', tool: 'behind-me', title: 'Ignore everyone in view', phrases: ['ignore everyone', 'ignore everyone in view'],
      run: () => { behindIgnored = true; refresh(); return 'People in the sample view are ignored'; } },
    { id: 'behind-me.unignore', tool: 'behind-me', title: 'Stop ignoring people', phrases: ['stop ignoring', 'stop ignoring people'],
      run: () => { behindIgnored = false; refresh(); return 'People in the sample view are monitored'; } },
    { id: 'air-mouse.window', tool: 'air-mouse', title: 'Open Air Mouse', phrases: ['air mouse window', 'open air mouse window'],
      run: () => { close(); if (OS) OS.open('air-mouse'); } },
    { id: 'behind-me.test', tool: 'behind-me', title: 'Show a Behind Me test alert', phrases: ['test behind me', 'test behind me alert', 'test stranger alert'], run: () => runDemo('behind') },
    { id: 'ai-limits.refresh', tool: 'ai-limits', title: 'Refresh AI limits', phrases: ['refresh limits', 'update limits', 'check limits', 'read limits'], run: () => openPage('ai-limits', true) },
    { id: 'synctype.now', tool: 'synctype', title: 'Type in several fields', phrases: ['sync type now', 'synctype now', 'type in several fields'], run: () => sync.open() }
  ];
  const actionById = new Map(ACTIONS.map((action) => [action.id, action]));

  // where a setting lives: Island › Awareness › Knocks & doorbells › Sensitivity
  function crumb(s) { return ['Island'].concat(s.tool === 'island' ? [] : [TOOL[s.tool].name]).concat(s.path); }
  function describe(cmd) {
    const s = cmd.id && SET[cmd.id], t = cmd.id && TOOL[cmd.id];
    switch (cmd.t) {
      case 'action': {
        const action = actionById.get(cmd.id);
        return action && { action: action.title, crumb: ['Island', TOOL[action.tool].name] };
      }
      case 'open': return t && { action: 'Open ' + t.name, done: 'Opened ' + t.name, crumb: ['Island', t.name] };
      case 'tool': return t && { action: 'Turn ' + t.name + (cmd.on ? ' on' : ' off'), done: t.name + ' turned ' + (cmd.on ? 'on' : 'off'), crumb: ['Island', 'Active', t.name] };
      case 'toggle': { if (!s) return null; const ti = s.path[s.path.length - 1];
        return { action: 'Turn ' + ti + (cmd.on ? ' on' : ' off'), done: ti + ' turned ' + (cmd.on ? 'on' : 'off'), crumb: crumb(s) }; }
      case 'number': {
        if (!s || !numberSettings[s.id]) return null;
        const title = s.path.at(-1), value = cmd.value + ' ' + numberSettings[s.id][2];
        return { action: 'Set ' + title + ' to ' + value, done: title + ' set to ' + value, crumb: crumb(s) };
      }
      case 'text': {
        const title = { script: 'Script', callOutWords: 'Call-out words', listenFor: 'Listen for' }[cmd.id];
        if (!title) return null;
        return { action: 'Set ' + title, done: title + ' updated', crumb: ['Island', cmd.id === 'script' ? 'Prompter' : 'Awareness', title] };
      }
      case 'choice': { if (!s) return null; const o = optionsOf(s)[cmd.i]; if (!o) return null; const ti = s.path[s.path.length - 1];
        return { action: 'Set ' + ti + ' to ' + o.label, done: ti + ' set to ' + o.label, crumb: crumb(s) }; }
      case 'timer': return { action: 'Start a ' + clockShort(cmd.secs) + ' timer', done: clockShort(cmd.secs) + ' timer started', crumb: ['Island', 'Timer'] };
    }
    return null;
  }
  function run(cmd) {
    const text = describe(cmd);
    if (!text) return;
    browse.close(true);
    switch (cmd.t) {
      case 'action': {
        const result = actionById.get(cmd.id).run();
        if (result) showAlert({ sym: 'check', title: result, crumb: text.crumb });
        return;
      }
      case 'open': openPage(cmd.id, true); return;
      case 'tool': setToolOn(cmd.id, cmd.on); break;
      case 'toggle': put(cmd.id, cmd.on); afterSet(cmd.id); break;
      case 'choice': put(cmd.id, cmd.i); afterSet(cmd.id); break;
      case 'number': putNumber(cmd.id, cmd.value); afterSet(cmd.id); break;
      case 'text': S[cmd.id] = cmd.value; save(); pageKey = ''; refresh(); break;
      case 'timer': timer.start(cmd.secs); break;
    }
    showAlert({ sym: 'check', title: text.done, crumb: text.crumb, secs: 4.5 });
  }
  function afterSet(id) {
    if (id === 'awareness.language' && isOn('awareness')) { speech.release('awareness'); awareness.apply(); }
    if (id === 'prompter.textSize') prompter.paint();
    refresh();
  }

  /* =====================================================================
     Alerts and notifications
     ===================================================================== */
  const alerts = { now: null, queue: [], timer: 0, notes: [] };
  function showAlert(a) {
    a.at = new Date();
    alerts.notes.unshift(a);
    alerts.notes = alerts.notes.slice(0, 20);
    pageKey = '';
    alerts.queue.push(a);
    nextAlert();
  }
  function nextAlert() {
    if (alerts.now || view.open || quit) { refresh(); return; }
    const a = alerts.queue.shift();
    if (!a) { refresh(); return; }
    alerts.now = a;
    clearTimeout(alerts.timer);
    alerts.timer = setTimeout(dismissAlert, (a.secs || 4) * 1000);
    refresh();
    live.textContent = a.title + (a.sub ? '. ' + a.sub : '');
  }
  function dismissAlert() {
    clearTimeout(alerts.timer);
    alerts.now = null;
    refresh();
    setTimeout(nextAlert, 350);
  }
  function crumbHTML(parts) {
    return '<span class="i-crumb">' + parts.map((p, i) => i === parts.length - 1 ? '<b>' + esc(p) + '</b>' : esc(p)).join('<i>›</i>') + '</span>';
  }
  function alertIcon(a, small) {
    if (a.glyph) return tile(a.glyph);
    return '<span class="i-sym i-sym--big" style="color:' + (a.tint || '#fff') + '">' + ICON[a.sym || 'check'] + '</span>';
  }

  /* =====================================================================
     The island element
     ===================================================================== */
  host.className = 'isl';
  host.innerHTML =
    '<button class="isl__notch" type="button" aria-label="Island" aria-expanded="false"><span class="isl__cam" aria-hidden="true"></span></button>' +
    '<div class="isl__compact" aria-hidden="true"><span class="isl__cl"></span><span class="isl__cr"></span></div>' +
    '<div class="isl__alert" role="status"></div>' +
    '<div class="isl__body" role="region" aria-label="Island"><div class="isl__bar"></div><div class="isl__page"></div></div>';
  const notch = host.querySelector('.isl__notch');
  const compactL = host.querySelector('.isl__cl'), compactR = host.querySelector('.isl__cr');
  const alertBox = host.querySelector('.isl__alert');
  const body = host.querySelector('.isl__body');
  const bar = host.querySelector('.isl__bar');
  const page = host.querySelector('.isl__page');
  const live = d.createElement('div');
  live.className = 'sr-only'; live.setAttribute('aria-live', 'polite');
  os.appendChild(live);

  const view = { open: false, page: 'home', listOpen: false, notesOpen: false, stick: false, sizeKey: '' };
  let quit = false;
  const NOTCH_W = () => innerWidth < 761 ? 120 : 180;
  const BAND = 30;

  function mode() {
    if (quit) return 'collapsed';
    if (view.open) return 'page';
    if (alerts.now) return 'alert';
    if (timer.running() || compactPlayer() || prompter.active) return 'compact';
    return 'collapsed';
  }

  function size(m) {
    const nw = NOTCH_W(), vw = innerWidth - 12;
    if (m === 'compact') return [nw + 84, BAND];
    if (m === 'alert') return [Math.min(vw, Math.max(nw + 150, alerts.now && alerts.now.crumb ? 480 : 400)), BAND + 62];
    if (m === 'page') {
      const w = Math.min(vw, 660);
      page.style.width = w + 'px';
      const h = Math.min(innerHeight - 40, BAND + page.scrollHeight);
      return [w, h];
    }
    return [nw, BAND];
  }

  // only what changed: an input inside the page keeps its focus and caret
  function refresh() {
    const m = mode();
    host.setAttribute('data-mode', m);
    notch.setAttribute('aria-expanded', view.open ? 'true' : 'false');
    paintCompact(m);
    paintAlert(m);
    if (view.open) paintPage();
    const s = size(m);
    host.style.width = s[0] + 'px';
    host.style.height = s[1] + 'px';
    paintLive();
    if (window.SRMOS) window.SRMOS.islandMode = m;
  }

  function paintCompact(m) {
    if (m !== 'compact') return;
    if (timer.running()) {
      const k = timer.total ? timer.left() / timer.total : 0;
      compactL.innerHTML = '<svg class="isl__ring" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><circle cx="10" cy="10" r="8" pathLength="100" style="stroke-dasharray:' + (k * 100).toFixed(1) + ' 100"/></svg>';
      compactR.innerHTML = '<span class="num" data-live="countdown">' + clock(timer.left()) + '</span>';
    } else if (prompter.active) {
      compactL.innerHTML = tile('prompt');
      compactR.innerHTML = '<span class="isl__dot"></span>';
    } else {
      const player = compactPlayer();
      compactL.innerHTML = '<span class="isl__art isl__art--s" style="--h:' + player.track().hue + '"><svg class="isl__prog" viewBox="0 0 52 52" aria-hidden="true"><rect x="1.5" y="1.5" width="49" height="49" rx="12" pathLength="100" data-live="compact-prog"/></svg></span>';
      compactR.innerHTML = '<span class="isl__bars"><i></i><i></i><i></i><i></i></span>';
    }
  }
  function paintAlert(m) {
    if (m !== 'alert' || !alerts.now) return;
    const a = alerts.now;
    const key = a.at.getTime() + a.title;
    if (alertBox.getAttribute('data-k') === key) return;
    alertBox.setAttribute('data-k', key);
    alertBox.innerHTML = '<span class="isl__aic">' + alertIcon(a) + '</span><span class="isl__atx"><b>' + esc(a.title) + '</b>' +
      (a.crumb ? crumbHTML(a.crumb) : a.sub ? '<span>' + esc(a.sub) + '</span>' : '') + '</span>';
  }

  /* ---------- the page: home or a tool ---------- */
  function paintBar() {
    const p = view.page;
    const title = p === 'home' ? '' : p === 'make' ? 'Make a tool' : TOOL[p].name;
    const key = p;
    if (bar.getAttribute('data-k') === key) return;
    bar.setAttribute('data-k', key);
    bar.innerHTML = '<div class="isl__bl">' + (p !== 'home' ? '<button type="button" class="i-btn" data-a="browse" aria-label="Back to tools">' + ICON.back + '</button>' : '') +
      '<span class="isl__title">' + esc(title) + '</span></div>' +
      '<div class="isl__br">' + (p !== 'home' ? '<button type="button" class="i-btn" data-a="home" aria-label="Home">' + ICON.home + '</button>' : '') +
      '<button type="button" class="i-btn" data-a="browse" aria-label="Search and browse tools">' + ICON.grid + '</button></div>';
  }

  // structural render; skipped when nothing structural changed, so typing isn't interrupted
  let pageKey = '';
  function paintPage() {
    paintBar();
    const key = structKey();
    if (key === pageKey) return;
    pageKey = key;
    const ae = d.activeElement;
    const k = ae && page.contains(ae) ? ae.getAttribute('data-k') : null;
    const selection = k && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
    const oldList = page.querySelector('.it__list,.it__notes.is-full');
    const listTop = oldList ? oldList.scrollTop : 0;
    const oldPage = page.getAttribute('data-page');
    const oldSettings = new Map(Array.from(page.querySelectorAll('[data-setting] .i-chips'), (row) =>
      [row.closest('[data-setting]').getAttribute('data-setting'), row.scrollLeft]));
    const pageTop = oldPage === view.page ? page.scrollTop : 0;
    page.setAttribute('data-page', view.page);
    page.innerHTML = view.page === 'home' ? homeHTML() : view.page === 'make' ? makeHTML() : toolHTML(view.page);
    if (view.page === 'home') {
      paintGlance();
      const cv = page.querySelector('canvas');
      if (cv) sky.attach(cv);
      const labels = page.querySelectorAll('.im__title,.im__artist');
      requestAnimationFrame(() => {
        labels.forEach((label) => {
          const overhang = label.firstElementChild.scrollWidth - label.clientWidth;
          label.style.setProperty('--marquee-offset', -overhang + 'px');
          label.classList.toggle('is-overwide', overhang > 2);
        });
      });
    } else sky.stop();
    if (view.page === 'synctype') paintSync();
    page.scrollTop = pageTop;
    const list = page.querySelector('.it__list,.it__notes.is-full');
    if (list) list.scrollTop = listTop;
    if (oldPage === view.page) page.querySelectorAll('[data-setting] .i-chips').forEach((row) => {
      row.scrollLeft = oldSettings.get(row.closest('[data-setting]').getAttribute('data-setting')) || 0;
    });
    if (k) {
      const n = page.querySelector('[data-k="' + k + '"]');
      if (n) { n.focus({ preventScroll: true }); if (selection) n.setSelectionRange(...selection); }
    }
  }
  function structKey() {
    const p = view.page;
    const parts = [p, view.listOpen, view.notesOpen, alerts.notes.length, music.playing, music.i, mediaIndex,
      visuals.favourite(), (S.likes || {})[trackKey()], S.front, timer.running(), prompter.active, previewPhone, behindPreview, behindIgnored, S.batteryExample, S.batteryAllowed, TOOLS.map((t) => +isOn(t.id)).join('')];
    if (p !== 'home') parts.push(JSON.stringify(S.set), JSON.stringify(S.number), timer.kind, timer.phase, timer.paused != null, timer.waiting, prompter.active, sync.picked.join(), SR ? speech.owner : '');
    return parts.join('|');
  }

  function sw(on, data, lab) {
    return '<button type="button" class="i-sw" role="switch" aria-checked="' + on + '" ' + data + ' aria-label="' + esc(lab) + '"><i></i></button>';
  }
  function front() {
    return TOOL[S.front] ? S.front : (TOOLS.find((t) => isOn(t.id)) || TOOLS[0]).id;
  }

  function homeHTML() {
    const now = new Date();
    let h = '<div class="ih">';
    // clock
    h += '<div class="ih__clock"><div class="ih__sky"><canvas aria-hidden="true"></canvas>' +
      '<div class="ih__time"><b class="num" data-live="hm">' + hm(now) + '</b><span><i class="num" data-live="sec">' + sec(now) + '</i><i data-live="ampm">' + ampm(now) + '</i></span></div>' +
      '<div class="ih__date" data-live="date">' + esc(dateStr(now)) + '</div></div>' +
      '<div class="ig" data-glance aria-live="polite"></div></div>';
    h += '<div class="ih__div"><span class="ig__dots" role="tablist" aria-label="Glance">' + GLANCE.map((g, i) =>
      '<button type="button" role="tab" data-gdot="' + i + '" aria-label="' + g + '" aria-current="' + (i === glanceI) + '"></button>').join('') + '</span></div>';
    // active
    h += '<div class="ih__tasks"><div class="ih__head"><span class="i-h">' + (view.notesOpen ? 'Notifications' : 'Active') + '</span>' +
      (view.listOpen || view.notesOpen ? '<button type="button" class="i-mini" data-a="closelist" aria-label="Close the list">' + ICON.up + '</button>'
                                       : '<button type="button" class="i-mini" data-a="list" aria-label="Show every tool">' + ICON.down + '</button>') + '</div>';
    if (view.notesOpen) h += notesHTML(true);
    else {
      const f = front();
      const others = TOOLS.filter((t) => t.id !== f).sort((a, b) => Number(isOn(b.id)) - Number(isOn(a.id)) || a.name.localeCompare(b.name));
      if (view.listOpen) h += '<div class="it__list">' + toolCard(TOOL[f], true) + others.map((t) => toolCard(t, true)).join('') + '</div>';
      else h += toolCard(TOOL[f], false) + notesHTML(false);
    }
    h += '</div><div class="ih__div ih__div--2"></div>';
    return h + '<div class="ih__media">' + mediaHTML() + '</div></div>';
  }

  function toolCard(t, expanded) {
    return '<div class="' + (expanded ? 'it__row' : 'it__card') + '"><button type="button" class="it__icon" data-tool="' + t.id + '" aria-label="Open ' + esc(t.name) + ' settings">' +
      tile(t.glyph, !isOn(t.id)) + '</button><button type="button" class="it__open" data-pick-tool="' + t.id + '" aria-expanded="' + expanded + '">' +
      '<span><b>' + esc(t.name) + '</b><small data-live="status-' + t.id + '">' + esc(status(t.id)) + '</small></span></button>' +
      sw(isOn(t.id), 'data-sw="' + t.id + '"', t.name) + '</div>';
  }

  function transportHTML() {
    return '<div class="im__btns"><button type="button" data-m="prev" aria-label="Previous">' + ICON.prev + '</button>' +
      '<button type="button" data-m="play" aria-label="' + (music.playing ? 'Pause' : 'Play') + '">' + (music.playing ? ICON.pause : ICON.play) + '</button>' +
      '<button type="button" data-m="next" aria-label="Next">' + ICON.next + '</button></div>';
  }

  function mediaHTML() {
    const tr = music.track(), source = music.source();
    const title = esc(tr.title);
    const dots = MEDIA.map((entry, i) => '<button type="button" data-source="' + i + '" aria-label="' + esc(entry.name) +
      '" aria-pressed="' + (i === mediaIndex) + '" title="' + esc(entry.name) + '"></button>').join('');
    return '<div class="im__card" data-media-card>' +
      '<button type="button" class="isl__art im__art" data-m="app" data-seek style="--h:' + tr.hue + '" aria-label="Open ' + esc(source.name) + '" title="Scroll to seek. Click to open ' +
      esc(source.name) + '."><svg class="isl__prog" viewBox="0 0 52 52" aria-hidden="true"><rect x="1.5" y="1.5" width="49" height="49" rx="12" pathLength="100" data-live="prog"/></svg>' +
      '<span class="im__scrub num" data-live="scrub" hidden></span></button>' +
      '<div class="im__meta"><div class="im__name"><button type="button" class="im__title" data-m="app" title="' + title + '"><span>' + title + '</span></button>' +
      '<button type="button" class="im__heart" data-m="like" aria-label="Like track" aria-pressed="' + !!(S.likes || {})[trackKey()] + '">♥</button></div>' +
      '<button type="button" class="im__artist" data-m="app"><span>' + esc(source.name) + '</span></button>' + transportHTML() + '</div>' +
      knobHTML(source.id, 'Volume for ' + source.name) + '</div>' +
      '<div class="im__sources" aria-label="Audio sources">' + dots + '</div>' +
      (isOn('song-gifs') ? '<div class="im__visuals" aria-label="Song visuals">' + visualButtons() + '</div>' : '');
  }

  function visualButtons() {
    return visuals.ids().map((i) =>
      '<button type="button" class="im__visual" data-visual="' + i + '" aria-label="Open visual ' + (i + 1) + '"><span class="im__frame im__frame--' + i +
      '" aria-hidden="true"></span></button>').join('');
  }

  function trackKey() { return music.source().id + ':' + music.track().title; }

  function handleTransport(action) {
    if (action === 'play') music.toggle();
    else if (action === 'prev') music.prev();
    else if (action === 'next') music.next();
    else if (action === 'app') { close(); showMediaDialog(); }
    else if (action === 'like') {
      S.likes = S.likes || {};
      const key = trackKey();
      if (S.likes[key]) delete S.likes[key]; else S.likes[key] = true;
      save();
      refresh();
    }
  }

  const mediaDialog = d.createElement('dialog');
  mediaDialog.className = 'im__dialog';
  mediaDialog.setAttribute('aria-label', 'Island media');
  os.appendChild(mediaDialog);
  let dialogVisual = null;
  function paintMediaDialog() {
    const visual = dialogVisual !== null;
    mediaDialog.innerHTML = '<div class="im__dialog-head"><b>' + esc(visual ? music.track().title : music.source().name) +
      '</b><form method="dialog"><button type="submit" aria-label="Close">×</button></form></div>' +
      (visual
        ? '<div class="im__frame im__frame--' + dialogVisual + '"></div><button type="button" class="i-pill" data-favourite aria-pressed="' +
          (visuals.favourite() === dialogVisual) + '">' + (visuals.favourite() === dialogVisual ? 'Remove visual favourite' : 'Favourite visual') + '</button>'
        : '<p>' + esc(music.track().title) + ' · ' + esc(music.source().artist) + '</p>' + transportHTML() +
          '<label>Playback position <input type="range" data-dialog-seek min="0" max="' + Math.floor(music.dur() - 1) +
          '" value="' + Math.floor(music.elapsed()) + '"></label>');
  }
  function showMediaDialog(visual = null) {
    dialogVisual = visual;
    paintMediaDialog();
    mediaDialog.showModal();
  }
  mediaDialog.addEventListener('click', (event) => {
    const action = event.target.closest('[data-m]');
    if (action) { handleTransport(action.getAttribute('data-m')); paintMediaDialog(); mediaDialog.querySelector('[data-m="' + action.getAttribute('data-m') + '"]').focus(); }
    if (event.target.closest('[data-favourite]')) { visuals.choose(dialogVisual); paintMediaDialog(); mediaDialog.querySelector('[data-favourite]').focus(); }
  });
  mediaDialog.addEventListener('change', (event) => {
    if (event.target.matches('[data-dialog-seek]')) music.seek(Number(event.target.value));
  });

  function knobHTML(which, lab) {
    const v = Audio.vol[which];
    return '<span class="i-knob" role="slider" tabindex="0" data-knob="' + which + '" aria-label="' + lab + '" aria-valuemin="0" aria-valuemax="150" aria-valuenow="' + Math.round(v * 100) + '">' +
      '<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" pathLength="100" class="i-knob__track"/><circle cx="22" cy="22" r="18" pathLength="100" class="i-knob__fill" data-live="knob-' + which + '"/></svg>' +
      '<b class="num" data-live="knobv-' + which + '">' + Math.round(v * 100) + '</b></span>';
  }
  function notesHTML(full) {
    if (!alerts.notes.length) return '<p class="it__none">No notifications</p>';
    const list = full ? alerts.notes : alerts.notes.slice(0, 2);
    return '<div class="it__notes' + (full ? ' is-full' : '') + '">' + (full ? '' : '<button type="button" class="it__more" data-a="notes" aria-label="Show every notification"></button>') +
      list.map((a) => '<div class="it__note"><b>' + esc(a.title) + '</b><span>' + esc(a.crumb ? a.crumb.join(' › ') : a.sub || '') + '</span><time>' + timeShort(a.at) + '</time></div>').join('') +
      (full ? '<button type="button" class="i-pill" data-a="clearnotes">Clear</button>' : '') + '</div>';
  }

  /* ---------- tool pages ---------- */
  function setRow(s) {
    const lab = s.path.length > 1 ? s.path.slice(-1)[0] + '<small>' + esc(s.path[0]) + '</small>' : esc(s.path[0]);
    let ctl;
    if (s.type === 'toggle') ctl = sw(!!get(s.id), 'data-set="' + s.id + '"', s.path.join(' '));
    else ctl = '<span class="i-chips" role="radiogroup" aria-label="' + esc(s.path.join(' ')) + '">' + optionsOf(s).map((o, i) =>
      '<button type="button" role="radio" aria-checked="' + (!Number.isFinite(S.number[s.id]) && get(s.id) === i) + '" data-set="' + s.id + '" data-i="' + i + '" data-k="' + s.id + '-' + i + '">' + esc(o.label) + '</button>').join('') + '</span>';
    if (numberSettings[s.id]) {
      const [min, max, unit] = numberSettings[s.id];
      ctl = '<div class="i-set__number">' + ctl + '<label><input type="number" step="any" min="' + min + '" max="' + max +
        '" value="' + (Number.isFinite(S.number[s.id]) ? S.number[s.id] : '') + '" data-set-number="' + s.id + '" data-k="' + s.id +
        '-number" aria-label="Custom ' + esc(s.path.at(-1)) + '" placeholder="Custom"> ' + unit + '</label></div>';
    }
    return '<div class="i-set" data-setting="' + s.id + '"><span class="i-set__l">' + lab + '</span>' + ctl + '</div>';
  }
  const NOTES = {
    awareness: 'Here: say one of the words above and the alert drops out of the notch. ' + LISTEN_NOTE + ' Knock detection needs the Mac’s own audio pipeline, so here it’s a button.',
    timer: 'Works here as on the Mac: a running timer shows beside the notch, and break reminders count the time this page is in front.',
    prompter: 'Here: the script hangs under the notch and follows your voice as you read. ' + LISTEN_NOTE,
    synctype: 'On the Mac you pick fields in any app and type in the box under the notch. Here the three fields stand in for those apps.',
    'ai-limits': 'On the Mac it reads Claude’s and ChatGPT’s 5-hour and weekly usage from their local logs. The numbers here are a sample.',
    'ai-updates': 'On the Mac it watches the chat windows, Dock badges and notification banners. Here it shows the alert it drops.',
    'behind-me': 'On the Mac it uses the camera and Apple Vision, and nothing is saved or sent. Here it shows the alert it drops.',
    chatresume: 'On the Mac it watches one ChatGPT chat and picks it back up when the limit resets. Here it shows the alert it drops.',
    'audio-sync': 'The pairing and permission flow uses a sample phone.',
    'song-gifs': 'This demo rotates local animated visuals. Favourites are saved in this browser.',
    'air-mouse': 'Opening the demo app shows the portfolio’s Air Mouse window. System cursor control is available in the Mac app.',
    nova: 'Opening the demo app shows the portfolio’s Nova window.',
    'battery-warning': 'This example uses a sample battery level and runs within the demo.'
  };
  function toolHTML(id) {
    const t = TOOL[id], on = isOn(id);
    const blurb = (appInfo(id).summary || [])[0] || '';
    let h = '<div class="ip"><div class="ip__head">' + tile(t.glyph, !on) + '<span><b>' + esc(t.name) + '</b><small data-live="status-' + id + '">' + esc(status(id)) + '</small></span>' +
      sw(on, 'data-sw="' + id + '"', t.name) + '</div>';
    if (blurb) h += '<p class="ip__blurb">' + esc(blurb) + '</p>';
    h += widgetHTML(id, on);
    const sets = SETTINGS.filter((s) => s.tool === id);
    if (sets.length) h += '<div class="ip__sets">' + sets.map(setRow).join('') + '</div>';
    h += '<p class="ip__note">' + esc(NOTES[id] || '') + '</p>';
    return h + '</div>';
  }
  function demoBtn(what, txt) { return '<button type="button" class="i-pill" data-demo="' + what + '">' + esc(txt || 'Show the alert') + '</button>'; }
  function widgetHTML(id, on) {
    switch (id) {
      case 'awareness':
        return '<div class="ip__w"><label class="i-field"><span>Listen for</span><input type="text" data-k="listenFor" data-input="listenFor" value="' +
          esc(S.listenFor == null ? 'excuse me, Sean' : S.listenFor) + '" spellcheck="false" autocomplete="off"></label>' +
          '<label class="i-field"><span>Call-out words</span><input type="text" data-k="callOutWords" data-input="callOutWords" value="' +
          esc(S.callOutWords ?? 'hey, yo, bro') + '" spellcheck="false" autocomplete="off"></label>' +
          '<p class="ip__heard" data-live="heard"></p><div class="i-row">' + demoBtn('callout', 'Test a call-out') + demoBtn('knock', 'Test a knock') + '</div></div>';
      case 'timer': {
        let h = '<div class="ip__w ip__timer"><b class="num ip__big" data-live="timerbig">' + (timer.running() ? clock(timer.left()) : clock(num('timer.focus') * 60)) + '</b>' +
          '<span class="ip__phase" data-live="timerlabel">' + esc(timer.running() ? timer.label() : 'Pomodoro: ' + label('timer.focus') + ' focus') + '</span><div class="i-row">';
        if (timer.running()) {
          if (timer.waiting) h += '<button type="button" class="i-pill i-pill--hi" data-t="continue">Start ' + (timer.waiting === 'focus' ? 'focus' : 'break') + '</button>';
          else h += '<button type="button" class="i-pill i-pill--hi" data-t="' + (timer.paused != null ? 'resume' : 'pause') + '">' +
            (timer.paused != null ? 'Resume' : 'Pause') + '</button><button type="button" class="i-pill" data-t="extend">+1 min</button>';
          if (timer.kind === 'pomo') h += '<button type="button" class="i-pill" data-t="skip">Skip</button>';
          h += '<button type="button" class="i-pill" data-t="stop">Stop</button>';
        }
        return h + '</div><div class="i-row ip__duration"><label class="i-field"><span>Duration</span><input type="text" data-k="timer-duration" data-timer-duration value="' + esc(view.timerDuration ?? '5 min') + '" placeholder="5 min or 1:30" autocomplete="off"></label>' +
          '<button type="button" class="i-pill" data-t="custom">Start timer</button></div><div class="i-row">' +
          '<button type="button" class="i-pill" data-t="pomo">' + (timer.kind === 'pomo' ? 'Restart' : 'Start') + ' Pomodoro</button>' +
          [1, 5, 15, 30, 60].map((m) => '<button type="button" class="i-pill" data-t="m' + m + '">' + m + ' min</button>').join('') + '</div></div>';
      }
      case 'prompter':
        return '<div class="ip__w"><textarea class="i-area" data-k="script" data-input="script" rows="4" spellcheck="false" aria-label="Script" placeholder="Paste or type your script here">' +
          esc(S.script == null ? SAMPLE_SCRIPT : S.script) + '</textarea><div class="i-row">' +
          (prompter.active ? '<button type="button" class="i-pill i-pill--hi" data-pr="stop">Stop</button>' : '<button type="button" class="i-pill i-pill--hi" data-pr="start">Start reading</button>') +
          '<button type="button" class="i-pill" data-pr="sample">Sample script</button></div></div>';
      case 'synctype':
        return '<div class="ip__w sy"><div class="sy__apps">' + sync.fields.map((f, i) =>
          '<button type="button" class="sy__f" data-sy="' + i + '" aria-pressed="false"><span class="sy__n"></span><b>' + f.name + '</b><span class="sy__s"></span><span class="sy__d"></span></button>').join('') +
          '</div><textarea class="i-area sy__box" data-k="syncbox" data-input="sync" rows="2" ' + (on ? '' : 'disabled ') +
          'aria-label="Type once" placeholder="' + (on ? 'Pick fields above, then type here' : 'Turn syncType on to type') + '"></textarea>' +
          '<div class="i-row"><button type="button" class="i-pill" data-sync-attach ' + (!on || !sync.picked.length ? 'disabled' : '') +
          '>Add attachments</button><input type="file" data-sync-file-input multiple hidden><span class="ip__hint" data-sync-files></span></div>' +
          '<p class="ip__hint">Return sends to the selected demo fields · Shift+Return adds a line · Esc cancels · ⌘U adds attachment names</p></div>';
      case 'ai-limits':
        return '<div class="ip__w ig__lim ig__lim--big">' + [['Claude', 34, 21, 'resets 11:40 PM'], ['ChatGPT', 0, 12, 'resets Thu']].map((r) =>
          '<div><b>' + r[0] + '</b><span class="ig__bar"><i style="width:' + r[1] + '%"></i></span><small>5h ' + r[1] + '%</small>' +
          '<span class="ig__bar"><i style="width:' + r[2] + '%"></i></span><small>Week ' + r[2] + '%</small></div>').join('') +
          '<div class="i-row">' + demoBtn('reset', 'Show the reset alert') + '</div></div>';
      case 'ai-updates': return '<div class="ip__w i-row">' + demoBtn('claude', 'Claude finished') + demoBtn('chatgpt', 'ChatGPT finished') + '</div>';
      case 'behind-me':
        return '<div class="ip__w"><div class="i-row">' + demoBtn('camera', behindPreview ? 'Hide camera preview' : 'Show camera preview') +
          demoBtn('ignore', behindIgnored ? 'Stop ignoring people' : 'Ignore everyone in view') + demoBtn('behind', 'Try a warning') + '</div>' +
          (behindPreview ? '<p class="ip__sample">Sample camera feed · ' + (behindIgnored ? 'Person ignored' : 'Person detected ~2 m behind') + '</p>' : '') + '</div>';
      case 'chatresume': return '<div class="ip__w i-row">' + demoBtn('resume') + '</div>';
      case 'audio-sync':
        return '<div class="ip__w i-row">' + (previewPhone === 'none' ? demoBtn('phone-connect', 'Connect demo iPhone') :
          previewPhone === 'pending' ? demoBtn('phone-allow', 'Allow Demo iPhone') + demoBtn('phone-disconnect', 'Deny') :
          demoBtn('phone-disconnect', 'Stop Demo iPhone listening')) + '</div>';
      case 'air-mouse': return '<div class="ip__w i-row">' + demoBtn('open-air-mouse', 'Open Air Mouse') + '</div>';
      case 'nova': return '<div class="ip__w i-row">' + demoBtn('open-nova', 'Open Nova') + '</div>';
      case 'battery-warning':
        return '<div class="ip__w i-row">' + (S.batteryAllowed ? demoBtn('battery-test', 'Test low battery alert') : demoBtn('battery-allow', 'Allow example')) + '</div>';
    }
    return '';
  }
  const toolPrompt = 'Create an Island tool folder with tool.json and a small executable. Include a name, identifier and entry point. Print bounded JSON lines for status and alerts. Ask me to review the files before enabling the tool.';
  function makeHTML() {
    return '<div class="ip"><p class="ip__blurb">Try the Battery Warning example or copy a starter prompt for writing an Island tool.</p>' +
      '<textarea class="i-area" data-k="tool-prompt" aria-label="Tool creation prompt" rows="4" readonly>' + esc(toolPrompt) + '</textarea>' +
      '<div class="i-row"><button type="button" class="i-pill" data-demo="copy-tool">Copy the prompt</button>' +
      demoBtn('battery-add', S.batteryExample ? 'Open example' : 'Add an example') +
      '<a class="i-pill" href="project-island.html">Island case study</a></div></div>';
  }

  /* ---------- live bits that change every second ---------- */
  function paintLive() {
    const set = (k, v) => { const n = d.querySelector('[data-live="' + k + '"]'); if (n && n.textContent !== v) n.textContent = v; };
    const now = new Date();
    if (view.open && view.page === 'home') {
      set('hm', hm(now)); set('sec', sec(now)); set('ampm', ampm(now)); set('date', dateStr(now));
      const elapsed = mediaScrub.target ?? music.elapsed();
      const pr = page.querySelector('[data-live="prog"]');
      if (pr) pr.style.strokeDasharray = (100 * clamp(elapsed / music.dur(), 0, 1)).toFixed(1) + ' 100';
      const scrubLabel = page.querySelector('[data-live="scrub"]');
      if (scrubLabel) {
        scrubLabel.hidden = mediaScrub.target == null;
        if (!scrubLabel.hidden) scrubLabel.textContent = clock(elapsed) + ' / ' + clock(music.dur());
      }
    }
    Object.keys(Audio.vol).forEach((w) => {
      set('vol-' + w, Math.round(Audio.vol[w] * 100) + '%');
      set('knobv-' + w, String(Math.round(Audio.vol[w] * 100)));
      const k = d.querySelector('[data-live="knob-' + w + '"]');
      if (k) k.style.strokeDasharray = (Audio.vol[w] / 1.5 * 75).toFixed(1) + ' 100';
      const kn = d.querySelector('[data-knob="' + w + '"]');
      if (kn) {
        kn.setAttribute('aria-valuenow', Math.round(Audio.vol[w] * 100));
        kn.classList.toggle('is-boosted', Audio.vol[w] > 1);
      }
    });
    TOOLS.forEach((t) => set('status-' + t.id, status(t.id)));
    const compactProgress = compactL.querySelector('[data-live="compact-prog"]');
    const player = compactPlayer();
    if (compactProgress && player) compactProgress.style.strokeDasharray = (100 * clamp(player.elapsed() / player.dur(), 0, 1)).toFixed(1) + ' 100';
    if (mediaDialog.open && dialogVisual === null) {
      const slider = mediaDialog.querySelector('[data-dialog-seek]');
      if (slider && d.activeElement !== slider) slider.value = Math.floor(music.elapsed());
    }
    if (timer.running()) {
      set('countdown', clock(timer.left()));
      set('timerbig', clock(timer.left()));
      set('timerlabel', timer.label());
      const ring = host.querySelector('.isl__ring circle + circle');
      if (ring) ring.style.strokeDasharray = ((timer.total ? timer.left() / timer.total : 0) * 100).toFixed(1) + ' 100';
    }
  }

  /* ---------- formatting ---------- */
  const uses12h = /am|pm/i.test(new Date(2020, 0, 1, 13).toLocaleTimeString([], { hour: 'numeric' }));
  function hm(n) { const h = n.getHours(); return (uses12h ? (h % 12) || 12 : h) + ':' + String(n.getMinutes()).padStart(2, '0'); }
  function sec(n) { return ':' + String(n.getSeconds()).padStart(2, '0'); }
  function ampm(n) { return uses12h ? (n.getHours() < 12 ? 'AM' : 'PM') : ''; }
  function dateStr(n) { return n.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' }); }
  function timeShort(n) { return n.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function clock(s) { s = Math.ceil(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); }
  function clockShort(s) { return s >= 3600 ? +(s / 3600).toFixed(1) + ' h' : s >= 60 ? +(s / 60).toFixed(1) + ' min' : s + ' s'; }

  /* =====================================================================
     Open and close; hover intent
     ===================================================================== */
  function open(pg, keyboard) {
    if (quit) { relaunch(); return; }
    if (os.getAttribute('data-device') !== 'mac') return;
    browse.close(true);
    if (alerts.now) { clearTimeout(alerts.timer); alerts.now = null; }
    view.page = pg || view.page || 'home';
    if (!view.open) { view.listOpen = false; view.notesOpen = false; }
    view.open = true;
    weather.load();
    pageKey = '';
    refresh();
    if (keyboard) setTimeout(() => { const f = body.querySelector('button, [tabindex="0"], input, textarea'); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function close(toNotch) {
    if (!view.open) return;
    view.open = false; view.stick = false;
    clearTimeout(hov.leaveT); hov.leaveT = 0;
    sky.stop();
    const had = body.contains(d.activeElement);
    refresh();
    if (had || toNotch) notch.focus({ preventScroll: true });
    setTimeout(nextAlert, 380);
  }
  function openPage(id, stick) {
    view.stick = !!stick;
    open(id);
    view.page = id; pageKey = ''; refresh();
  }

  function relaunch() {
    quit = false;
    awareness.apply();
    showAlert({ sym: 'check', title: 'Island is running', sub: 'Hover the notch to open it' });
  }

  // Use the native notch's rounded 24 px hover zone and its short dwell.
  const hov = { dwell: 0, inside: false, leaveT: 0, visited: false };
  function area(r, x, y, pad) {
    const dx = Math.max(r.left - x, x - r.right, 0), dy = Math.max(r.top - y, y - r.bottom, 0);
    return Math.hypot(dx, dy) <= pad;
  }
  d.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || quit || os.getAttribute('data-device') !== 'mac') return;
    const inside = (el, pad) => area(el.getBoundingClientRect(), e.clientX, e.clientY, pad);
    if (view.open) {
      if (inside(host, 14)) { hov.visited = true; clearTimeout(hov.leaveT); hov.leaveT = 0; return; }
      if ((view.stick && !hov.visited) || body.contains(d.activeElement) && /INPUT|TEXTAREA/.test(d.activeElement.tagName) || e.buttons) return;
      if (!hov.leaveT) hov.leaveT = setTimeout(() => { hov.leaveT = 0; close(); }, view.page === 'home' ? 350 : 700);
      return;
    }
    if (browse.isOpen || mediaDialog.open) return;
    const inZone = alerts.now ? inside(notch, 0) : inside(notch, 24) || mode() === 'compact' && inside(host, 8);
    if (inZone && !hov.inside) {
      hov.inside = true;
      hov.dwell = setTimeout(() => { if (hov.inside && !view.open && !browse.isOpen && !mediaDialog.open) open('home'); }, 80);
    } else if (!inZone) {
      hov.inside = false;
      clearTimeout(hov.dwell);
    }
  }, { passive: true });
  d.addEventListener('pointerleave', () => {
    hov.inside = false;
    clearTimeout(hov.dwell);
    if (view.open && !view.stick && !body.contains(d.activeElement)) {
      clearTimeout(hov.leaveT);
      hov.leaveT = setTimeout(() => { hov.leaveT = 0; close(); }, view.page === 'home' ? 350 : 700);
    }
  });

  notch.addEventListener('click', (e) => {
    clearTimeout(hov.dwell);
    if (quit) { relaunch(); return; }
    if (alerts.now) { dismissAlert(); return; }
    if (view.open) close(true);
    else { hov.visited = false; view.stick = e.detail === 0 || e.pointerType === 'touch'; open('home', e.detail === 0); }
  });
  alertBox.addEventListener('click', dismissAlert);
  host.addEventListener('click', (e) => {
    if (e.target.closest('.isl__compact')) { hov.visited = false; open('home'); }
  });
  d.addEventListener('pointerdown', (e) => {
    if (view.open && !host.contains(e.target) && !e.target.closest('.islb')) close();
  });
  host.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !view.open) return;
    e.stopPropagation();
    if (view.notesOpen || view.listOpen) dismissList();
    else close(true);
  });

  function dismissList() {
    if (view.notesOpen) view.notesOpen = false;
    else view.listOpen = false;
    refresh();
    const button = page.querySelector('[data-pick-tool="' + front() + '"]');
    if (button) button.focus({ preventScroll: true });
  }

  /* ---------- clicks inside the island ---------- */
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button, [data-gdot]');
    if (!b) return;
    if (performance.now() < blockClickUntil && b.closest('[data-glance],[data-media-card]')) { e.preventDefault(); return; }
    if (b.hasAttribute('data-reminder')) {
      S.remindersDone = [...(S.remindersDone || []), b.getAttribute('data-reminder')];
      save(); paintGlance();
      const next = page.querySelector('[data-reminder]') || page.querySelector('[data-gdot="2"]');
      if (next) next.focus();
      return;
    }
    if (b.hasAttribute('data-weather')) { close(); window.open('https://forecast.weather.gov/MapClick.php?lat=34.05&lon=-118.24', '_blank', 'noopener,noreferrer'); return; }
    if (b.hasAttribute('data-pick-tool')) {
      const id = b.getAttribute('data-pick-tool');
      if (view.listOpen) { S.front = id; save(); dismissList(); }
      else { view.listOpen = true; refresh(); page.querySelector('[data-pick-tool="' + id + '"]').focus({ preventScroll: true }); }
      return;
    }
    if (b.hasAttribute('data-source')) { changeSource(Number(b.getAttribute('data-source'))); page.querySelector('[data-source="' + mediaIndex + '"]').focus(); return; }
    if (b.hasAttribute('data-visual')) { showMediaDialog(Number(b.getAttribute('data-visual'))); return; }
    const a = b.getAttribute('data-a');
    if (a === 'browse') { close(); browse.open(); return; }
    if (a === 'home') { view.page = 'home'; pageKey = ''; refresh(); return; }
    if (a === 'list') { view.listOpen = true; refresh(); return; }
    if (a === 'closelist') { dismissList(); return; }
    if (a === 'notes') { view.notesOpen = true; view.listOpen = false; refresh(); page.querySelector('[data-a="closelist"]').focus(); return; }
    if (a === 'clearnotes') { alerts.notes = []; view.notesOpen = false; refresh(); return; }
    if (b.hasAttribute('data-gdot')) { glanceGo(+b.getAttribute('data-gdot')); return; }
    if (b.hasAttribute('data-sw')) { setToolOn(b.getAttribute('data-sw'), !isOn(b.getAttribute('data-sw'))); return; }
    if (b.hasAttribute('data-tool')) { const id = b.getAttribute('data-tool'); view.page = id; pageKey = ''; refresh(); return; }
    if (b.hasAttribute('data-set')) {
      const id = b.getAttribute('data-set'), s = SET[id];
      put(id, s.type === 'toggle' ? !get(id) : +b.getAttribute('data-i'));
      afterSet(id);
      return;
    }
    const m = b.getAttribute('data-m');
    if (m) {
      commitScrub();
      handleTransport(m);
      const replacement = page.querySelector('[data-m="' + m + '"]');
      if (m !== 'app' && replacement) replacement.focus({ preventScroll: true });
      return;
    }
    const t = b.getAttribute('data-t');
    if (t) {
      if (t === 'pomo') timer.pomodoro();
      else if (t[0] === 'm') timer.start(+t.slice(1) * 60);
      else if (t === 'pause') timer.pause();
      else if (t === 'resume') timer.resume();
      else if (t === 'continue') timer.begin(timer.waiting);
      else if (t === 'stop') timer.stop();
      else if (t === 'extend') timer.extend(60);
      else if (t === 'skip') timer.skip();
      else if (t === 'custom') {
        const field = page.querySelector('[data-timer-duration]');
        const seconds = P.timerDuration(field.value);
        if (seconds) timer.start(seconds);
        else { field.setCustomValidity('Enter a duration, such as 5 min or 1:30.'); field.reportValidity(); }
      }
      return;
    }
    const pr = b.getAttribute('data-pr');
    if (pr) {
      if (pr === 'start') prompter.start();
      else if (pr === 'stop') prompter.stop();
      else { S.script = null; save(); pageKey = ''; refresh(); }
      return;
    }
    if (b.hasAttribute('data-sy')) {
      if (!isOn('synctype')) return;
      const text = page.querySelector('.sy__box').value;
      sync.pick(Number(b.getAttribute('data-sy')), text);
      const box = page.querySelector('.sy__box');
      box.value = text;
      box.focus();
      return;
    }
    if (b.hasAttribute('data-sync-attach')) { page.querySelector('[data-sync-file-input]').click(); return; }
    const demo = b.getAttribute('data-demo');
    if (demo) runDemo(demo);
  });
  function runDemo(what) {
    switch (what) {
      case 'callout': awareness.callOut('Heard “' + (awareness.words()[0] || 'excuse me') + '”'); break;
      case 'knock': chime(label('awareness.alertSound')); showAlert({ glyph: 'ear', title: 'Knock at the door', sub: 'Knocks & doorbells', secs: num('awareness.alertSeconds') }); break;
      case 'camera': behindPreview = !behindPreview; refresh(); break;
      case 'ignore': behindIgnored = !behindIgnored; refresh(); break;
      case 'phone-connect': setToolOn('audio-sync', true); previewPhone = 'pending'; refresh(); break;
      case 'phone-allow': previewPhone = 'allowed'; refresh(); break;
      case 'phone-disconnect': previewPhone = 'none'; refresh(); break;
      case 'open-air-mouse': close(); if (OS) OS.open('air-mouse'); break;
      case 'open-nova': close(); if (OS) OS.open('nova'); break;
      case 'copy-tool': {
        const field = page.querySelector('[data-k="tool-prompt"]');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(toolPrompt).then(
            () => showAlert({ sym: 'check', title: 'Tool prompt copied' }),
            () => { field.focus(); field.select(); }
          );
        } else { field.focus(); field.select(); }
        break;
      }
      case 'battery-add':
        if (!S.batteryExample) {
          S.batteryExample = true;
          TOOLS.push(exampleTool);
          TOOL[exampleTool.id] = exampleTool;
          save();
        }
        openPage(exampleTool.id, true);
        break;
      case 'battery-allow':
        S.batteryAllowed = true;
        save();
        setToolOn(exampleTool.id, true);
        break;
      case 'battery-test':
        showAlert({ glyph: 'bell', title: 'Demo battery is low', sub: 'Sample battery level: 15%' });
        break;
      case 'reset': showAlert({ glyph: 'gauge', title: 'Claude limit reset', sub: 'Your 5-hour limit is back to full' }); break;
      case 'claude': showAlert({ glyph: 'bell', title: 'Claude · Done', sub: '“Portfolio computer” finished answering' }); break;
      case 'chatgpt': showAlert({ glyph: 'bell', title: 'ChatGPT · Done', sub: '“Trip plan” finished answering' }); break;
      case 'resume': showAlert({ glyph: 'chat', title: 'ChatResume · Limit reset', sub: 'Re-sent your last prompt' }); break;
      case 'behind': {
        if (behindIgnored) { showAlert({ glyph: 'behind', title: 'Sample person ignored', sub: 'Stop ignoring people to try the warning' }); break; }
        const dist = get('behindMe.feet') ? 'about 7 ft' : 'about 2 m';
        if (get('behindMe.sound')) chime('Funk');
        if (get('behindMe.voice') && window.speechSynthesis) {
          const u = new SpeechSynthesisUtterance('Someone is behind you');
          u.volume = Math.min(1, Audio.vol.alerts);
          speechSynthesis.speak(u);
        }
        showAlert({ glyph: 'behind', title: 'Someone’s behind you', sub: 'A stranger, ' + dist + ' away', secs: 5 });
        break;
      }
    }
  }
  body.addEventListener('input', (e) => {
    const k = e.target.getAttribute('data-input');
    if (k === 'listenFor') { S.listenFor = e.target.value; save(); }
    if (k === 'script') { S.script = e.target.value; save(); }
    if (k === 'callOutWords') { S.callOutWords = e.target.value; save(); }
    if (k === 'sync') sync.type(e.target.value);
    if (e.target.hasAttribute('data-timer-duration')) {
      e.target.setCustomValidity('');
      view.timerDuration = e.target.value;
    }
  });
  body.addEventListener('change', (e) => {
    const id = e.target.getAttribute('data-set-number');
    if (id) {
      if (e.target.value === '') { delete S.number[id]; save(); }
      else if (Number.isFinite(e.target.valueAsNumber)) putNumber(id, e.target.valueAsNumber);
      afterSet(id);
      return;
    }
    if (!e.target.hasAttribute('data-sync-file-input')) return;
    sync.attachments = [...sync.attachments, ...Array.from(e.target.files, (file) => file.name)];
    e.target.value = '';
    paintSync();
  });
  body.addEventListener('keydown', (e) => {
    if (view.page === 'synctype') {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); sync.end(); close(true); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'u' && sync.picked.length) {
        e.preventDefault(); page.querySelector('[data-sync-file-input]').click(); return;
      }
      if (e.target.getAttribute('data-input') === 'sync' && e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault(); if (sync.send()) e.target.value = ''; return;
      }
    }
    const glance = e.target.closest('[data-gdot],[data-glance]');
    if (glance && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      glanceGo(e.key === 'Home' ? 0 : e.key === 'End' ? GLANCE.length - 1 : glanceI + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1));
      page.querySelector('[data-gdot="' + glanceI + '"]').focus({ preventScroll: true });
    }
    const artwork = e.target.closest('[data-seek]');
    if (artwork && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      seekBy(e.key === 'ArrowUp' ? 5 : -5);
    }
    if (e.key === 'Enter' && e.target.hasAttribute('data-set-number')) {
      e.preventDefault();
      e.target.blur();
      return;
    }
    if (e.key === 'Enter' && e.target.hasAttribute('data-timer-duration')) {
      e.preventDefault();
      page.querySelector('[data-t="custom"]').click();
    }
    const kn = e.target.closest('[data-knob]');
    if (kn) {
      const w = kn.getAttribute('data-knob');
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setVol(w, Audio.vol[w] + 0.05); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setVol(w, Audio.vol[w] - 0.05); }
      if (e.key === 'Home' || e.key === 'End' || e.key === 'Enter') { e.preventDefault(); setVol(w, e.key === 'Home' ? 0 : e.key === 'End' ? 1.5 : 1); }
    }
  });
  function setVol(w, v) {
    v = Math.round(Math.max(0, Math.min(1.5, v)) * 100) / 100;
    Audio.setVol(w, v);
    S.vol = Audio.vol; save();
    paintLive();
  }
  const mediaScrub = { target: null, timer: 0 };
  function commitScrub() {
    clearTimeout(mediaScrub.timer);
    if (mediaScrub.target === null) return;
    const target = mediaScrub.target;
    mediaScrub.target = null;
    music.seek(target);
  }

  function seekBy(seconds) {
    mediaScrub.target = clamp((mediaScrub.target ?? music.elapsed()) + seconds, 0, music.dur() - 1);
    clearTimeout(mediaScrub.timer);
    mediaScrub.timer = setTimeout(commitScrub, 350);
    paintLive();
  }

  function changeSource(index) {
    commitScrub();
    mediaIndex = (index + players.length) % players.length;
    music = players[mediaIndex];
    S.mediaSource = music.source().id;
    save();
    refresh();
  }

  const wheel = { target: null, total: 0, done: false, timer: 0 };
  let knobWheel = { source: null, raw: 0, at: 0 };
  function swipeOffset(target, amount) {
    const node = page.querySelector(target === 'media' ? '[data-media-card]' : '[data-glance]');
    if (node) node.style.setProperty('--swipe-offset', amount + 'px');
  }

  function wheelStep(target, delta, discrete, step) {
    if (wheel.target !== target) {
      if (wheel.target) swipeOffset(wheel.target, 0);
      wheel.target = target; wheel.total = 0; wheel.done = false;
    }
    clearTimeout(wheel.timer);
    wheel.timer = setTimeout(() => { swipeOffset(target, 0); wheel.target = null; }, 240);
    if (wheel.done) return;
    wheel.total += delta;
    if (discrete || Math.abs(wheel.total) >= 30) {
      wheel.done = true;
      swipeOffset(target, 0);
      step(Math.sign(wheel.total));
    } else swipeOffset(target, -wheel.total * .55);
  }

  body.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1;
    const x = (e.deltaX || (e.shiftKey ? e.deltaY : 0)) * unit, y = e.deltaY * unit;
    const discrete = e.deltaMode !== 0 || (Math.abs(x || y) >= 80 && Number.isInteger(x || y));
    const deck = e.target.closest('[data-media-card]');
    const glance = e.target.closest('[data-glance]');
    const knob = e.target.closest('[data-knob]');
    const seek = e.target.closest('[data-seek]');
    const chips = e.target.closest('.i-chips');
    if (deck && (e.shiftKey || Math.abs(x) > Math.abs(y))) {
      e.preventDefault();
      wheelStep('media', x, discrete, (direction) => changeSource(mediaIndex + direction));
    } else if (knob && y) {
      e.preventDefault();
      const source = knob.getAttribute('data-knob'), now = performance.now();
      if (knobWheel.source !== source || now - knobWheel.at > 300) knobWheel = { source, raw: Audio.vol[source], at: now };
      knobWheel.raw = clamp(knobWheel.raw + (discrete ? -Math.sign(y) * .05 : -y / 200), 0, 1.5);
      knobWheel.at = now;
      setVol(source, Math.abs(knobWheel.raw - 1) < .04 ? 1 : knobWheel.raw);
    } else if (seek && y) {
      e.preventDefault();
      seekBy(discrete ? -Math.sign(y) * 5 : -y * .15);
    } else if (glance && y) {
      e.preventDefault();
      wheelStep('glance', y, discrete, (direction) => glanceGo(glanceI + direction));
    } else if (chips && y && !x && chips.scrollWidth > chips.clientWidth) {
      e.preventDefault();
      chips.scrollLeft += y;
    }
  }, { passive: false });

  body.addEventListener('dblclick', (e) => {
    const knob = e.target.closest('[data-knob]');
    if (knob) { knobWheel.source = null; setVol(knob.getAttribute('data-knob'), 1); }
  });

  let swipe = null;
  let blockClickUntil = 0;
  body.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    const target = e.target.closest('[data-knob],[data-seek],[data-glance],[data-media-card]');
    if (target) swipe = { id: e.pointerId, target, x: e.clientX, y: e.clientY };
  });
  function clearSwipe() {
    swipeOffset('media', 0);
    swipeOffset('glance', 0);
    swipe = null;
  }
  body.addEventListener('pointercancel', (e) => { if (swipe && swipe.id === e.pointerId) clearSwipe(); });
  body.addEventListener('pointermove', (e) => {
    if (!swipe || swipe.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (swipe.target.hasAttribute('data-glance')) swipeOffset('glance', clamp(dy, -42, 42) * .55);
    else if (swipe.target.closest('[data-media-card]') && Math.abs(dx) > Math.abs(dy)) swipeOffset('media', clamp(dx, -30, 30) * .55);
  });
  body.addEventListener('pointerup', (e) => {
    if (!swipe || swipe.id !== e.pointerId) return;
    const { target, x, y } = swipe;
    clearSwipe();
    const dx = x - e.clientX, dy = y - e.clientY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    blockClickUntil = performance.now() + 450;
    if (target.closest('[data-media-card]') && Math.abs(dx) > Math.abs(dy)) changeSource(mediaIndex + Math.sign(dx));
    else if (target.hasAttribute('data-glance')) glanceGo(glanceI + Math.sign(dy));
    else if (target.hasAttribute('data-knob')) {
      const id = target.getAttribute('data-knob');
      const value = Audio.vol[id] + dy / 200;
      setVol(id, Math.abs(value - 1) < .04 ? 1 : value);
    } else if (target.hasAttribute('data-seek')) seekBy(dy * .15);
  });

  /* =====================================================================
     Search and browse, under the notch
     ===================================================================== */
  const CATS = [['tools', 'Tools', 'grid'], ['active', 'Active', 'radio'], ['settings', 'Settings', 'sliders'], ['island', 'Island', 'capsule']];
  const browse = (() => {
    const el = d.createElement('div');
    el.className = 'islb';
    el.hidden = true;
    el.innerHTML = '<div class="islb__search">' + icon('search') +
      '<input type="text" placeholder="Search or Ask" aria-label="Search or ask Island" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="islb-list">' +
      (SR ? '<button type="button" class="islb__mic" aria-label="Dictate">' + ICON.mic + '</button>' : '') + '</div>' +
      '<div class="islb__list" id="islb-list" role="listbox" aria-label="Island"></div>';
    os.appendChild(el);
    const input = el.querySelector('input'), list = el.querySelector('.islb__list'), mic = el.querySelector('.islb__mic');
    const st = { cat: null, sel: 0, rows: [], isOpen: false };

    function rowsFor(q) {
      const out = [];
      if (q.trim()) {
        const r = P.parse(q);
        if (r.cmd) { const t = describe(r.cmd); if (t) out.push({ sym: 'bolt', title: t.action, crumb: t.crumb, acc: '↩', act: { t: 'cmd', cmd: r.cmd } }); }
        if (r.choices) r.choices.forEach((c) => { const t = describe(c); if (t) out.push({ sym: 'bolt', title: t.action, crumb: t.crumb, act: { t: 'cmd', cmd: c } }); });
        if (r.choices) out.unshift({ sym: 'warn', title: 'That fits more than one setting', detail: 'Pick one, or say which tool', act: { t: 'none' }, dim: true });
        const query = P.words(q).join(' ');
        ACTIONS.filter((a) => (!r.cmd || r.cmd.id !== a.id) && a.phrases.some((phrase) => phrase.includes(query)) && query.length >= 3)
          .forEach((a) => out.push({ sym: 'bolt', title: a.title, crumb: ['Island', TOOL[a.tool].name], act: { t: 'cmd', cmd: { t: 'action', id: a.id } } }));
        P.searchTools(q).forEach((t) => out.push({ glyph: t.glyph, off: !isOn(t.id), title: t.name, detail: status(t.id), acc: isOn(t.id) ? 'On' : 'Off', act: { t: 'tool', id: t.id } }));
        P.searchSettings(q).slice(0, 8).forEach((s) => out.push({ sym: 'sliders', title: s.path[s.path.length - 1], crumb: crumb(s), acc: label(s.id), act: { t: 'tool', id: s.tool } }));
        if (!out.length) out.push({ sym: 'search', title: 'Nothing matches', detail: 'Try “turn on knock alerts”, “open Timer” or “start a 5 minute timer”', act: { t: 'none' }, dim: true });
        return out;
      }
      if (!st.cat) return CATS.map((c, i) => ({ sym: c[2], title: c[1], acc: '⌘' + (i + 1), act: { t: 'cat', c: c[0] } }));
      if (st.cat === 'tools') return TOOLS.map((t) => ({ glyph: t.glyph, off: !isOn(t.id), title: t.name, detail: status(t.id), acc: isOn(t.id) ? 'On' : 'Off', act: { t: 'tool', id: t.id } }))
        .concat([['cards', 'Sprite Vault'], ['wheel', 'Racing Trainer'], ['gauge', 'USD/INR Watch']].map(([glyph, title]) =>
          ({ glyph, title, acc: 'In development', act: { t: 'none' }, dim: true })));
      if (st.cat === 'active') {
        const on = TOOLS.filter((t) => isOn(t.id));
        return on.length ? on.map((t) => ({ glyph: t.glyph, title: t.name, detail: status(t.id), act: { t: 'tool', id: t.id } }))
                         : [{ sym: 'radio', title: 'Nothing running', act: { t: 'none' }, dim: true }];
      }
      if (st.cat === 'settings') return SETTINGS.map((s) => ({ sym: 'sliders', title: s.path[s.path.length - 1], crumb: crumb(s), acc: label(s.id), act: s.tool === 'island' ? { t: 'cmd', cmd: { t: 'toggle', id: s.id, on: !get(s.id) } } : { t: 'tool', id: s.tool } }));
      return [
        { sym: 'capsule', title: 'Open Island at login', detail: 'Sample preference', acc: label('island.openAtLogin'), act: { t: 'cmd', cmd: { t: 'toggle', id: 'island.openAtLogin', on: !get('island.openAtLogin') } } },
        { sym: 'grid', title: 'Make a tool', detail: 'Add your own tool to Island', act: { t: 'make' } },
        { glyph: 'island', title: 'About Island', detail: 'The project, screenshots and source', act: { t: 'about' } },
        { sym: 'x', title: 'Quit Island', act: { t: 'quit' } }
      ];
    }
    function render() {
      st.rows = rowsFor(input.value);
      if (st.sel >= st.rows.length) st.sel = 0;
      if (st.rows[st.sel] && st.rows[st.sel].dim) { const k = st.rows.findIndex((r) => !r.dim); if (k >= 0) st.sel = k; }
      const head = st.cat && !input.value.trim() ? '<div class="islb__cat"><button type="button" data-back aria-label="Back to categories">' + ICON.back + '</button>' + esc(CATS.find((c) => c[0] === st.cat)[1]) + '</div>' : '';
      list.innerHTML = head + st.rows.map((r, i) => '<div class="islb__row' + (r.dim ? ' is-dim' : '') + '" role="option" id="islb-r' + i + '" data-r="' + i + '" aria-selected="' + (i === st.sel) + '">' +
        (r.glyph ? tile(r.glyph, r.off) : '<span class="i-tile i-tile--sym">' + ICON[r.sym] + '</span>') +
        '<span class="islb__t"><b>' + esc(r.title) + '</b>' + (r.crumb ? crumbHTML(r.crumb) : r.detail ? '<small>' + esc(r.detail) + '</small>' : '') + '</span>' +
        (r.acc ? '<span class="islb__acc">' + esc(r.acc) + '</span>' : '') + '</div>').join('');
      input.setAttribute('aria-activedescendant', st.rows.length ? 'islb-r' + st.sel : '');
      const s = list.querySelector('[aria-selected="true"]');
      if (s) {
        const row = s.getBoundingClientRect(), viewport = list.getBoundingClientRect();
        if (row.top < viewport.top) list.scrollTop -= viewport.top - row.top;
        else if (row.bottom > viewport.bottom) list.scrollTop += row.bottom - viewport.bottom;
      }
    }
    function act(r) {
      if (!r) return;
      const a = r.act;
      if (a.t === 'cat') { st.cat = a.c; st.sel = 0; render(); return; }
      if (a.t === 'tool') { closeB(true); openPage(a.id, true); return; }
      if (a.t === 'cmd') { run(a.cmd); return; }
      if (a.t === 'make') { closeB(true); openPage('make', true); return; }
      if (a.t === 'about') { closeB(true); if (OS) OS.open('island'); return; }
      if (a.t === 'quit') {
        closeB(true);
        quit = true;
        timer.stop(); prompter.stop(); players.forEach((player) => player.pause()); speech.release('awareness');
        alerts.now = null; alerts.queue = [];
        refresh();
      }
    }
    function openB() {
      if (os.getAttribute('data-device') !== 'mac') return;
      st.cat = null; st.sel = 0; input.value = '';
      el.hidden = false; st.isOpen = true;
      host.classList.add('is-browsing');
      render();
      requestAnimationFrame(() => el.classList.add('is-in'));
      input.focus({ preventScroll: true });
    }
    function closeB(quiet) {
      if (!st.isOpen) return;
      st.isOpen = false;
      el.classList.remove('is-in');
      el.hidden = true;
      host.classList.remove('is-browsing');
      if (dict) { try { dict.abort(); } catch (e) {} dict = null; }
      if (!quiet) notch.focus({ preventScroll: true });
    }
    input.addEventListener('input', () => { st.sel = 0; render(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const direction = e.key === 'ArrowDown' ? 1 : -1;
        const count = st.rows.length;
        for (let step = 1; step <= count; step++) {
          const next = (st.sel + direction * step + count) % count;
          if (!st.rows[next].dim) { st.sel = next; break; }
        }
        render();
      }
      else if (e.key === 'Enter') { e.preventDefault(); act(st.rows[st.sel]); }
      else if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (input.value) { input.value = ''; render(); } else if (st.cat) { st.cat = null; st.sel = 0; render(); } else closeB();
      } else if ((e.ctrlKey || e.metaKey) && /^[1-4]$/.test(e.key)) {
        e.preventDefault(); input.value = ''; st.cat = CATS[+e.key - 1][0]; st.sel = 0; render();
      }
    });
    list.addEventListener('click', (e) => {
      if (e.target.closest('[data-back]')) { st.cat = null; st.sel = 0; render(); input.focus(); return; }
      const r = e.target.closest('[data-r]');
      if (r) act(st.rows[+r.getAttribute('data-r')]);
    });
    list.addEventListener('pointermove', (e) => {
      const r = e.target.closest('[data-r]');
      if (r && +r.getAttribute('data-r') !== st.sel) { st.sel = +r.getAttribute('data-r'); list.querySelectorAll('[data-r]').forEach((n) => n.setAttribute('aria-selected', n === r ? 'true' : 'false')); }
    });
    d.addEventListener('pointerdown', (e) => { if (st.isOpen && !el.contains(e.target) && !host.contains(e.target)) closeB(true); });
    // the mic: the browser's dictation, in place of macOS Dictation
    let dict = null;
    if (mic) mic.addEventListener('click', () => {
      if (dict) { try { dict.stop(); } catch (e) {} return; }
      dict = new SR();
      dict.interimResults = true; dict.lang = navigator.language || 'en-US';
      mic.classList.add('is-on');
      dict.onresult = (e) => { input.value = [].map.call(e.results, (r) => r[0].transcript).join(' '); st.sel = 0; render(); };
      dict.onend = () => { dict = null; mic.classList.remove('is-on'); input.focus(); };
      dict.onerror = (e) => { if (e.error === 'not-allowed') micBlocked('Dictation'); };
      try { dict.start(); } catch (e) { dict = null; mic.classList.remove('is-on'); }
    });
    return { open: openB, close: closeB, get isOpen() { return st.isOpen; } };
  })();

  /* =====================================================================
     Outside hooks: the Island window's buttons, the device switch, ticks
     ===================================================================== */
  d.addEventListener('click', (e) => {
    const a = e.target.closest('[data-island-open], [data-island-tool]');
    if (!a) return;
    e.preventDefault();
    if (os.getAttribute('data-device') !== 'mac' && OS) OS.setDevice('mac');
    const id = a.getAttribute('data-island-tool');
    hov.visited = false;
    if (id && TOOL[id]) openPage(id, true); else { view.stick = true; open('home'); }
  });
  os.addEventListener('os:device', (e) => {
    if (e.detail !== 'mac') { close(); browse.close(true); }
    if (prompter.panel) prompter.panel.hidden = e.detail !== 'mac';
  });
  addEventListener('resize', () => { pageKey = ''; refresh(); });
  const modifierKeys = new Set();
  let lastLeftCommand = -Infinity;
  addEventListener('blur', () => { modifierKeys.clear(); lastLeftCommand = -Infinity; });
  d.addEventListener('keyup', (e) => { modifierKeys.delete(e.code); });
  d.addEventListener('keydown', (e) => {
    if (['MetaRight', 'ShiftRight'].includes(e.code)) modifierKeys.add(e.code);
    if (e.code === 'MetaLeft' && !e.repeat && modifierKeys.has('MetaRight') && modifierKeys.has('ShiftRight') &&
        os.getAttribute('data-device') === 'mac' && !quit) {
      const now = performance.now();
      if (now - lastLeftCommand < 500) {
        e.preventDefault();
        if (view.open && view.page === 'synctype') { sync.end(); close(true); }
        else sync.open();
        lastLeftCommand = -Infinity;
      } else lastLeftCommand = now;
    }
    if (e.key === 'Escape' && browse.isOpen) browse.close();
  });

  setInterval(() => { timer.tick(); paintLive(); }, 250);
  setInterval(breakTick, 5000);
  let nextVisual = Date.now();
  setInterval(() => {
    if (Date.now() < nextVisual) return;
    nextVisual = Date.now() + num('song-gifs.interval') * 1000;
    const row = page.querySelector('.im__visuals');
    if (!row || !view.open || row.contains(d.activeElement) || mediaDialog.open) return;
    visuals.frame = (visuals.frame + 1) % 5;
    row.innerHTML = visualButtons();
  }, 1000);

  awareness.apply();  // only listens if it was left on, and the browser keeps the mic grant
  refresh();

  if (OS) {
    OS.island = {
      open: (p) => open(p && TOOL[p] ? p : 'home'), close: close, browse: () => browse.open(),
      alert: (title, sub) => showAlert({ sym: 'check', title: title, sub: sub }),
      ask: (text) => { const r = P.parse(text); if (r.cmd) run(r.cmd); return r; }
    };
  }
})();
