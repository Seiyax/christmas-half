"""
Blender 5.3 Script: Sculpt & Cycles-Render Editorial Atelier Holiday Props:
  - Archival Linen Keepsake Parcel Box (gift-base.png + gift-lid.png, zero cartoon eyes!)
  - Sculpted Nordic Spruce Bough & Porcelain Berries Topper (mistletoe.png)
  - Heirloom Serif Countdown Ornaments (bauble-3.png, bauble-2.png, bauble-1.png)
  - Tailored Grosgrain Crimson Ribbon Bow with Brass Stud (ribbon-bow.png)
  - Sculptural Lacquer-Red Folded Origami/Pillow Heart Halves (heart-left, heart-right, heart-full)
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from studio import (
    configure_render,
    get_palette_materials,
    make_3d_text,
    make_bezier_tube,
    make_cylinder,
    make_heart_mesh,
    make_rounded_box,
    make_sphere,
    make_star_mesh,
    make_torus,
    render_to,
    reset_scene,
    setup_camera,
    setup_studio_lights,
)


def _add_tailored_bow(cx, cy, cz, scale, M, ribbon_mat="lacquer_red", knot_mat="brass", prefix="Bow"):
    """Crisp tailored grosgrain ribbon bow with brass center clasp."""
    objs = []
    for sign, tag in ((-1, "L"), (1, "R")):
        objs.append(
            make_torus(
                f"{prefix}_Loop_{tag}",
                (cx + sign * 0.44 * scale, cy, cz + 0.08 * scale),
                major_r=0.38 * scale,
                minor_r=0.13 * scale,
                scale=(1.28, 0.46, 0.78),
                rotation=(math.pi / 2 + 0.12, sign * 0.28, sign * -0.14),
                mat=M[ribbon_mat],
            )
        )
        tail_pts = [
            (cx + sign * 0.06 * scale, cy + 0.04 * scale, cz - 0.04 * scale),
            (cx + sign * 0.28 * scale, cy - 0.03 * scale, cz - 0.42 * scale),
            (cx + sign * 0.42 * scale, cy + 0.02 * scale, cz - 0.78 * scale),
        ]
        objs.append(
            make_bezier_tube(
                f"{prefix}_Tail_{tag}",
                tail_pts,
                bevel_depth=0.095 * scale,
                mat=M["deep_crimson"] if ribbon_mat == "lacquer_red" else M[ribbon_mat],
            )
        )
    objs.append(
        make_cylinder(
            f"{prefix}_Clasp",
            (cx, cy - 0.14 * scale, cz + 0.02 * scale),
            radius=0.18 * scale,
            depth=0.14 * scale,
            rotation=(math.pi / 2, 0, 0),
            mat=M[knot_mat],
            bevel=0.035 * scale,
        )
    )
    return objs


def render_articulated_gift_box():
    """Archival linen keepsake parcel with crimson ribbon & brass wax-seal clasp (pixel-registered base + lid)."""
    scene = reset_scene()
    configure_render(scene, width=420, height=420, samples=42, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.1), scale=1.05)
    setup_camera(scene, location=(0.0, -5.7, 0.92), target=(0.0, 0.0, 0.16), lens=56)
    M = get_palette_materials()

    # Crisp architectural linen keepsake box — zero cartoon eyes!
    base_objs = [
        make_rounded_box("Gift_Body", (0, 0, -0.36), size=(1.68, 1.54, 1.22), bevel=0.07, mat=M["linen"]),
        make_rounded_box("Gift_BaseTrim", (0, 0, -0.94), size=(1.74, 1.60, 0.08), bevel=0.02, mat=M["walnut"]),
        make_rounded_box("Gift_RibV", (0, 0, -0.36), size=(0.28, 1.58, 1.24), bevel=0.025, mat=M["lacquer_red"]),
        make_rounded_box("Gift_RibH", (0, 0, -0.36), size=(1.72, 1.58, 0.22), bevel=0.025, mat=M["lacquer_red"]),
        # Antique brass wax-seal medallion centered at ribbon intersection
        make_cylinder("Gift_WaxSeal", (0, -0.81, -0.36), radius=0.22, depth=0.06, rotation=(math.pi / 2, 0, 0), mat=M["brass"], bevel=0.02),
        make_heart_mesh("Gift_SealHeart", location=(0, -0.85, -0.37), scale=0.14, thickness=0.18, side="both", mat=M["deep_crimson"]),
    ]

    lid_objs = [
        make_rounded_box("Gift_Lid", (0, 0, 0.42), size=(1.82, 1.68, 0.36), bevel=0.06, mat=M["spruce"]),
        make_rounded_box("Gift_LidBrass", (0, 0, 0.25), size=(1.84, 1.70, 0.045), bevel=0.01, mat=M["brass"]),
        make_rounded_box("Gift_LidRibX", (0, 0, 0.43), size=(0.30, 1.72, 0.39), bevel=0.02, mat=M["lacquer_red"]),
        make_rounded_box("Gift_LidRibY", (0, 0, 0.43), size=(1.86, 0.28, 0.39), bevel=0.02, mat=M["lacquer_red"]),
    ]
    lid_objs.extend(_add_tailored_bow(0.0, -0.02, 0.80, 0.88, M, ribbon_mat="lacquer_red", knot_mat="brass", prefix="GiftBow"))

    for o in lid_objs:
        o.hide_render = True
    render_to(scene, "gift-base.png")

    for o in lid_objs:
        o.hide_render = False
    for o in base_objs:
        o.hide_render = True
    render_to(scene, "gift-lid.png")


def render_mistletoe():
    """Sculpted Nordic spruce botanical sprig with lacquer-red berries & thin brass ribbon tie."""
    scene = reset_scene()
    configure_render(scene, width=440, height=260, samples=40, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.0), scale=1.0)
    setup_camera(scene, location=(0.0, -4.9, 0.16), target=(0.0, 0.0, -0.04), lens=58)
    M = get_palette_materials()

    # Botanical layered spruce boughs (slender sculpted needle clusters)
    leaves = [
        (-0.88, 0.08, -0.14, (1.65, 0.24, 0.42), (0.1, 0.26, 0.06), "spruce"),
        (-0.62, 0.04, -0.44, (1.35, 0.24, 0.38), (0.14, 0.62, 0.08), "spruce_mid"),
        (0.88, 0.08, -0.14, (1.65, 0.24, 0.42), (0.1, -0.26, -0.06), "spruce"),
        (0.62, 0.04, -0.44, (1.35, 0.24, 0.38), (0.14, -0.62, -0.08), "spruce_mid"),
        (-0.34, 0.12, 0.18, (1.15, 0.22, 0.36), (0.08, -0.25, 0.12), "spruce_mid"),
        (0.34, 0.12, 0.18, (1.15, 0.22, 0.36), (0.08, 0.25, -0.12), "spruce_mid"),
    ]
    for idx, (lx, ly, lz, sc, rot, mkey) in enumerate(leaves):
        make_sphere(f"Spruce_{idx}", (lx, ly, lz), radius=0.38, scale=sc, rotation=rot, mat=M[mkey])

    # Fine brushed-brass stem wire
    make_bezier_tube("StemL", [(-0.08, -0.04, -0.04), (-0.7, -0.06, -0.12), (-1.28, 0.02, -0.2)], bevel_depth=0.018, mat=M["brass"])
    make_bezier_tube("StemR", [(0.08, -0.04, -0.04), (0.7, -0.06, -0.12), (1.28, 0.02, -0.2)], bevel_depth=0.018, mat=M["brass"])

    # Matte-lacquer crimson berries + tiny brass berry bead
    make_sphere("Berry1", (-0.22, -0.24, -0.14), radius=0.19, mat=M["lacquer_red"])
    make_sphere("Berry2", (0.22, -0.24, -0.14), radius=0.19, mat=M["lacquer_red"])
    make_sphere("Berry3", (0.0, -0.30, -0.34), radius=0.20, mat=M["deep_crimson"])
    make_sphere("BerryBrass", (0.0, -0.28, 0.04), radius=0.10, mat=M["brass"])

    _add_tailored_bow(0.0, -0.14, 0.34, 0.62, M, ribbon_mat="lacquer_red", knot_mat="brass", prefix="SprigBow")
    render_to(scene, "mistletoe.png")


def render_countdown_baubles():
    """Heirloom editorial countdown ornaments (3, 2, 1) with serif brass/ivory numerals."""
    specs = [
        ("3", "lacquer_red", "ivory_gloss", "brass"),
        ("2", "spruce", "ivory_gloss", "brass"),
        ("1", "bisque", "charcoal", "lacquer_red"),
    ]
    for num, body_mat, num_mat, band_mat in specs:
        scene = reset_scene()
        configure_render(scene, width=360, height=360, samples=40, transparent=True)
        setup_studio_lights(scene, target=(0, 0, 0.1), scale=1.0)
        setup_camera(scene, location=(0.0, -4.7, 0.18), target=(0.0, 0.0, 0.10), lens=56)
        M = get_palette_materials()

        make_sphere("OrnBody", (0, 0, -0.08), radius=1.0, mat=M[body_mat], segs=48, rings=32)
        make_torus("OrnBandT", (0, 0, 0.56), major_r=0.77, minor_r=0.042, mat=M[band_mat])
        make_torus("OrnBandB", (0, 0, -0.72), major_r=0.77, minor_r=0.042, mat=M[band_mat])
        make_cylinder("OrnCap", (0, 0, 0.96), radius=0.24, depth=0.22, mat=M["brass"], bevel=0.04)
        make_torus("OrnRing", (0, 0, 1.21), major_r=0.16, minor_r=0.036, rotation=(math.pi / 2, 0, 0), mat=M["brass"])

        make_3d_text(f"SerifNum_{num}", num, location=(0.0, -1.01, -0.08), size=1.18, extrude=0.09, bevel=0.024, mat=M[num_mat])
        render_to(scene, f"bauble-{num}.png")


def render_ribbon_bow():
    """Tailored crimson-lacquer grosgrain bow with brushed brass clasp for printed strip."""
    scene = reset_scene()
    configure_render(scene, width=420, height=280, samples=40, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.0), scale=1.0)
    setup_camera(scene, location=(0.0, -4.5, 0.14), target=(0.0, 0.0, -0.06), lens=56)
    M = get_palette_materials()

    _add_tailored_bow(0.0, 0.0, 0.16, 1.24, M, ribbon_mat="lacquer_red", knot_mat="brass", prefix="StripBow")
    render_to(scene, "ribbon-bow.png")


def render_3d_paper_hearts():
    """Exact-registered sculptural lacquer-red & antique-brass folded heart halves."""
    scene = reset_scene()
    configure_render(scene, width=420, height=420, samples=42, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.0), scale=0.95)
    setup_camera(scene, location=(0.0, -5.0, 0.0), target=(0.0, 0.0, 0.0), ortho_scale=2.85)
    M = get_palette_materials()

    left_obj = make_heart_mesh("HeartL", location=(-0.004, 0.0, 0.02), scale=1.08, thickness=0.32, side="left", mat=M["deep_crimson"])
    right_obj = make_heart_mesh("HeartR", location=(0.004, 0.0, 0.02), scale=1.08, thickness=0.32, side="right", mat=M["lacquer_red"])

    # Fine antique-brass stitch rivets tracing the contour
    left_dots, right_dots = [], []
    for k in range(1, 13):
        t_r = (math.pi * k) / 13.0
        xr = 16.0 * (math.sin(t_r) ** 3) / 16.0 * 0.85
        zr = (13.0 * math.cos(t_r) - 5.0 * math.cos(2 * t_r) - 2.0 * math.cos(3 * t_r) - math.cos(4 * t_r)) / 16.0 * 0.85 + 0.02
        if xr > 0.09:
            right_dots.append(make_sphere(f"RivetR_{k}", (xr, -0.23, zr), radius=0.032, scale=(1, 0.65, 1), mat=M["brass"]))
            left_dots.append(make_sphere(f"RivetL_{k}", (-xr, -0.23, zr), radius=0.032, scale=(1, 0.65, 1), mat=M["brass"]))

    spark = make_star_mesh("BrassCrest", location=(0.52, -0.32, 0.36), outer_r=0.18, inner_r=0.065, points_n=4, thickness=0.04, mat=M["brass"])

    render_to(scene, "heart-full.png")

    right_obj.hide_render = True
    spark.hide_render = True
    for d in right_dots:
        d.hide_render = True
    render_to(scene, "heart-left.png")

    right_obj.hide_render = False
    spark.hide_render = False
    for d in right_dots:
        d.hide_render = False
    left_obj.hide_render = True
    for d in left_dots:
        d.hide_render = True
    render_to(scene, "heart-right.png")


if __name__ == "__main__":
    render_articulated_gift_box()
    render_mistletoe()
    render_countdown_baubles()
    render_ribbon_bow()
    render_3d_paper_hearts()
