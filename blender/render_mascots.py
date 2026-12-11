"""
Blender 5.3 Script: Sculpt & Cycles-Render "Nori & Kip" — Brand-New Original
Scandinavian Heirloom Studio Mascots (5 moods) + Architectural Split-Heart Brand Mark!

- Nori (left): Matte-bisque ceramic Arctic Winter Fox with tall charcoal-tipped ears,
  felted crimson wool scarf & tiny antique brass clasp.
- Kip (right): Lathe-turned oiled-beechwood Nordic Winter Bear in a felted spruce wool
  cap, wearing a miniature black-and-brass rangefinder film camera across its chest.
- Together on a walnut studio plinth holding the two halves of a lacquer-red & brass heart!
"""

import math
import os
import sys
import bpy

sys.path.insert(0, os.path.dirname(__file__))
from studio import (
    OUT_DIR,
    configure_render,
    get_palette_materials,
    make_3d_text,
    make_bezier_tube,
    make_cone,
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


def build_nori_fox(cx, cz, mood, M):
    """Nori — Sculptural matte-bisque ceramic Arctic Winter Fox figurine."""
    lift = 0.1 if mood == "cheer" else 0.0
    head_pitch = 0.14 if mood == "sleepy" else (0.18 if mood == "sad" else (-0.06 if mood == "cheer" else 0.0))
    head_roll = 0.08 if mood == "peek" else (-0.06 if mood == "sleepy" else 0.0)

    # Turned walnut heirloom plinth disc under figurine
    make_cylinder("Nori_Plinth", (cx, 0.0, cz - 0.88), radius=0.62, depth=0.14, mat=M["walnut"], bevel=0.04)

    # Tapered sculptural ceramic torso (Kokeshi / Scandinavian ceramic silhouette)
    make_cone("Nori_Torso", (cx, 0.0, cz + lift - 0.34), r1=0.52, r2=0.31, depth=0.96, mat=M["bisque"], bevel=0.06)
    make_sphere("Nori_Shoulders", (cx, 0.0, cz + lift + 0.06), radius=0.33, scale=(1.05, 0.92, 0.72), mat=M["bisque"])

    # Sculptural fox tail curving neatly around left side in bisque + charcoal tip
    make_bezier_tube(
        "Nori_Tail",
        [
            (cx - 0.2, 0.25, cz + lift - 0.68),
            (cx - 0.72, 0.18, cz + lift - 0.56),
            (cx - 0.82, -0.05, cz + lift - 0.22),
        ],
        bevel_depth=0.15,
        mat=M["bisque"],
    )
    make_sphere("Nori_TailTip", (cx - 0.84, -0.08, cz + lift - 0.12), radius=0.155, scale=(0.95, 0.95, 1.25), mat=M["charcoal"])

    # Felted crimson wool scarf wrapped crisply around collar + draped end + brass pin
    make_torus("Nori_Scarf", (cx, -0.02, cz + lift + 0.15), major_r=0.34, minor_r=0.12, scale=(1.08, 0.98, 0.9), mat=M["wool_red"])
    make_rounded_box("Nori_ScarfEnd", (cx - 0.26, -0.34, cz + lift - 0.12), size=(0.22, 0.09, 0.44), bevel=0.035, rotation=(0.14, 0.12, 0.05), mat=M["wool_red"])
    make_cylinder("Nori_BrassPin", (cx - 0.24, -0.40, cz + lift + 0.04), radius=0.055, depth=0.04, rotation=(math.pi / 2, 0, 0), mat=M["brass"], bevel=0.01)

    # Sculpted angular Nordic fox head (wide cheek wedge + refined tapering snout)
    hz = cz + lift + 0.62
    make_sphere("Nori_Head", (cx, 0.0, hz), radius=0.56, scale=(1.12, 0.92, 0.84), rotation=(head_pitch, head_roll, 0), mat=M["bisque"])
    # Tapered fox muzzle
    make_cone("Nori_Snout", (cx, -0.52, hz - 0.09), r1=0.26, r2=0.09, depth=0.34, scale=(1.08, 0.84, 1.0), rotation=(math.pi / 2 + 0.12 + head_pitch, 0, 0), mat=M["ivory_gloss"])
    # Onyx nose button at snout tip
    make_sphere("Nori_Nose", (cx, -0.69, hz - 0.11), radius=0.072, scale=(1.15, 0.85, 0.88), mat=M["onyx"])

    # Tall sculptural pointed fox ears (flush charcoal tips + walnut inner ear recesses)
    for sign, tag in ((-1, "L"), (1, "R")):
        ex = cx + sign * 0.32
        tilt = sign * 0.24
        erot = (0.06 + head_pitch * 0.4, tilt + head_roll, 0.0)
        make_cone(f"Nori_Ear_{tag}", (ex, 0.04, hz + 0.56), r1=0.22, r2=0.012, depth=0.60, scale=(1.0, 0.60, 1.0), rotation=erot, mat=M["bisque"])
        # Flush charcoal ear tip seated directly along the cone axis
        dx_tip = math.sin(tilt) * 0.21
        dz_tip = math.cos(tilt) * 0.21
        make_cone(f"Nori_EarTip_{tag}", (ex + dx_tip, 0.04, hz + 0.56 + dz_tip), r1=0.088, r2=0.012, depth=0.21, scale=(1.02, 0.62, 1.0), rotation=erot, mat=M["charcoal"])
        make_cone(f"Nori_EarIn_{tag}", (ex - sign * 0.01, -0.045, hz + 0.50), r1=0.105, r2=0.015, depth=0.34, scale=(1.0, 0.42, 1.0), rotation=erot, mat=M["walnut"])

    # Minimalist studio eyes (genuine onyx beads or sculpted arcs — zero plastic blush dots!)
    ey = -0.48
    ez = hz + 0.04
    for sign, tag in ((-1, "L"), (1, "R")):
        ex = cx + sign * 0.22
        if mood == "sleepy":
            make_bezier_tube(f"Nori_Eye_{tag}", [(ex - 0.08, ey, ez), (ex, ey - 0.03, ez - 0.04), (ex + 0.08, ey, ez)], bevel_depth=0.022, mat=M["onyx"])
        elif mood == "cheer":
            make_bezier_tube(f"Nori_Eye_{tag}", [(ex - 0.08, ey, ez - 0.02), (ex, ey - 0.03, ez + 0.05), (ex + 0.08, ey, ez - 0.02)], bevel_depth=0.024, mat=M["onyx"])
        else:
            make_sphere(f"Nori_Eye_{tag}", (ex, ey - 0.01, ez), radius=0.068, scale=(1.0, 0.72, 1.08), mat=M["onyx"])
            if mood == "sad":
                make_bezier_tube(f"Nori_Brow_{tag}", [(ex - sign * 0.07, ey - 0.02, ez + 0.13), (ex + sign * 0.06, ey - 0.02, ez + 0.09)], bevel_depth=0.018, mat=M["charcoal"])

    # Ceramic sculpted arms — left arm waves/cheers/rests, right arm holds left half of heart
    arm_z = cz + lift + (0.28 if mood == "cheer" else (0.12 if mood == "wave" else -0.22))
    arm_rot_y = -0.55 if mood in ("cheer", "wave") else 0.35
    make_cylinder("Nori_ArmL", (cx - 0.56, -0.06, arm_z), radius=0.11, depth=0.46, rotation=(0.1, arm_rot_y, 0.1), mat=M["bisque"], bevel=0.05)
    make_sphere("Nori_PawL", (cx - 0.72 if mood in ("cheer", "wave") else cx - 0.62, -0.1, arm_z + (0.14 if mood in ("cheer", "wave") else -0.18)), radius=0.115, mat=M["charcoal"])

    make_cylinder("Nori_ArmR", (cx + 0.50, -0.22, cz + lift - 0.06), radius=0.105, depth=0.44, rotation=(0.35, 1.05, 0.25), mat=M["bisque"], bevel=0.05)
    make_sphere("Nori_PawR", (cx + 0.74, -0.34, cz + lift - 0.08), radius=0.105, mat=M["charcoal"])


def build_kip_bear(cx, cz, mood, M):
    """Kip — Turned oiled-beechwood Nordic Bear figurine with spruce wool cap & miniature rangefinder camera."""
    lift = 0.1 if mood == "cheer" else 0.0
    head_pitch = 0.14 if mood == "sleepy" else (0.16 if mood == "sad" else (-0.05 if mood == "cheer" else 0.0))

    # Matching turned walnut studio plinth
    make_cylinder("Kip_Plinth", (cx, 0.0, cz - 0.88), radius=0.62, depth=0.14, mat=M["walnut"], bevel=0.04)

    # Lathe-turned oiled beechwood body (Kay Bojesen architectural silhouette)
    make_cylinder("Kip_Torso", (cx, 0.0, cz + lift - 0.34), radius=0.48, depth=0.92, scale=(1.04, 0.92, 1.0), mat=M["beech"], bevel=0.22)
    # Subtle brass collar ring
    make_torus("Kip_NeckRing", (cx, 0.0, cz + lift + 0.12), major_r=0.34, minor_r=0.045, mat=M["brass"])

    # Miniature black-and-brass analog rangefinder camera slung cleanly across Kip's chest!
    make_bezier_tube(
        "Kip_CamStrap",
        [(cx - 0.32, -0.1, cz + lift + 0.14), (cx + 0.1, -0.48, cz + lift - 0.18), (cx + 0.36, -0.08, cz + lift + 0.12)],
        bevel_depth=0.022,
        mat=M["charcoal"],
    )
    make_rounded_box("Kip_CamBody", (cx + 0.14, -0.50, cz + lift - 0.28), size=(0.38, 0.16, 0.24), bevel=0.03, rotation=(0.08, -0.12, -0.12), mat=M["charcoal"])
    make_rounded_box("Kip_CamTop", (cx + 0.14, -0.50, cz + lift - 0.17), size=(0.38, 0.16, 0.07), bevel=0.02, rotation=(0.08, -0.12, -0.12), mat=M["brass"])
    make_cylinder("Kip_CamLens", (cx + 0.14, -0.60, cz + lift - 0.29), radius=0.095, depth=0.1, rotation=(math.pi / 2 + 0.08, 0, -0.12), mat=M["brass"], bevel=0.015)
    make_cylinder("Kip_CamGlass", (cx + 0.14, -0.64, cz + lift - 0.29), radius=0.068, depth=0.04, rotation=(math.pi / 2 + 0.08, 0, -0.12), mat=M["glass_lens"])

    # Turned beechwood bear head
    hz = cz + lift + 0.62
    make_sphere("Kip_Head", (cx, 0.0, hz), radius=0.54, scale=(1.06, 0.94, 0.92), rotation=(head_pitch, 0, 0), mat=M["beech"])
    # Round wooden bear ears with walnut inner inlay
    for sign, tag in ((-1, "L"), (1, "R")):
        ex = cx + sign * 0.42
        make_sphere(f"Kip_Ear_{tag}", (ex, 0.02, hz + 0.42), radius=0.17, scale=(1.0, 0.58, 1.0), mat=M["beech"])
        make_sphere(f"Kip_EarIn_{tag}", (ex, -0.06, hz + 0.41), radius=0.095, scale=(1.0, 0.45, 1.0), mat=M["walnut"])

    # Felted deep-spruce knit beanie seated cleanly over crown (zero wood clipping)
    make_sphere("Kip_Cap", (cx + 0.02, 0.05, hz + 0.36), radius=0.53, scale=(1.04, 0.98, 0.72), rotation=(0.18, 0.08, 0), mat=M["wool_spruce"])
    make_torus("Kip_CapBrim", (cx + 0.02, 0.01, hz + 0.28), major_r=0.51, minor_r=0.115, scale=(1.04, 0.96, 0.88), rotation=(0.18, 0.08, 0), mat=M["spruce_mid"])
    make_sphere("Kip_CapButton", (cx + 0.08, 0.14, hz + 0.76), radius=0.105, mat=M["brass"])

    # Warm bisque ceramic bear muzzle + onyx button nose
    make_sphere("Kip_Muzzle", (cx, -0.47, hz - 0.10), radius=0.22, scale=(1.12, 0.72, 0.85), mat=M["bisque"])
    make_sphere("Kip_Nose", (cx, -0.63, hz - 0.05), radius=0.075, scale=(1.22, 0.75, 0.82), mat=M["onyx"])

    # Minimalist onyx bead eyes / expressions
    ey = -0.49
    ez = hz + 0.07
    for sign, tag in ((-1, "L"), (1, "R")):
        ex = cx + sign * 0.21
        if mood == "sleepy":
            make_bezier_tube(f"Kip_Eye_{tag}", [(ex - 0.08, ey, ez), (ex, ey - 0.03, ez - 0.04), (ex + 0.08, ey, ez)], bevel_depth=0.022, mat=M["onyx"])
        elif mood == "cheer":
            make_bezier_tube(f"Kip_Eye_{tag}", [(ex - 0.08, ey, ez - 0.02), (ex, ey - 0.03, ez + 0.05), (ex + 0.08, ey, ez - 0.02)], bevel_depth=0.024, mat=M["onyx"])
        else:
            make_sphere(f"Kip_Eye_{tag}", (ex, ey - 0.01, ez), radius=0.068, scale=(1.0, 0.72, 1.08), mat=M["onyx"])
            if mood == "sad":
                make_bezier_tube(f"Kip_Brow_{tag}", [(ex - sign * 0.07, ey - 0.02, ez + 0.13), (ex + sign * 0.06, ey - 0.02, ez + 0.09)], bevel_depth=0.018, mat=M["walnut"])

    # Turned beechwood arms
    arm_z = cz + lift + (0.28 if mood == "cheer" else (0.12 if mood == "wave" else -0.22))
    arm_rot_y = 0.55 if mood in ("cheer", "wave") else -0.35
    make_cylinder("Kip_ArmR", (cx + 0.56, -0.06, arm_z), radius=0.11, depth=0.46, rotation=(0.1, arm_rot_y, -0.1), mat=M["beech"], bevel=0.05)
    make_sphere("Kip_PawR", (cx + 0.72 if mood in ("cheer", "wave") else cx + 0.62, -0.1, arm_z + (0.14 if mood in ("cheer", "wave") else -0.18)), radius=0.115, mat=M["walnut"])

    make_cylinder("Kip_ArmL", (cx - 0.50, -0.22, cz + lift - 0.06), radius=0.105, depth=0.44, rotation=(0.35, -1.05, -0.25), mat=M["beech"], bevel=0.05)
    make_sphere("Kip_PawL", (cx - 0.74, -0.34, cz + lift - 0.08), radius=0.105, mat=M["walnut"])


def build_center_split_heart(M, mood):
    """Architectural lacquer-red & brushed-brass split heart held between Nori & Kip."""
    lift = 0.08 if mood == "cheer" else 0.0
    gap = 0.042
    make_heart_mesh("HeartL", location=(-gap, -0.36, -0.02 + lift), scale=0.56, thickness=0.22, side="left", mat=M["lacquer_red"])
    make_heart_mesh("HeartR", location=(gap, -0.36, -0.02 + lift), scale=0.56, thickness=0.22, side="right", mat=M["brass"])

    if mood == "cheer":
        make_star_mesh("StarL", location=(-2.18, -0.15, 0.96), outer_r=0.2, inner_r=0.075, points_n=4, thickness=0.05, mat=M["brass"])
        make_star_mesh("StarR", location=(2.18, -0.15, 0.98), outer_r=0.22, inner_r=0.08, points_n=4, thickness=0.05, mat=M["brass"])
    elif mood == "peek":
        make_star_mesh("StarTop", location=(0.0, -0.2, 0.92), outer_r=0.18, inner_r=0.065, points_n=4, thickness=0.045, mat=M["brass"])
    elif mood == "sleepy":
        make_3d_text("Z1", "z", location=(2.02, -0.15, 0.84), size=0.38, extrude=0.04, bevel=0.012, mat=M["brass_warm"])
        make_3d_text("Z2", "z", location=(2.28, -0.15, 1.15), size=0.28, extrude=0.035, bevel=0.01, mat=M["spruce_mid"])
    elif mood == "sad":
        make_sphere("Drop", (-1.78, -0.58, 0.36), radius=0.07, scale=(0.75, 0.75, 1.35), mat=M["frost"])


def render_mascot_moods():
    for mood in ("wave", "peek", "cheer", "sleepy", "sad"):
        scene = reset_scene()
        configure_render(scene, width=720, height=440, samples=38, transparent=True)
        setup_studio_lights(scene, target=(0, 0, 0.16), scale=1.25)
        setup_camera(scene, location=(0.0, -8.8, 0.72), target=(0.0, 0.0, 0.16), lens=58)
        M = get_palette_materials()

        build_nori_fox(-1.26, 0.0, mood, M)
        build_kip_bear(1.26, 0.0, mood, M)
        build_center_split_heart(M, mood)
        render_to(scene, f"mascot-{mood}.png")


def render_brand_logo_and_app_icons():
    """Architectural Split-Heart Aperture Emblem — zero cartoon eyes, timeless studio mark."""
    scene = reset_scene()
    configure_render(scene, width=256, height=256, samples=42, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.0), scale=0.95)
    setup_camera(scene, location=(0.0, -5.5, 0.18), target=(0.0, 0.0, 0.0), lens=56)
    M = get_palette_materials()

    # Thin brushed-brass aperture ring framing the split heart
    make_torus("LogoRing", (0.0, 0.18, 0.0), major_r=1.18, minor_r=0.075, rotation=(math.pi / 2, 0, 0), mat=M["brass"])
    # Sculptural split lacquer-red & turned-beech/brass heart
    make_heart_mesh("LogoL", location=(-0.04, -0.05, -0.06), scale=0.86, thickness=0.32, side="left", mat=M["lacquer_red"])
    make_heart_mesh("LogoR", location=(0.04, -0.05, -0.06), scale=0.86, thickness=0.32, side="right", mat=M["brass"])
    # Crisp tiny Nordic spruce leaf crown at top of aperture ring
    make_sphere("LogoSpruceL", (-0.28, -0.06, 1.12), radius=0.18, scale=(1.6, 0.3, 0.48), rotation=(0.1, 0.35, 0), mat=M["spruce"])
    make_sphere("LogoSpruceR", (0.28, -0.06, 1.12), radius=0.18, scale=(1.6, 0.3, 0.48), rotation=(0.1, -0.35, 0), mat=M["spruce_mid"])
    make_sphere("LogoBerry", (0.0, -0.18, 1.12), radius=0.11, mat=M["lacquer_red"])
    render_to(scene, "brand-logo.png")

    # 3D PWA App Icon (512 & 192) on warm archival linen-ivory plaque with walnut inset edge
    make_rounded_box("IconTile", (0.0, 0.56, 0.0), size=(3.18, 0.42, 3.18), bevel=0.32, mat=M["linen"])
    make_rounded_box("IconRim", (0.0, 0.62, 0.0), size=(3.32, 0.34, 3.32), bevel=0.34, mat=M["walnut"])

    configure_render(scene, width=512, height=512, samples=44, transparent=True)
    setup_camera(scene, location=(0.0, -6.2, 0.12), target=(0.0, 0.0, 0.0), lens=54)
    img_dir = os.path.abspath(os.path.join(OUT_DIR, ".."))
    render_to(scene, os.path.join(img_dir, "icon-512.png"))

    configure_render(scene, width=192, height=192, samples=34, transparent=True)
    render_to(scene, os.path.join(img_dir, "icon-192.png"))


if __name__ == "__main__":
    render_mascot_moods()
    render_brand_logo_and_app_icons()
