"""Pack Quaternius Character.gltf for the city's buildless renderer. Requires NumPy."""
import argparse
import base64
import json
from pathlib import Path
import struct
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
g = json.loads(args.source.read_text())
buffers = [base64.b64decode(b["uri"].split(",", 1)[1]) for b in g["buffers"]]


def data(index):
    a = g["accessors"][index]
    v = g["bufferViews"][a["bufferView"]]
    dtype = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]]
    size = {"SCALAR": 1, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
    return np.ndarray((a["count"], size), dtype=dtype, buffer=buffers[v["buffer"]],
                      offset=v.get("byteOffset", 0) + a.get("byteOffset", 0),
                      strides=(v.get("byteStride", np.dtype(dtype).itemsize * size), np.dtype(dtype).itemsize))


def trs(t, q, s):
    x, y, z, w = q / np.linalg.norm(q)
    m = np.eye(4)
    m[:3, :3] = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                          [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                          [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]) * s
    m[:3, 3] = t
    return m


skin = g["skins"][0]
joints = skin["joints"]
bind = data(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
verts, indices, groups, count = [], [], {}, 0
for node in g["nodes"]:
    if "mesh" not in node or node["name"] == "Sword":
        continue
    for p in g["meshes"][node["mesh"]]["primitives"]:
        a = p["attributes"]
        pos, norm = data(a["POSITION"]), data(a["NORMAL"])
        mat = g["materials"][p["material"]]["pbrMetallicRoughness"]
        color = np.array(mat.get("baseColorFactor", [1, 1, 1, 1])[:3]) ** (1/2.2)
        blends = []
        for js, ws in zip(data(a["JOINTS_0"]), data(a["WEIGHTS_0"])):
            key = tuple((int(j), float(w)) for j, w in zip(js, ws) if w > 0)
            blends.append(groups.setdefault(key, len(groups)))
        verts.append(np.column_stack((pos, norm, np.tile(color, (len(pos), 1)), blends)))
        indices.extend(data(p["indices"]).ravel() + count)
        count += len(pos)
verts = np.concatenate(verts)
parents = {c: i for i, n in enumerate(g["nodes"]) for c in n.get("children", [])}


def pose(tracks, t):
    local, world = [], {}
    for i, n in enumerate(g["nodes"]):
        comp = []
        for path, default in [("translation", [0]*3), ("rotation", [0, 0, 0, 1]), ("scale", [1]*3)]:
            val = np.array(n.get(path, default))
            if (i, path) in tracks:
                times, values = tracks[i, path]
                b = min(len(times)-1, np.searchsorted(times, t, side="right"))
                a = max(0, b-1)
                u = np.clip((t-times[a])/max(1e-9, times[b]-times[a]), 0, 1)
                va, vb = values[a], values[b]
                if path == "rotation" and va @ vb < 0:
                    vb = -vb
                val = va + (vb-va)*u
            comp.append(val)
        local.append(trs(*comp))

    def matrix(i):
        if i not in world:
            world[i] = matrix(parents[i]) @ local[i] if i in parents else local[i]
        return world[i]

    return np.array([matrix(j) for j in joints]) @ bind


packed, clips = [], []
positions = np.column_stack([verts[:, :3], np.ones(count)])
for name in ["Idle_Neutral", "Walk", "Run", "Death"]:
    anim = next(a for a in g["animations"] if a["name"] == name)
    tracks = {}
    for c in anim["channels"]:
        s = anim["samplers"][c["sampler"]]
        assert s.get("interpolation", "LINEAR") == "LINEAR"
        tracks[c["target"]["node"], c["target"]["path"]] = (data(s["input"]).ravel(), data(s["output"]))
    duration = max(t[-1] for t, v in tracks.values())
    frames = round(duration*30)
    matrices = np.array([pose(tracks, duration*i/frames)[:, :3] for i in range(frames)])
    if name == "Run":
        matrices = np.roll(matrices, -9, axis=0)  # Match the lead foot of Walk for crossfades.
    if name == "Death":
        matrices = matrices[-1:]
        frames = 1
    feet, bounds = [], []
    for frame in matrices:
        blended = np.array([sum(w*frame[j] for j,w in key) for key in groups])
        xyz = np.einsum('nij,nj->ni', blended[verts[:,9].astype(int)], positions)
        # Track the lowest vertices of each sole in rest space, not the swinging knees.
        feet.append([xyz[(verts[:,1] < .025) & (verts[:,0]*side > 0)].mean(axis=0) for side in [-1,1]])
        bounds.append([xyz[:,1].min(), xyz[:,1].max()])
    feet = np.array(feet)
    dy = np.array(bounds)
    if name == "Idle_Neutral":
        scale = 1.80 / np.median(dy[:,1]-dy[:,0])
    # Reparameterize each loop by the backwards travel of its planted sole.
    dz = np.roll(feet[:,:,2], -1, axis=0) - feet[:,:,2]
    contact = feet[:,:,1].argmin(axis=1)
    step = -dz[np.arange(frames),contact] * scale
    flight = (step <= 0) | (dy[:,0] > .035)
    if not flight.all():
        step[flight] = np.interp(np.flatnonzero(flight), np.flatnonzero(~flight), step[~flight], period=frames)
    distance = np.cumsum(np.r_[0, np.maximum(.0001, step)])
    clips.append(dict(name=name, frames=frames, duration=float(duration), floor=float(np.median(dy[:,0])),
                      travel=distance.tolist(), height=float(np.median(dy[:,1]-dy[:,0])*scale)))
    print(name, 'height', clips[-1]['height'], 'sole travel', distance[-1], 'min/max sole delta', step.min(),step.max())
    packed.append(matrices.astype('<f4').tobytes())
header = json.dumps(dict(vertices=count, indices=len(indices), groups=list(groups), joints=len(joints),
                         scale=scale, clips=clips), separators=(",",":")).encode()
header += b' '*(-len(header)%4)
index_bytes = np.array(indices,dtype='<u2').tobytes()
args.output.write_bytes(struct.pack('<I',len(header))+header+verts.astype('<f4').tobytes()+index_bytes+
                        bytes(-len(index_bytes)%4)+b''.join(packed))
