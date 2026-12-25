/* Island, the interactive notch on computer.html: a web replica of Island,
   Sean's macOS notch app, with an XP skin and browser-based previews.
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
  const glyph = (n) => '<svg class="g" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#osg_' + n + '"/></svg>';
  const tile = (n, off) => '<span class="i-tile' + (off ? ' is-off' : '') + '">' + glyph(n) + '</span>';
  const ICON = {
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z" fill="currentColor"/><path d="M12 10v4.5M12 17.4v.1" stroke="#000" stroke-width="2.2" stroke-linecap="round"/></svg>',
    grid: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1.3"/><rect x="9" y="2" width="5" height="5" rx="1.3"/><rect x="2" y="9" width="5" height="5" rx="1.3"/><rect x="9" y="9" width="5" height="5" rx="1.3"/></svg>',
    back: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    search: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.3 10.3L14 14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    mic: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5"/><path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 2.6v10.8c0 .5.5.8 1 .5l8.4-5.4c.4-.3.4-.8 0-1.1L5.2 2.1c-.5-.3-1 0-1 .5z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx="1"/><rect x="9.3" y="2.5" width="3.2" height="11" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M10 3.4v9.2c0 .4-.4.6-.7.4L3 8.4a.5.5 0 0 1 0-.8L9.3 3c.3-.2.7 0 .7.4zM18 3.4v9.2c0 .4-.4.6-.7.4L11 8.4a.5.5 0 0 1 0-.8L17.3 3c.3-.2.7 0 .7.4z"/></svg>',
    next: '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M10 3.4v9.2c0 .4.4.6.7.4L17 8.4a.5.5 0 0 0 0-.8L10.7 3c-.3-.2-.7 0-.7.4zM2 3.4v9.2c0 .4.4.6.7.4L9 8.4a.5.5 0 0 0 0-.8L2.7 3c-.3-.2-.7 0-.7.4z"/></svg>',
    x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    capsule: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="5" width="13" height="6" rx="3"/></svg>',
    sliders: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.5h12M2 11.5h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="5.5" cy="4.5" r="2"/><circle cx="10.5" cy="11.5" r="2"/></svg>',
    radio: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2"/><path d="M4.6 4.6a4.8 4.8 0 0 0 0 6.8M11.4 4.6a4.8 4.8 0 0 1 0 6.8M2.5 2.5a7.8 7.8 0 0 0 0 11M13.5 2.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    bolt: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 1L3 9h4l-1 6 6.5-8h-4z"/></svg>',
    bell: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8a3.8 3.8 0 0 0-3.8 3.8v2.6L2.8 11h10.4l-1.4-2.8V5.6A3.8 3.8 0 0 0 8 1.8z"/><path d="M6.4 12.3h3.2a1.6 1.6 0 0 1-3.2 0z"/></svg>',
    heart: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14s-5.8-3.5-5.8-7.6A3.1 3.1 0 0 1 8 4.6a3.1 3.1 0 0 1 5.8 1.8C13.8 10.5 8 14 8 14z"/></svg>',
    plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4.5" y="8.5" width="11" height="8.5" rx="2" fill="currentColor"/><path d="M7 8.5V6.5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>',
    tick: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4l2.7 2.7L12.2 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    loc: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 2L2 7.3l5.2 1.5L8.7 14z"/></svg>',
    note: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 15.2V5.6l9-2v9.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><ellipse cx="5.6" cy="15.3" rx="2.4" ry="1.9" fill="currentColor"/><ellipse cx="14.6" cy="13.1" rx="2.4" ry="1.9" fill="currentColor"/></svg>'
  };
  const icon = (n) => '<span class="i-sym">' + ICON[n] + '</span>';

  // SF Symbol stand-ins for the tools (Island draws ear.fill, timer, gauge, and so on)
  const SYM = {
    ear: '<path d="M6 8a4.4 4.4 0 1 1 8.1 2.5c-.9 1.2-2 1.8-2.2 3.4-.2 1.6-1.2 2.6-2.6 2.6-1.3 0-2.3-1-2.3-2.1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M8.6 8.3a1.6 1.6 0 1 1 2.5 1.3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    timer: '<circle cx="10" cy="11" r="6.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8 2.6h4M10 11V7.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    bell: '<path d="M10 2.6a4.6 4.6 0 0 0-4.6 4.6V10L4 13.2h12L14.6 10V7.2A4.6 4.6 0 0 0 10 2.6z" fill="currentColor"/><path d="M8.1 14.8h3.8a1.9 1.9 0 0 1-3.8 0z" fill="currentColor"/>',
    gauge: '<path d="M3.5 13.8a6.5 6.5 0 1 1 13 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M10 13.8l3.2-4.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="10" cy="13.8" r="1.6" fill="currentColor"/>',
    keys: '<path d="M2.8 15l3.1-9.5L9 15M4.1 11.8h3.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.6 4.3h3.4M12.6 15.7h3.4M14.3 4.3v11.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    behind: '<path d="M3 6.5v-2A1.5 1.5 0 0 1 4.5 3h2M13.5 3h2A1.5 1.5 0 0 1 17 4.5v2M17 13.5v2a1.5 1.5 0 0 1-1.5 1.5h-2M6.5 17h-2A1.5 1.5 0 0 1 3 15.5v-2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="10" cy="8.2" r="2.3" fill="currentColor"/><path d="M6 14.6c.5-2 2.1-3.1 4-3.1s3.5 1.1 4 3.1z" fill="currentColor"/>',
    hand: '<path d="M7.4 3.6a1.3 1.3 0 0 1 2.6 0V9l.1-1.3a1.2 1.2 0 0 1 2.4.2l-.1.9a1.2 1.2 0 0 1 2.4.3v.6a1.1 1.1 0 0 1 2.1.4V12c0 3-2.2 5-5 5h-.6c-1.8 0-3-.8-4-2.2l-2.7-3.3a1.2 1.2 0 0 1 1.8-1.5l1 1.1z" fill="currentColor"/>',
    cards: '<rect x="2.4" y="5" width="15.2" height="10.4" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10 7.1l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="currentColor"/><path d="M7 17.6h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    chat: '<path d="M3 4.3h8.8a1.5 1.5 0 0 1 1.5 1.5v4.6a1.5 1.5 0 0 1-1.5 1.5H7.2l-3 2.6v-2.6H3a1.5 1.5 0 0 1-1.5-1.5V5.8A1.5 1.5 0 0 1 3 4.3z" fill="currentColor"/><path d="M14.8 7.8H17a1.5 1.5 0 0 1 1.5 1.5v4.4a1.5 1.5 0 0 1-1.5 1.5h-.6v2.4l-2.8-2.4H9.4a1.5 1.5 0 0 1-1.5-1.5v-.6h3.9a3 3 0 0 0 3-3z" fill="currentColor" opacity=".7"/>',
    wave: '<rect x="2.4" y="3" width="7.2" height="14" rx="1.8" fill="currentColor"/><rect x="10.4" y="3" width="7.2" height="14" rx="1.8" fill="currentColor" opacity=".7"/><circle cx="6" cy="12.2" r="2.1" fill="#000"/><circle cx="14" cy="12.2" r="2.1" fill="#000"/><circle cx="6" cy="6.4" r="1" fill="#000"/><circle cx="14" cy="6.4" r="1" fill="#000"/>',
    prompt: '<path d="M3 5h14M3 8.5h9M3 12h14M3 15.5h9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    nova: '<circle cx="10" cy="10" r="8" fill="currentColor"/><path d="M6.2 9.6v.8M8.1 7.8v4.4M10 6v8M11.9 8.3v3.4M13.8 9.3v1.4" stroke="#000" stroke-width="1.5" stroke-linecap="round"/>',
    island: '<rect x="2" y="7" width="16" height="6" rx="3" fill="currentColor"/>',
    battery: '<rect x="2" y="6" width="14" height="8" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3.9" y="7.9" width="4" height="4.2" rx=".8" fill="currentColor"/><path d="M17.6 8.6v2.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    lock: '<rect x="4.5" y="8.5" width="11" height="8.5" rx="2" fill="currentColor"/><path d="M7 8.5V6.5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.9"/>',
    check: '<circle cx="10" cy="10" r="8" fill="currentColor"/><path d="M6.4 10.3l2.4 2.4 4.8-5.1" fill="none" stroke="#000" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    warn: '<path d="M10 2.8l8 14.2H2z" fill="currentColor"/><path d="M10 8.4v3.8M10 14.6v.1" stroke="#000" stroke-width="1.9" stroke-linecap="round"/>'
  };
  const sym = (n) => '<svg class="s" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' + (SYM[n] || SYM.island) + '</svg>';
  // the assistants' marks, drawn small for the Limits page and the compact island
  const LOGO = {
    claude: '<svg viewBox="0 0 20 20" aria-hidden="true">' + Array.from({ length: 10 }, (_, i) => {
      const a = i * Math.PI / 5 + 0.2, r = i % 2 ? 6.4 : 8.2;
      return '<path d="M' + (10 + Math.cos(a) * 1.6).toFixed(2) + ' ' + (10 + Math.sin(a) * 1.6).toFixed(2) + 'L' + (10 + Math.cos(a) * r).toFixed(2) + ' ' + (10 + Math.sin(a) * r).toFixed(2) + '"/>';
    }).join('') + '</svg>',
    chatgpt: '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5"><rect x="6.4" y="2.6" width="7.2" height="14.8" rx="3.6"/><rect x="6.4" y="2.6" width="7.2" height="14.8" rx="3.6" transform="rotate(60 10 10)"/><rect x="6.4" y="2.6" width="7.2" height="14.8" rx="3.6" transform="rotate(120 10 10)"/></g></svg>'
  };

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
    toggle('awareness.mirror','awareness',['Swap left and right'],false,['mirror directions']),
    choice('awareness.mic','awareness',['Microphone'],['Browser default','Sample array'],0,{kw:['mic','input'],ordered:false}),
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

    choice('song-gifs.interval', 'song-gifs', ['New GIFs every'], ['10 s', '15 s', '30 s', '60 s'], 1, { kw: ['refresh every', 'visual refresh rate', 'gif rotation'] }),
    toggle('song-gifs.ai', 'song-gifs', ['AI'], false, ['ai gifs', 'pick gifs with ai']),
    toggle('aiLimits.glance', 'ai-limits', ['Limits page'], true, ['limits glance', 'limits card']),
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
    { id: 'behind-me', name: 'Behind Me', glyph: 'behind', aliases: ['stranger alerts', 'someone behind me'], def: false },
    { id: 'air-mouse', name: 'Air Mouse', glyph: 'hand', aliases: [], def: false },
    { id: 'song-gifs', name: 'Song GIFs', glyph: 'cards', aliases: ['gif', 'gifs', 'visuals', 'song visuals'], def: true },
    { id: 'ai-limits', name: 'AI Limits', glyph: 'gauge', aliases: ['limits', 'usage'], def: true },
    { id: 'ai-updates', name: 'AI Updates', glyph: 'bell', sym: 'chat', aliases: [], def: true },
    { id: 'timer', name: 'Timer', glyph: 'timer', aliases: ['pomodoro', 'timers'], live: true, def: true },
    { id: 'prompter', name: 'Prompter', glyph: 'prompt', aliases: ['teleprompter'], live: true, def: true },
    { id: 'synctype', name: 'syncType', glyph: 'keys', aliases: ['sync type'], live: true, def: true },
    { id: 'audio-sync', name: 'Audio Sync', glyph: 'wave', aliases: ['stream to iphone'], def: false },
    { id: 'nova', name: 'Nova', glyph: 'chat', sym: 'nova', aliases: ['voice assistant'], def: false }
  ];
  // Keep the legacy desktop shortcut accessible without adding it to the native card stack.
  const legacyChat = {id:'chatresume',name:'ChatResume',glyph:'chat',aliases:[],def:false};
  const exampleTool = { id: 'battery-warning', name: 'Battery Warning', glyph: 'bell', sym: 'battery', aliases: ['battery example'], def: false };
  if (S.batteryExample) TOOLS.push(exampleTool);
  const TOOL = {chatresume:legacyChat};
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
    { title: 'Notch Lights', artist: 'Lowlight', bpm: 96, root: 57, prog: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -1, 2, 5]], hue: 205 },
    { title: 'Late Build', artist: 'The Commit Logs', bpm: 84, root: 52, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [2, 5, 9, 12], [-1, 2, 5, 9]], hue: 285 },
    { title: 'Night Drive', artist: 'Sunset Arcade', bpm: 112, root: 55, prog: [[0, 3, 7, 12], [-2, 2, 5, 10], [-4, 0, 3, 8], [-5, -2, 2, 7]], hue: 15 },
    { title: 'Static Bloom (Instrumental)', artist: 'Lowlight', bpm: 100, root: 50, prog: [[0, 7, 10, 14], [-2, 5, 9, 12], [-4, 3, 7, 10], [-5, 2, 5, 9]], hue: 150 }
  ];
  // original sample lyrics, timed to the demo loops (seconds into the track)
  const LYRICS = {
    'Notch Lights': { sync: 'word', lines: [[0.6, 'Glow along the edge of the screen'], [5.6, 'Little lights where the camera’s been'], [10.6, 'Every song you play, it shows'],
      [15.6, 'Folding open when the cursor goes'], [20.6, 'Hover close and the island wakes'], [25.6, 'Holding every timer that it makes'], [30.6, 'Notch lights, notch lights'], [35, 'Keeping time all through the night']] },
    'Late Build': { sync: 'word', lines: [[0.8, 'Coffee’s cold and the tests are red'], [6.5, 'One more push before I go to bed'], [12.2, 'Branch is clean but the build is slow'],
      [17.9, 'Watching numbers in the window glow'], [23.6, 'Ship it now or ship it at dawn'], [29.3, 'Either way the bug is gone'], [35, 'Late build, late build'], [40.7, 'Green across the board at last']] },
    'Night Drive': { sync: 'line', lines: [[0.5, 'Headlights on the empty road'], [4.8, 'Radio low and the city glow'], [9.1, 'Windows down, no place to be'], [13.4, 'Just the hum, the hills and me'],
      [17.7, 'Night drive, night drive'], [22, 'Every signal turning green'], [26.3, 'Night drive, night drive'], [30.6, 'Somewhere far from every screen']] }
  };
  // the sources Island sees playing: each has its own playback and volume
  const MEDIA = [
    { id: 'spotify', name: 'Spotify', first: 0, heart: '#1ed760' },
    { id: 'music', name: 'Music', first: 1, heart: '#ff375f' },
    { id: 'safari', name: 'Safari', first: 3, heart: '#ff375f' }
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
      if (this.mediaSource === MEDIA[0]) { S.track = this.i; save(); }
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
    kind: null, phase: 'focus', round: 1, total: 0, endAt: 0, paused: null, waiting: null, tint: 'study',
    running() { return !!this.kind; },
    tintKey() { return this.kind === 'pomo' ? (this.phase === 'focus' ? 'study' : 'break') : this.tint === 'break' ? 'break' : 'study'; },
    left() { return this.paused != null ? this.paused : Math.max(0, (this.endAt - Date.now()) / 1000); },
    label() {
      if (this.kind === 'simple') return clockShort(this.total) + ' timer';
      return this.phase === 'focus' ? 'Focus ' + this.round + ' of ' + (num('timer.rounds')) : this.phase === 'short' ? 'Short break' : 'Long break';
    },
    start(secs, tint) {
      if (!isOn('timer')) { S.on.timer = true; save(); }
      if (!Number.isFinite(secs) || secs <= 0) return;
      secs = Math.min(secs, 86399);
      this.tint = tint || 'study';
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
      const { kind, phase, round, total, endAt, paused, waiting, tint } = this;
      S.timer = kind ? { kind, phase, round, total, endAt, paused, waiting, tint } : null;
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
        showAlert({ glyph: 'timer', tint: TIMER_TINT[this.tintKey()], title: 'Time’s up', sub: clockShort(this.total) + ' timer', secs: 6 });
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
    const { kind, phase, round, total, endAt, paused, waiting, tint } = S.timer;
    Object.assign(timer, { kind, phase, round, total, endAt, paused, waiting, tint: tint || 'study' });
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
      if(get('awareness.mic')) return 'Sample microphone array';
      const w = this.words();
      return 'Listening for “' + (w[0] || '…') + '”';
    },
    apply() {
      if (isOn('awareness') && SR && !get('awareness.mic')) {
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
     Weather (Los Angeles, Open-Meteo), with a believable sample day when
     the network is out, and the glance card's pages
     ===================================================================== */
  const city = () => S.location?.name || 'Los Angeles';
  async function chooseCity(name) {
    try {
      const response=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name='+encodeURIComponent(name));
      const place=(await response.json()).results?.[0];
      if(!place) throw new Error();
      S.location={name:place.name,lat:place.latitude,lon:place.longitude};
      save(); weather.data=null; weather.loading=false; weather.load();
      showAlert({sym:'check',title:'Weather city · '+city()});
    } catch { showAlert({sym:'warn',title:'Could not find that city',sub:'Check the spelling and connection.'}); }
  }
  const weather = {
    data: null, failed: false, loading: false,
    load() {
      if (this.data || this.loading) return;
      const key='srm-island-wx2-'+city(), request=this.request=Symbol();
      try {
        const c = JSON.parse(sessionStorage.getItem(key) || 'null');
        if (c && Date.now() - c.at < 30 * 60000) { this.data = c.data; return; }
      } catch (e) {}
      this.loading = true;
      fetch('https://api.open-meteo.com/v1/forecast?latitude='+(S.location?.lat??34.05)+'&longitude='+(S.location?.lon??-118.24)+'&current=temperature_2m,weather_code,is_day' +
            '&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min' +
            '&temperature_unit=fahrenheit&timezone=auto&forecast_days=2')
        .then((r) => r.ok ? r.json() : Promise.reject(r.status))
        .then((j) => {
          if(request!==this.request)return;
          this.data = j;
          try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data: j })); } catch (e) {}
        })
        .catch(() => { this.failed = true; })
        .then(() => { if(request!==this.request)return; this.loading = false; if (view.open && view.page === 'home') paintGlance(); });
    },
    now() {
      const j = this.data;
      if (j && j.current && j.hourly && j.hourly.time) {
        const key = (j.current.time || '').slice(0, 13);
        const i = j.hourly.time.findIndex((t) => t.slice(0, 13) === key);
        const hours = i < 0 ? [] : [1, 2, 3, 4].map((k) => ({
          h: +String(j.hourly.time[i + k] || '').slice(11, 13), temp: j.hourly.temperature_2m[i + k],
          code: j.hourly.weather_code[i + k], day: j.hourly.is_day ? j.hourly.is_day[i + k] !== 0 : true
        })).filter((x) => x.temp != null);
        return { temp: j.current.temperature_2m, code: j.current.weather_code, day: j.current.is_day !== 0,
          hi: j.daily ? j.daily.temperature_2m_max[0] : null, lo: j.daily ? j.daily.temperature_2m_min[0] : null, hours, sample: false };
      }
      // sample: a clear December day in Los Angeles, warmest mid-afternoon
      const h = new Date().getHours();
      const curve = (x) => 64.5 + 10.5 * Math.cos((x - 15) / 24 * 2 * Math.PI);
      const isDay = (x) => (x % 24) >= 7 && (x % 24) < 17;
      return { temp: curve(h), code: h >= 12 && h < 16 ? 2 : 1, day: isDay(h), hi: 75, lo: 56,
        hours: [1, 2, 3, 4].map((k) => ({ h: (h + k) % 24, temp: curve(h + k), code: (h + k) % 24 === 14 ? 2 : 1, day: isDay(h + k) })), sample: true };
    },
    code() { return this.now().code; }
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
  // multicolour weather symbols, like SF Symbols' sun.max.fill, cloud.sun.fill and so on
  function wxIcon(kind, day) {
    const cloud = (dy, fill) => '<path transform="translate(0 ' + dy + ')" d="M5.6 15h9a3.4 3.4 0 0 0 .3-6.8 4.8 4.8 0 0 0-9.2 1.3A2.8 2.8 0 0 0 5.6 15z" fill="' + (fill || '#fff') + '"/>';
    const sun = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#ffd60a"/>' + Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return '<path d="M' + (x + Math.cos(a) * (r + 1.6)).toFixed(1) + ' ' + (y + Math.sin(a) * (r + 1.6)).toFixed(1) + 'L' + (x + Math.cos(a) * (r + 3.2)).toFixed(1) + ' ' + (y + Math.sin(a) * (r + 3.2)).toFixed(1) + '" stroke="#ffd60a" stroke-width="1.5" stroke-linecap="round"/>';
    }).join('');
    const moon = (x, y, s) => '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M7.6-6.2A7 7 0 1 0 7 7.4 5.6 5.6 0 0 1 7.6-6.2z" fill="#f2f2f7"/>';
    let g;
    switch (kind) {
      case 'clear': g = day ? sun(10, 10, 3.8) : moon(9, 10, 1); break;
      case 'partly': g = (day ? sun(13, 6.8, 2.8) : moon(12.6, 6.6, .62)) + cloud(1.6); break;
      case 'cloudy': g = cloud(-1); break;
      case 'fog': g = cloud(-3) + '<path d="M4 15.5h12M6 18h8" stroke="#c7c7cc" stroke-width="1.5" stroke-linecap="round"/>'; break;
      case 'drizzle': g = cloud(-3) + '<path d="M8 15.4l-.6 1.6M12 15.4l-.6 1.6" stroke="#64d2ff" stroke-width="1.5" stroke-linecap="round"/>'; break;
      case 'rain': g = cloud(-3) + '<path d="M7 15.2l-1 2.6M10.5 15.2l-1 2.6M14 15.2l-1 2.6" stroke="#64d2ff" stroke-width="1.6" stroke-linecap="round"/>'; break;
      case 'snow': g = cloud(-3) + '<g fill="#fff"><circle cx="7" cy="16.5" r="1"/><circle cx="10.5" cy="18" r="1"/><circle cx="14" cy="16.5" r="1"/></g>'; break;
      case 'storm': g = cloud(-3) + '<path d="M10.8 13.2l-2.4 3.6h2.2l-1 3 3.2-4.4h-2.2l1.2-2.2z" fill="#ffd60a"/>'; break;
      default: g = sun(10, 10, 3.8);
    }
    return '<svg class="wx" viewBox="0 0 20 20" aria-hidden="true">' + g + '</svg>';
  }
  const deg = (v) => v == null ? '–' : Math.round(v) + '°';
  const hourLabel = (h) => uses12h ? ((h % 12) || 12) + (h < 12 ? 'AM' : 'PM') : String(h).padStart(2, '0');

  const REMINDERS = [
    { id: 'ship', t: 'Ship the portfolio computer', d: 'Today, 6:00 PM' },
    { id: 'recruiter', t: 'Reply to the recruiter', d: 'Tomorrow, 9:00 AM' },
    { id: 'airpods', t: 'Charge AirPods', d: 'Tonight' },
    { id: 'dentist', t: 'Book a dentist visit', d: 'Friday' }
  ];
  // events that always sit a little ahead of now, so the card reads like a real day
  function calendarEvents() {
    const now = Date.now(), q = 15 * 60000;
    const at = (mins) => new Date(Math.ceil((now + mins * 60000) / q) * q);
    const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(9, 30, 0, 0);
    return [
      { t: 'Design review', at: at(35), len: 45, color: '#0a84ff', where: 'Zoom' },
      { t: 'Gym · legs', at: at(150), len: 60, color: '#30d158', where: 'Campus gym' },
      { t: 'Standup', at: t, len: 15, color: '#ff9f0a', where: 'Island team' }
    ];
  }
  function glancePages() { return ['weather'].concat(get('aiLimits.glance') ? ['limits'] : [], ['reminders', 'calendar']); }
  const glance = { i: 0, drag: 0, v: 0 };
  glance.i = Math.max(0, glancePages().indexOf(S.glance || 'weather'));

  function glanceHTML(p) {
    if (p === 'weather') {
      const w = weather.now(), k = wxKind(w.code);
      return '<button type="button" class="gw" data-weather aria-label="'+esc(city())+', ' + deg(w.temp) + ', ' + WX_NAME[k] + (w.sample ? ' (sample)' : '') + '. Open the forecast.">' +
        '<span class="gw__top"><span class="gw__now">' + wxIcon(k, w.day) + '<b>' + deg(w.temp) + '</b></span>' +
        '<span class="gw__hl"><b>H:' + deg(w.hi) + ' L:' + deg(w.lo) + '</b><small>' + ICON.loc + esc(w.sample?'LA · sample':city()) + '</small></span></span>' +
        '<span class="gw__hrs">' + w.hours.map((h) => '<span><small>' + hourLabel(h.h) + '</small>' + wxIcon(wxKind(h.code), h.day) + '<b>' + deg(h.temp) + '</b></span>').join('') + '</span></button>';
    }
    if (p === 'limits') {
      return '<div class="gl">' + [['claude', 'Claude', 34, 21], ['chatgpt', 'ChatGPT', 8, 12]].map((r) =>
        '<div class="gl__row"><span class="gl__logo gl__logo--' + r[0] + '" title="' + r[1] + '">' + LOGO[r[0]] + '</span>' +
        '<span class="gl__bars"><span class="gl__bar" title="5-hour: ' + r[2] + '%"><i style="width:' + r[2] + '%"></i></span>' +
        '<span class="gl__bar" title="Weekly: ' + r[3] + '%"><i style="width:' + r[3] + '%"></i></span></span>' +
        '<span class="gl__pc num"><b>' + r[2] + '%</b><small>' + r[3] + '%</small></span></div>').join('') + '</div>';
    }
    if (p === 'reminders') {
      const list = REMINDERS.filter((r) => !(S.remindersDone || []).includes(r.id));
      if (!list.length) return '<div class="gr gr--empty"><b>All done</b><button type="button" class="gr__undo" data-reminders-reset>Bring them back</button></div>';
      return '<div class="gr"><div class="gr__big"><button type="button" class="gr__tick" data-reminder="' + list[0].id + '" aria-label="Mark done: ' + esc(list[0].t) + '"></button>' +
        '<span><b>' + esc(list[0].t) + '</b><small>' + esc(list[0].d) + '</small></span></div>' +
        list.slice(1, 3).map((r) => '<p class="gr__dim"><i class="gr__o"></i>' + esc(r.t) + '</p>').join('') + '</div>';
    }
    const ev = calendarEvents();
    const when = (e) => {
      const mins = Math.round((e.at - Date.now()) / 60000);
      return mins < 60 ? 'in ' + Math.max(1, mins) + ' min' : timeShort(e.at) + ' – ' + timeShort(new Date(e.at.getTime() + e.len * 60000));
    };
    return '<div class="gr"><div class="gr__big"><i class="gr__cap" style="background:' + ev[0].color + '"></i>' +
      '<span><b>' + esc(ev[0].t) + '</b><small>' + esc(when(ev[0]) + ' · ' + ev[0].where) + '</small></span></div>' +
      ev.slice(1).map((e) => '<p class="gr__dim"><i class="gr__c" style="background:' + e.color + '"></i>' + esc(e.t) + '<small>' +
        (e.at.getDate() === new Date().getDate() ? timeShort(e.at) : 'Tomorrow') + '</small></p>').join('') + '</div>';
  }
  function paintGlance() {
    const g = page.querySelector('[data-glance]');
    if (!g) return;
    const pages = glancePages();
    glance.i = clamp(glance.i, 0, pages.length - 1);
    g.innerHTML = '<div class="ig__track">' + pages.map((p) => '<div class="ig__page" data-gpage="' + p + '">' + glanceHTML(p) + '</div>').join('') + '</div>';
    const dots = page.querySelector('.ig__dots');
    if (dots) dots.innerHTML = pages.map((p, i) => '<button type="button" role="tab" data-gdot="' + i + '" aria-label="' + p + '"></button>').join('');
    glanceApply(false);
  }
  // rubber band past the first and last page, like a UIScrollView
  const rubber = (x, dim) => Math.sign(x) * (1 - 1 / (Math.abs(x) * 0.55 / dim + 1)) * dim;
  function glanceApply(animate) {
    const g = page.querySelector('[data-glance]');
    const track = g && g.firstElementChild;
    if (!track) return;
    const H = g.clientHeight, n = track.children.length;
    let off = glance.drag;
    if ((glance.i === 0 && off > 0) || (glance.i === n - 1 && off < 0)) off = rubber(off, H);
    track.style.transition = animate ? 'transform var(--sp-glance-d) var(--sp-glance)' : 'none';
    track.style.transform = 'translateY(' + (-glance.i * H + off).toFixed(2) + 'px)';
    Array.from(track.children).forEach((p, i) => { p.inert = i !== glance.i; });
    page.querySelectorAll('[data-gdot]').forEach((b) => {
      const on = +b.getAttribute('data-gdot') === glance.i;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }
  function glanceGo(i) {
    const pages = glancePages();
    glance.i = clamp(i, 0, pages.length - 1);
    glance.drag = 0;
    S.glance = pages[glance.i];
    save();
    glanceApply(true);
  }
  // past a quarter of the card, or on a flick, it springs to the next page
  function glanceSettle() {
    const g = page.querySelector('[data-glance]');
    const H = g ? g.clientHeight : 66;
    const dir = Math.abs(glance.drag) > H * 0.25 || Math.abs(glance.v) > 0.5 ? -Math.sign(glance.drag || glance.v) : 0;
    glance.v = 0;
    glanceGo(glance.i + dir);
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
      if (this.clouds.length) { this.start(); return; }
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
      const vol=text.trim().match(/^(?:set )?(spotify|music|safari) volume (?:to )?(off|mute|half|full|max|\d{1,3})%?$/i);
      if(vol) {
        const value=vol[2].toLowerCase();
        return {cmd:{t:'volume',source:vol[1].toLowerCase(),percent:Math.min(150,({off:0,mute:0,half:50,full:100,max:100})[value]??Number(value))}};
      }
      const value = text.match(/^(?:set\s+)?(weather city|listen for|trigger words|call[- ]out words|prompter script|teleprompter script)\s+(?:(?:to|as)\s+)?(.+)$/is);
      if (value) {
        const setting = value[1].toLowerCase();
        const id = setting==='weather city'?'city':setting.includes('script') ? 'script' : setting.includes('out') ? 'callOutWords' : 'listenFor';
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
    ...[
      ['play','Play',['play','play music','play song','play video','resume music','resume song','unpause music']],
      ['pause','Pause',['pause','pause music','pause song','pause video','stop music','stop song','stop video']],
      ['next','Next song',['next','next song','next track','skip song','skip track']],
      ['prev','Previous song',['previous','previous song','previous track','last song','go back song']]
    ].map(([id,title,phrases])=>({id:'media.'+id, title, phrases, run(){
      if(id==='play' && music.playing) return 'Already playing';
      if(id==='pause' && !music.playing) return 'Nothing is playing';
      handleTransport(id==='pause'?'play':id);
      return title;
    }})),
    ...['weather','calendar','limits','reminders'].map(name=>({
      id:'glance.'+name,title:'Show '+name,
      phrases:['show '+name,'open '+name,name].concat(name==='limits'?['show ai usage','show usage']:name==='calendar'?['show events']:[]),
      run(){
        if(name==='limits'&&!get('aiLimits.glance')) return openPage('ai-limits',true);
        openPage('home',true); glanceGo(glancePages().indexOf(name));
      }
    })),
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
    { id:'airMouse.doctor',tool:'air-mouse',title:'Run the Air Mouse doctor',phrases:['air mouse doctor','airmouse doctor','run doctor'],run:()=>{openPage('air-mouse',true);runDemo('doctor');} },
    { id:'behindMe.learn',tool:'behind-me',title:'Learn my face',phrases:['learn my face','add more photos of me'],run:()=>runDemo('face') },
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
        return action && { action: action.title, crumb: action.tool?['Island',TOOL[action.tool].name]:['Island'] };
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
      case 'volume': {
        const title=MEDIA.find(m=>m.id===cmd.source).name+' volume · '+cmd.percent+'%';
        return {action:title,done:title,crumb:['Island','Sound']};
      }
      case 'text': {
        const title = { city:'Weather city · '+cmd.value, script: 'Script', callOutWords: 'Call-out words', listenFor: 'Listen for' }[cmd.id];
        if (!title) return null;
        return { action: 'Set ' + title, done: title + ' updated', crumb: ['Island', cmd.id==='city'?'Weather':cmd.id === 'script' ? 'Prompter' : 'Awareness', title] };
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
      case 'volume': setVol(cmd.source,cmd.percent/100); break;
      case 'text': if(cmd.id==='city'){chooseCity(cmd.value);return;} S[cmd.id] = cmd.value; save(); pageKey = ''; refresh(); break;
      case 'timer': timer.start(cmd.secs); break;
    }
    showAlert({ sym: 'check', title: text.done, crumb: text.crumb, secs: 4.5 });
  }
  function afterSet(id) {
    if (['awareness.language','awareness.mic'].includes(id) && isOn('awareness')) { speech.release('awareness'); awareness.apply(); }
    if (id === 'prompter.textSize') prompter.paint();
    refresh();
  }

  /* =====================================================================
     Springs: SwiftUI's spring(response, dampingFraction), sampled into a
     CSS linear() easing so the browser runs the same curve
     ===================================================================== */
  function springCurve(response, damping) {
    const w = 2 * Math.PI / response, z = damping;
    const settle = Math.min(1.4, -Math.log(0.002) / (z * w));
    const N = 50, pts = [];
    for (let i = 0; i <= N; i++) {
      const t = settle * i / N;
      let x;
      if (z < 1) {
        const wd = w * Math.sqrt(1 - z * z);
        x = 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
      } else x = 1 - Math.exp(-w * t) * (1 + w * t);
      pts.push(+x.toFixed(4));
    }
    pts[N] = 1;
    return { ease: 'linear(' + pts.join(', ') + ')', dur: Math.round(settle * 1000) };
  }
  const SPRINGS = { open: [0.42, 0.76], close: [0.38, 0.95], reveal: [0.44, 0.82], glance: [0.34, 0.86], todo: [0.3, 0.85],
    flip: [0.3, 0.8], drum: [0.55, 0.86], sw: [0.25, 0.75], pop: [0.3, 0.5] };
  const canLinear = !!(window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)'));
  const EASE = {};
  Object.keys(SPRINGS).forEach((k) => {
    const c = springCurve(SPRINGS[k][0], SPRINGS[k][1]);
    EASE[k] = { ease: canLinear ? c.ease : (SPRINGS[k][1] >= 0.9 ? 'cubic-bezier(.25,.9,.3,1)' : 'cubic-bezier(.34,1.36,.5,1)'), dur: reduce ? 1 : c.dur };
    os.style.setProperty('--sp-' + k, EASE[k].ease);
    os.style.setProperty('--sp-' + k + '-d', EASE[k].dur + 'ms');
  });
  const springAnim = (el, frames, k) => el && el.animate && el.animate(frames, { duration: EASE[k].dur, easing: EASE[k].ease });
  // content grows out of the notch: one number, --shown, drives scale, blur and opacity
  if (window.CSS && CSS.registerProperty) {
    try { CSS.registerProperty({ name: '--shown', syntax: '<number>', inherits: true, initialValue: '0' }); } catch (e) {}
  }

  /* =====================================================================
     Alerts and notifications
     ===================================================================== */
  const alerts = { now: null, queue: [], timer: 0, notes: [] };
  const TINT = { timer: '#ff9f0a', ear: '#64d2ff', behind: '#ff453a', bell: '#bf5af2', gauge: '#ffd60a', keys: '#30d158', chat: '#0a84ff',
    check: '#fff', warn: '#ffcc4d', lock: '#fff', prompt: '#ff9f0a', island: '#fff', hand: '#64d2ff', wave: '#5e5ce6', cards: '#ff375f', nova: '#5e5ce6', battery: '#30d158' };
  const tintOf = (a) => a.tint || TINT[a.glyph || a.sym] || '#fff';
  const symOf = (a, cls) => '<span class="' + cls + '" style="color:' + tintOf(a) + '">' + sym(a.glyph || a.sym || 'check') + '</span>';
  const noteText = (a) => a.title + (a.sub ? ' · ' + a.sub : '');
  (function seedNotes() {
    const ago = (m) => new Date(Date.now() - m * 60000);
    alerts.notes = [
      { glyph: 'chat', title: 'Claude finished “Portfolio computer”', at: ago(4) },
      { glyph: 'ear', title: 'Heard “excuse me, Sean”', at: ago(18) },
      { glyph: 'timer', title: 'Focus done', sub: 'Take a 5 min break', at: ago(47) },
      { glyph: 'gauge', title: 'Claude limit reset', sub: 'Your 5-hour limit is back to full', at: ago(96) },
      { glyph: 'keys', title: 'Sent in 2 demo fields', sub: 'Messages, Notes', at: ago(161) }
    ];
  })();
  function showAlert(a) {
    a.at = new Date();
    if (!a.transient) {
      alerts.notes.unshift(a);
      alerts.notes = alerts.notes.slice(0, 30);
    }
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
    return '<span class="i-crumb">' + parts.map((p, i) => i === parts.length - 1 ? '<b>' + esc(p) + '</b>' : esc(p) + '<i>›</i>').join('') + '</span>';
  }
  function ago(at) {
    const m = Math.floor((Date.now() - at) / 60000);
    if (m < 1) return 'now';
    if (m < 60) return m + ' min ago';
    if (m < 60 * 24) return Math.floor(m / 60) + ' h ago';
    return at.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  /* =====================================================================
     The island element: flares, the shape, and inside it the compact
     views, the alert, and the open page (bar + page)
     ===================================================================== */
  host.className = 'isl';
  host.innerHTML =
    '<span class="isl__flare isl__flare--l" aria-hidden="true"><svg viewBox="0 0 8 8"><path d="M0 0H8V8Q8 0 0 0Z"/></svg></span>' +
    '<span class="isl__flare isl__flare--r" aria-hidden="true"><svg viewBox="0 0 8 8"><path d="M8 0H0V8Q0 0 8 0Z"/></svg></span>' +
    '<div class="isl__shape">' +
      '<div class="isl__compact"><span class="isl__cl"></span><span class="isl__cr"></span></div>' +
      '<div class="isl__alert" role="status"></div>' +
      '<div class="isl__body" role="region" aria-label="Island"><div class="isl__bar"></div><div class="isl__page"></div></div>' +
    '</div>' +
    '<button class="isl__notch" type="button" aria-label="Island" aria-expanded="false"><span class="isl__cam" aria-hidden="true"></span></button>';
  const notch = host.querySelector('.isl__notch');
  const compactL = host.querySelector('.isl__cl'), compactR = host.querySelector('.isl__cr');
  const alertBox = host.querySelector('.isl__alert');
  const body = host.querySelector('.isl__body');
  const bar = host.querySelector('.isl__bar');
  const page = host.querySelector('.isl__page');
  const live = d.createElement('div');
  live.className = 'sr-only'; live.setAttribute('aria-live', 'polite');
  os.appendChild(live);

  const view = { open: false, page: 'home', stick: false, gif: null, draft: {} };
  let quit = false;
  const NOTCH_W = () => innerWidth < 761 ? 120 : 180;
  const BAND = 30;               // the band (top bar) is the notch's height
  const EAR = BAND + 12;         // each side of the compact island
  const PAD_TOP = 6, INSET = 14, HOME_MIN = 148, TOOL_H = 360, LYRICS_H = 118;
  const isTool = (p) => !!TOOL[p] || p === 'make';

  // an AI working on Island: the stepping bar, and "Island is in use" on hover
  const ai = {
    on: false, pct: 0, step: 0, t: 0, started: 0, warned: false,
    start() {
      if (this.on) return;
      close();
      this.on = true; this.pct = 0; this.step = 0; this.started = Date.now();
      clearInterval(this.t);
      this.t = setInterval(() => {
        this.step = (this.step + 1) % 4;
        this.pct = Math.min(100, Math.floor((Date.now() - this.started) / 100));
        paintLive();
        if (this.pct >= 100) this.stop(true);
      }, 130);
      refresh();
    },
    stop(done) {
      clearInterval(this.t);
      this.on = false;
      refresh();
      if (done) showAlert({ glyph: 'chat', title: 'Claude is done with Island', sub: 'This preview changed nothing' });
    }
  };

  function mode() {
    if (quit) return 'collapsed';
    if (view.open) return 'page';
    if (alerts.now) return 'alert';
    if (ai.on || timer.running() || compactPlayer() || prompter.active) return 'compact';
    return 'collapsed';
  }

  function size(m) {
    const nw = NOTCH_W(), vw = innerWidth - 12;
    if (m === 'compact') return [nw + 2 * EAR, BAND];
    if (m === 'alert') return [Math.min(vw, Math.max(nw + 150, alerts.now && alerts.now.crumb ? 480 : 400)), BAND + 62];
    if (m === 'page') {
      const w = Math.min(vw, 660), p = view.page;
      page.style.width = w + 'px';
      let h;
      if (isTool(p)) h = BAND + TOOL_H;
      else if (p === 'lyrics') h = BAND + Math.max(page.scrollHeight, PAD_TOP + LYRICS_H + INSET);
      else if (p === 'notes') h = BAND + PAD_TOP + Math.max(1, Math.min(9, alerts.notes.length)) * 34 - 4 + INSET;
      else h = BAND + Math.max(PAD_TOP + HOME_MIN + INSET, page.scrollHeight);
      return [w, Math.min(innerHeight - 40, h)];
    }
    return [nw, BAND];
  }

  // only what changed: an input inside the page keeps its focus and caret
  function refresh() {
    const m = mode();
    const was = host.getAttribute('data-mode');
    host.setAttribute('data-mode', m);
    if (was !== m) host.setAttribute('data-grow', m === 'collapsed' || (was === 'page' && m !== 'page') || (was === 'alert' && m === 'compact') ? 'close' : 'open');
    host.setAttribute('data-page', view.open ? view.page : '');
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

  /* ---------- compact: music, a timer, an AI, or the Prompter beside the notch ---------- */
  const RR_SMALL = 'M12 1.25H17.75A5 5 0 0 1 22.75 6.25V17.75A5 5 0 0 1 17.75 22.75H6.25A5 5 0 0 1 1.25 17.75V6.25A5 5 0 0 1 6.25 1.25Z';
  let compactKey = '';
  function paintCompact(m) {
    if (m !== 'compact') { compactKey = ''; return; }
    const player = compactPlayer();
    const key = ai.on ? 'ai' : timer.running() ? 'timer' + timer.tintKey() : prompter.active ? 'prompt' : 'music' + player.source().id + player.i;
    if (key === compactKey) return;
    compactKey = key;
    if (ai.on) {
      compactL.innerHTML = '<span class="isl__ai"><span class="num" data-live="aipct"></span><i class="isl__aibar" data-live="aibar"></i></span>';
      compactR.innerHTML = '<span class="isl__logo">' + LOGO.claude + '</span>';
    } else if (timer.running()) {
      compactL.innerHTML = '<span class="isl__tring" style="color:' + TIMER_TINT[timer.tintKey()] + '"><svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.5"/><circle cx="11" cy="11" r="9.5" pathLength="100" data-live="tring"/></svg>' + sym('timer') + '</span>';
      compactR.innerHTML = '<span class="isl__tleft num" data-live="countdown"></span>';
    } else if (prompter.active) {
      compactL.innerHTML = '<span class="isl__psym">' + sym('prompt') + '</span>';
      compactR.innerHTML = '<span class="isl__dot"></span>';
    } else {
      compactL.innerHTML = '<span class="isl__art isl__art--s" style="--h:' + player.track().hue + '"><svg class="isl__ring" viewBox="0 0 24 24" aria-hidden="true"><path class="isl__ring-bg" d="' + RR_SMALL + '"/><path d="' + RR_SMALL + '" pathLength="100" data-live="compact-prog"/></svg></span>';
      compactR.innerHTML = '<button type="button" class="isl__bars" data-a="lyrics" aria-label="Show lyrics"><i></i><i></i><i></i><i></i></button>';
    }
  }
  function paintAlert(m) {
    if (m !== 'alert' || !alerts.now) return;
    const a = alerts.now;
    const key = a.at.getTime() + a.title;
    if (alertBox.getAttribute('data-k') === key) return;
    alertBox.setAttribute('data-k', key);
    alertBox.innerHTML = symOf(a, 'isl__aic') + '<span class="isl__atx"><b>' + esc(a.title) + '</b>' +
      (a.crumb ? crumbHTML(a.crumb) : a.sub ? '<span>' + esc(a.sub) + '</span>' : '') + '</span>';
  }

  /* ---------- the top bar: back chevron + title, and search (or × on Lyrics) ---------- */
  function paintBar() {
    const p = view.page;
    if (bar.getAttribute('data-k') === p) return;
    bar.setAttribute('data-k', p);
    const title = p === 'home' ? 'Island' : p === 'lyrics' ? 'Lyrics' : p === 'notes' ? 'Notifications' : p === 'make' ? 'Make a tool' : TOOL[p].name;
    bar.innerHTML = '<div class="isl__bl">' + (p !== 'home' && p !== 'lyrics' ? '<button type="button" class="i-btn" data-a="home" aria-label="Back to Home">' + ICON.back + '</button>' : '') +
      '<span class="isl__title">' + esc(title) + '</span></div><div class="isl__br">' +
      (p === 'lyrics' ? '<button type="button" class="i-btn" data-a="close-lyrics" aria-label="Close lyrics">' + ICON.x + '</button>'
                      : '<button type="button" class="i-btn" data-a="browse" aria-label="Search or Ask">' + ICON.search + '</button>') + '</div>';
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
    const oldPage = page.getAttribute('data-page');
    if (oldPage !== view.page) body.scrollTop = 0;
    const scroller = page.querySelector('[data-scroll]');
    const top = oldPage === view.page && scroller ? scroller.scrollTop : 0;
    const todoTop = oldPage === view.page && page.querySelector('.td__list') ? page.querySelector('.td__list').scrollTop : 0;
    const oldChips = new Map(Array.from(page.querySelectorAll('[data-setting] .i-chips'), (row) => [row.closest('[data-setting]').getAttribute('data-setting'), row.scrollLeft]));
    page.setAttribute('data-page', view.page);
    const p = view.page;
    page.innerHTML = p === 'home' ? homeHTML() : p === 'notes' ? notesPageHTML() : p === 'lyrics' ? lyricsHTML() : p === 'make' ? makeHTML() : toolHTML(p);
    if (oldPage !== p) springAnim(page, [{ opacity: 0.2 }, { opacity: 1 }], 'reveal');
    sky.stop();
    if (p === 'home') {
      paintGlance();
      const cv = page.querySelector('.ih__time canvas');
      if (cv) sky.attach(cv);
      page.querySelectorAll('[data-marquee]').forEach(marquee);
      const list = page.querySelector('.td__list');
      if (list) list.scrollTop = todoTop;
    }
    if (p === 'lyrics') { page.querySelectorAll('[data-marquee]').forEach(marquee); lyrics.key = ''; loop.kick(); }
    if (p === 'notes') notesTilt();
    if (p === 'timer') { wheels.attach(); loop.kick(); }
    if (p === 'synctype') paintSync();
    const sc = page.querySelector('[data-scroll]');
    if (sc) sc.scrollTop = top;
    if (oldPage === p) page.querySelectorAll('[data-setting] .i-chips').forEach((row) => { row.scrollLeft = oldChips.get(row.closest('[data-setting]').getAttribute('data-setting')) || 0; });
    if (k) {
      const n = page.querySelector('[data-k="' + k + '"]');
      if (n) { n.focus({ preventScroll: true }); if (selection && n.setSelectionRange) try { n.setSelectionRange(...selection); } catch (e) {} }
    }
  }
  function structKey() {
    const p = view.page;
    const parts = [p, alerts.notes.length, TOOLS.map((t) => +isOn(t.id)).join(''), S.batteryExample, S.batteryAllowed];
    if (p === 'home' || p === 'lyrics') parts.push(mediaIndex, music.i, visuals.favourite(), view.gif, get('aiLimits.glance'));
    if (p !== 'home' && p !== 'lyrics' && p !== 'notes') parts.push(JSON.stringify(S.set), JSON.stringify(S.number), timer.kind, timer.phase, timer.paused != null, timer.waiting,
      prompter.active, sync.picked.join(), SR ? speech.owner : '', previewPhone, behindPreview, behindIgnored, wheels.kind, (S.known || []).join());
    return parts.join('|');
  }

  /* ---------- controls ---------- */
  function sw(on, data, lab) {
    return '<button type="button" class="i-sw" role="switch" aria-checked="' + on + '" ' + data + ' aria-label="' + esc(lab) + '"><i></i></button>';
  }
  const pill = (text, attrs, hi) => '<button type="button" class="i-pill' + (hi ? ' i-pill--hi' : '') + '" ' + (attrs || '') + '>' + esc(text) + '</button>';
  const field = (k, value, ph, attrs) => '<input type="text" class="i-field" data-k="' + k + '" data-input="' + k + '" value="' + esc(value) + '" placeholder="' + esc(ph || '') +
    '" spellcheck="false" autocomplete="off" aria-label="' + esc(ph || k) + '" ' + (attrs || '') + '>';
  const row = (lab, ctl, attrs) => '<div class="sr" ' + (attrs || '') + '><span class="sr__l">' + esc(lab) + '</span><div class="sr__c">' + ctl + '</div></div>';

  /* ---------- Home: [clock 150] | [to-do] | [media 230] ---------- */
  function homeHTML() {
    const now = new Date();
    let h = '<div class="ih">';
    h += '<div class="ih__clock"><div class="ih__time"><canvas aria-hidden="true"></canvas><span class="ih__shade" aria-hidden="true"></span>' +
      '<div class="ih__tm"><b class="num" data-live="hm">' + hm(now) + '</b><span><i class="num" data-live="sec">' + sec(now) + '</i><i data-live="ampm">' + ampm(now) + '</i></span></div>' +
      '<div class="ih__date" data-live="date">' + esc(dateStr(now)) + '</div></div>' +
      '<div class="ig" data-glance aria-label="Glance: swipe or scroll for more"></div></div>';
    h += '<div class="ih__div"><span class="ig__dots" role="tablist" aria-label="Glance pages"></span></div>';
    h += '<div class="ih__todo">' + middleHTML() + '</div>';
    h += '<div class="ih__div"></div>';
    h += '<div class="ih__media">' + mediaHTML() + '</div></div>';
    if (view.gif != null) h += gifPreviewHTML(view.gif);
    return h;
  }

  /* ---------- the To-do column ---------- */
  const DEFAULT_TODOS = [['Email Prof. Kim about TA hours', false], ['Finish the Groo Money budgets screen', false], ['Groceries: oat milk, eggs', false],
    ['Book a flight home', true], ['Renew the parking permit', false]];
  const todos = () => {
    if (!Array.isArray(S.todos)) S.todos = DEFAULT_TODOS.map((t, i) => ({ id: 't' + i, text: t[0], done: t[1] }));
    return S.todos;
  };
  function todoRowHTML(t) {
    return '<div class="td__row' + (t.done ? ' is-done' : '') + '" data-todo="' + esc(t.id) + '">' +
      '<button type="button" class="td__check" data-todo-toggle role="checkbox" aria-checked="' + t.done + '" aria-label="' + esc(t.text) + '">' + ICON.tick + '</button>' +
      '<button type="button" class="td__text" data-todo-toggle tabindex="-1"><span>' + esc(t.text) + '</span></button>' +
      '<button type="button" class="td__del" data-todo-del aria-label="Delete ' + esc(t.text) + '">' + ICON.x + '</button></div>';
  }
  function bellHTML() {
    const n = alerts.notes.length;
    return n ? '<button type="button" class="td__bell" data-a="notes" aria-label="' + n + ' notifications">' + ICON.bell + '<b class="num">' + n + '</b></button>' : '';
  }
  let listOpen = false, taskDraft = '', previousTab;
  const xpIcon = t => '<img width="24" height="24" alt="" src="assets/img/xp/' + t.glyph + '.png">';
  function middleHTML() {
    const tabs = ['To-do','Active'].map((label,i) =>
      '<button data-middle="'+i+'" aria-pressed="'+(!!S.showActive===!!i)+'">'+label+'</button>').join('');
    const head = '<div class="td__head"><div class="ia-tabs">'+tabs+'</div>'+
      (S.showActive ? (listOpen ? '<button data-fold aria-label="Close the list">▲</button>' : '') : bellHTML())+'</div>';
    if (!S.showActive) return head + todoHTML();
    const front = TOOLS.find(t=>t.id===S.frontTool) || TOOLS.find(t=>isOn(t.id)) || TOOLS[0];
    const tools = listOpen ? [front,...TOOLS.filter(t=>t!==front)] : [front];
    const cards = tools.map(t=>`<div class="ia-card">
      <button data-launch="${t.id}" aria-label="Open ${esc(t.name)}">${xpIcon(t)}</button>
      <button data-pick="${t.id}" aria-expanded="${listOpen}" title="${listOpen?'Select tool':'Show all tools'}">
        <b>${esc(t.name)}</b><small data-live="status-${t.id}">${esc(status(t.id))}</small></button>
      ${sw(isOn(t.id),'data-sw="'+t.id+'"',t.name)}</div>`).join('');
    const notes = alerts.notes.slice(0,3).map(a=>'<button class="ia-note" data-a="notes">'+symOf(a,'nt__ic')+
      '<span>'+esc(noteText(a))+'</span><time data-ago="'+a.at.getTime()+'">'+ago(a.at)+'</time></button>').join('');
    return head+'<div class="ia-list'+(listOpen?' is-expanded':'')+'" data-scroll>'+cards+'</div>'+
      (listOpen?'':'<div class="ia-notes" role="group" aria-label="Recent notifications">'+(notes||'No notifications')+'</div>');
  }
  function updateMiddle() {
    const col=page.querySelector('.ih__todo');
    const input=col.querySelector('[data-todo-input]');
    if(input) taskDraft=input.value;
    col.innerHTML=middleHTML();
    if(!S.showActive) col.querySelector('[data-todo-input]').value=taskDraft;
    springAnim(col.lastElementChild,[{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],'todo');
  }
  function todoHTML() {
    return '<div class="td__list" role="list">' + todos().map(todoRowHTML).join('') +
      '<label class="td__add"><span class="td__plus">' + ICON.plus + '</span><input type="text" data-k="todo-add" data-todo-input placeholder="Add a task" aria-label="Add a task" autocomplete="off" spellcheck="false"></label></div>';
  }
  const todo = {
    add(text) {
      text = text.trim();
      if (!text) return;
      const t = { id: 't' + Date.now().toString(36), text, done: false };
      todos().push(t); save();
      const list = page.querySelector('.td__list'), add = list && list.querySelector('.td__add');
      if (!add) return;
      add.insertAdjacentHTML('beforebegin', todoRowHTML(t));
      const rowEl = add.previousElementSibling;
      springAnim(rowEl, [{ height: '0px', opacity: 0, transform: 'translateY(-6px)', marginTop: '-2px' }, { height: '24px', opacity: 1, transform: 'none', marginTop: '0px' }], 'todo');
      list.scrollTo({ top: list.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
    },
    toggle(id) {
      const t = todos().find((x) => x.id === id);
      if (!t) return;
      t.done = !t.done; save();
      const r = page.querySelector('[data-todo="' + CSS.escape(id) + '"]');
      if (!r) return;
      r.classList.toggle('is-done', t.done);
      r.querySelector('.td__check').setAttribute('aria-checked', String(t.done));
      if (t.done) springAnim(r.querySelector('.td__check'), [{ transform: 'scale(.6)' }, { transform: 'scale(1)' }], 'pop');
    },
    del(id) {
      S.todos = todos().filter((x) => x.id !== id); save();
      const r = page.querySelector('[data-todo="' + CSS.escape(id) + '"]');
      if (!r) return;
      r.style.pointerEvents = 'none';
      const next = r.nextElementSibling;
      const anim = springAnim(r, [{ height: '24px', opacity: 1, marginTop: '0px' }, { height: '0px', opacity: 0, marginTop: '-2px' }], 'todo');
      const done = () => { r.remove(); if (next) { const b = next.querySelector('.td__check, input'); if (b && body.contains(d.activeElement) === false) b.focus({ preventScroll: true }); } };
      if (anim) { anim.onfinish = done; } else done();
    }
  };

  /* ---------- the media column: a stack of source cards ---------- */
  const RR_ART = 'M29 1.25H50A6.75 6.75 0 0 1 56.75 8V50A6.75 6.75 0 0 1 50 56.75H8A6.75 6.75 0 0 1 1.25 50V8A6.75 6.75 0 0 1 8 1.25Z';
  const BADGE = {
    spotify: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#1ed760"/><path d="M5 7.6c3.4-1 7.2-.7 10.2.9M5.7 10.4c2.8-.8 5.9-.5 8.3.8M6.4 13c2.2-.6 4.5-.4 6.4.6" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round"/></svg>',
    music: '<svg viewBox="0 0 20 20" aria-hidden="true"><defs><linearGradient id="isl-mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fc5c7d"/><stop offset="1" stop-color="#fa233b"/></linearGradient></defs><rect width="20" height="20" rx="4.6" fill="url(#isl-mg)"/><path d="M8 13.6V6.4l6-1.4v7" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="6.6" cy="13.8" r="1.7" fill="#fff"/><circle cx="12.6" cy="12.2" r="1.7" fill="#fff"/></svg>',
    safari: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#fff"/><circle cx="10" cy="10" r="8.4" fill="#1e88f7"/><path d="M13.6 6.4L11 11 6.4 13.6 9 9z" fill="#fff"/><path d="M13.6 6.4L11 11 9 9z" fill="#ff3b30"/></svg>'
  };
  function transportHTML() {
    return '<div class="mc__btns"><button type="button" data-m="prev" aria-label="Previous">' + ICON.prev + '</button>' +
      '<button type="button" data-m="play" data-live="play" aria-label="' + (music.playing ? 'Pause' : 'Play') + '">' + (music.playing ? ICON.pause : ICON.play) + '</button>' +
      '<button type="button" data-m="next" aria-label="Next">' + ICON.next + '</button></div>';
  }
  function frontCardHTML(cd) {
    const tr = music.track(), src = music.source(), liked = !!(S.likes || {})[trackKey()];
    const art = cd
      ? '<span class="mc__cd" data-seek tabindex="0" role="slider" aria-label="Playback position: scroll to seek" style="--h:' + tr.hue + '"><span class="mc__disc" data-live="cd"></span><span class="mc__sheen"></span>' +
        '<svg class="mc__cdring" viewBox="0 0 62 62" aria-hidden="true"><circle class="mc__ring-bg" cx="31" cy="31" r="29.75"/><circle cx="31" cy="31" r="29.75" pathLength="100" data-live="prog"/></svg>' +
        '<span class="mc__scrub num" data-live="scrub" hidden></span></span>'
      : '<button type="button" class="mc__art" data-m="app" data-seek style="--h:' + tr.hue + '" aria-label="Open ' + esc(src.name) + '. Scroll here to seek.">' +
        '<svg class="mc__ring" viewBox="0 0 58 58" aria-hidden="true"><path class="mc__ring-bg" d="' + RR_ART + '"/><path d="' + RR_ART + '" pathLength="100" data-live="prog"/></svg>' +
        '<span class="mc__badge">' + BADGE[src.id] + '</span><span class="mc__scrub num" data-live="scrub" hidden></span></button>';
    return '<div class="mc__front' + (cd ? ' mc__front--cd' : '') + '" style="--heart:' + src.heart + '">' + art +
      '<div class="mc__meta"><div class="mc__name"><button type="button" class="mc__title" data-m="app" data-marquee aria-label="' + esc(tr.title) + '"><span>' + esc(tr.title) + '</span></button>' +
      '<button type="button" class="mc__heart" data-m="like" aria-pressed="' + liked + '" aria-label="Like ' + esc(tr.title) + '">' + ICON.heart + '</button></div>' +
      '<span class="mc__artist">' + esc(tr.artist) + '</span>' + transportHTML() + '</div>' +
      knobHTML(src.id, 'Volume for ' + src.name) + '</div>';
  }
  function sourceDots() {
    return '<div class="mc__dots" aria-label="Audio sources">' + MEDIA.map((s, i) => '<button type="button" data-source="' + i + '" aria-label="' + esc(s.name) +
      '" aria-pressed="' + (i === mediaIndex) + '" title="' + esc(s.name) + '"></button>').join('') + '</div>';
  }
  function mediaHTML() {
    const peeks = Math.min(2, MEDIA.length - 1);
    return '<div class="mc" data-media-card>' + (peeks > 1 ? '<span class="mc__peek mc__peek--2"></span>' : '') + (peeks > 0 ? '<span class="mc__peek mc__peek--1"></span>' : '') +
      frontCardHTML(false) + '</div>' + sourceDots() +
      (isOn('song-gifs') ? '<div class="mc__gifs" aria-label="Song GIFs">' + gifTilesHTML() + '</div>' : '');
  }
  function gifTilesHTML() {
    const fav = visuals.favourite();
    return visuals.ids().map((i) => '<div class="mc__gif"><button type="button" class="mc__gopen" data-visual="' + i + '" aria-label="Enlarge GIF ' + (i + 1) + '">' +
      '<span class="im__frame im__frame--' + i + '" aria-hidden="true"></span></button><button type="button" class="mc__gheart" data-gfav="' + i + '" aria-pressed="' + (fav === i) +
      '" aria-label="' + (fav === i ? 'Remove favourite' : 'Favourite') + '">' + ICON.heart + '</button></div>').join('');
  }
  function gifPreviewHTML(i) {
    const fav = visuals.favourite() === i, q = encodeURIComponent(music.track().title);
    return '<div class="gp" data-gp><div class="gp__box" role="dialog" aria-label="GIF preview"><span class="im__frame im__frame--' + i + ' gp__frame"></span>' +
      '<div class="gp__bar"><span class="gp__t"><b>' + esc(music.track().title) + '</b><small>Song GIF ' + (i + 1) + ' · sample</small></span>' +
      '<a class="i-pill" href="https://giphy.com/search/' + q + '" target="_blank" rel="noopener noreferrer">Open on GIPHY</a>' +
      '<button type="button" class="i-pill gp__fav" data-gfav="' + i + '" aria-pressed="' + fav + '">' + ICON.heart + (fav ? 'Favourite' : 'Favourite') + '</button>' +
      '<button type="button" class="i-btn" data-a="gif-close" aria-label="Close preview">' + ICON.x + '</button></div></div></div>';
  }
  function trackKey() { return music.source().id + ':' + music.track().title; }

  function knobHTML(which, lab) {
    return '<span class="i-knob" role="slider" tabindex="0" data-knob="' + which + '" aria-label="' + esc(lab) + '" aria-valuemin="0" aria-valuemax="150" aria-valuenow="100" title="Scroll to change. Double-click for 100.">' +
      '<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(135 20 20)"><circle class="i-knob__track" cx="20" cy="20" r="15.5" pathLength="100"/>' +
      '<circle class="i-knob__fill" cx="20" cy="20" r="15.5" pathLength="100" data-live="knob-' + which + '"/><circle class="i-knob__boost" cx="20" cy="20" r="15.5" pathLength="100" data-live="knobb-' + which + '"/></g>' +
      '<line class="i-knob__needle" x1="20" y1="16" x2="20" y2="9" data-live="knobn-' + which + '"/></svg><b class="num" data-live="knobv-' + which + '"></b></span>';
  }

  /* ---------- Notifications ---------- */
  function notesPageHTML() {
    if (!alerts.notes.length) return '<div class="nt"><p class="nt__none">No notifications</p></div>';
    return '<div class="nt" data-notes data-scroll>' + alerts.notes.map((a) => '<div class="nt__row">' + symOf(a, 'nt__ic') +
      '<span class="nt__tx">' + esc(noteText(a)) + '</span><time data-ago="' + a.at.getTime() + '">' + ago(a.at) + '</time></div>').join('') + '</div>';
  }
  function notesTilt() {
    const box = page.querySelector('[data-notes]');
    if (!box) return;
    const top = box.scrollTop, H = box.clientHeight;
    box.querySelectorAll('.nt__row').forEach((r) => {
      const y = r.offsetTop - top, h = r.offsetHeight;
      let k = 0;
      if (y < 0) { k = Math.min(1, -y / h); r.style.transformOrigin = '50% 100%'; r.style.transform = 'perspective(260px) rotateX(' + (k * 40).toFixed(1) + 'deg)'; }
      else if (y + h > H) { k = Math.min(1, (y + h - H) / h); r.style.transformOrigin = '50% 0%'; r.style.transform = 'perspective(260px) rotateX(' + (-k * 40).toFixed(1) + 'deg)'; }
      else r.style.transform = '';
      r.style.opacity = (1 - k * 0.85).toFixed(2);
    });
  }

  /* ---------- Lyrics ---------- */
  function lyricsHTML() {
    return '<div class="ly"><div class="ly__left"><div class="mc mc--solo" data-media-card>' + frontCardHTML(true) + '</div>' + sourceDots() + '</div>' +
      '<div class="ly__div"></div><div class="ly__right"><span class="ly__tag" data-live="lytag"></span><div class="ly__drum" data-drum></div></div></div>';
  }
  const lyrics = { key: '', phase: '', idx: -9, words: [], findUntil: 0 };
  function lyricsData(tr) {
    const L = LYRICS[tr.title];
    if (!L) return null;
    const dur = BARS * 4 * 60 / tr.bpm;
    return { sync: L.sync, lines: L.lines.map((ln, i) => {
      const t0 = ln[0], t1 = i + 1 < L.lines.length ? L.lines[i + 1][0] : dur;
      const ws = ln[1].split(' ');
      return { t: t0, words: ws.map((w, j) => ({ w, t: t0 + (t1 - t0) * 0.8 * j / ws.length })) };
    }) };
  }
  function lyricsFrame() {
    const drum = page.querySelector('[data-drum]');
    if (!drum) return;
    const key = trackKey();
    if (lyrics.key !== key) { lyrics.key = key; lyrics.findUntil = performance.now() + 650; lyrics.phase = ''; }
    const data = lyricsData(music.track());
    const phase = performance.now() < lyrics.findUntil ? 'finding' : data ? 'lines' : 'none';
    const tag = page.querySelector('[data-live="lytag"]');
    if (phase !== lyrics.phase) {
      lyrics.phase = phase; lyrics.idx = -9;
      drum.classList.toggle('is-line', !!data && data.sync === 'line');
      if (phase !== 'lines') drum.innerHTML = '<p class="ly__state">' + (phase === 'finding' ? 'Finding lyrics…' : 'No lyrics found') + '</p>';
      else drum.innerHTML = data.lines.map((ln, i) => '<p class="ly__line" data-l="' + i + '">' + ln.words.map((w) => '<span>' + esc(w.w) + '</span>').join(' ') + '</p>').join('');
      if (tag) tag.textContent = phase === 'lines' ? (data.sync === 'word' ? 'Word-synced' : 'Line-synced') : '';
    }
    if (phase !== 'lines') return;
    const t = mediaScrub.target ?? music.elapsed();
    let idx = 0;
    data.lines.forEach((ln, i) => { if (t >= ln.t) idx = i; });
    const lines = drum.children;
    if (idx !== lyrics.idx) {
      const first = lyrics.idx === -9;
      lyrics.idx = idx;
      Array.from(lines).forEach((el, i) => {
        const k = i - idx, a = Math.abs(k);
        el.style.transition = first ? 'none' : '';
        el.style.transform = 'translateY(-50%) translateZ(-66px) rotateX(' + (-34 * k) + 'deg) translateZ(66px) scale(' + (k ? 0.7 : 1) + ')';
        el.style.opacity = a === 0 ? 1 : a === 1 ? 0.4 : 0;
        el.classList.toggle('is-now', k === 0);
      });
    }
    if (data.sync === 'word') {
      const cur = lines[idx];
      if (cur) Array.from(cur.children).forEach((s, j) => s.classList.toggle('is-sung', t >= data.lines[idx].words[j].t));
      Array.from(lines).forEach((el, i) => { if (i !== idx) Array.from(el.children).forEach((s) => s.classList.remove('is-sung')); });
    }
  }

  /* ---------- tool pages: SettingRow, chips, pills and switches ---------- */
  function setCtl(id) {
    const s = SET[id];
    if (s.type === 'toggle') return sw(!!get(id), 'data-set="' + id + '"', s.path.join(' '));
    let ctl = '<span class="i-chips" role="radiogroup" aria-label="' + esc(s.path.join(' ')) + '">' + optionsOf(s).map((o, i) =>
      '<button type="button" role="radio" aria-checked="' + (!Number.isFinite(S.number[id]) && get(id) === i) + '" data-set="' + id + '" data-i="' + i + '">' + esc(o.label) + '</button>').join('') + '</span>';
    if (numberSettings[id]) {
      const [min, max, unit] = numberSettings[id];
      ctl += '<label class="i-num"><input type="number" step="any" min="' + min + '" max="' + max + '" value="' + (Number.isFinite(S.number[id]) ? S.number[id] : '') +
        '" data-set-number="' + id + '" data-k="' + id + '-number" aria-label="Custom ' + esc(s.path.at(-1)) + '" placeholder="Custom">' + esc(unit) + '</label>';
    }
    return ctl;
  }
  // Island's LengthField: − [25 min] +, five minutes a step; type any length in the box.
  function lengthCtl(id) {
    const [min, max, unit] = numberSettings[id], v = num(id);
    const step = (d, s) => '<button type="button" class="ln__b" data-len-step="' + id + '" data-d="' + d + '" aria-label="' + (d < 0 ? 'Less' : 'More') + '">' + s + '</button>';
    return '<span class="ln">' + step(-5, '−') + '<label class="ln__f"><input type="number" step="any" min="' + min + '" max="' + max + '" value="' + v +
      '" data-set-number="' + id + '" data-k="' + id + '-len" aria-label="' + esc(SET[id].path.at(-1)) + '"><span>' + esc(unit) + '</span></label>' + step(5, '+') + '</span>';
  }
  const RS = (id, lab) => row(lab || SET[id].path.at(-1), setCtl(id), 'data-setting="' + id + '"');
  const RL = (id) => row(SET[id].path.at(-1), lengthCtl(id), 'data-setting="' + id + '"');
  const demoBtn = (what, txt, hi) => pill(txt || 'Show the alert', 'data-demo="' + what + '"', hi);
  const draft = (k, def) => view.draft[k] ?? def;
  const NOTES = {
    awareness: 'Here: say one of the words above and the alert drops out of the notch. ' + LISTEN_NOTE + ' Knock detection needs the Mac’s own audio pipeline, so here it’s a button.',
    timer: 'Works here as on the Mac: a running timer shows beside the notch, and break reminders count the time this page is in front.',
    prompter: 'Here: the script hangs under the notch and follows your voice as you read. ' + LISTEN_NOTE,
    synctype: 'On the Mac you pick fields in any app and type in the box under the notch. Here the three fields stand in for those apps.',
    'ai-limits': 'On the Mac it reads Claude’s and ChatGPT’s 5-hour and weekly usage from their local logs. The numbers here are a sample.',
    'ai-updates': 'On the Mac it watches the chat windows, Dock badges and notification banners. Here it shows the alert it drops.',
    'behind-me': 'On the Mac it uses the camera and Apple Vision, and nothing is saved or sent. Here the camera, faces and people are a sample.',
    chatresume: 'On the Mac it watches one ChatGPT chat and picks it back up when the limit resets. Here it shows the alert it drops.',
    'audio-sync': 'The pairing and permission flow uses a sample phone.',
    'song-gifs': 'This demo rotates local animated visuals. Favourites are saved in this browser, and keys typed here stay in this browser.',
    'air-mouse': 'Opening the demo app shows the portfolio’s Air Mouse window. System cursor control is available in the Mac app.',
    nova: 'Opening the demo app shows the portfolio’s Nova window.',
    'battery-warning': 'This example uses a sample battery level and runs within the demo.'
  };
  function toolHTML(id) {
    const t = TOOL[id], on = isOn(id);
    let h = '<div class="ip" data-scroll><div class="ip__head">'+xpIcon(t)+
      '<span class="ip__st" data-live="status-'+id+'">'+esc(status(id))+'</span>'+
      sw(on,'data-sw="'+id+'"',t.name)+'</div>';
    h += '<div class="ip__result" role="status" hidden></div>'+toolRows(id, on);
    if (NOTES[id]) h += '<p class="ip__note">' + esc(NOTES[id]) + '</p>';
    return h + '</div>';
  }
  function toolRows(id, on) {
    switch (id) {
      case 'awareness':
        return row('Test alert', demoBtn('callout', 'Call-out') + demoBtn('knock', 'Knock')) +
          row('Last heard', '<span class="sr__v" data-live="heard">' + (awareness.heard ? '“' + esc(awareness.heard) + '”' : 'Nothing yet') + '</span>') +
          row('Listen for', field('listenFor', draft('listenFor', S.listenFor == null ? 'excuse me, Sean' : S.listenFor), 'Words, separated by commas') + pill('Save', 'data-save="listenFor"')) +
          row('Casual call-outs', setCtl('awareness.callOuts') + field('callOutWords', draft('callOutWords', S.callOutWords ?? 'hey, yo, bro'), 'Call-out words') + pill('Save', 'data-save="callOutWords"'), 'data-setting="awareness.callOuts"') +
          row('Knocks & doorbells', setCtl('awareness.knocks') + setCtl('awareness.knockSensitivity'), 'data-setting="awareness.knockSensitivity"') +
          RS('awareness.mic') +
          RS('awareness.alertSound') + RS('awareness.alertSeconds') + RS('awareness.cooldown') + RS('awareness.language') +
          row('Direction', demoBtn('calibrate', 'Calibrate front')) + RS('awareness.mirror') +
          row('Advanced', demoBtn('settings-file', 'Settings file') + demoBtn('reload-file', 'Reload file') + demoBtn('log', 'Log'));
      case 'behind-me':
        return row('Test alert', demoBtn('behind', 'Try a warning')) + RS('behindMe.range') + RS('behindMe.voice') + RS('behindMe.sound') + RS('behindMe.feet') + RS('behindMe.testMode') +
          row('My face', '<span class="sr__v">Saved · 12 photos · sample</span>' + demoBtn('face', 'Add more photos of me')+demoBtn('privacy','Camera privacy settings')) +
          row('Someone you know', field('knownName', draft('knownName', ''), 'Their name') + pill('Add', 'data-save="knownName"')) +
          row('Known people', '<span class="sr__tags">' + (S.known || ['Mom', 'Alex', 'Priya']).map((n) => '<span>' + esc(n) + '</span>').join('') + '</span>') +
          RS('behindMe.showKnown') + RS('behindMe.tolerance') +
          row('Camera view', demoBtn('camera', behindPreview ? 'Hide' : 'Show') + (behindPreview ? '<span class="sr__v">Sample feed · ' + (behindIgnored ? 'person ignored' : 'stranger ~2 m behind') + '</span>' : '')) +
          row('People folder', demoBtn('folder', 'Show in Finder')) +
          row('Ignore everyone in view', demoBtn('ignore', behindIgnored ? 'Stop ignoring' : 'Ignore'));
      case 'air-mouse':
        return row('Pointer control',pill(on?'Stop':'Start','data-sw="air-mouse"',true))+row('Air Mouse', demoBtn('open-air-mouse', 'Open AirMouse window')+demoBtn('doctor','Run doctor')) + row('Folder', demoBtn('folder', 'Show in Finder'));
      case 'song-gifs':
        return row('Show GIFs', sw(on, 'data-sw="song-gifs"', 'Show GIFs')) + RS('song-gifs.interval') +
          row('GIPHY API key', field('giphyKey', S.giphyKey || '', 'Paste a key', 'type="password"')) +
          row('KLIPY API key', field('klipyKey', S.klipyKey || '', 'Paste a key', 'type="password"')) + RS('song-gifs.ai');
      case 'ai-limits':
        return '<div class="ip__lim">' + [['claude', 'Claude', 34, 21, 'resets 11:40 PM'], ['chatgpt', 'ChatGPT', 8, 12, 'resets Thu']].map((r) =>
          '<div class="gl__row"><span class="gl__logo gl__logo--' + r[0] + '">' + LOGO[r[0]] + '</span><b>' + r[1] + '</b><span class="gl__bars"><span class="gl__bar"><i style="width:' + r[2] + '%"></i></span>' +
          '<span class="gl__bar"><i style="width:' + r[3] + '%"></i></span></span><span class="gl__pc num"><b>5h ' + r[2] + '%</b><small>week ' + r[3] + '%</small></span><small class="ip__rs">' + r[4] + '</small></div>').join('') + '</div>' +
          RS('aiLimits.glance') + RS('aiLimits.resetAlerts') + RS('aiLimits.interval') + row('Claude Code status line', demoBtn('statusline', 'Set up')) + row('Test alert', demoBtn('reset', 'Limit reset'));
      case 'ai-updates':
        return row('Test alert', demoBtn('claude', 'Claude finished') + demoBtn('chatgpt', 'ChatGPT finished')) + row('Watching', '<span class="sr__v">Claude, ChatGPT</span>');
      case 'timer':
        return pickerHTML() +
          row('Pomodoro', pill(timer.kind === 'pomo' ? 'Restart' : 'Start', 'data-t="pomo"') + (timer.kind === 'pomo' ? pill('Skip', 'data-t="skip"') : '') +
            (timer.kind === 'pomo' ? '<span class="sr__v" data-live="timerlabel">' + esc(timer.label()) + '</span>' : '')) +
          RL('timer.focus') + RL('timer.shortBreak') + RL('timer.longBreak') + RS('timer.rounds') + RS('timer.autoContinue') + RS('timer.breakReminders', 'Break reminders') + RS('timer.sound');
      case 'prompter':
        return '<textarea class="i-area" data-k="script" data-input="script" rows="4" spellcheck="false" aria-label="Script" placeholder="Paste or type your script here">' +
          esc(S.script == null ? SAMPLE_SCRIPT : S.script) + '</textarea><div class="i-row">' +
          (prompter.active ? pill('Stop', 'data-pr="stop"', true) : pill('Start reading', 'data-pr="start"', true)) +
          pill('Top', 'data-pr="top"') + pill('Done', 'data-pr="done"') + pill('Sample script', 'data-pr="sample"') + '</div>' + RS('prompter.textSize');
      case 'synctype':
        return row('Start now', pill('Start', 'data-sync-start', true)) +
          '<div class="sy"><div class="sy__apps">' + sync.fields.map((f, i) =>
          '<button type="button" class="sy__f" data-sy="' + i + '" aria-pressed="false"><span class="sy__n"></span><b>' + f.name + '</b><span class="sy__s"></span><span class="sy__d"></span></button>').join('') +
          '</div><textarea class="i-area sy__box" data-k="syncbox" data-input="sync" rows="2" ' + (on ? '' : 'disabled ') +
          'aria-label="Type once" placeholder="' + (on ? 'Pick fields above, then type here' : 'Turn syncType on to type') + '"></textarea>' +
          '<div class="i-row"><button type="button" class="i-pill" data-sync-attach ' + (!on || !sync.picked.length ? 'disabled' : '') +
          '>Add attachments</button><input type="file" data-sync-file-input multiple hidden><span class="ip__hint" data-sync-files></span></div>' +
          '<p class="ip__hint">Return sends to the selected demo fields · Shift+Return adds a line · Esc cancels · ⌘U adds attachment names</p></div>';
      case 'audio-sync':
        return row('Stream', previewPhone === 'none' ? demoBtn('phone-connect', 'Connect demo iPhone') :
          previewPhone === 'pending' ? demoBtn('phone-allow', 'Allow Demo iPhone', true) + demoBtn('phone-disconnect', 'Deny') :
          demoBtn('phone-disconnect', 'Remove') + '<span class="sr__v">Demo iPhone · sample</span>') + RS('audioSync.gain');
      case 'nova': return row('Launcher', demoBtn('open-nova', 'Open Nova', true))+row('Files',demoBtn('folder','Show app in Finder')+demoBtn('project-folder','Open project folder'));
      case 'chatresume': return row('Test alert', demoBtn('resume'));
      case 'battery-warning':
        return row('Example', S.batteryAllowed ? demoBtn('battery-test', 'Test low battery alert') : demoBtn('battery-allow', 'Allow example', true));
    }
    return '';
  }
  const toolPrompt = 'Create an Island tool folder with tool.json and a small executable. Include a name, identifier and entry point. Print bounded JSON lines for status and alerts. Ask me to review the files before enabling the tool.';
  function makeHTML() {
    return '<div class="ip" data-scroll><p class="ip__blurb">Try the Battery Warning example or copy a starter prompt for writing an Island tool.</p>' +
      '<textarea class="i-area" data-k="tool-prompt" aria-label="Tool creation prompt" rows="4" readonly>' + esc(toolPrompt) + '</textarea>' +
      '<div class="i-row">' + demoBtn('copy-tool', 'Copy the prompt') + demoBtn('battery-add', S.batteryExample ? 'Open example' : 'Add an example') +
      '<a class="i-pill" href="project-island.html">About Island</a></div></div>';
  }

  /* ---------- the Timer's "Set timer" card: three number wheels ---------- */
  const TIMER_TINT = { study: '#ff9f0a', break: '#30d158' };
  const ROW = 26;
  const pickSaved = S.pick && typeof S.pick === 'object' ? S.pick : { h: 0, m: 25, s: 0, kind: 'study' };
  const wheels = {
    kind: pickSaved.kind === 'break' ? 'break' : 'study',
    w: { h: { max: 24 }, m: { max: 60 }, s: { max: 60 } },
    drag: null, idle: 0, ran: false,
    mod(k, i) { const n = this.w[k].max; return ((Math.round(i) % n) + n) % n; },
    value(k) { return this.mod(k, this.w[k].target); },
    seconds() { return this.value('h') * 3600 + this.value('m') * 60 + this.value('s'); },
    store() { S.pick = { h: this.value('h'), m: this.value('m'), s: this.value('s'), kind: this.kind }; save(); },
    set(h, m, s, jump) {
      [['h', h], ['m', m], ['s', s]].forEach(([k, v]) => {
        const w = this.w[k], cur = Math.round(w.target);
        let delta = v - this.mod(k, cur);
        if (delta > w.max / 2) delta -= w.max;
        if (delta < -w.max / 2) delta += w.max;
        w.target = cur + delta;
        if (jump) { w.pos = w.target; w.vel = 0; }
      });
    },
    setSecs(secs, jump) { secs = Math.max(0, Math.ceil(secs)); this.set(Math.floor(secs / 3600) % 24, Math.floor(secs % 3600 / 60), secs % 60, jump); },
    attach() { this.paint(); },
    frame(dt) {
      const running = timer.running();
      if (running) this.setSecs(timer.left());
      else if (this.ran) this.set(S.pick ? S.pick.h : 0, S.pick ? S.pick.m : 25, S.pick ? S.pick.s : 0);
      this.ran = running;
      Object.keys(this.w).forEach((k) => {
        const w = this.w[k];
        if (this.drag && this.drag.k === k) { w.pos = w.target; w.vel = 0; return; }
        const a = 437 * (w.target - w.pos) - 36 * w.vel;   // spring(0.3, 0.86)
        w.vel += a * dt; w.pos += w.vel * dt;
        if (Math.abs(w.target - w.pos) < 0.001 && Math.abs(w.vel) < 0.01) { w.pos = w.target; w.vel = 0; }
      });
      this.paint();
      return true;
    },
    paint() {
      Object.keys(this.w).forEach((k) => {
        const el = page.querySelector('[data-wheel="' + k + '"]');
        if (!el) return;
        const w = this.w[k], base = Math.round(w.pos);
        Array.from(el.children).forEach((n, j) => {
          const i = base + j - 3, dd = i - w.pos, ad = Math.min(Math.abs(dd), 3);
          const txt = String(this.mod(k, i)).padStart(2, '0');
          if (n.textContent !== txt) n.textContent = txt;
          n.setAttribute('data-i', i);
          n.style.transform = 'translateY(' + (dd * ROW - ROW / 2).toFixed(2) + 'px) rotateX(' + (-dd * 24).toFixed(1) + 'deg) scale(' + (1 - ad * 0.14).toFixed(3) + ')';
          n.style.opacity = Math.max(0, 1 - ad * 0.34).toFixed(2);
          n.classList.toggle('is-sel', Math.abs(dd) < 0.5);
        });
        el.setAttribute('aria-valuenow', this.mod(k, w.target));
      });
      const barEl = page.querySelector('[data-live="tpbar"]');
      if (barEl) barEl.style.transform = 'scaleX(' + (timer.running() && timer.total ? clamp(1 - timer.left() / timer.total, 0, 1) : 0).toFixed(4) + ')';
    },
    onWheel(k, dy, discrete) {
      if (timer.running()) return;
      const w = this.w[k];
      clearTimeout(this.idle);
      if (discrete) { w.target = Math.round(w.target) + Math.sign(dy); this.store(); return; }
      w.target += dy / 30;
      this.idle = setTimeout(() => { w.target = Math.round(w.target); this.store(); }, 140);
    },
    down(e, el) {
      const k = el.getAttribute('data-wheel');
      this.drag = { k, id: e.pointerId, y0: e.clientY, t0: this.w[k].target, moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
    },
    move(e) {
      const dr = this.drag;
      if (!dr || dr.id !== e.pointerId) return;
      const dy = e.clientY - dr.y0;
      if (Math.abs(dy) > 3) dr.moved = true;
      if (dr.moved) this.w[dr.k].target = dr.t0 - dy / ROW;
    },
    up(e) {
      const dr = this.drag;
      if (!dr || dr.id !== e.pointerId) return;
      this.drag = null;
      const w = this.w[dr.k];
      if (!dr.moved) {
        const n = d.elementFromPoint(e.clientX, e.clientY);
        const item = n && n.closest('.tw__n');
        if (item && item.parentElement.getAttribute('data-wheel') === dr.k) w.target = +item.getAttribute('data-i');
      } else blockClickUntil = performance.now() + 300;
      w.target = Math.round(w.target);
      this.store();
    }
  };
  ['h', 'm', 's'].forEach((k) => { const w = wheels.w[k]; w.pos = w.target = pickSaved[k] || 0; w.vel = 0; });
  if (timer.running()) wheels.setSecs(timer.left(), true);

  function pickerHTML() {
    const run = timer.running(), tint = run ? timer.tintKey() : wheels.kind;
    const wheel = (k, lab, max) => '<div class="tw"><div class="tw__w" data-wheel="' + k + '" tabindex="0" role="spinbutton" aria-label="' +
      lab + '" aria-valuemin="0" aria-valuemax="' + max + '"' + (run ? ' aria-disabled="true"' : '') + '>' + '<span class="tw__n num"></span>'.repeat(7) + '</div><span class="tw__l">' + lab + '</span></div>';
    let btns;
    if (run) {
      btns = (timer.waiting ? pill('Start ' + (timer.waiting === 'focus' ? 'focus' : 'break'), 'data-t="continue"', true)
                            : pill(timer.paused != null ? 'Resume' : 'Pause', 'data-t="' + (timer.paused != null ? 'resume' : 'pause') + '"', true) + pill('+1 min', 'data-t="extend"')) +
        pill('Stop', 'data-t="stop"');
    } else btns = pill('Start', 'data-t="start"', true) + pill('Reset', 'data-t="reset"');
    return '<div class="tp" style="--tint:' + TIMER_TINT[tint] + '"><div class="tp__head"><span class="tp__ttl"><b>Set timer</b><small>Swipe or click each number.</small></span>' +
      '<span class="tp__seg" role="radiogroup" aria-label="Kind">' + ['study', 'break'].map((k) => '<button type="button" role="radio" data-tkind="' + k + '" aria-checked="' + (tint === k) + '"' +
      (run ? ' disabled' : '') + '>' + (k === 'study' ? 'Study' : 'Break') + '</button>').join('') + '</span></div>' +
      '<div class="tp__wheels"><span class="tp__band" aria-hidden="true"></span>' + wheel('h', 'HOURS', 23) + '<span class="tp__colon">:</span>' +
      wheel('m', 'MIN', 59) + '<span class="tp__colon">:</span>' + wheel('s', 'SEC', 59) + '</div>' +
      '<span class="tp__bar"><i data-live="tpbar"></i></span><div class="tp__btns">' + btns + '</div></div>';
  }

  /* ---------- the animation loop: lyrics drum, the spinning CD, the wheels ---------- */
  let cdAngle = 0;
  const loop = {
    raf: 0, last: 0,
    kick() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.tick(t)); } },
    tick(t) {
      this.raf = 0;
      const dt = Math.min(0.05, Math.max(0, (t - this.last) / 1000));
      this.last = t;
      if (!view.open || (view.page !== 'lyrics' && view.page !== 'timer')) return;
      if (view.page === 'lyrics') {
        lyricsFrame();
        if (music.playing && !reduce) cdAngle = (cdAngle + dt * 90) % 360;   // one turn every 4 s
        const disc = page.querySelector('[data-live="cd"]');
        if (disc) disc.style.transform = 'rotate(' + cdAngle.toFixed(2) + 'deg)';
      } else wheels.frame(dt);
      this.raf = requestAnimationFrame((t2) => this.tick(t2));
    }
  };

  // a long title scrolls: waits 1.5 s, moves 30 pt/s, with a 30 pt gap, edges fade
  function marquee(el) {
    const inner = el.firstElementChild;
    if (!inner || reduce) return;
    requestAnimationFrame(() => {
      const w = inner.scrollWidth;
      if (w - el.clientWidth <= 2) return;
      el.classList.add('is-overwide');
      const text = inner.textContent;
      inner.innerHTML = '<span>' + esc(text) + '</span><span aria-hidden="true">' + esc(text) + '</span>';
      const dist = w + 30, scroll = dist / 30, wait = 1.5, total = scroll + wait;
      inner.animate([{ transform: 'translateX(0)', offset: 0 }, { transform: 'translateX(0)', offset: wait / total }, { transform: 'translateX(' + (-dist) + 'px)', offset: 1 }],
        { duration: total * 1000, iterations: Infinity });
    });
  }

  /* ---------- live bits that change every quarter second ---------- */
  function paintLive() {
    const set = (k, v) => { const n = host.querySelector('[data-live="' + k + '"]'); if (n && n.textContent !== v) n.textContent = v; };
    const now = new Date();
    if (view.open && view.page === 'home') {
      set('hm', hm(now)); set('sec', sec(now)); set('ampm', ampm(now)); set('date', dateStr(now));
    }
    if (view.open && (view.page === 'home' || view.page === 'lyrics')) {
      const elapsed = mediaScrub.target ?? music.elapsed();
      const pr = page.querySelector('[data-live="prog"]');
      if (pr) pr.style.strokeDasharray = (100 * clamp(elapsed / music.dur(), 0, 1)).toFixed(2) + ' 100';
      const scrub = page.querySelector('[data-live="scrub"]');
      if (scrub) {
        scrub.hidden = mediaScrub.target == null;
        if (!scrub.hidden) scrub.textContent = clock(elapsed) + ' / ' + clock(music.dur());
      }
      page.querySelectorAll('[data-live="play"]').forEach((b) => {
        const st = music.playing ? 'pause' : 'play';
        if (b.getAttribute('data-state') === st) return;
        b.setAttribute('data-state', st);
        b.innerHTML = ICON[st];
        b.setAttribute('aria-label', music.playing ? 'Pause' : 'Play');
      });
    }
    if (view.open && view.page === 'notes') page.querySelectorAll('[data-ago]').forEach((t) => { const v = ago(new Date(+t.getAttribute('data-ago'))); if (t.textContent !== v) t.textContent = v; });
    Object.keys(Audio.vol).forEach((w) => {
      const kn = host.querySelector('[data-knob="' + w + '"]');
      if (!kn) return;
      const v = Audio.vol[w];
      set('knobv-' + w, String(Math.round(v * 100)));
      kn.querySelector('.i-knob__fill').style.strokeDasharray = (Math.min(v, 1) / 1.5 * 75).toFixed(2) + ' 100';
      kn.querySelector('.i-knob__boost').style.strokeDasharray = '0 50 ' + (Math.max(0, v - 1) / 1.5 * 75).toFixed(2) + ' 100';
      kn.querySelector('.i-knob__needle').setAttribute('transform', 'rotate(' + (135 + v / 1.5 * 270 - 270).toFixed(1) + ' 20 20)');
      kn.setAttribute('aria-valuenow', Math.round(v * 100));
      kn.classList.toggle('is-boosted', v > 1);
    });
    TOOLS.forEach((t) => set('status-' + t.id, status(t.id)));
    const player = compactPlayer();
    const cp = compactL.querySelector('[data-live="compact-prog"]');
    if (cp && player) cp.style.strokeDasharray = (100 * clamp(player.elapsed() / player.dur(), 0, 1)).toFixed(2) + ' 100';
    if (timer.running()) {
      set('countdown', clock(timer.left()));
      set('timerlabel', timer.label());
      const ring = compactL.querySelector('[data-live="tring"]');
      if (ring) ring.style.strokeDasharray = ((timer.total ? timer.left() / timer.total : 0) * 100).toFixed(2) + ' 100';
    }
    if (ai.on) {
      set('aipct', ai.pct + '%');
      const b = compactL.querySelector('[data-live="aibar"]');
      if (b) b.style.transform = 'rotate(' + ai.step * 45 + 'deg)';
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
  function focusFirst() {
    setTimeout(() => { const f = body.querySelector('.isl__page button:not([disabled]), .isl__page [tabindex="0"], .isl__page input, .isl__page textarea, .isl__bar button'); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function open(pg, keyboard) {
    if (quit) { relaunch(); return; }
    if (os.getAttribute('data-device') !== 'mac') return;
    browse.close(true);
    if (alerts.now) { clearTimeout(alerts.timer); alerts.now = null; }
    view.page = pg || 'home';
    view.gif = null;
    view.open = true;
    weather.load();
    pageKey = '';
    refresh();
    if (keyboard) focusFirst();
  }
  function close(toNotch) {
    if (!view.open) return;
    clearTimeout(hov.dwell);
    hov.inside = false;
    if (host.hasAttribute('data-guided')) {
      host.removeAttribute('data-guided');
      S.showActive = previousTab;
      save();
    }
    listOpen=false;
    view.open = false; view.stick = false; view.gif = null;
    clearTimeout(hov.leaveT); hov.leaveT = 0;
    sky.stop();
    const had = body.contains(d.activeElement);
    refresh();
    if (had || toNotch) notch.focus({ preventScroll: true });
    setTimeout(nextAlert, 380);
  }
  function openPage(id, stick) {
    view.stick = !!stick;
    if (!view.open) { open(id); return; }
    view.page = id; view.gif = null; pageKey = ''; refresh();
  }
  function goHome() { view.page = 'home'; view.gif = null; pageKey = ''; refresh(); }
  function relaunch() {
    quit = false;
    awareness.apply();
    showAlert({ sym: 'check', title: 'Island is running', sub: 'Hover the notch to open it' });
  }

  // the notch's rounded 24 pt hover zone and its 0.08 s dwell
  const hov = { dwell: 0, inside: false, leaveT: 0, visited: false };
  function area(r, x, y, pad) {
    const dx = Math.max(r.left - x, x - r.right, 0), dy = Math.max(r.top - y, y - r.bottom, 0);
    return Math.hypot(dx, dy) <= pad;
  }
  const typingInIsland = () => body.contains(d.activeElement) && /INPUT|TEXTAREA/.test(d.activeElement.tagName);
  const closeDelay = () => view.page === 'home' ? 350 : 700;
  function hoverIsland(e) {
    if (e.pointerType === 'touch' || quit || os.getAttribute('data-device') !== 'mac') return;
    const inside = (el, pad) => area(el.getBoundingClientRect(), e.clientX, e.clientY, pad);
    if (host.hasAttribute('data-guided')) return;
    if (view.open) {
      if (inside(host, 14)) { hov.visited = true; clearTimeout(hov.leaveT); hov.leaveT = 0; return; }
      if (view.page === 'lyrics') return;     // Lyrics stays open until its × is clicked
      if ((view.stick && !hov.visited) || typingInIsland() || e.buttons) return;
      if (!hov.leaveT) hov.leaveT = setTimeout(() => { hov.leaveT = 0; close(); }, closeDelay());
      return;
    }
    if (browse.isOpen) return;
    const bars = host.querySelector('.isl__bars');
    const onBars = bars && mode() === 'compact' && inside(bars, 3);
    // The simulator title bar sits inside the notch hover margin.
    const inZone = !e.target.closest(".phone") && !onBars && (alerts.now ? inside(notch, 0) : inside(notch, 24) || (mode() === 'compact' && inside(host, 8)));
    if (inZone && !hov.inside) {
      hov.inside = true;
      if (ai.on && !alerts.now) { showAlert({ sym: 'lock', title: 'Island is in use', sub: 'Island is currently being used by Claude', secs: 2.5, transient: true }); return; }
      hov.dwell = setTimeout(() => { if (hov.inside && !view.open && !browse.isOpen && !ai.on) { hov.visited = true; view.stick = false; open('home'); } }, 80);
    } else if (!inZone) {
      hov.inside = false;
      clearTimeout(hov.dwell);
    }
  }
  d.addEventListener('pointermove', hoverIsland, { capture: true, passive: true });
  notch.addEventListener('pointerenter', hoverIsland);
  d.addEventListener('pointerleave', () => {
    hov.inside = false;
    clearTimeout(hov.dwell);
    if (view.open && !view.stick && view.page !== 'lyrics' && !typingInIsland()) {
      clearTimeout(hov.leaveT);
      hov.leaveT = setTimeout(() => { hov.leaveT = 0; close(); }, closeDelay());
    }
  });

  notch.addEventListener('click', (e) => {
    clearTimeout(hov.dwell);
    if (quit) { relaunch(); return; }
    if (alerts.now) { dismissAlert(); return; }
    if (view.open) close(true);
    else if (!ai.on) { hov.visited = false; view.stick = e.detail === 0 || e.pointerType === 'touch'; open('home', e.detail === 0); }
  });
  alertBox.addEventListener('click', dismissAlert);
  host.addEventListener('click', (e) => {
    if (e.target.closest('.isl__bars')) { clearTimeout(hov.dwell); hov.inside = false; hov.visited = false; openPage('lyrics', true); return; }
    if (e.target.closest('.isl__compact') && !ai.on) { hov.visited = false; open('home'); }
  });
  d.addEventListener('pointerdown', (e) => {
    if (view.open && view.page !== 'lyrics' && !host.contains(e.target) && !e.target.closest('.islb,.clippy,.clippy__bal')) close();
  });
  host.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !view.open) return;
    e.stopPropagation();
    if (view.gif != null) { view.gif = null; pageKey = ''; refresh(); const t = page.querySelector('.mc__gopen'); if (t) t.focus(); return; }
    if (view.page === 'notes') { goHome(); focusFirst(); return; }
    close(true);
  });

  /* ---------- clicks inside the island ---------- */
  let blockClickUntil = 0;
  body.addEventListener('click', (e) => {
    if (e.target.closest('[data-gp]') && !e.target.closest('.gp__box')) { view.gif = null; pageKey = ''; refresh(); return; }
    const b = e.target.closest('button, a');
    if (!b) return;
    if (performance.now() < blockClickUntil && b.closest('[data-glance],[data-media-card],.tp')) { e.preventDefault(); return; }
    if (b.tagName === 'A') return;
    const a = b.getAttribute('data-a');
    if (b.hasAttribute('data-middle')) {
      S.showActive=b.dataset.middle==='1'; listOpen=false; save(); updateMiddle(); return;
    }
    if (b.hasAttribute('data-launch')) { listOpen=false; openPage(b.dataset.launch,view.stick); return; }
    if (b.hasAttribute('data-fold') || b.hasAttribute('data-pick')) {
      if (listOpen && b.dataset.pick) { S.frontTool=b.dataset.pick; save(); }
      listOpen=!listOpen; updateMiddle(); return;
    }
    if (a === 'browse') { close(); browse.open(); return; }
    if (a === 'home') { goHome(); focusFirst(); return; }
    if (a === 'close-lyrics') { close(true); return; }
    if (a === 'notes') { openPage('notes', view.stick); focusFirst(); return; }
    if (a === 'gif-close') { view.gif = null; pageKey = ''; refresh(); return; }
    if (b.hasAttribute('data-reminder')) {
      const id = b.getAttribute('data-reminder');
      b.classList.add('is-done');
      setTimeout(() => { S.remindersDone = [...(S.remindersDone || []), id]; save(); paintGlance(); const n = page.querySelector('[data-reminder]'); if (n) n.focus({ preventScroll: true }); }, 280);
      return;
    }
    if (b.hasAttribute('data-reminders-reset')) { S.remindersDone = []; save(); paintGlance(); return; }
    if (b.hasAttribute('data-weather')) { close(); window.open('https://forecast.weather.gov/MapClick.php?lat='+(S.location?.lat??34.05)+'&lon='+(S.location?.lon??-118.24), '_blank', 'noopener,noreferrer'); return; }
    if (b.hasAttribute('data-gdot')) { glanceGo(+b.getAttribute('data-gdot')); return; }
    if (b.hasAttribute('data-todo-toggle')) { todo.toggle(b.closest('[data-todo]').getAttribute('data-todo')); return; }
    if (b.hasAttribute('data-todo-del')) { todo.del(b.closest('[data-todo]').getAttribute('data-todo')); return; }
    if (b.hasAttribute('data-source')) {
      const i = +b.getAttribute('data-source');
      if (i !== mediaIndex) changeSource(i, Math.sign(i - mediaIndex));
      const n = page.querySelector('[data-source="' + mediaIndex + '"]');
      if (n) n.focus({ preventScroll: true });
      return;
    }
    if (b.hasAttribute('data-visual')) { view.gif = +b.getAttribute('data-visual'); pageKey = ''; refresh(); const f = page.querySelector('.gp__fav'); if (f) f.focus({ preventScroll: true }); return; }
    if (b.hasAttribute('data-gfav')) {
      const i = +b.getAttribute('data-gfav');
      visuals.choose(i);
      const n = page.querySelector(view.gif != null ? '.gp__fav' : '[data-gfav="' + i + '"]');
      if (n) n.focus({ preventScroll: true });
      return;
    }
    if (b.hasAttribute('data-sw')) { setToolOn(b.getAttribute('data-sw'), !isOn(b.getAttribute('data-sw'))); return; }
    if (b.hasAttribute('data-len-step')) {
      const id = b.getAttribute('data-len-step'), d = +b.getAttribute('data-d'), v = num(id);
      putNumber(id, d > 0 ? Math.floor(v / 5) * 5 + 5 : Math.ceil(v / 5) * 5 - 5);
      pageKey = ''; afterSet(id);
      return;
    }
    if (b.hasAttribute('data-set')) {
      const id = b.getAttribute('data-set'), s = SET[id];
      if (!s) return;
      put(id, s.type === 'toggle' ? !get(id) : +b.getAttribute('data-i'));
      afterSet(id);
      return;
    }
    const m = b.getAttribute('data-m');
    if (m) {
      commitScrub();
      handleTransport(m);
      const replacement = page.querySelector('[data-m="' + m + '"]');
      if (m !== 'app' && m !== 'like' && replacement) replacement.focus({ preventScroll: true });
      return;
    }
    if (b.hasAttribute('data-tkind')) {
      wheels.kind = b.getAttribute('data-tkind');
      if (wheels.kind === 'break') wheels.set(0, 5, 0); else wheels.set(0, 25, 0);
      wheels.store(); refresh();
      return;
    }
    const t = b.getAttribute('data-t');
    if (t) {
      if (t === 'start') {
        const secs = wheels.seconds();
        if (secs) timer.start(secs, wheels.kind);
        else springAnim(page.querySelector('.tp__wheels'), [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], 'pop');
      } else if (t === 'reset') { wheels.set(0, 0, 0); wheels.store(); }
      else if (t === 'pomo') timer.pomodoro();
      else if (t === 'pause') timer.pause();
      else if (t === 'resume') timer.resume();
      else if (t === 'continue') timer.begin(timer.waiting);
      else if (t === 'stop') timer.stop();
      else if (t === 'extend') timer.extend(60);
      else if (t === 'skip') timer.skip();
      const again = page.querySelector('[data-t="' + t + '"]') || page.querySelector('.tp__btns button');
      if (again) again.focus({ preventScroll: true });
      return;
    }
    const pr = b.getAttribute('data-pr');
    if (pr) {
      if (pr === 'start') prompter.start();
      else if (pr === 'stop') prompter.stop();
      else if (pr === 'top') {
        if (prompter.active) { prompter.pos = 0; prompter.paint(); }
        const area = page.querySelector('[data-input="script"]');
        if (area) { area.scrollTop = 0; area.focus(); area.setSelectionRange(0, 0); }
      } else if (pr === 'done') { const area = page.querySelector('[data-input="script"]'); if (area) area.blur(); goHome(); }
      else { S.script = null; save(); pageKey = ''; refresh(); }
      return;
    }
    if (b.hasAttribute('data-save')) { saveField(b.getAttribute('data-save')); return; }
    if (b.hasAttribute('data-sync-start')) { sync.open(); return; }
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
  function saveField(k) {
    const input = page.querySelector('[data-input="' + k + '"]');
    const value = (input ? input.value : view.draft[k] || '').trim();
    delete view.draft[k];
    if (k === 'knownName') {
      if (!value) { if (input) input.focus(); return; }
      S.known = [...(S.known || ['Mom', 'Alex', 'Priya']), value];
      save(); pageKey = ''; refresh();
      showAlert({ sym: 'check', title: value + ' added', crumb: ['Island', 'Behind Me', 'Known people'] });
      return;
    }
    S[k] = value; save();
    if (input) input.blur();
    showAlert({ sym: 'check', title: (k === 'listenFor' ? 'Listen for' : 'Call-out words') + ' saved', crumb: ['Island', 'Awareness', k === 'listenFor' ? 'Listen for' : 'Casual call-outs'] });
  }
  function handleTransport(action) {
    if (action === 'play') music.toggle();
    else if (action === 'prev') music.prev();
    else if (action === 'next') music.next();
    else if (action === 'app') close(true);
    else if (action === 'like') {
      S.likes = S.likes || {};
      const key = trackKey();
      if (S.likes[key]) delete S.likes[key]; else S.likes[key] = true;
      save();
      page.querySelectorAll('[data-m="like"]').forEach((h) => {
        h.setAttribute('aria-pressed', String(!!S.likes[key]));
        if (h.animate) h.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
      });
    }
  }
  function runDemo(what) {
    switch (what) {
      case 'callout': awareness.callOut((get('awareness.mirror')?'Right · ':'Left · ')+'Heard “' + (awareness.words()[0] || 'excuse me') + '”'); break;
      case 'knock': chime(label('awareness.alertSound')); showAlert({ glyph: 'ear', title: 'Knock at the door', sub: 'Knocks & doorbells', secs: num('awareness.alertSeconds') }); break;
      case 'calibrate': showAlert({ glyph: 'ear', title: 'Front set', sub: 'Sample: sounds from straight ahead count as “front”' }); break;
      case 'settings-file': showAlert({ sym: 'check', title: 'awareness.json', crumb: ['Island', 'Awareness', 'Advanced', 'Settings file'] }); break;
      case 'reload-file': showAlert({ sym: 'check', title: 'Settings file reloaded', crumb: ['Island', 'Awareness', 'Advanced'] }); break;
      case 'log': showAlert({ glyph: 'ear', title: 'Last heard: “' + (awareness.heard || 'nothing yet') + '”', sub: 'The full log lives in the Mac app' }); break;
      case 'face': showAlert({ glyph: 'behind', title: 'Face retaken', sub: 'Sample: 12 new photos, kept on this Mac only' }); break;
      case 'privacy': case 'doctor': case 'project-folder': case 'folder': {
        const result = page.querySelector('.ip__result');
        result.hidden=false;
        result.textContent = what==='doctor' ? 'Sample diagnostic · Camera off · Pointer control in preview mode · No system permissions required.' :
          what==='privacy' ? 'Camera privacy preview · Behind Me uses a sample feed. Your camera stays off.' :
          'Sample folder · '+TOOL[view.page].name+' / '+(what==='project-folder'?'Project files':view.page==='behind-me'?(S.known||['Mom','Alex','Priya']).join(', '):TOOL[view.page].name+'.app');
        result.scrollIntoView({block:'nearest'}); break;
      }
      case 'statusline': showAlert({ glyph: 'gauge', title: 'Status line set up', sub: 'Sample: Claude Code shows your limits as you work' }); break;
      case 'camera': behindPreview = !behindPreview; refresh(); break;
      case 'ignore': behindIgnored = !behindIgnored; refresh(); break;
      case 'phone-connect': setToolOn('audio-sync', true); previewPhone = 'pending'; refresh(); break;
      case 'phone-allow': previewPhone = 'allowed'; refresh(); break;
      case 'phone-disconnect': previewPhone = 'none'; refresh(); break;
      case 'open-air-mouse': close(); if (OS) OS.open('air-mouse'); break;
      case 'open-nova': close(); if (OS) OS.open('nova'); break;
      case 'copy-tool': {
        const f = page.querySelector('[data-k="tool-prompt"]');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(toolPrompt).then(() => showAlert({ sym: 'check', title: 'Tool prompt copied' }), () => { f.focus(); f.select(); });
        } else { f.focus(); f.select(); }
        break;
      }
      case 'battery-add':
        if (!S.batteryExample) { S.batteryExample = true; TOOLS.push(exampleTool); TOOL[exampleTool.id] = exampleTool; save(); }
        openPage(exampleTool.id, true);
        break;
      case 'battery-allow': S.batteryAllowed = true; save(); setToolOn(exampleTool.id, true); break;
      case 'battery-test': showAlert({ glyph: 'battery', title: 'Demo battery is low', sub: 'Sample battery level: 15%' }); break;
      case 'reset': showAlert({ glyph: 'gauge', title: 'Claude limit reset', sub: 'Your 5-hour limit is back to full' }); break;
      case 'claude': showAlert({ glyph: 'chat', title: 'Claude · Done', sub: '“Portfolio computer” finished answering' }); break;
      case 'chatgpt': showAlert({ glyph: 'chat', title: 'ChatGPT · Done', sub: '“Trip plan” finished answering' }); break;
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
    if (k === 'listenFor' || k === 'callOutWords' || k === 'knownName') view.draft[k] = e.target.value;
    if (k === 'giphyKey' || k === 'klipyKey') { S[k] = e.target.value; save(); }
    if (k === 'script') { S.script = e.target.value; save(); }
    if (k === 'sync') sync.type(e.target.value);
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
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'u' && sync.picked.length) { e.preventDefault(); page.querySelector('[data-sync-file-input]').click(); return; }
      if (e.target.getAttribute('data-input') === 'sync' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (sync.send()) e.target.value = ''; return; }
    }
    if (e.key === 'Enter' && e.target.hasAttribute('data-todo-input')) {
      e.preventDefault();
      todo.add(e.target.value);
      e.target.value = '';
      return;
    }
    if (e.key === 'Escape' && e.target.hasAttribute('data-todo-input') && e.target.value) { e.preventDefault(); e.stopPropagation(); e.target.value = ''; return; }
    if (e.key === 'Enter' && e.target.matches('[data-input="listenFor"],[data-input="callOutWords"],[data-input="knownName"]')) { e.preventDefault(); saveField(e.target.getAttribute('data-input')); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && e.target.matches('.td__check')) { e.preventDefault(); todo.del(e.target.closest('[data-todo]').getAttribute('data-todo')); return; }
    const wh = e.target.closest('[data-wheel]');
    if (wh && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      if (!timer.running()) { const w = wheels.w[wh.getAttribute('data-wheel')]; w.target = Math.round(w.target) + (e.key === 'ArrowUp' ? 1 : -1); wheels.store(); }
      return;
    }
    const gl = e.target.closest('[data-gdot],[data-glance]');
    if (gl && ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      glanceGo(e.key === 'Home' ? 0 : e.key === 'End' ? glancePages().length - 1 : glance.i + (e.key === 'ArrowDown' ? 1 : -1));
      const dot = page.querySelector('[data-gdot="' + glance.i + '"]');
      if (dot) dot.focus({ preventScroll: true });
    }
    if (e.target.closest('[data-seek]') && ['ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); seekBy(e.key === 'ArrowUp' ? 5 : -5); }
    if (e.key === 'Enter' && e.target.hasAttribute('data-set-number')) { e.preventDefault(); e.target.blur(); return; }
    const kn = e.target.closest('[data-knob]');
    if (kn) {
      const w = kn.getAttribute('data-knob');
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setVol(w, Audio.vol[w] + 0.05); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setVol(w, Audio.vol[w] - 0.05); }
      if (e.key === 'Home' || e.key === 'End' || e.key === 'Enter') { e.preventDefault(); setVol(w, e.key === 'Home' ? 0 : e.key === 'End' ? 1.5 : 1); }
    }
  });
  body.addEventListener('scroll', (e) => { if (e.target.matches && e.target.matches('[data-notes]')) notesTilt(); }, true);

  function setVol(w, v) {
    v = Math.round(clamp(v, 0, 1.5) * 100) / 100;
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
    mediaScrub.timer = setTimeout(commitScrub, 500);
    paintLive();
  }
  // a new source flips to the front from the side it came from: spring(0.3, 0.8)
  function changeSource(index, dir) {
    commitScrub();
    mediaIndex = (index + players.length) % players.length;
    music = players[mediaIndex];
    S.mediaSource = music.source().id;
    save();
    // Keep the clock canvas, widget, and active inputs mounted during source flips.
    const column = view.page === 'home' && page.querySelector('.ih__media');
    if (column && view.gif == null) {
      column.innerHTML = mediaHTML();
      column.querySelectorAll('[data-marquee]').forEach(marquee);
      pageKey = structKey();
    }
    refresh();
    springAnim(page.querySelector('.mc__front'), [{ transform: 'translateX(' + (dir || 1) * 14 + 'px) scale(.95)', opacity: 0.35 }, { transform: 'none', opacity: 1 }], 'flip');
  }
  function frontOffset(px, animate) {
    const f = page.querySelector('[data-media-card] .mc__front');
    if (!f) return;
    f.style.transition = animate ? 'transform var(--sp-flip-d) var(--sp-flip)' : 'none';
    f.style.transform = px ? 'translateX(' + px.toFixed(2) + 'px)' : '';
  }

  /* ---------- wheel: glance pages, media swipes, seek, volume, timer wheels ---------- */
  // Trackpad momentum often continues into the next flick. Rearm on a
  // direction change, a new acceleration after decay, or a short quiet gap.
  const mediaWheel = {}, widgetWheel = {};
  function pageWheel(state, delta, discrete, advance) {
    const now = performance.now(), amount = Math.abs(delta), dir = Math.sign(delta);
    const gap = now - state.last;
    if (discrete || !state.last || gap > 72 ||
        (dir !== state.dir && amount >= 3) ||
        (state.used && now - state.commit > 55 && amount >= 7 && amount > state.prev * 1.6)) {
      state.total = 0;
      state.used = false;
      state.dir = dir;
    }
    state.last = now;
    state.prev = amount;
    if (state.used || dir !== state.dir) return;
    state.total += amount;
    if (discrete || state.total >= 16) {
      state.used = true;
      state.commit = now;
      advance(dir);
    }
  }
  let knobWheel = { source: null, raw: 0, at: 0 };
  body.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1;
    const x = (e.deltaX || (e.shiftKey ? e.deltaY : 0)) * unit, y = (e.shiftKey ? 0 : e.deltaY) * unit;
    const discrete = e.deltaMode !== 0 || (Math.abs(x || y) >= 80 && Number.isInteger(x || y));
    const tw = e.target.closest('[data-wheel]');
    if (tw) { e.preventDefault(); wheels.onWheel(tw.getAttribute('data-wheel'), y, discrete); return; }
    const deck = e.target.closest('[data-media-card],.mc__dots');
    const g = e.target.closest('[data-glance]');
    const knob = e.target.closest('[data-knob]');
    const seek = e.target.closest('[data-seek]');
    const chips = e.target.closest('.i-chips');
    if (deck && x && Math.abs(x) > Math.abs(y)) {
      e.preventDefault();
      pageWheel(mediaWheel, x, e.deltaMode !== 0, dir => changeSource(mediaIndex + dir, dir));
    } else if (knob && y) {
      e.preventDefault();
      const source = knob.getAttribute('data-knob'), now = performance.now();
      if (knobWheel.source !== source || now - knobWheel.at > 300) knobWheel = { source, raw: Audio.vol[source], at: now };
      knobWheel.raw = clamp(knobWheel.raw + (discrete ? -Math.sign(y) * 0.05 : -y / 200), 0, 1.5);
      knobWheel.at = now;
      setVol(source, Math.abs(knobWheel.raw - 1) < 0.06 ? 1 : knobWheel.raw);   // sticks at 100
    } else if (seek && y) {
      e.preventDefault();
      seekBy(discrete ? -Math.sign(y) * 5 : -y * 0.15);
    } else if (g && (x || y)) {
      e.preventDefault();
      pageWheel(widgetWheel, Math.abs(x) > Math.abs(y) ? x : y, e.deltaMode !== 0, dir => glanceGo(glance.i + dir));
    } else if (chips && y && !x && chips.scrollWidth > chips.clientWidth) {
      e.preventDefault();
      chips.scrollLeft += y;
    }
  }, { passive: false });
  body.addEventListener('dblclick', (e) => {
    const knob = e.target.closest('[data-knob]');
    if (knob) { knobWheel.source = null; setVol(knob.getAttribute('data-knob'), 1); }
  });

  /* ---------- pointer drags: glance, media deck, timer wheels (and touch seek/volume) ---------- */
  let swipe = null;
  body.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0) return;
    const tw = e.target.closest('[data-wheel]');
    if (tw) { if (!timer.running()) wheels.down(e, tw); return; }
    if (e.target.closest('input, textarea')) return;
    const knob = e.target.closest('[data-knob]'), seek = e.target.closest('[data-seek]');
    const g = e.target.closest('[data-glance]'), deck = e.target.closest('[data-media-card],.mc__dots');
    if (!knob && !seek && !g && !deck) return;
    if (g) { widgetWheel.last = 0; glance.drag = 0; }
    if (deck) mediaWheel.last = 0;
    try { e.target.setPointerCapture(e.pointerId); } catch {}
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, mode: null, lastX: e.clientX, lastY: e.clientY, lastT: performance.now(), v: 0,
      knob, seek, g, deck, touch: e.pointerType !== 'mouse', vol: knob ? Audio.vol[knob.getAttribute('data-knob')] : 0, at: music.elapsed() };
  });
  body.addEventListener('pointermove', (e) => {
    if (wheels.drag) { wheels.move(e); return; }
    if (!swipe || swipe.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (!swipe.mode) {
      if (Math.hypot(dx, dy) < 6) return;
      const vert = Math.abs(dy) > Math.abs(dx);
      if (swipe.knob && vert && swipe.touch) swipe.mode = 'knob';
      else if (swipe.seek && vert && swipe.touch) swipe.mode = 'seek';
      else if (swipe.g) { swipe.mode = 'glance'; swipe.horizontal=!vert; }
      else if (swipe.deck && !vert) swipe.mode = 'media';
      else { swipe = null; return; }
      try { body.setPointerCapture(e.pointerId); } catch (x) {}
    }
    const now = performance.now();
    swipe.v = (swipe.horizontal ? e.clientX - swipe.lastX : e.clientY - swipe.lastY) / Math.max(8, now - swipe.lastT);
    swipe.lastX = e.clientX; swipe.lastY = e.clientY; swipe.lastT = now;
    if (swipe.mode === 'glance') { glance.drag = swipe.horizontal?dx:dy; glanceApply(false); }
    else if (swipe.mode === 'media') frontOffset(clamp(dx * 0.45, -14, 14), false);
    else if (swipe.mode === 'knob') { const id = swipe.knob.getAttribute('data-knob'), v = swipe.vol - dy / 200; setVol(id, Math.abs(v - 1) < 0.05 ? 1 : v); }
    else if (swipe.mode === 'seek') { mediaScrub.target = clamp(swipe.at - dy * 0.15, 0, music.dur() - 1); paintLive(); }
  });
  function endSwipe(e, cancel) {
    if (wheels.drag && wheels.drag.id === e.pointerId) { if (cancel) wheels.drag = null; else wheels.up(e); return; }
    if (!swipe || swipe.id !== e.pointerId) return;
    const s = swipe;
    swipe = null;
    if (!s.mode) return;
    blockClickUntil = performance.now() + 100;
    const dx = e.clientX - s.x;
    if (s.mode === 'glance') {
      glance.drag=cancel?0:(s.horizontal?dx:e.clientY-s.y);
      glance.v=cancel || performance.now()-s.lastT>90 ? 0 : s.v; glanceSettle();
    }
    else if (s.mode === 'media') {
      if (!cancel && Math.abs(dx) >= 14) { frontOffset(0, false); changeSource(mediaIndex - Math.sign(dx), -Math.sign(dx)); }
      else frontOffset(0, true);
    } else if (s.mode === 'seek') { clearTimeout(mediaScrub.timer); mediaScrub.timer = setTimeout(commitScrub, 300); }
  }
  body.addEventListener('pointerup', (e) => endSwipe(e, false));
  body.addEventListener('pointercancel', (e) => endSwipe(e, true));

  /* =====================================================================
     Search and Ask, under the notch (the island stays closed)
     ===================================================================== */
  const CATS = [['tools', 'Tools', 'grid'], ['active', 'Active', 'radio'], ['settings', 'Settings', 'sliders'], ['island', 'Island', 'capsule']];
  const browse = (() => {
    const el = d.createElement('div');
    el.className = 'islb';
    el.hidden = true;
    el.innerHTML = '<div class="islb__search"><span class="islb__chip" hidden></span>' +
      '<input type="text" placeholder="Search or Ask" aria-label="Search or ask Island" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="islb-list">' +
      (SR ? '<button type="button" class="islb__mic" aria-label="Dictate">' + ICON.mic + '</button>' : '<span class="islb__mic is-off" aria-hidden="true">' + ICON.mic + '</span>') + '</div>' +
      '<div class="islb__list" id="islb-list" role="listbox" aria-label="Island"></div>';
    os.appendChild(el);
    const input = el.querySelector('input'), list = el.querySelector('.islb__list'), chip = el.querySelector('.islb__chip');
    const mic = el.querySelector('button.islb__mic');
    const st = { cat: null, sel: 0, rows: [], isOpen: false };
    const toolRow = (t, withAcc) => ({ tool: t, off: !isOn(t.id), title: t.name, detail: status(t.id), acc: withAcc ? (isOn(t.id) ? 'On' : 'Off') : '', act: { t: 'tool', id: t.id } });

    const volumes=()=>MEDIA.map(m=>({sym:'wave',title:m.name+' volume',acc:Math.round(Audio.vol[m.id]*100)+'%',act:{t:'volume',name:m.name}}));
    const cityRow={sym:'search',title:'Weather city',detail:city(),act:{t:'city'}};
    const islandRows = () => [
      cityRow,...volumes(),
      { sym: 'capsule', title: 'Open at login', detail: 'Sample preference', acc: label('island.openAtLogin'), act: { t: 'cmd', cmd: { t: 'toggle', id: 'island.openAtLogin', on: !get('island.openAtLogin') } } },
      { sym: 'grid', title: 'Make a tool', detail: 'Add your own tool to Island', act: { t: 'make' } },
      { logo: 'claude', title: 'Preview: an AI using Island', detail: 'What it looks like while Claude drives Island', act: { t: 'ai' } },
      { sym: 'capsule', title: 'About Island', detail: 'The project, screenshots and source', act: { t: 'about' } },
      { sym: 'x', title: 'Quit Island', acc: '↩', act: { t: 'quit' } }
    ];
    function rowsFor(q) {
      const out = [];
      if (q.trim()) {
        const r = P.parse(q);
        if (r.cmd) { const t = describe(r.cmd); if (t) out.push({ sym: 'bolt', title: t.action, crumb: t.crumb, acc: '↩', act: { t: 'cmd', cmd: r.cmd } }); }
        if (r.choices) r.choices.forEach((c) => { const t = describe(c); if (t) out.push({ sym: 'bolt', title: t.action, crumb: t.crumb, act: { t: 'cmd', cmd: c } }); });
        if (r.choices) out.unshift({ sym: 'warn', title: 'That fits more than one setting', detail: 'Pick one, or say which tool', act: { t: 'none' }, dim: true });
        const query = P.words(q).join(' ');
        ACTIONS.filter((a) => (!r.cmd || r.cmd.id !== a.id) && a.phrases.some((phrase) => phrase.includes(query)) && query.length >= 3)
          .forEach((a) => out.push({ sym: 'bolt', title: a.title, crumb: a.tool?['Island',TOOL[a.tool].name]:['Island'], act: { t: 'cmd', cmd: { t: 'action', id: a.id } } }));
        P.searchTools(q).forEach((t) => out.push(toolRow(t, true)));
        const lq = q.trim().toLowerCase();
        if (lq.length >= 3) islandRows().filter((r) => r.title.toLowerCase().includes(lq) || (r.detail || '').toLowerCase().includes(lq)).forEach((r) => out.push(r));
        P.searchSettings(q).slice(0, 8).forEach((s) => out.push({ sym: 'sliders', title: s.path[s.path.length - 1], crumb: crumb(s), acc: label(s.id), act: { t: 'tool', id: s.tool } }));
        if (!out.length) out.push({ sym: 'search', title: 'Nothing matches', detail: 'Try “turn on knock alerts”, “open Timer” or “start a 5 minute timer”', act: { t: 'none' }, dim: true });
        return out;
      }
      if (!st.cat) return CATS.map((c, i) => ({ sym: c[2], title: c[1], acc: '⌘' + (i + 1), act: { t: 'cat', c: c[0] } }));
      if (st.cat === 'tools') return TOOLS.map((t) => toolRow(t, true))
        .concat([['cards', 'Sprite Vault'], ['wheel', 'Racing Trainer'], ['gauge', 'USD/INR Watch']].map(([g, title]) =>
          ({ glyph: g, title, acc: 'In development', act: { t: 'none' }, dim: true })));
      if (st.cat === 'active') {
        const on = TOOLS.filter((t) => isOn(t.id));
        return on.length ? on.map((t) => toolRow(t, false)) : [{ sym: 'radio', title: 'Nothing running', act: { t: 'none' }, dim: true }];
      }
      if (st.cat === 'settings') return [cityRow,...volumes(),...SETTINGS].map((s) => s.act?s:({ sym: 'sliders', title: s.path[s.path.length - 1], crumb: crumb(s), acc: label(s.id), act: s.tool === 'island' ? { t: 'cmd', cmd: { t: 'toggle', id: s.id, on: !get(s.id) } } : { t: 'tool', id: s.tool } }));
      return islandRows();
    }
    function iconOf(r) {
      if (r.sym==='wave') return '<span class="islb__ic">'+xpIcon({glyph:'speaker'})+'</span>';
      if (r.tool) return '<span class="islb__ic' + (r.off ? ' is-off' : '') + '">' + xpIcon(r.tool) + '</span>';
      if (r.logo) return '<span class="islb__ic islb__ic--logo">' + LOGO[r.logo] + '</span>';
      if (r.glyph) return '<span class="islb__ic is-off">' + glyph(r.glyph) + '</span>';
      return '<span class="islb__ic">' + (ICON[r.sym] || sym(r.sym)) + '</span>';
    }
    function render() {
      st.rows = rowsFor(input.value);
      if (st.sel >= st.rows.length) st.sel = 0;
      if (st.rows[st.sel] && st.rows[st.sel].dim) { const k = st.rows.findIndex((r) => !r.dim); if (k >= 0) st.sel = k; }
      chip.hidden = !st.cat;
      chip.textContent = st.cat ? CATS.find((c) => c[0] === st.cat)[1] : '';
      list.innerHTML = st.rows.map((r, i) => '<div class="islb__row' + (r.dim ? ' is-dim' : '') + '" role="option" id="islb-r' + i + '" data-r="' + i + '" aria-selected="' + (i === st.sel) + '">' +
        iconOf(r) + '<span class="islb__t"><b>' + esc(r.title) + '</b>' + (r.crumb ? crumbHTML(r.crumb) : r.detail ? '<small>' + esc(r.detail) + '</small>' : '') + '</span>' +
        (r.acc ? '<span class="islb__acc">' + esc(r.acc) + '</span>' : '') + '</div>').join('');
      input.setAttribute('aria-activedescendant', st.rows.length ? 'islb-r' + st.sel : '');
      const s = list.querySelector('[aria-selected="true"]');
      if (s) {
        const rr = s.getBoundingClientRect(), vp = list.getBoundingClientRect();
        if (rr.top < vp.top + 10) list.scrollTop -= vp.top + 10 - rr.top;
        else if (rr.bottom > vp.bottom - 10) list.scrollTop += rr.bottom - vp.bottom + 10;
      }
    }
    function act(r) {
      if (!r) return;
      const a = r.act;
      if(a.t==='volume'){input.value='Set '+a.name+' volume to '; input.focus();st.sel=0;render();return;}
      if (a.t==='city') { input.value='Set weather city to ';input.focus();st.sel=0;render();return; }
      if (a.t === 'cat') { st.cat = a.c; st.sel = 0; render(); return; }
      if (a.t === 'tool') { closeB(true); openPage(a.id, true); return; }
      if (a.t === 'cmd') { run(a.cmd); return; }
      if (a.t === 'make') { closeB(true); openPage('make', true); return; }
      if (a.t === 'ai') { closeB(true); ai.start(); return; }
      if (a.t === 'about') { closeB(true); if (OS) OS.open('island'); return; }
      if (a.t === 'quit') {
        closeB(true);
        quit = true;
        timer.stop(); prompter.stop(); players.forEach((player) => player.pause()); speech.release('awareness'); ai.stop();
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
        const direction = e.key === 'ArrowDown' ? 1 : -1, count = st.rows.length;
        for (let step = 1; step <= count; step++) {
          const next = (st.sel + direction * step + count) % count;
          if (!st.rows[next].dim) { st.sel = next; break; }
        }
        render();
      } else if (e.key === 'Enter') { e.preventDefault(); act(st.rows[st.sel]); }
      else if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (input.value) { input.value = ''; render(); } else if (st.cat) { st.cat = null; st.sel = 0; render(); } else closeB();
      } else if (e.key === 'Backspace' && !input.value && st.cat) { e.preventDefault(); st.cat = null; st.sel = 0; render(); }
      else if ((e.ctrlKey || e.metaKey) && /^[1-4]$/.test(e.key)) { e.preventDefault(); input.value = ''; st.cat = CATS[+e.key - 1][0]; st.sel = 0; render(); }
    });
    list.addEventListener('click', (e) => {
      const r = e.target.closest('[data-r]');
      if (r) act(st.rows[+r.getAttribute('data-r')]);
    });
    chip.addEventListener('click', () => { st.cat = null; st.sel = 0; render(); input.focus(); });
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
    const r = page.querySelector('.mc__gifs');
    if (!r || !view.open || r.contains(d.activeElement) || view.gif != null) return;
    visuals.frame = (visuals.frame + 1) % 5;
    r.innerHTML = gifTilesHTML();
  }, 1000);

  awareness.apply();  // only listens if it was left on, and the browser keeps the mic grant
  refresh();

  if (OS) {
    OS.island = {
      guide(section) {
        if (!section) {
          if (!host.hasAttribute('data-guided')) return;
          S.showActive=previousTab;save();
          host.removeAttribute('data-guided');
          close(); return;
        }
        clearTimeout(hov.leaveT); hov.leaveT=0;
        if(!host.hasAttribute('data-guided')) previousTab=S.showActive;
        host.setAttribute('data-guided',section);
        if(!view.open || view.page!=='home') OS.island.open('home');
        if(section==='tasks'||section==='active'||section==='tools'){
          S.showActive=section!=='tasks';
          listOpen=section==='tools';
          updateMiddle();
        }else if(listOpen){ listOpen=false;updateMiddle(); }
      },
      open: (p) => {
        if (quit) relaunch();
        hov.visited = false; view.stick = true;
        open(p && (TOOL[p] || ['notes', 'lyrics'].includes(p)) ? p : 'home');
      }, close: close, browse: () => browse.open(),
      alert: (title, sub) => showAlert({ sym: 'check', title: title, sub: sub }),
      ask: (text) => { const r = P.parse(text); if (r.cmd) run(r.cmd); return r; }
    };
  }
})();
