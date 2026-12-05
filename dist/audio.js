// Original, synthesized score and vehicle audio for Neon Apex. All timing uses the audio clock.
(() => {
  'use strict';
  const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  let ctx, master, music, effects, noise, score, timer, motor, air, skid, streets;
  let current = 'menu', step = 0, next = 0, speed = 0, drift = 0, thrust = 0, driving = false;
  // Vehicle profiles in the same order as the world fleet: coupe, cab, cargo,
  // bus, bike and interceptor. Each has an idle, redline and resonant exhaust.
  const vehicles = [
    {idle:55, span:119, wave:'triangle', cutoff:740, horn:[349,440]},
    {idle:39, span:93, wave:'sawtooth', cutoff:500, horn:[330,415]},
    {idle:27, span:63, wave:'square', cutoff:275, horn:[185,247]},
    {idle:22, span:54, wave:'sawtooth', cutoff:245, horn:[155,196]},
    {idle:83, span:173, wave:'sawtooth', cutoff:940, horn:[540]},
    {idle:53, span:108, wave:'sawtooth', cutoff:650, horn:[277,349]},
    {idle:30, span:49, wave:'square', cutoff:235, horn:[123,164]}
  ];
  const emptyStreet = {kind:0, traffic:0, passPan:0, trafficKind:0, siren:0, sirenPan:0, heat:0};
  const nearby = {...emptyStreet};
  let pass, siren, lastPass = 0, passTime = -1, nextHorn = 0;
  const settings = {music: .67, effects: .8, muted: false};
  const lastEffect = {};
  const aircraft = {kind:null, power:0, speed:0};
  let turbine, rotor, bladeRate, bladeDepth, jetWash, rotorWind, bladeWindDepth;
  let musicStep = 0;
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
  function spatialVoice() {
    const level = gain(0);
    const position = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (position) level.connect(position).connect(effects);
    else level.connect(effects);
    const shape = filter('lowpass', 720);
    shape.connect(level);
    const osc = ctx.createOscillator();
    osc.connect(shape); osc.start();
    return {osc, shape, level, position};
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
    pass = spatialVoice(); pass.osc.type = 'sawtooth';
    siren = spatialVoice(); siren.osc.type = 'triangle';
    const sweep = ctx.createOscillator(), depth = gain(193);
    sweep.type = 'sine'; sweep.frequency.value = .64;
    sweep.connect(depth).connect(siren.osc.frequency); sweep.start();
    siren.sweep = sweep; siren.depth = depth;
    // The rotor amplitude-modulates both the blade fundamental and the wash.
    turbine = spatialVoice();
    turbine.osc.type = 'sine';
    rotor = spatialVoice();
    rotor.osc.type = 'triangle';
    const blades = gain(.50);
    rotor.osc.disconnect(); rotor.osc.connect(blades).connect(rotor.shape);
    bladeRate = ctx.createOscillator(); bladeRate.type = 'sine';
    bladeDepth = gain(.40); bladeRate.connect(bladeDepth).connect(blades.gain); bladeRate.start();
    jetWash = noiseBed('bandpass', 870, effects);
    rotorWind = noiseBed('lowpass', 540, effects);
    const buffeting = gain(.53);
    rotorWind.shape.disconnect(); rotorWind.shape.connect(buffeting).connect(rotorWind.level);
    bladeWindDepth = gain(.42); bladeRate.connect(bladeWindDepth).connect(buffeting.gain);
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
    step = musicStep; next = now + .035; updateMotion();
  }
  function scene(name) {
    if (name==='race') name='city'; // Legacy callers use the city score.
    if (!['city','menu','pause'].includes(name) || name === current) return;
    if (name!=='city') {
      Object.assign(nearby, emptyStreet);
      lastPass=0; passTime=-1;
    }
    if (current==='city') musicStep=step;
    if (name==='menu') musicStep=0;
    aircraft.kind=null;
    current = name; speed = drift = thrust = 0; driving = false; resetScore();
  }
  function updateMotion() {
    if (!motor) return;
    const t = ctx.currentTime, active = current === 'city';
    const flying = active && aircraft.kind;
    if (flying || updateMotion.hadAircraft) {
      const isJet = flying==='jet', isHeli = flying==='heli';
      const power = aircraft.power, velocity = aircraft.speed;
      target(turbine.osc.frequency,(isJet?265:138)+power*(isJet?550:235),t,.5);
      target(turbine.level.gain,isJet?.012+.022*power:isHeli?.010+.013*power:0,t,.30);
      target(turbine.shape.frequency,1450+power*1050,t,.45);
      target(jetWash.shape.frequency,420+power*1000+velocity*840,t,.32);
      target(jetWash.level.gain,isJet?.085+.24*power+.07*velocity:0,t,.34);
      target(rotor.osc.frequency,48+22*power,t,.32);
      target(rotor.shape.frequency,160+85*power,t,.32);
      target(rotor.level.gain,isHeli?.08+.115*power:0,t,.22);
      target(bladeRate.frequency,11+7.5*power,t,.33);
      target(rotorWind.level.gain,isHeli?.08+.15*power:0,t,.24);
      target(rotorWind.shape.frequency,430+power*360+velocity*180,t,.35);
    }
    updateMotion.hadAircraft=!!flying;
    const rolling = active && driving && !flying, profile = vehicles[nearby.kind];
    // A small pitch drop on gear changes keeps steady acceleration expressive.
    const gears = nearby.kind===4 ? 5 : 4;
    const rpm = profile.idle + profile.span*(speed*.70+(speed*gears%1)*.30) + thrust*13;
    motor.o.type = profile.wave;
    target(motor.o.frequency, rpm, t, .10); target(motor.sub.frequency, rpm * .502, t, .12);
    target(motor.cut.frequency, profile.cutoff*(.42+speed*.82+thrust*.18), t, .09);
    target(motor.level.gain, rolling ? .044 + .049 * speed + .019 * thrust : 0,t,.09);
    target(air.level.gain, rolling ? .045 * speed ** 2 + thrust * .09 : 0,t,.11);
    target(air.shape.frequency, 680 + 1400 * speed + 1100 * thrust,t,.12);
    target(skid.level.gain, rolling ? drift * .12 : 0,t,.07);
    target(skid.shape.frequency, 1400 + 1450 * speed,t,.12);
    target(streets.level.gain, active ? .035 + .041*nearby.traffic : 0,t,.25);
    if (!active) {
      target(pass.level.gain,0,t,.06);
      target(siren.level.gain,0,t,.06);
    }
  }
  let lastMotion = -1;
  function motion(v = 0, slide = 0, boost = 0, vehicle = false) {
    speed = clamp(v); drift = clamp(slide); thrust = clamp(boost); driving = !!vehicle;
    if (ctx && ctx.currentTime - lastMotion >= .032) { lastMotion = ctx.currentTime; updateMotion(); }
  }
  function flight(kind, power=0, airspeed=0) {
    const mode=kind==='jet'||kind==='heli'?kind:null;
    const changed=mode!==aircraft.kind;
    aircraft.kind=mode; aircraft.power=clamp(power); aircraft.speed=clamp(airspeed);
    if (ctx && (changed || ctx.currentTime-lastMotion>=.032)) {
      lastMotion=ctx.currentTime; updateMotion();
    }
  }
  function kick(t, punch) {
    note(score,t,128,.26,punch,{wave:'sine',to:43,slide:.36,attack:.002});
    noiseHit(score,t,.024,punch*.28,2200,{type:'bandpass'});
  }
  function hat(t, duration, amp, stereo) {
    noiseHit(score,t,duration,amp,6500,{pan:stereo});
  }
  function street(values={}) {
    for (const k of ['kind','trafficKind']) if (values[k]!==undefined)
      nearby[k]=Math.max(0,Math.min(vehicles.length-1,Math.round(Number(values[k])||0)));
    for (const k of ['traffic','siren']) if (values[k]!==undefined) nearby[k]=clamp(values[k]);
    for (const k of ['passPan','sirenPan']) if (values[k]!==undefined)
      nearby[k]=Math.max(-1,Math.min(1,Number(values[k])||0));
    if (values.heat!==undefined) nearby.heat=Math.round(clamp(values.heat/5)*5);
    if (!ctx || !pass || current!=='city') return;
    const t=ctx.currentTime, dt=t-passTime;
    if (dt<.05) return;
    const approach=passTime<0 ? 0 : (nearby.traffic-lastPass)/Math.max(.05,dt);
    const doppler=Math.max(.80,Math.min(1.21,1+approach*.31));
    const trafficProfile=vehicles[nearby.trafficKind];
    pass.osc.type=trafficProfile.wave;
    target(pass.osc.frequency,(trafficProfile.idle+trafficProfile.span*.52)*doppler,t,.13);
    target(pass.shape.frequency,trafficProfile.cutoff*(.3+nearby.traffic*.79),t,.16);
    target(pass.level.gain,.12*nearby.traffic**1.35,t,.19);
    if (pass.position) target(pass.position.pan,nearby.passPan*.88,t,.10);
    const distance=nearby.siren, yelp=nearby.heat>=4 || nearby.heat>=2&&Math.floor(t/5)%3===0;
    target(siren.osc.frequency,715+distance*95,t,.10);
    target(siren.sweep.frequency,yelp?2.95:.57,t,.20);
    target(siren.depth.gain,yelp?162:223,t,.14);
    target(siren.shape.frequency,780+distance*1800,t,.15);
    target(siren.level.gain,.108*distance**1.18,t,.15);
    if (siren.position) target(siren.position.pan,nearby.sirenPan*.90,t,.12);
    if (nearby.traffic>.54 && t>nextHorn && !settings.muted && settings.effects>0) {
      nextHorn=t+8+Math.random()*13;
      horn(nearby.trafficKind,t,.35*nearby.traffic,nearby.passPan);
    }
    lastPass=nearby.traffic; passTime=t;
  }
  function horn(kind,t,level,stereo) {
    const profile=vehicles[kind], heavy=kind===2||kind===3||kind===6;
    for (const pitch of profile.horn) note(effects,t,pitch,heavy?.53:.28,level*.15,{
      wave:heavy?'sawtooth':'square',cutoff:heavy?730:1450,attack:.025,hold:.74,pan:stereo
    });
    noiseHit(effects,t,.06,level*.09,930,{type:'bandpass',pan:stereo});
  }
  function pursuitBeat(t,beat,root,tick) {
    const heat=nearby.heat;
    if (!heat) return;
    if (beat===8 || (heat>=3&&beat===14)) kick(t,.24+.018*heat);
    if (beat%4===2 && heat>=2) hat(t,.043,.085,.22);
    if (heat>=4 && beat%2) hat(t,.030,.05,-.32);
    if ([1,5,9,13].includes(beat)) {
      const offset=beat===13?7:beat===5?12:0;
      note(score,t,hz(root+12+offset),tick*.81,.035+.006*heat,{
        wave:'sawtooth',cutoff:590+heat*190,endCutoff:240,pan:(beat<8?-.26:.26)});
    }
  }
  // Two connected sixteen-bar sections. Each harmony lasts two bars, giving
  // the electric piano and bass room to leave a little silence between lines.
  const harmony = [
    [38,53,57,60,64],[43,53,57,59,64],[36,52,55,59,62],[41,52,55,57,64],
    [35,53,57,62,65],[40,50,56,60,65],[33,52,55,59,62],[45,49,55,58,64],
    [38,53,57,60,64],[34,53,57,60,62],[39,51,55,58,65],[44,54,58,60,65],
    [37,53,56,60,63],[42,52,56,58,63],[35,50,54,57,61],[40,50,56,59,65]
  ];
  function piano(t,notes,tick,level,length) {
    notes.forEach((m,i)=>{
      const n=hz(m), offset=t+i*.014, stereo=(i-1.45)*.27;
      note(score,offset,n,tick*length,level,{wave:'sine',attack:.013,hold:.09,pan:stereo});
      note(score,offset,n*2.005,tick*length*.49,level*.22,{wave:'sine',attack:.006,pan:stereo});
      note(score,offset+.137,n,tick*length*.76,level*.12,{wave:'triangle',cutoff:850,pan:-stereo});
    });
  }
  function bass(t,p,duration,amp) {
    note(score,t,hz(p),duration,amp,{wave:'triangle',cutoff:480,endCutoff:140,attack:.017,hold:.19});
    note(score,t,hz(p)*2,duration*.34,amp*.15,{wave:'sine',pan:.06});
  }
  const phrases = [
    [[2,3,4],[9,2,3]], [], [[6,1,5],[13,2,2]], [[3,0,6]], [],
    [[7,2,3],[12,1,3]], [[2,3,7]], []
  ];
  function cityBeat(t,beat,bar,tick) {
    const part=bar%32, j=Math.floor(part/2), [root,...tones]=harmony[j];
    const cycle=Math.floor(bar/32), even=part%2===0;
    const warmup=bar<2, stripped=part>=16 && part<20;
    pursuitBeat(t,beat,root,tick);
    if (even&&beat===0) piano(t,tones,tick,.049,12);
    else if (!even && beat===(j%3===1?7:3) && (j+cycle)%4!==3)
      piano(t,tones.slice(1),tick,.038,8);
    if (even && beat===8 && (part===8||part===24))
      tones.slice(1).forEach((n,i)=>note(score,t,hz(n-12),tick*21,.032,
        {wave:'triangle',cutoff:680,attack:.8,hold:.63,pan:i*.5-.5}));
    if (warmup && bar===0) return;
    if (beat===0) bass(t,root,tick*(even?7:5),.13);
    if (!stripped && beat===(even?10:9)) bass(t+.014,root+(even?7:12),tick*3,.093);
    if (part%4===3 && beat===14) bass(t,harmony[(j+1)%16][0]-1,tick*1.6,.067);
    if (!stripped && (!warmup || nearby.heat)) {
      if (beat===0 || (beat===10 && part%4===2)) kick(t,.145);
      if (beat===4||beat===12) {
        noiseHit(score,t+.019,beat===12?.19:.115,.064,1650,
          {type:'bandpass',q:.55,end:880,attack:.012,pan:-.24});
        note(score,t+.015,196,.060,.031,{wave:'sine',to:130,pan:-.2});
      }
      if (beat===2 || beat===10 || (beat===14&&part%3===0))
        noiseHit(score,t+.020,.080,.029,4100,{type:'bandpass',q:.49,pan:.39,attack:.006});
    }
    // A soft fingerpicked line answers the Rhodes across phrases. The second
    // pass shifts its register and rests so it does not insist on a single hook.
    if (even || stripped || nearby.heat>=4) return;
    const pattern=phrases[(j+cycle*3)%phrases.length];
    for (const [when,degree,length] of pattern) if (beat===when) {
      const f=hz(tones[degree]+(j%4===0?12:0)), hold=tick*length;
      note(score,t,f,hold,.067,{wave:'triangle',cutoff:1120,endCutoff:460,attack:.014,pan:.23});
      note(score,t+.011,f*2,hold*.29,.010,{wave:'sine',pan:.20});
      note(score,t+tick*2.7,f,hold*.83,.014,{wave:'sine',pan:-.45});
    }
  }
  function schedule() {
    if (!ctx || ctx.state!=='running' || current==='pause' || current==='menu' || document.hidden) return;
    const now=ctx.currentTime, tick=60/(82+nearby.heat*3)/4;
    if (next<now-.08) next=now+.015;
    while (next<now+.12) {
      const beat=step%16, bar=Math.floor(step/16);
      const leadTime=next+((current==='city'&&beat%2)?tick*.095:0);
      if (!settings.muted && settings.music>0) {
        cityBeat(leadTime,beat,bar,tick);
      }
      step=(step+1)%1536;next+=tick;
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
      case 'horn': horn(nearby.kind,t,a,0); break;
      case 'pulse':
        n(0,1000,.15,.21,{wave:'sawtooth',to:167,cutoff:2900,endCutoff:620});
        n(.006,198,.12,.16,{wave:'sine',to:69});
        h(0,.072,.18,2720,{type:'bandpass',end:730});break;
      case 'stun':
        for (let i=0;i<3;i++) n(i*.035,1460-i*180,.045,.12,{wave:'square',to:390,cutoff:2100,pan:(i-1)*.19});
        h(.012,.16,.12,2950,{type:'bandpass',end:760});break;
      case 'alert':
        [62,69,67].forEach((m,i)=>n(i*.078,hz(m),.077,.13,{wave:'square',cutoff:1500}));
        h(.21,.12,.085,2300,{type:'bandpass'});break;
      case 'evaded':
        [73,69,66,61].forEach((m,i)=>n(i*.106,hz(m),.24,.14,{wave:'sine',pan:i*.12-.2}));break;
      case 'greet':
        n(0,234,.083,.10,{wave:'triangle',to:306,cutoff:1300});
        n(.10,277,.13,.12,{wave:'triangle',to:216,cutoff:1050});break;
      case 'theft':
        h(0,.065,.21,1300,{type:'bandpass'});
        n(.035,286,.11,.16,{wave:'square',cutoff:860,to:215});
        n(.18,407,.096,.10,{wave:'triangle'});break;
      case 'discovery': case 'finish':
        (name==='finish'?[62,69,74,77,81]:[66,73,78,81]).forEach((p,i)=>{n(i*.087,hz(p),.31,.17,{wave:'triangle',pan:(i-1.5)*.14});n(i*.087+.13,hz(p+12),.22,.045,{wave:'sine',pan:.38});});break;
      case 'boost':h(0,.57,.31,650,{type:'bandpass',end:3600,attack:.026,hold:.22});n(0,82,.32,.22,{wave:'sawtooth',to:260,cutoff:850,endCutoff:2400});break;
      case 'drift':h(0,.33,.19,1700,{type:'bandpass',end:2900,q:1.5,attack:.028});break;
      case 'impact':h(0,.17,.43,1500,{type:'lowpass',end:350});n(0,102,.20,.35,{wave:'triangle',to:31});break;
      case 'pad':[0,.058,.116].forEach((o,i)=>n(o,393*Math.pow(1.33,i),.14,.13,{wave:'triangle'}));h(0,.23,.13,1230,{type:'bandpass',end:3100});break;
      case 'gpPass':n(0,550,.84,.16,{wave:'sawtooth',to:172});n(.08,880,.58,.05,{wave:'triangle',to:260});h(.24,.52,.13,2200,{type:'bandpass',end:550});break;
      case 'grandstand':{const step=Math.floor(ctx.currentTime*2.5)%8;n(0,85,.13,.26,{wave:'sine',to:38});n(.18,[160,190,240,285][step%4],.16,.08,{wave:'triangle'});h(.1,.09,.10,6500,{type:'highpass'});if(step%4===0){h(0,.72,.17,1700,{type:'bandpass',end:980});n(0,475,.47,.08,{wave:'sawtooth',to:170})}break}
      case 'count':n(0,480,.115,.15,{wave:'sine',hold:.5});break;
      case 'go':n(0,770,.26,.17,{wave:'triangle',hold:.54});n(0,1155,.23,.072,{wave:'sine'});break;
      case 'click':n(0,815,.055,.085,{to:655,wave:'sine'});break;
    }
  }
  if (typeof document!=='undefined') document.addEventListener('visibilitychange',()=>{
    if (ctx && document.hidden && ctx.state==='running') ctx.suspend().catch(()=>{});
    else if (ctx && !document.hidden && !settings.muted) unlock();
  });
  // effect(name, strength): step, jump, land, enter, exit, horn, pulse, stun,
  // alert, evaded, greet, theft, discovery, finish, boost, drift, impact,
  // pad, count, go, click. Call street() during simulation with listener-relative
  // pan (-1 left, +1 right) and proximity (0 far, 1 near).
  // flight(kind, power, airspeed): jet or heli, unit-normalized values. Pass null when leaving.
  window.NeonAudio={unlock,scene,mix,effect,motion,street,flight};
})();
