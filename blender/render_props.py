"""
Blender 5.3 Script: Sculpt & Cycles-Render 3D Holiday Booth Props:
  - Articulated 3D Gift Box (gift-base.png + gift-lid.png, pixel-registered!)
  - Hanging 3D Mistletoe / Holly Sprig (mistletoe.png)
  - 3D Glossy Countdown Christmas Baubles (bauble-3.png, bauble-2.png, bauble-1.png)
  - 3D Satin Ribbon Bow for printed strip (ribbon-bow.png)
  - 3D Puffy Stitched Paper Heart halves & sticker (heart-left.png, heart-right.png, heart-full.png)
"""

import math
import os
import sys
import bpy
from mathutils import Euler, Vector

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


def _add_puffy_bow(cx, cy, cz, scale, M, ribbon_mat="candy_red", knot_mat="gold", prefix="Bow"):
    """Sculpts a lush 3D satin ribbon bow with puffy loops, notched tails & gold knot."""
    objs = []
    # Left & right loops (squashed & angled tori give plump hollow satin folds!)
    for sign, tag in ((-1, "L"), (1, "R")):
        objs.append(
            make_torus(
                f"{prefix}_Loop_{tag}",
                (cx + sign * 0.44 * scale, cy, cz + 0.1 * scale),
                major_r=0.38 * scale,
                minor_r=0.16 * scale,
                scale=(1.22, 0.55, 0.85),
                rotation=(math.pi / 2 + 0.14, sign * 0.34, sign * -0.18),
                mat=M[ribbon_mat],
            )
        )
        # Flowing curved tail
        tail_pts = [
            (cx + sign * 0.08 * scale, cy + 0.04 * scale, cz - 0.05 * scale),
            (cx + sign * 0.32 * scale, cy - 0.04 * scale, cz - 0.42 * scale),
            (cx + sign * 0.48 * scale, cy + 0.02 * scale, cz - 0.78 * scale),
        ]
        objs.append(
            make_bezier_tube(
                f"{prefix}_Tail_{tag}",
                tail_pts,
                bevel_depth=0.11 * scale,
                mat=M["cranberry"] if ribbon_mat == "candy_red" else M[ribbon_mat],
            )
        )
    # Glossy center knot
    objs.append(
        make_sphere(
            f"{prefix}_Knot",
            (cx, cy - 0.14 * scale, cz + 0.02 * scale),
            radius=0.22 * scale,
            scale=(1.1, 0.85, 1.0),
            mat=M[knot_mat],
        )
    )
    return objs


def render_articulated_gift_box():
    """
    Renders gift-base.png and gift-lid.png from the EXACT same camera & lighting
    so the browser can animate the real 3D lid flying open!
    """
    scene = reset_scene()
    configure_render(scene, width=420, height=420, samples=40, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.1), scale=1.05)
    setup_camera(scene, location=(0.0, -5.6, 0.85), target=(0.0, 0.0, 0.18), lens=52)
    M = get_palette_materials()

    # --- BASE PARTS ---
    base_objs = [
        make_rounded_box("Gift_Body", (0, 0, -0.35), size=(1.68, 1.56, 1.24), bevel=0.18, mat=M["cream"]),
        # Blush subtle panel band
        make_rounded_box("Gift_RibV", (0, 0, -0.35), size=(0.34, 1.62, 1.26), bevel=0.05, mat=M["candy_red"]),
        make_rounded_box("Gift_RibH", (0, 0, -0.35), size=(1.74, 1.62, 0.28), bevel=0.05, mat=M["gold_matte"]),
        # Cute kawaii eyes & blush on the gift box!
        make_sphere("Gift_EyeL", (-0.42, -0.78, -0.1), radius=0.085, scale=(0.95, 0.65, 1.05), mat=M["eye"]),
        make_sphere("Gift_ShineL", (-0.445, -0.835, -0.07), radius=0.024, mat=M["icing"]),
        make_sphere("Gift_EyeR", (0.42, -0.78, -0.1), radius=0.085, scale=(0.95, 0.65, 1.05), mat=M["eye"]),
        make_sphere("Gift_ShineR", (0.395, -0.835, -0.07), radius=0.024, mat=M["icing"]),
        make_sphere("Gift_CheekL", (-0.56, -0.76, -0.22), radius=0.095, scale=(1.2, 0.4, 0.72), mat=M["blush"]),
        make_sphere("Gift_CheekR", (0.56, -0.76, -0.22), radius=0.095, scale=(1.2, 0.4, 0.72), mat=M["blush"]),
    ]

    # --- LID PARTS ---
    lid_objs = [
        make_rounded_box("Gift_Lid", (0, 0, 0.44), size=(1.88, 1.76, 0.42), bevel=0.14, mat=M["candy_red"]),
        make_rounded_box("Gift_LidRibX", (0, 0, 0.44), size=(0.36, 1.82, 0.46), bevel=0.04, mat=M["gold"]),
        make_rounded_box("Gift_LidRibY", (0, 0, 0.44), size=(1.92, 0.34, 0.46), bevel=0.04, mat=M["gold"]),
    ]
    lid_objs.extend(_add_puffy_bow(0.0, -0.04, 0.86, 0.92, M, ribbon_mat="gold_matte", knot_mat="candy_red", prefix="GiftBow"))

    # Render Base only (hide lid from camera rays while keeping subtle shadow occlusion optional — clean hide works best for lift-off!)
    for o in lid_objs:
        o.hide_render = True
    render_to(scene, "gift-base.png")

    # Render Lid only
    for o in lid_objs:
        o.hide_render = False
    for o in base_objs:
        o.hide_render = True
    render_to(scene, "gift-lid.png")


def render_mistletoe():
    """Renders the 3D sculpted holly/mistletoe sprig that sways above the booth."""
    scene = reset_scene()
    configure_render(scene, width=420, height=280, samples=38, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.0), scale=1.0)
    setup_camera(scene, location=(0.0, -4.8, 0.2), target=(0.0, 0.0, -0.05), lens=54)
    M = get_palette_materials()

    # Sculpted curved holly leaves (clustered overlapping plump organic forms)
    make_sphere("Leaf_L", (-0.82, 0.08, -0.22), radius=0.46, scale=(1.55, 0.34, 0.68), rotation=(0.15, 0.42, 0.08), mat=M["pine"])
    make_sphere("Leaf_R", (0.82, 0.08, -0.22), radius=0.46, scale=(1.55, 0.34, 0.68), rotation=(0.15, -0.42, -0.08), mat=M["pine_bright"])
    make_sphere("Leaf_C", (0.0, 0.14, -0.58), radius=0.42, scale=(0.68, 0.34, 1.48), rotation=(0.18, 0.0, 0.0), mat=M["pine"])

    # Delicate pale-mint center leaf veins tucked cleanly inside the leaves
    make_bezier_tube("Vein_L", [(-0.26, -0.09, -0.09), (-0.72, -0.1, -0.22), (-1.12, -0.03, -0.34)], bevel_depth=0.022, mat=M["mint"])
    make_bezier_tube("Vein_R", [(0.26, -0.09, -0.09), (0.72, -0.1, -0.22), (1.12, -0.03, -0.34)], bevel_depth=0.022, mat=M["mint"])

    # Glossy ruby holiday berries in front
    make_sphere("Berry_L", (-0.25, -0.28, -0.18), radius=0.22, mat=M["candy_red"])
    make_sphere("Berry_R", (0.25, -0.28, -0.18), radius=0.22, mat=M["candy_red"])
    make_sphere("Berry_C", (0.0, -0.34, -0.44), radius=0.24, mat=M["coral_heart"])

    # Fluffy red satin bow on top
    _add_puffy_bow(0.0, -0.16, 0.42, 0.72, M, ribbon_mat="candy_red", knot_mat="gold", prefix="MistBow")

    render_to(scene, "mistletoe.png")


def render_countdown_baubles():
    """Renders 3D glossy Christmas ornaments for countdown 3, 2, 1."""
    specs = [
        ("3", "candy_red", "cream", "gold"),
        ("2", "pine_bright", "cream", "gold"),
        ("1", "gold_matte", "ink", "candy_red"),
    ]
    for num, body_mat, num_mat, band_mat in specs:
        scene = reset_scene()
        configure_render(scene, width=360, height=360, samples=38, transparent=True)
        setup_studio_lights(scene, target=(0, 0, 0.1), scale=1.0)
        setup_camera(scene, location=(0.0, -4.6, 0.2), target=(0.0, 0.0, 0.12), lens=54)
        M = get_palette_materials()

        # Glossy bauble sphere
        make_sphere("BaubleBody", (0, 0, -0.08), radius=1.02, mat=M[body_mat], segs=48, rings=32)

        # Decorative scalloped/raised metallic bands around upper & lower curve
        make_torus("BandTop", (0, 0, 0.56), major_r=0.78, minor_r=0.055, mat=M[band_mat])
        make_torus("BandBot", (0, 0, -0.72), major_r=0.78, minor_r=0.055, mat=M[band_mat])

        # Fluted metallic gold crown cap + wire hanging ring
        make_cylinder("Cap", (0, 0, 0.98), radius=0.27, depth=0.24, mat=M["gold"], bevel=0.05)
        make_torus("Ring", (0, 0, 1.24), major_r=0.17, minor_r=0.042, rotation=(math.pi / 2, 0, 0), mat=M["gold"])

        # Bold 3D sculpted numeral protruding crisply on the front face
        make_3d_text(f"Num_{num}", num, location=(0.0, -1.03, -0.1), size=1.18, extrude=0.11, bevel=0.032, mat=M[num_mat])

        # Tiny sparkle stars flanking ornament
        make_star_mesh("SparkA", location=(0.94, -0.35, 0.72), outer_r=0.17, inner_r=0.07, points_n=4, thickness=0.04, mat=M["gold"])

        render_to(scene, f"bauble-{num}.png")


def render_ribbon_bow():
    """Renders the festive 3D satin bow that ties onto the printed photo strip."""
    scene = reset_scene()
    configure_render(scene, width=420, height=280, samples=38, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.0), scale=1.0)
    setup_camera(scene, location=(0.0, -4.4, 0.15), target=(0.0, 0.0, -0.05), lens=54)
    M = get_palette_materials()

    _add_puffy_bow(0.0, 0.0, 0.18, 1.25, M, ribbon_mat="candy_red", knot_mat="gold", prefix="StripBow")
    # Cute sparkle stars near the loops
    make_star_mesh("BowStarL", location=(-1.12, -0.1, 0.56), outer_r=0.16, inner_r=0.07, points_n=4, thickness=0.04, mat=M["gold"])
    make_star_mesh("BowStarR", location=(1.12, -0.1, 0.48), outer_r=0.14, inner_r=0.06, points_n=4, thickness=0.04, mat=M["mint"])

    render_to(scene, "ribbon-bow.png")


def render_3d_paper_hearts():
    """
    Renders exact-registered heart-left.png, heart-right.png, and heart-full.png
    using an orthographic camera so the two halves join seamlessly down the center crease!
    """
    scene = reset_scene()
    configure_render(scene, width=420, height=420, samples=40, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.0), scale=0.95)
    setup_camera(scene, location=(0.0, -5.0, 0.0), target=(0.0, 0.0, 0.0), ortho_scale=2.85)
    M = get_palette_materials()

    left_obj = make_heart_mesh("HeartL", location=(-0.004, 0.0, 0.02), scale=1.08, thickness=0.34, side="left", mat=M["cranberry"])
    right_obj = make_heart_mesh("HeartR", location=(0.004, 0.0, 0.02), scale=1.08, thickness=0.34, side="right", mat=M["candy_red"])

    # Cute raised cream pearl stitch dots resting cleanly on the inflated front curve
    left_dots = []
    right_dots = []
    for k in range(1, 13):
        t_r = (math.pi * k) / 13.0
        xr = 16.0 * (math.sin(t_r) ** 3) / 16.0 * 0.86
        zr = (13.0 * math.cos(t_r) - 5.0 * math.cos(2 * t_r) - 2.0 * math.cos(3 * t_r) - math.cos(4 * t_r)) / 16.0 * 0.86 + 0.02
        if xr > 0.09:
            right_dots.append(make_sphere(f"DotR_{k}", (xr, -0.24, zr), radius=0.042, scale=(1, 0.65, 1), mat=M["cream"]))
            left_dots.append(make_sphere(f"DotL_{k}", (-xr, -0.24, zr), radius=0.042, scale=(1, 0.65, 1), mat=M["cream"]))

    spark = make_star_mesh("HeartSpark", location=(0.54, -0.34, 0.38), outer_r=0.2, inner_r=0.08, points_n=4, thickness=0.045, mat=M["gold"])

    # 1. Full heart sticker
    render_to(scene, "heart-full.png")

    # 2. Left half only
    right_obj.hide_render = True
    spark.hide_render = True
    for d in right_dots:
        d.hide_render = True
    render_to(scene, "heart-left.png")

    # 3. Right half only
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
