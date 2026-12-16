"""Run from a directory of Mint CC0 source GLBs with the output folder as argument.
Requires NumPy, SciPy and Pillow. See public/cars/SOURCES.md.
"""

import json, struct, io
import numpy as np
from PIL import Image


def read(f):
    b = open(f, "rb").read()
    end = 20 + struct.unpack("<I", b[12:16])[0]
    d = json.loads(b[20:end])
    raw = b[end + 8 :]

    def get(i):
        v = d["bufferViews"][i]
        o = v.get("byteOffset", 0)
        return raw[o : o + v["byteLength"]]

    def acc(i):
        a = d["accessors"][i]
        return np.frombuffer(
            get(a["bufferView"]), {5126: "f", 5125: "I", 5123: "H"}[a["componentType"]]
        ).reshape(a["count"], -1)

    v, n, t, idx = map(acc, range(4))
    return (
        v,
        n,
        t,
        idx.reshape(-1, 3),
        [Image.open(io.BytesIO(get(m["bufferView"]))) for m in d["images"]],
    )


names = [
    "1960s-fastback-coupe",
    "blue-sports-car",
    "1950s-european-sports-car",
    "track-only-hypercar",
    "blue-rally-hatchback",
    "baja-trophy-truck",
]
# Pixel scale from orthographic render
wheels = [
    (106, 332, 30),
    (86, 319, 34),
    (108, 340, 36),
    (89, 314, 30),
    (81, 326, 33),
    (97, 336, 39),
]


def source(i):
    v, n, t, f, m = read(names[i] + ".glb")
    v = v.copy()
    v[:, 2] *= -1
    v[:, 0] *= -1
    v[:, 1] -= v[:, 1].min()
    return v * 2.46, n, t, f, m


from scipy import sparse
import sys


def pack(i, target, resolution):
    v, n, t, f, m = source(i)
    v[:, 0] *= [1.06, 0.765, 1, 1, 0.922, 1][i]
    # Keep sill height and suspension travel while lowering tall greenhouses.
    v[:, 1] -= (
        np.maximum(v[:, 1] - 0.96, 0) * [0.015, 0.105, 0.022, 0.04, 0.093, 0.043][i]
    )
    f = f.astype(int)
    # Weld UV seams for smoothing, then restore the original UV splits.
    pos, idx = np.unique(np.round(v, 5), axis=0, return_inverse=True)
    idx = idx.ravel()
    links = idx[f[:, [0, 1, 1, 2, 2, 0]]].reshape(-1, 2)
    w = sparse.csr_matrix((np.ones(len(links)), links.T), shape=(len(pos), len(pos)))
    w = w + w.T
    w = sparse.diags(1 / np.maximum(1, w.sum(1).A1)) @ w
    # Alternating shrink/expand passes remove small reconstruction ripples.
    for factor in [0.49, -0.51] * [4, 6, 4, 5, 4, 4][i]:
        pos += factor * (w @ pos - pos)
    v = pos[idx]
    normal = np.zeros_like(pos)
    a, b, c = v[f].transpose(1, 0, 2)
    for j in range(3):
        np.add.at(normal, idx[f[:, j]], np.cross(b - a, c - a))
    # Bilateral normal filtering across welded UV splits, retaining hard creases.
    normal /= np.maximum(1e-9, np.linalg.norm(normal, axis=1)[:, None])
    adjacency = w.tocoo()
    similarity = np.sum(normal[adjacency.row] * normal[adjacency.col], axis=1)
    adjacency.data *= np.clip((similarity - 0.62) / 0.38, 0, 1) ** 2
    neighbors = adjacency.tocsr()
    for _ in range(3):
        normal += neighbors @ normal
        normal /= np.maximum(1e-9, np.linalg.norm(normal, axis=1)[:, None])
    normal = normal[idx]
    normal /= np.maximum(1e-7, np.linalg.norm(normal, axis=1)[:, None])
    x, y, z = v[f].mean(1).T
    x = abs(x)
    rear, front, r = wheels[i]
    r *= 0.012
    axles = [(210 - front) * 0.012, (210 - rear) * 0.012]
    width = [0.927, 1.016, 0.95, 1.01, 1.004, 1.035][i]
    # Keep the open lower edge of each wheel well. Clip the arch at
    # sub-triangle precision so the cut is smooth even across long triangles.
    arch = np.ones(len(v))
    for axle in axles:
        clearance = np.hypot(v[:, 2] - axle, np.maximum(0, v[:, 1] - r)) - r * 1.026
        arch = np.minimum(arch, np.maximum(clearance, width - 0.345 - abs(v[:, 0])))
    keep = np.ones(len(f), bool)
    # Delimit the window openings by tint and cabin envelope.
    image = np.asarray(m[0].resize((1024, 1024)).convert("RGB")).astype(float)

    R, G, B = image.transpose(2, 0, 1)
    hue = [
        (G - R) * 0.065,
        (B - R) * 0.038,
        (np.minimum(B, R) - 65) * 0.013,
        (B - 37) * 0.018,
        (B - R) * 0.029,
        (B - R) * 0.031,
    ][i]
    mask = np.clip(hue, 0, 1)
    if i == 5:
        mask = np.maximum(mask, np.clip((R + G + B - 405) / 220, 0, 1))
    # Split crossing triangles at the beltline rather than dropping whole faces.
    # Positive distances are glass. Interpolate normals and UVs at every cut.
    floor, roof, hood, back, side = [
        (0.982, 1.305, -0.88, 1.48, 0.595),
        (1.003, 1.278, -1.145, 1.43, 0.617),
        (1, 1.45, -0.49, 0.26, 0.51),
        (0.8, 1.08, -1.12, 1.09, 0.405),
        (1.174, 1.695, -1.255, 2.13, 0.648),
        (1.45, 1.83, -1.062, 0.55, 0.611),
    ][i]
    if i == 2:
        keep &= ~((y > 0.825) & (z > -0.18) & (z < 0.83) & (x < 0.59))
    X, Y, Z = v.T
    X = np.abs(X)
    sideWindow = np.minimum(X - side, 0.86 - Z)
    if i in [0, 4, 5]:
        sideWindow = np.minimum(X - side, abs(Z - 0.285) - 0.036)
    frontWindow = np.minimum(
        -Z - [0.27, 0.344, 0, 0.36, 0.32, 0.48][i], side - 0.014 - X + 0.09 * (-Z)
    )
    rearWindow = np.minimum(Z - [0.91, 0.645, 2, 0.61, 1.73, 0.415][i], side - X + 0.02)
    window = np.maximum.reduce([sideWindow, frontWindow, rearWindow])
    sdf = np.minimum.reduce(
        [Y - floor - 0.034 * (Z + 0.3) ** 2, roof - Y, Z - hood, back - Z, window]
    )
    if i == 2:
        sdf = np.minimum.reduce([Y - 1.065, -Z, Z + 0.53, 0.68 - X])
    f = f[keep]

    def clip(verts, faces, values):
        extra = []
        flags = values[faces] >= 0
        triangles = faces[flags.all(1)].tolist()
        for face in faces[flags.any(1) & ~flags.all(1)]:
            poly = []
            for a, b in zip(face, np.roll(face, -1)):
                if values[a] >= 0:
                    poly.append(a)
                if (values[a] >= 0) != (values[b] >= 0):
                    delta = values[a] / (values[a] - values[b])
                    poly.append(len(verts) + len(extra))
                    extra.append(verts[a] + delta * (verts[b] - verts[a]))
            for k in range(2, len(poly)):
                triangles.append([poly[0], poly[k - 1], poly[k]])
        return np.vstack([verts, extra]), np.array(triangles)

    verts, f = clip(np.column_stack([v, normal, t, sdf]), f, arch)
    verts, body = clip(verts, f, -verts[:, -1])
    verts, glass = clip(verts, f, verts[:, -1])
    result = [body, glass]
    verts = verts[:, :8]
    v, normal, t = verts[:, :3], verts[:, 3:6], verts[:, 6:]
    normal /= np.maximum(1e-7, np.linalg.norm(normal, axis=1)[:, None])
    # Store a paint mask in the unused red channel of metallic-roughness.
    orm = np.array(m[1].resize((1024, 1024))).copy()
    orm[:, :, 0] = mask * 255
    orm[:, :, 1] = np.clip(orm[:, :, 1] * 0.58, 50, 170)
    orm[:, :, 2] = np.clip(orm[:, :, 2] * 0.35 + mask * 116, 18, 192)
    data = bytearray()
    d = {
        "asset": {"version": "2.0", "generator": "TypeRush / Mint CC0"},
        "bufferViews": [],
        "accessors": [],
        "images": [],
        "textures": [],
        "materials": [
            {
                "name": "Coachwork",
                "pbrMetallicRoughness": {
                    "baseColorTexture": {"index": 0},
                    "metallicRoughnessTexture": {"index": 1},
                },
            },
            {
                "name": "Glazing",
                "alphaMode": "BLEND",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.02, 0.04, 0.08, 0.59],
                    "metallicFactor": 0.3,
                    "roughnessFactor": 0.14,
                },
            },
        ],
        "meshes": [{"primitives": []}],
        "nodes": [
            {
                "mesh": 0,
                "name": names[i],
                "extras": {"axles": axles, "radius": r, "width": width},
            }
        ],
        "scenes": [{"nodes": [0]}],
        "scene": 0,
    }

    def buf(b):
        d["bufferViews"].append(
            {"buffer": 0, "byteOffset": len(data), "byteLength": len(b)}
        )
        data.extend(b)
        data.extend(bytes(-len(data) % 4))
        return len(d["bufferViews"]) - 1

    def add(a, kind, typ, **kw):
        d["accessors"].append(
            dict(
                bufferView=buf(a.tobytes()),
                componentType=typ,
                count=len(a),
                type=kind,
                **kw
            )
        )
        return len(d["accessors"]) - 1

    for j, img in enumerate(
        [Image.fromarray(image.astype("uint8")), Image.fromarray(orm)]
    ):
        out = io.BytesIO()
        img = img.resize((resolution, resolution))
        img.save(out, "JPEG", quality=88, subsampling=0)
        d["images"].append(
            {"mimeType": "image/jpeg", "bufferView": buf(out.getvalue())}
        )
        d["textures"].append({"source": j})
    for j, group in enumerate(result):
        vertices, faces = np.unique(group.ravel(), return_inverse=True)
        p = v[vertices].astype("f")
        attr = {
            "POSITION": add(
                p, "VEC3", 5126, min=p.min(0).tolist(), max=p.max(0).tolist()
            ),
            "NORMAL": add(normal[vertices].astype("f"), "VEC3", 5126),
            "TEXCOORD_0": add(
                (t[vertices].clip(0, 1) * 65535).round().astype("H"),
                "VEC2",
                5123,
                normalized=True,
            ),
        }
        d["meshes"][0]["primitives"].append(
            {
                "attributes": attr,
                "indices": add(faces.astype("H"), "SCALAR", 5123),
                "material": j,
            }
        )
    d["buffers"] = [{"byteLength": len(data)}]
    b = json.dumps(d).encode()
    b += b" " * (-len(b) % 4)
    open(str(target) + "/" + str(i) + ".glb", "wb").write(
        struct.pack("<4sIII4s", b"glTF", 2, 28 + len(b) + len(data), len(b), b"JSON")
        + b
        + struct.pack("<I4s", len(data), b"BIN\0")
        + data
    )
    print(names[i], axles, r, len(result[1]), len(data))


if __name__ == "__main__":
    from pathlib import Path

    target = Path(sys.argv[1])
    (target / "mobile").mkdir(parents=True, exist_ok=True)
    for i in range(6):
        pack(i, target, 1024)
        pack(i, target / "mobile", 512)
