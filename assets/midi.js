/* Jukebox: public-domain tunes played live through Web Audio, on a choice of grating instruments.
   No audio files. Durations are in eighth notes. License: VPL. */
(function () {
  'use strict';
  var NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function hz(n) { var m = n.match(/^([A-G]#?)(\d)$/); return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12); }

  var TUNES = {
    greensleeves: { title: 'Greensleeves', year: 'trad., c. 1580', beat: .19, root: 'A2', notes: [['A4', 2], ['C5', 4], ['D5', 2], ['E5', 3], ['F5', 1], ['E5', 2], ['D5', 4], ['B4', 2], ['G4', 3], ['A4', 1], ['B4', 2], ['C5', 4], ['A4', 2], ['A4', 3], ['G#4', 1], ['A4', 2], ['B4', 4], ['G#4', 2], ['E4', 4], ['A4', 2], ['C5', 4], ['D5', 2], ['E5', 3], ['F5', 1], ['E5', 2], ['D5', 4], ['B4', 2], ['G4', 3], ['A4', 1], ['B4', 2], ['C5', 3], ['B4', 1], ['A4', 2], ['G#4', 3], ['F#4', 1], ['G#4', 2], ['A4', 6]] },
    ode: { title: 'Ode to Joy', year: 'Beethoven, 1824', beat: .17, root: 'C3', notes: [['E4', 2], ['E4', 2], ['F4', 2], ['G4', 2], ['G4', 2], ['F4', 2], ['E4', 2], ['D4', 2], ['C4', 2], ['C4', 2], ['D4', 2], ['E4', 2], ['E4', 3], ['D4', 1], ['D4', 4], ['E4', 2], ['E4', 2], ['F4', 2], ['G4', 2], ['G4', 2], ['F4', 2], ['E4', 2], ['D4', 2], ['C4', 2], ['C4', 2], ['D4', 2], ['E4', 2], ['D4', 3], ['C4', 1], ['C4', 4]] },
    twinkle: { title: 'Twinkle, Twinkle, Little Star', year: 'trad., 1806', beat: .17, root: 'C3', notes: [['C4', 2], ['C4', 2], ['G4', 2], ['G4', 2], ['A4', 2], ['A4', 2], ['G4', 4], ['F4', 2], ['F4', 2], ['E4', 2], ['E4', 2], ['D4', 2], ['D4', 2], ['C4', 4], ['G4', 2], ['G4', 2], ['F4', 2], ['F4', 2], ['E4', 2], ['E4', 2], ['D4', 4], ['G4', 2], ['G4', 2], ['F4', 2], ['F4', 2], ['E4', 2], ['E4', 2], ['D4', 4], ['C4', 2], ['C4', 2], ['G4', 2], ['G4', 2], ['A4', 2], ['A4', 2], ['G4', 4], ['F4', 2], ['F4', 2], ['E4', 2], ['E4', 2], ['D4', 2], ['D4', 2], ['C4', 4]] },
    jingle: { title: 'Jingle Bells', year: 'Pierpont, 1857', season: 'christmas', beat: .15, root: 'C3', notes: [['E4', 2], ['E4', 2], ['E4', 4], ['E4', 2], ['E4', 2], ['E4', 4], ['E4', 2], ['G4', 2], ['C4', 3], ['D4', 1], ['E4', 8], ['F4', 2], ['F4', 2], ['F4', 3], ['F4', 1], ['F4', 2], ['E4', 2], ['E4', 2], ['E4', 1], ['E4', 1], ['E4', 2], ['D4', 2], ['D4', 2], ['E4', 2], ['D4', 4], ['G4', 4], ['E4', 2], ['E4', 2], ['E4', 4], ['E4', 2], ['E4', 2], ['E4', 4], ['E4', 2], ['G4', 2], ['C4', 3], ['D4', 1], ['E4', 8], ['F4', 2], ['F4', 2], ['F4', 3], ['F4', 1], ['F4', 2], ['E4', 2], ['E4', 2], ['E4', 1], ['E4', 1], ['G4', 2], ['G4', 2], ['F4', 2], ['D4', 2], ['C4', 8]] },
    wish: { title: 'We Wish You a Merry Christmas', year: 'trad., 16th c.', season: 'christmas', beat: .17, root: 'C3', notes: [['G3', 2], ['C4', 2], ['C4', 1], ['D4', 1], ['C4', 1], ['B3', 1], ['A3', 2], ['A3', 2], ['A3', 2], ['D4', 2], ['D4', 1], ['E4', 1], ['D4', 1], ['C4', 1], ['B3', 2], ['G3', 2], ['G3', 2], ['E4', 2], ['E4', 1], ['F4', 1], ['E4', 1], ['D4', 1], ['C4', 2], ['A3', 2], ['G3', 1], ['G3', 1], ['A3', 2], ['D4', 2], ['B3', 2], ['C4', 6]] },
    auld: { title: 'Auld Lang Syne', year: 'trad., 1788', season: 'newyear', beat: .18, root: 'C3', notes: [['G3', 2], ['C4', 3], ['C4', 1], ['C4', 2], ['E4', 2], ['D4', 3], ['C4', 1], ['D4', 2], ['E4', 2], ['C4', 3], ['C4', 1], ['E4', 2], ['G4', 2], ['A4', 6], ['A4', 2], ['G4', 3], ['E4', 1], ['E4', 2], ['C4', 2], ['D4', 3], ['C4', 1], ['D4', 2], ['E4', 2], ['C4', 3], ['A3', 1], ['A3', 2], ['G3', 2], ['C4', 6]] }
  };

  /* extra tunes (assets/tunes-holiday.js) and the season each belongs to */
  if (window.MYC_TUNES_EXTRA) Object.keys(window.MYC_TUNES_EXTRA).forEach(function (k) { TUNES[k] = window.MYC_TUNES_EXTRA[k]; });
  function seasonsNow(d) {
    if (window.MYC && MYC.occasionSeasons) return MYC.occasionSeasons(d);
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    var s = { 12: ['christmas', 'winter'], 1: ['newyear', 'winter'], 2: ['winter'], 3: ['stpatrick', 'spring'], 4: ['easter', 'spring'], 5: ['spring'],
      6: ['summer'], 7: ['july4', 'summer'], 8: ['summer'], 9: ['autumn'], 10: ['halloween', 'autumn'], 11: ['autumn'] }[m].slice();
    if (m === 12 && day > 26) s.unshift('newyear');
    return s;
  }
  function inSeason(t) { return !!t.holiday || seasonsNow().indexOf(t.season) >= 0; }

  var INSTRUMENTS = {
    square: 'Square wave (1998 sound card)',
    bagpipe: 'Bagpipe, with drone',
    kazoo: 'Kazoo',
    recorder: 'Recorder (third grade, slightly out of tune)',
    theremin: 'Theremin',
    modem: 'Dial-up modem',
    musicbox: 'Music box'
  };

  var ctx = null, live = [];
  function ac() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx || ctx.state === 'closed') ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function stop() {
    live.forEach(function (n) { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} });
    live = [];
  }
  function osc(c, type, f, t0, t1, dest, gainPeak, attack) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(.0001, t0);
    g.gain.exponentialRampToValueAtTime(gainPeak, t0 + (attack || .015));
    g.gain.setValueAtTime(gainPeak, Math.max(t0 + (attack || .015), t1 - .03));
    g.gain.exponentialRampToValueAtTime(.0001, t1);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t1 + .02);
    live.push(o);
    return o;
  }

  function play(tuneId, inst, onEnd) {
    var c = ac();
    if (!c) return false;
    stop();
    var tune = TUNES[tuneId] || TUNES.greensleeves, beat = tune.beat;
    var master = c.createGain(); master.gain.value = .5; master.connect(c.destination);
    var out = master, t = c.currentTime + .08, start = t;
    if (inst === 'bagpipe') {
      var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = .9; bp.connect(master); out = bp;
    } else if (inst === 'kazoo') {
      var ws = c.createWaveShaper(), curve = new Float32Array(256);
      for (var i = 0; i < 256; i++) { var x = i / 128 - 1; curve[i] = Math.tanh(x * 6); }
      ws.curve = curve;
      var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500;
      ws.connect(hp); hp.connect(master); out = ws;
    }
    var total = tune.notes.reduce(function (s, n) { return s + n[1]; }, 0) * beat;
    if (inst === 'bagpipe') {
      var d1 = hz(tune.root), d2 = d1 * 2;
      osc(c, 'sawtooth', d1, t, t + total + .3, out, .05, .25);
      osc(c, 'sawtooth', d2, t, t + total + .3, out, .04, .25);
    }
    tune.notes.forEach(function (n) {
      if (n[0] === 'R') { t += n[1] * beat; return; }
      var f = hz(n[0]), len = n[1] * beat, end = t + len * .96;
      if (inst === 'square') osc(c, 'square', f, t, end, out, .07);
      else if (inst === 'musicbox') osc(c, 'triangle', f * 2, t, t + Math.min(len, .5) + .35, out, .18, .004);
      else if (inst === 'bagpipe') {
        osc(c, 'sawtooth', hz('G5'), t, t + .035, out, .1, .003);
        osc(c, 'sawtooth', f, t + .035, end, out, .12, .01);
      } else if (inst === 'kazoo') {
        var o = osc(c, 'sawtooth', f, t, end, out, .12, .02);
        var lfo = c.createOscillator(), lg = c.createGain();
        lfo.frequency.value = 6.5; lg.gain.value = f * .02; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(end); live.push(lfo);
      } else if (inst === 'recorder') {
        var off = Math.pow(2, (Math.random() * 60 - 30) / 1200);
        osc(c, 'sine', f * off, t, end, out, .2, .04);
        osc(c, 'triangle', f * 2 * off, t, end, out, .02, .04);
      } else if (inst === 'theremin') {
        var th = osc(c, 'sine', f, t, end + .05, out, .22, .08);
        th.frequency.setValueAtTime(f * .94, t); th.frequency.exponentialRampToValueAtTime(f, t + Math.min(.18, len * .6));
        var l2 = c.createOscillator(), g2 = c.createGain();
        l2.frequency.value = 5.2; g2.gain.value = f * .025; l2.connect(g2); g2.connect(th.frequency); l2.start(t); l2.stop(end + .05); live.push(l2);
      } else if (inst === 'modem') {
        var m = osc(c, 'square', f * 3, t, end, out, .05, .005);
        m.frequency.setValueAtTime(f * 3, t);
        for (var k = 0; k < 4; k++) m.frequency.setValueAtTime(f * (k % 2 ? 4.1 : 2.9), t + len * k / 4);
        osc(c, 'sawtooth', 2100 + Math.random() * 300, t, t + len * .3, out, .02, .002);
      }
      t += len;
    });
    var ms = (t - start) * 1000 + 400;
    var timer = setTimeout(function () { if (onEnd) onEnd(); }, ms);
    live.push({ stop: function () { clearTimeout(timer); }, disconnect: function () {} });
    return true;
  }

  /* A small control: tune list, instrument list, play/stop. Returns HTML; call wire(root) after inserting. */
  function widget(opts) {
    opts = opts || {};
    var holiday = window.MYC && window.MYC.holiday;
    var tunes = Object.keys(TUNES).sort(function (a, b) { return (inSeason(TUNES[b]) ? 1 : 0) - (inSeason(TUNES[a]) ? 1 : 0); });
    return '<div class="jukebox' + (opts.cls ? ' ' + opts.cls : '') + '">' +
      '<label>Tune <select class="jb-tune">' + tunes.map(function (k) { return '<option value="' + k + '"' + (k === opts.tune ? ' selected' : '') + '>' + TUNES[k].title + ' (' + TUNES[k].year + ')</option>'; }).join('') + '</select></label> ' +
      '<label>Instrument <select class="jb-inst">' + Object.keys(INSTRUMENTS).map(function (k) { return '<option value="' + k + '"' + (k === (opts.inst || 'square') ? ' selected' : '') + '>' + INSTRUMENTS[k] + '</option>'; }).join('') + '</select></label> ' +
      '<label><input type="checkbox" class="jb-loop" checked> Loop</label> ' +
      '<button type="button" class="jb-play">' + (opts.playLabel || '▶ Play') + '</button></div>';
  }
  function wire(root, onPlay) {
    var btn = root.querySelector('.jb-play'), tune = root.querySelector('.jb-tune'), inst = root.querySelector('.jb-inst');
    if (!btn) return;
    var playing = false, label = btn.textContent;
    var loop = root.querySelector('.jb-loop');
    function done() {
      if (playing && loop && loop.checked && play(tune.value, inst.value, done)) return;
      playing = false; btn.textContent = label;
    }
    btn.onclick = function () {
      if (playing) { stop(); playing = false; btn.textContent = label; return; }
      if (play(tune.value, inst.value, done)) { playing = true; btn.textContent = '■ Stop'; if (onPlay) onPlay(); }
      else if (window.MYC) window.MYC.toast('This browser cannot make sound.');
    };
  }

  window.JUKEBOX = { seasonsNow: seasonsNow, inSeason: inSeason, TUNES: TUNES, INSTRUMENTS: INSTRUMENTS, play: play, stop: stop, widget: widget, wire: wire };
})();
