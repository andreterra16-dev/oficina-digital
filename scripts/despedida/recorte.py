"""Step 1 of the farewell animation (scripts/despedida/run.ts): cuts the contact
portrait out of its backdrop and prepares it for the rig in boneco.py.

    pip install pillow numpy scipy
    python scripts/despedida/recorte.py

Writes:
  assets/despedida/parado.webp   the cut-out in the video's framing: the still
                                 shown to whoever does not get the video
  .build/figura.png              the cut-out at full size, lossless, for Blender
  .build/peso-<bone>.png         one soft weight map per bone of the rig
  .build/enquadramento.json      the framing (FRAME), shared with boneco.py

How it is done (nothing here is a learned model; the portrait is one figure on
a smooth grey backdrop):
  1. Model the backdrop: a heavily blurred copy of the image with the figure
     masked out, so it follows the backdrop's gradient and grain-free tone.
  2. The figure is wherever the image differs from that model; matte() turns
     that into a soft alpha with the backdrop's grey taken out of the edges.
  3. The parts the rig moves: the raised arm (the part of the figure that is
     not shirt-blue, in a box around it), split at the elbow into upper arm and
     forearm, and at the wrist into forearm and hand; the head, above the neck.
     The rest is the body.
  4. Every pixel, backdrop included, belongs to its nearest part, and those
     labels are blurred a few pixels into weights, so the joints bend smoothly.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "assets" / "andre-retrato-contato.png"
OUT = ROOT / "assets" / "despedida"
BUILD = Path(__file__).resolve().parent / ".build"

# Box (pixels, in the 813x799 source) around the raised forearm and hand. Below
# SLEEVE_Y the sleeve is in the way, but it is shirt-blue and skin is not, so the
# box can stay wide there and the colour test alone separates arm from sleeve —
# which keeps the elbow whole instead of slicing it along a vertical line.
HAND_BOX_X1 = 236   # right edge above y = SLEEVE_Y
SLEEVE_Y = 430
FOREARM_X1 = 262    # right edge below y = SLEEVE_Y
ARM_Y1 = 600        # bottom: just past the elbow
PIVOT = (186, 560)  # the elbow, in source pixels
WRIST = (150, 392)  # the wrist (the hand bends about it)
NECK_Y = 336        # below this, the head's weight fades into the body's
JOINT_SOFTNESS = 5.0  # px: how far a joint's bend spreads
# The square the page shows, in source px: centre and side. The figure's own
# centre (the raised hand widens it to the left), headroom for the hair and
# room for the hand's widest swing inside the disc. boneco.py frames its camera
# from the same numbers (it reads them from .build/enquadramento.json), so the
# still and the video line up exactly.
FRAME = {"cx": 392, "cy": 418, "side": 850}
STILL_PX = 768


def disk(r: int) -> np.ndarray:
    y, x = np.ogrid[-r : r + 1, -r : r + 1]
    return x * x + y * y <= r * r


def backdrop_model(rgb: np.ndarray, figure: np.ndarray, sigma: float = 28.0) -> np.ndarray:
    """Normalised convolution: blur only the backdrop pixels, divide by the blurred mask."""
    w = (~figure).astype(np.float32)
    out = np.empty_like(rgb)
    for c in range(3):
        num = ndi.gaussian_filter(rgb[..., c] * w, sigma)
        den = ndi.gaussian_filter(w, sigma)
        out[..., c] = num / np.maximum(den, 1e-4)
    return out


def matte(rgb: np.ndarray, bg: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """A soft alpha for the figure and its colour with the backdrop taken out.

    The figure was rendered on a light grey backdrop, and its outline is a blend
    of the two. Kept as it was, that rim is a pale halo that every movement of the
    3D scene drags along (it was the blur around the waving hand), so the
    backdrop goes away entirely and the page draws its own, still, behind it:
      * alpha ramps from 0 to 1 as a pixel moves away from the backdrop model
        (14 to 48 levels of colour distance), choked by 1px so no grey rim survives;
      * inside the silhouette it is solid (a light-blue shirt is close enough to
        the grey to read as half-transparent otherwise), holes in it filled;
      * the bottom rows fade out, so the trousers' cut edge never shows as a line;
      * edge colours are decontaminated: C = a·F + (1 - a)·B solved for F.
    """
    h = rgb.shape[0]
    diff = np.linalg.norm(rgb - bg, axis=2)
    a = np.clip((diff - 14.0) / 34.0, 0, 1)
    solid = ndi.binary_closing(diff > 16, disk(3))
    holes = ndi.binary_fill_holes(solid) & ~solid
    lab, n = ndi.label(holes)
    sizes = ndi.sum(holes, lab, range(1, n + 1))
    solid |= holes & np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s < 30000])
    lab, n = ndi.label(solid)
    sizes = ndi.sum(solid, lab, range(1, n + 1))
    solid = lab == (int(np.argmax(sizes)) + 1)
    a = np.maximum(a * ndi.binary_dilation(solid, disk(2)), ndi.binary_erosion(solid, disk(3)))
    a = ndi.gaussian_filter(ndi.grey_erosion(a, footprint=disk(1)), 0.7)
    fg = np.clip(bg + (rgb - bg) / np.maximum(a[..., None], 0.08), 0, 255)
    fg = np.where(a[..., None] > 0.98, rgb, fg)
    a *= np.clip((h - 1 - np.arange(h)[:, None]) / 36.0, 0, 1)  # after the colours: the faded rows are opaque cloth, not an edge
    return np.clip(a, 0, 1), fg


def main() -> None:
    im = Image.open(SRC).convert("RGB")
    rgb = np.asarray(im, dtype=np.float32)
    h, w = rgb.shape[:2]

    # 1-2. figure vs backdrop, refined once with the backdrop model.
    corners = np.concatenate([rgb[:12, :12].reshape(-1, 3), rgb[:12, -12:].reshape(-1, 3)])
    figure = np.linalg.norm(rgb - np.median(corners, axis=0), axis=2) > 28
    figure = ndi.binary_dilation(figure, disk(6))
    bg = backdrop_model(rgb, figure)
    diff = np.linalg.norm(rgb - bg, axis=2)
    figure = diff > 16
    figure = ndi.binary_closing(figure, disk(2))

    # 3. the waving arm: figure pixels in the box that are not shirt-blue.
    yy, xx = np.mgrid[0:h, 0:w]
    box = ((yy < SLEEVE_Y) & (xx < HAND_BOX_X1) | (yy >= SLEEVE_Y) & (xx < FOREARM_X1)) & (yy < ARM_Y1) & (yy > 200)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    shirt = (b > r + 12) & (b > 140)
    arm = figure & box & ~shirt
    arm = ndi.binary_opening(arm, disk(1))
    lab, n = ndi.label(arm)
    if n == 0:
        raise SystemExit("no arm found — check the box constants")
    sizes = ndi.sum(arm, lab, range(1, n + 1))
    arm = lab == (int(np.argmax(sizes)) + 1)
    arm = ndi.binary_fill_holes(ndi.binary_closing(arm, disk(3)))

    # The elbow is a hinge: only the *forearm and hand* swing, the upper arm (which
    # runs from the elbow up to the sleeve) stays with the body. Split the arm along
    # a line through the pivot that bisects the forearm's direction (up, leaning
    # left) and the upper arm's (up and to the right).
    px, py = PIVOT
    side = 0.97 * (xx - px) + 0.25 * (yy - py)   # < 0: forearm side, > 0: upper-arm side
    forearm = arm & (side < 0)
    upper = arm & (side >= 0)
    # The hand bends at the wrist, a near-horizontal line across the forearm.
    hand = forearm & (yy < WRIST[1] + 0.35 * (xx - WRIST[0]))
    forearm &= ~hand
    head = figure & (yy < NECK_Y) & (xx > 255) & (xx < 565)

    alpha, fg = matte(rgb, bg)

    # The still: the cut-out in the video's framing, for whoever does not get the
    # video (reduced motion, reading mode, no JavaScript).
    OUT.mkdir(exist_ok=True)
    still = np.dstack([fg * (alpha[..., None] > 0), alpha * 255]).round().astype(np.uint8)
    half = FRAME["side"] / 2
    box = (FRAME["cx"] - half, FRAME["cy"] - half, FRAME["cx"] + half, FRAME["cy"] + half)
    framed = Image.fromarray(still, "RGBA").transform((FRAME["side"], FRAME["side"]), Image.EXTENT, box, Image.BICUBIC)
    framed.resize((STILL_PX, STILL_PX), Image.LANCZOS).save(OUT / "parado.webp", format="WEBP", quality=86, alpha_quality=90, method=6)

    # For Blender: the figure, lossless, and one weight map per bone. Every pixel,
    # backdrop included, follows the nearest part (so the transparent margin around
    # the hand travels with it instead of stretching), and the one-hot labels are
    # blurred so each joint bends over a few pixels instead of folding.
    BUILD.mkdir(exist_ok=True)
    Image.fromarray(still, "RGBA").save(BUILD / "figura.png")
    (BUILD / "enquadramento.json").write_text(json.dumps(FRAME))
    # The body is the rest of the figure, but only its main piece: slivers left
    # over at the edge of the hand or the hair (the masks above are not pixel
    # perfect) would otherwise be pinned to the body and tear off when the hand
    # moves; dropped here, they follow their nearest part like the backdrop does.
    spine = figure & ~(upper | forearm | hand | head)
    lab, n = ndi.label(spine)
    spine = lab == (int(np.argmax(ndi.sum(spine, lab, range(1, n + 1)))) + 1)
    parts = {"spine": spine, "upperarm": upper, "forearm": forearm, "hand": hand, "head": head}
    dist = np.stack([ndi.distance_transform_edt(~m) for m in parts.values()])
    label = np.argmin(dist, axis=0)
    soft = np.stack([ndi.gaussian_filter((label == k).astype(np.float32), JOINT_SOFTNESS) for k in range(len(parts))])
    soft /= np.maximum(soft.sum(axis=0), 1e-6)
    for k, name in enumerate(parts):
        Image.fromarray((soft[k] * 255).round().astype(np.uint8), "L").save(BUILD / f"peso-{name}.png")
    print(f"cut-out and weights written ({w}x{h}); joints: elbow {PIVOT}, wrist {WRIST}, neck y {NECK_Y}")


if __name__ == "__main__":
    main()
