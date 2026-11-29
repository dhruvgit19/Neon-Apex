// Original, synthesized score and vehicle audio for Neon Apex. All timing uses the audio clock.
(() => {
  'use strict';
  const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  let ctx, master, music, effects, noise, score, timer, motor, air, skid, streets;
  let current = 'menu', step = 0, next = 0, speed = 0, drift = 0, thrust = 0, driving = false;
  const settings = {music: .67, effects: .8, muted: false};
  const lastEffect = {};
  function target(param, value, time, smooth = .05) {
    param.cancelScheduledValues(time);
    param.setTargetAtTime(value, time, smooth);
  }
  function gain(value, output) {
    const node = ctx.createGain();
    node.gain.value = value;
    if (output) node.connect(output);
    return node;
  }
  function filter(type, cutoff, q = .7) {
    const node = ctx.createBiquadFilter();
    node.type = type; node.frequency.value = cutoff; node.Q.value = q;
    return node;
  }
  function pan(node, amount, output) {
    if (!amount || !ctx.createStereoPanner) { node.connect(output); return null; }
    const p = ctx.createStereoPanner(); p.pan.value = amount; node.connect(p); p.connect(output); return p;
  }
  function disconnect(nodes) { nodes.forEach(n => { if (n) n.disconnect(); }); }
  function envelope(node, t, amp, duration, attack, sustain) {
    const a = Math.min(attack, duration * .4), h = Math.max(a, duration * sustain);
    node.gain.setValueAtTime(.0001, t);
    node.gain.exponentialRampToValueAtTime(Math.max(.0002, amp), t + a);
    node.gain.setValueAtTime(Math.max(.0002, amp * .93), t + h);
    node.gain.exponentialRampToValueAtTime(.0001, t + duration);
  }
  function note(output, t, pitch, duration, amp, opt = {}) {
    const osc = ctx.createOscillator();
    osc.type = opt.wave || 'triangle'; osc.frequency.setValueAtTime(pitch, t);
    if (opt.to) osc.frequency.exponentialRampToValueAtTime(opt.to, t + duration * (opt.slide || .9));
    if (opt.detune) osc.detune.value = opt.detune;
    const ampNode = gain(0);
    envelope(ampNode, t, amp, duration, opt.attack || .008, opt.hold || .1);
    let tone;
    if (opt.cutoff) {
      tone = filter('lowpass', opt.cutoff, opt.q || .8); osc.connect(tone); tone.connect(ampNode);
      if (opt.endCutoff) tone.frequency.exponentialRampToValueAtTime(opt.endCutoff, t + duration);
    } else osc.connect(ampNode);
    const panner = pan(ampNode, opt.pan, output);
    osc.onended = () => disconnect([osc, tone, ampNode, panner]);
    osc.start(t); osc.stop(t + duration + .015);
  }
  function noiseHit(output, t, duration, amp, cutoff, opts = {}) {
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const shape = filter(opts.type || 'highpass', cutoff, opts.q || .65), env = gain(0);
    if (opts.end) shape.frequency.exponentialRampToValueAtTime(opts.end, t + duration);
    envelope(env, t, amp, duration, opts.attack || .002, opts.hold || .04);
    src.connect(shape); shape.connect(env); const panner = pan(env, opts.pan, output);
    src.onended = () => disconnect([src, shape, env, panner]);
    src.start(t, Math.random() * .8); src.stop(t + duration + .015);
  }
  function noiseBed(type, cutoff, output) {
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const shape = filter(type, cutoff, .62), level = gain(0, output);
    src.connect(shape); shape.connect(level); src.start();
    return {src, shape, level};
  }
  function build() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio({latencyHint:'interactive'});
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12; limiter.knee.value = 12; limiter.ratio.value = 3.4;
    limiter.attack.value = .005; limiter.release.value = .13; limiter.connect(ctx.destination);
    master = gain(0, limiter); music = gain(0, master); effects = gain(0, master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const o = ctx.createOscillator(), sub = ctx.createOscillator(), cut = filter('lowpass', 190);
    o.type = 'sawtooth'; sub.type = 'sine';
    const level = gain(0, effects), bass = gain(.42, cut);
    o.connect(cut); sub.connect(bass); cut.connect(level);
    o.start(); sub.start(); motor = {o, sub, cut, level};
    air = noiseBed('bandpass', 1300, effects); skid = noiseBed('bandpass', 2200, effects);
    streets = noiseBed('lowpass', 270, effects);
    ctx.onstatechange = () => { if (ctx.state === 'running') next = ctx.currentTime + .03; };
    applyMix(); resetScore();
  }
  function applyMix() {
    if (!ctx) return;
    const now = ctx.currentTime;
    target(master.gain, settings.muted ? 0 : .86, now);
    target(music.gain, settings.music ** 1.35, now);
    target(effects.gain, settings.effects ** 1.35, now);
    updateMotion();
  }
  function mix(values = {}) {
    if (values.music !== undefined) settings.music = clamp(values.music);
    if (values.effects !== undefined) settings.effects = clamp(values.effects);
    if (values.muted !== undefined) settings.muted = !!values.muted;
    applyMix();
  }
  function unlock() {
    try {
      if (!ctx) build();
      if (!ctx) return;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (!timer) timer = setInterval(schedule, 34);
    } catch { /* Browsers without Web Audio can still play the game. */ }
  }
  function resetScore() {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (score) {
      const old = score; target(old.gain, 0, now, .055);
      setTimeout(() => old.disconnect(), 400);
    }
    score = gain(0, music); target(score.gain, 1, now, .12);
    step = 0; next = now + .035; updateMotion();
  }
  function scene(name) {
    if (!['race','city','menu','pause'].includes(name) || name === current) return;
    current = name; speed = drift = thrust = 0; driving = false; resetScore();
  }
  function updateMotion() {
    if (!motor) return;
    const t = ctx.currentTime, active = current === 'city' || current === 'race';
    const rolling = active && driving, rpm = 36 + 62 * speed + 19 * thrust;
    target(motor.o.frequency, rpm, t, .10); target(motor.sub.frequency, rpm * .502, t, .12);
    target(motor.cut.frequency, 155 + speed * 350 + thrust * 530, t, .09);
    target(motor.level.gain, rolling ? .035 + .037 * speed + .025 * thrust : 0,t,.09);
    target(air.level.gain, rolling ? .045 * speed ** 2 + thrust * .09 : 0,t,.11);
    target(air.shape.frequency, 680 + 1400 * speed + 1100 * thrust,t,.12);
    target(skid.level.gain, rolling ? drift * .12 : 0,t,.07);
    target(skid.shape.frequency, 1400 + 1450 * speed,t,.12);
    target(streets.level.gain, current === 'city' ? .055 : 0,t,.25);
  }
  let lastMotion = -1;
  function motion(v = 0, slide = 0, boost = 0, vehicle = false) {
    speed = clamp(v); drift = clamp(slide); thrust = clamp(boost); driving = !!vehicle;
    if (ctx && ctx.currentTime - lastMotion >= .032) { lastMotion = ctx.currentTime; updateMotion(); }
  }
  function kick(t, punch) {
    note(score,t,128,.26,punch,{wave:'sine',to:43,slide:.36,attack:.002});
    noiseHit(score,t,.024,punch*.28,2200,{type:'bandpass'});
  }
  function clap(t, level) {
    noiseHit(score,t,.14,level,1450,{type:'bandpass',end:2300});
    noiseHit(score,t+.017,.09,level*.72,2700,{type:'bandpass',pan:.11});
    note(score,t,185,.083,level*.43,{wave:'triangle',to:116});
  }
  function hat(t, duration, amp, stereo) {
    noiseHit(score,t,duration,amp,6500,{pan:stereo});
  }
  function chord(t, tones, duration, level, cutoff) {
    tones.forEach((n,i) => note(score,t+.005*i,hz(n),duration,level,{
      wave: i%2 ? 'sawtooth':'triangle',cutoff,endCutoff:cutoff*.67,
      detune:i%2 ? -5:5,attack:.15,hold:.72,pan:(i-1.5)*.31
    }));
  }
  function lead(t, n, duration, level, cutoff, echo) {
    if (n === null) return;
    note(score,t,hz(n),duration,level,{wave:'sawtooth',cutoff,endCutoff:620,q:1.45,hold:.25});
    note(score,t+.007,hz(n),duration*.91,level*.60,{wave:'triangle',detune:5,pan:-.16});
    note(score,t+echo,hz(n),duration*.78,level*.23,{wave:'triangle',pan:.52});
  }
  const raceRoots = [38,34,41,36,38,34,31,33];
  const raceChords = [[62,65,69,76],[58,62,65,69],[60,65,69,72],[60,64,67,74],
                      [62,65,69,72],[58,62,65,72],[58,62,65,67],[57,61,64,70]];
  const raceLeads = [[74,null,77,76,74,69,72,null],[70,null,74,77,76,null,74,72],
                     [77,null,81,79,77,76,null,72],[76,79,null,74,72,null,67,72],
                     [74,77,null,81,84,null,81,79],[77,null,74,70,72,74,null,77],
                     [79,null,82,81,79,77,74,null],[76,73,null,69,73,null,76,81]];
  function raceBeat(t, beat, bar, tick) {
    const j=bar%8, root=raceRoots[j], tones=raceChords[j], lift=(bar%16)>=8;
    if (beat%4===0 || (j===7&&beat===14)) kick(t,.50);
    if (beat===4 || beat===12) clap(t,.29);
    if (beat%2===0) hat(t,beat%4===2?.10:.035,beat%4===2?.14:.077,beat%4===2?.27:-.17);
    if (lift && beat%4===3) hat(t,.037,.059,-.26);
    if ([0,3,6,8,10,14].includes(beat)) {
      const n=root+([6,14].includes(beat)?12:0);
      note(score,t+.012,hz(n),tick*(beat===8?1.8:1.35),.20,{wave:'sawtooth',cutoff:720+speed*330,endCutoff:130,attack:.008});
      note(score,t+.012,hz(root),tick*1.6,.095,{wave:'sine'});
    }
    if (!beat) chord(t,tones,tick*14,.044,lift?1800:1120);
    if (beat%2===0) lead(t,raceLeads[j][beat/2],tick*(beat%4===0?2.35:1.25),lift?.099:.082,1800+thrust*1800,tick*3);
    if (lift && beat%2) {
      const n=tones[(beat>>1)%4]+12;
      note(score,t,hz(n),tick*.79,.034,{wave:'triangle',pan:(beat%4===1?-.35:.35)});
    }
    if (j===7 && beat>=13) noiseHit(score,t,tick*.73,.065+(beat-13)*.023,1900+(beat-13)*700,{type:'bandpass'});
  }
  const cityRoots = [42,38,45,40,42,38,47,37];
  const cityChords = [[57,61,64,68],[54,57,61,64],[57,61,64,71],[56,59,62,66],
                      [57,61,64,68],[54,57,61,66],[59,62,66,69],[56,61,65,71]];
  const cityLeads = [[73,76,71],[69,73,76],[76,80,78],[74,71,68],[73,80,83],[78,76,73],[78,81,76],[77,73,68]];
  function cityBeat(t, beat, bar, tick) {
    const j=bar%8, tones=cityChords[j], root=cityRoots[j];
    if (beat===0 || beat===10 || (bar%2&&beat===7)) kick(t,.32);
    if (beat===4 || beat===12) clap(t+.012,.17);
    if (beat%2===0) hat(t,beat===14?.090:.040,beat%4?.087:.048,(beat%4?.35:-.18));
    if (beat===0||beat===6||beat===11) {
      note(score,t+.014,hz(root+(beat===11?7:0)),tick*(beat===0?4.5:2.45),.18,{wave:'triangle',cutoff:660,endCutoff:300});
      note(score,t+.016,hz(root),tick*2.5,.075,{wave:'sine'});
    }
    if (!beat) chord(t,tones,tick*15.3,.056,1040+(j%4)*130);
    const k=[2,7,13].indexOf(beat);
    if (k!==-1) {
      const n=cityLeads[j][k];lead(t,n,tick*(k===0?3.3:1.9),.068,1510,tick*3);
      if (bar%16>=8 && k===1) note(score,t+tick,hz(n+7),tick*2.2,.033,{wave:'sine',pan:.46});
    }
    if (j%4===1 && beat===8 && !driving) {
      noiseHit(effects,t,1.5,.032,540,{type:'bandpass',end:150,attack:.4,hold:.39,pan:j===1?-.55:.55});
    }
  }
  function schedule() {
    if (!ctx || ctx.state!=='running' || current==='pause' || current==='menu' || document.hidden) return;
    const now=ctx.currentTime, tick=60/(current==='race'?136:98)/4;
    if (next<now-.08) next=now+.015;
    while (next<now+.12) {
      const beat=step%16, bar=Math.floor(step/16);
      const leadTime=next+((current==='city'&&beat%2)?tick*.095:0);
      if (!settings.muted && (settings.music>0 || (current==='city'&&settings.effects>0))) {
        if (current==='race') raceBeat(leadTime,beat,bar,tick);
        else cityBeat(leadTime,beat,bar,tick);
      }
      step=(step+1)%256;next+=tick;
    }
  }
  function effect(name, amount=1) {
    if (!ctx || ctx.state!=='running' || settings.muted || !settings.effects) return;
    const t=ctx.currentTime, a=clamp(amount); if (!a) return;
    const cooldown=({step:.095,impact:.18,drift:.34,horn:.28,boost:.23,pad:.16,click:.034})[name]||.035;
    if (t-(lastEffect[name]??-10)<cooldown) return;lastEffect[name]=t;
    const n=(offset,pitch,dur,amp,opt)=>note(effects,t+offset,pitch,dur,amp*a,opt);
    const h=(offset,dur,amp,cut,opt)=>noiseHit(effects,t+offset,dur,amp*a,cut,opt);
    switch(name) {
      case 'step':
        h(0,.066,.20,1050+Math.random()*600,{type:'bandpass'});
        n(0,89+Math.random()*11,.082,.105,{wave:'sine',to:43,slide:.5}); break;
      case 'jump': h(0,.17,.125,620,{type:'bandpass',end:2100});n(0,140,.125,.064,{to:290});break;
      case 'land':h(0,.15,.22,800,{type:'lowpass'});n(0,102,.16,.24,{to:36});break;
      case 'enter': case 'exit': {
        const ascending=name==='enter';
        n(0,ascending?387:635,.075,.13,{wave:'sine'});n(.07,ascending?635:387,.13,.12,{wave:'triangle'});h(.023,.095,.135,880,{type:'bandpass'});break;
      }
      case 'horn':for(const f of [311,392])n(0,f,.38,.16,{wave:'sawtooth',cutoff:1300,attack:.024,hold:.72});break;
      case 'discovery': case 'finish':
        (name==='finish'?[62,69,74,77,81]:[66,73,78,81]).forEach((p,i)=>{n(i*.087,hz(p),.31,.17,{wave:'triangle',pan:(i-1.5)*.14});n(i*.087+.13,hz(p+12),.22,.045,{wave:'sine',pan:.38});});break;
      case 'boost':h(0,.57,.31,650,{type:'bandpass',end:3600,attack:.026,hold:.22});n(0,82,.32,.22,{wave:'sawtooth',to:260,cutoff:850,endCutoff:2400});break;
      case 'drift':h(0,.33,.19,1700,{type:'bandpass',end:2900,q:1.5,attack:.028});break;
      case 'impact':h(0,.17,.43,1500,{type:'lowpass',end:350});n(0,102,.20,.35,{wave:'triangle',to:31});break;
      case 'pad':[0,.058,.116].forEach((o,i)=>n(o,393*Math.pow(1.33,i),.14,.13,{wave:'triangle'}));h(0,.23,.13,1230,{type:'bandpass',end:3100});break;
      case 'count':n(0,480,.115,.15,{wave:'sine',hold:.5});break;
      case 'go':n(0,770,.26,.17,{wave:'triangle',hold:.54});n(0,1155,.23,.072,{wave:'sine'});break;
      case 'click':n(0,815,.055,.085,{to:655,wave:'sine'});break;
    }
  }
  if (typeof document!=='undefined') document.addEventListener('visibilitychange',()=>{
    if (ctx && document.hidden && ctx.state==='running') ctx.suspend().catch(()=>{});
    else if (ctx && !document.hidden && !settings.muted) unlock();
  });
  window.NeonAudio={unlock,scene,mix,effect,motion};
})();
