// Quaternius Cyberpunk Game Kit. The rig palette is sampled during asset preparation.
// Only the on-foot market player uses this mesh. Physics and saves own their usual state.
const YoruCharacter = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let asset, pending, surface, previous, loop = 0, movement = 0, running = 0;

  function decode(buffer) {
    const headerSize = new DataView(buffer).getUint32(0, true);
    const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerSize)));
    let offset = 4 + headerSize;
    const vertices = new Float32Array(buffer, offset, meta.vertices * 10);
    offset += vertices.byteLength;
    const indices = new Uint16Array(buffer, offset, meta.indices);
    offset += indices.byteLength;
    offset = Math.ceil(offset / 4) * 4;
    const width = meta.joints * 12;
    for (const clip of meta.clips) {
      clip.pose = new Float32Array(buffer, offset, clip.frames * width);
      clip.stride = clip.travel[clip.frames];
      offset += clip.pose.byteLength;
    }
    if (offset !== buffer.byteLength) throw Error('Incomplete character asset');
    return {...meta, vertices, indices, width, palette: new Float32Array(width),
      transforms: new Float32Array(meta.groups.length * 12)};
  }

  function load() {
    if (!pending) pending = fetch('assets/yoru/courier.bin').then(response => {
      if (!response.ok) throw Error('Character download failed');
      return response.arrayBuffer();
    }).then(buffer => { asset = decode(buffer); }).catch(error => {
      console.warn('Yoru character unavailable', error);
    });
  }

  function frameAtDistance(clip) {
    const distance = loop * clip.stride, path = clip.travel;
    let i = 0;
    while (i + 1 < clip.frames && path[i + 1] <= distance) i++;
    return i + (distance - path[i]) / (path[i + 1] - path[i]);
  }

  function mixPose(clip, frame, weight) {
    if (weight <= 0) return;
    const base = Math.floor(frame) % clip.frames, t = frame - Math.floor(frame);
    let a = base * asset.width, b = ((base + 1) % clip.frames) * asset.width;
    for (let i = 0; i < asset.width; i++, a++, b++) {
      asset.palette[i] += weight * (clip.pose[a] + t * (clip.pose[b] - clip.pose[a]));
    }
  }

  function skin(yaw) {
    const {groups, transforms, palette, vertices} = asset;
    transforms.fill(0);
    for (let g = 0; g < groups.length; g++) {
      for (const [joint, weight] of groups[g]) {
        for (let k = 0; k < 12; k++) transforms[g*12+k] += palette[joint*12+k]*weight;
      }
    }
    // Warm key from the stalls and cool rim on the opposite side, in model space.
    const lx = .45*Math.cos(yaw) + .46*Math.sin(yaw);
    const lz = .45*Math.sin(yaw) - .46*Math.cos(yaw);
    const m = transforms, out = surface.data;
    for (let i = 0, j = 0; i < vertices.length; i += 10, j += 6) {
      const off = vertices[i+9]*12, x = vertices[i], y = vertices[i+1], z = vertices[i+2];
      const a = vertices[i+3], b = vertices[i+4], c = vertices[i+5];
      for (let row = 0; row < 3; row++) {
        const k = off + row*4;
        out[j+row] = m[k]*x + m[k+1]*y + m[k+2]*z + m[k+3];
      }
      const nx = m[off]*a + m[off+1]*b + m[off+2]*c;
      const ny = m[off+4]*a + m[off+5]*b + m[off+6]*c;
      const nz = m[off+8]*a + m[off+9]*b + m[off+10]*c;
      const light = nx*lx + ny*.76 + nz*lz;
      const key = .56 + .48*Math.max(0,light), rim = Math.max(0,-light);
      out[j+3] = vertices[i+6]*key + .035*rim;
      out[j+4] = vertices[i+7]*(key + .10*rim);
      out[j+5] = vertices[i+8]*(key + .28*rim) + .025*rim;
    }
    surface.update();
  }

  function draw(state, ground) {
    const p = state.player;
    if (p.x < -78 || p.x > 6 || p.z < -13 || p.z > 72) { previous = null; return false; }
    load();
    if (!asset) return false;
    surface ||= Renderer.animatedMesh(asset.vertices.length / 10, asset.indices);
    const [idle, walk, run, down] = asset.clips;
    const dt = previous ? Math.min(.1, Math.max(0, state.time - previous.time)) : 0;
    let dx = previous ? p.x-previous.x : 0, dz = previous ? p.z-previous.z : 0;
    if (!dt || Math.hypot(dx,dz) > 1.5) dx = dz = 0;
    const speed = dt ? Math.hypot(dx,dz)/dt : 0;
    const blend = 1-Math.exp(-dt*14);
    movement += (clamp(speed/.85,0,1)-movement)*blend;
    running += (clamp((speed-3.65)/3.1,0,1)-running)*blend;
    const forward = dx*Math.sin(p.yaw) + dz*Math.cos(p.yaw);
    const travel = Math.hypot(dx,dz) * (forward < -.001 ? -1 : 1);
    loop = (loop + travel / (walk.stride + (run.stride-walk.stride)*running) + 1) % 1;
    previous = {x:p.x,z:p.z,time:state.time};
    asset.palette.fill(0);
    let floor = down.floor;
    if (state.down) mixPose(down,0,1);
    else {
      mixPose(idle, (state.time%idle.duration)/idle.duration*idle.frames, 1-movement);
      mixPose(walk, frameAtDistance(walk), movement*(1-running));
      mixPose(run, frameAtDistance(run), movement*running);
      floor = idle.floor*(1-movement) + movement*(walk.floor*(1-running)+run.floor*running);
    }
    skin(p.yaw);
    const s = asset.scale, cs = Math.cos(p.yaw)*s, sn = Math.sin(p.yaw)*s;
    Renderer.draw(surface,[p.x,ground+p.lift-floor*s,p.z],[cs,0,-sn],[0,s,0],[sn,0,cs]);
    return true;
  }
  return {draw, load};
})();
