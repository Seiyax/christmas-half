"""
Blender 5.3 Script: Sculpt & Cycles-Render the Complete 3D Kawaii UI Icon Suite
(replacing every emoji across onboarding, film looks, strip themes, sound, layout,
and signature inputs) + 3D Hero Diorama for the 1200x630 Open Graph Social Card.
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


def new_icon_scene(size=220, samples=28, cam_loc=(0, -4.2, 0.5), target=(0, 0, 0.05)):
    scene = reset_scene()
    configure_render(scene, width=size, height=size, samples=samples, transparent=True)
    setup_studio_lights(scene, target=target, scale=0.9)
    setup_camera(scene, location=cam_loc, target=target, lens=52)
    return scene, get_palette_materials()


def render_all_icons():
    # 1. Camera (vintage toy holiday Polaroid)
    s, M = new_icon_scene()
    make_rounded_box("CamBody", (0, 0, 0), size=(1.68, 0.92, 1.3), bevel=0.22, rotation=(0, 0, 0.16), mat=M["cream"])
    make_rounded_box("CamTop", (0, 0.02, 0.45), size=(1.64, 0.9, 0.42), bevel=0.16, rotation=(0, 0, 0.16), mat=M["candy_red"])
    make_cylinder("LensRim", (0.04, -0.52, -0.02), radius=0.45, depth=0.32, rotation=(math.pi / 2, 0, 0.16), mat=M["gold"], bevel=0.05)
    make_cylinder("LensGlass", (0.04, -0.62, -0.02), radius=0.34, depth=0.2, rotation=(math.pi / 2, 0, 0.16), mat=M["glass_lens"], bevel=0.04)
    make_sphere("LensGlint", (-0.08, -0.74, 0.1), radius=0.08, mat=M["icing"])
    make_cylinder("Shutter", (-0.52, -0.1, 0.72), radius=0.14, depth=0.18, mat=M["gold"], bevel=0.04)
    make_rounded_box("Flash", (0.48, -0.45, 0.42), size=(0.28, 0.12, 0.2), bevel=0.04, rotation=(0, 0, 0.16), mat=M["ice_blue"])
    render_to(s, "ico-camera.png")

    # 2. Envelope with Red Heart Wax Seal
    s, M = new_icon_scene()
    make_rounded_box("EnvBody", (0, 0, 0), size=(1.82, 0.34, 1.24), bevel=0.14, rotation=(0, 0, 0), mat=M["cream"])
    make_bezier_tube("EnvFlap", [(-0.78, -0.21, 0.48), (0.0, -0.24, -0.02), (0.78, -0.21, 0.48)], bevel_depth=0.062, mat=M["mint"])
    make_heart_mesh("EnvSeal", location=(0.0, -0.27, -0.06), scale=0.42, thickness=0.34, side="both", mat=M["candy_red"])
    render_to(s, "ico-envelope.png")

    # 3. Mini Gift Box
    s, M = new_icon_scene()
    make_rounded_box("GBox", (0, 0, -0.18), size=(1.36, 1.24, 1.05), bevel=0.16, rotation=(0, 0, 0.24), mat=M["candy_red"])
    make_rounded_box("GLid", (0, 0, 0.42), size=(1.52, 1.38, 0.34), bevel=0.12, rotation=(0, 0, 0.24), mat=M["cranberry"])
    make_rounded_box("GRib1", (0, 0, 0.04), size=(0.3, 1.44, 1.46), bevel=0.04, rotation=(0, 0, 0.24), mat=M["gold"])
    make_rounded_box("GRib2", (0, 0, 0.04), size=(1.56, 0.3, 1.46), bevel=0.04, rotation=(0, 0, 0.24), mat=M["gold"])
    make_torus("GBowL", (-0.28, -0.05, 0.78), major_r=0.25, minor_r=0.11, rotation=(math.pi / 2, 0.35, 0.24), mat=M["gold"])
    make_torus("GBowR", (0.28, -0.05, 0.78), major_r=0.25, minor_r=0.11, rotation=(math.pi / 2, -0.35, 0.24), mat=M["gold"])
    render_to(s, "ico-gift.png")

    # 4. Film B&W (35mm vintage film canister)
    s, M = new_icon_scene()
    make_cylinder("Can", (-0.12, 0, 0), radius=0.56, depth=1.32, rotation=(0.12, 0.18, 0), mat=M["ink"], bevel=0.06)
    make_cylinder("CapTop", (-0.23, -0.02, 0.66), radius=0.6, depth=0.16, rotation=(0.12, 0.18, 0), mat=M["silver"], bevel=0.04)
    make_cylinder("Spool", (-0.28, -0.03, 0.84), radius=0.22, depth=0.24, rotation=(0.12, 0.18, 0), mat=M["silver"], bevel=0.03)
    make_cylinder("Label", (-0.12, 0, 0), radius=0.58, depth=0.62, rotation=(0.12, 0.18, 0), mat=M["cream"])
    make_rounded_box("StripOut", (0.62, -0.08, -0.08), size=(0.76, 0.08, 0.82), bevel=0.03, rotation=(0.08, 0.18, -0.15), mat=M["gold_matte"])
    render_to(s, "ico-film-bw.png")

    # 5. Warm Film (cozy holiday candle)
    s, M = new_icon_scene()
    make_cylinder("Saucer", (0, 0, -0.68), radius=0.82, depth=0.16, mat=M["gold"], bevel=0.06)
    make_cylinder("Wax", (0, 0, -0.08), radius=0.46, depth=1.12, mat=M["cream"], bevel=0.1)
    make_sphere("Drip1", (-0.36, -0.25, 0.26), radius=0.13, scale=(0.8, 0.8, 1.5), mat=M["icing"])
    make_sphere("Drip2", (0.24, -0.36, 0.34), radius=0.11, scale=(0.8, 0.8, 1.35), mat=M["icing"])
    make_sphere("Flame", (0, 0, 0.84), radius=0.22, scale=(0.78, 0.78, 1.65), mat=M["candle_glow"])
    render_to(s, "ico-film-warm.png")

    # 6. Rosy Film (blush satin ribbon bow)
    s, M = new_icon_scene()
    make_torus("RosyL", (-0.48, 0, 0.12), major_r=0.42, minor_r=0.18, scale=(1.15, 0.6, 0.88), rotation=(math.pi / 2, 0.32, 0), mat=M["blush"])
    make_torus("RosyR", (0.48, 0, 0.12), major_r=0.42, minor_r=0.18, scale=(1.15, 0.6, 0.88), rotation=(math.pi / 2, -0.32, 0), mat=M["blush"])
    make_bezier_tube("RosyTL", [(-0.08, 0.04, 0), (-0.35, -0.04, -0.45), (-0.52, 0, -0.82)], bevel_depth=0.12, mat=M["coral_heart"])
    make_bezier_tube("RosyTR", [(0.08, 0.04, 0), (0.35, -0.04, -0.45), (0.52, 0, -0.82)], bevel_depth=0.12, mat=M["coral_heart"])
    make_sphere("RosyKnot", (0, -0.14, 0.06), radius=0.24, mat=M["icing"])
    render_to(s, "ico-film-rosy.png")

    # 7. Snowy Cool & Snowflakes (6-point sculpted crystal)
    s, M = new_icon_scene(cam_loc=(0, -4.2, 0.15), target=(0, 0, 0))
    for i in range(6):
        ang = (math.pi / 3) * i
        dx, dz = math.sin(ang), math.cos(ang)
        make_bezier_tube(f"Arm_{i}", [(0, 0, 0), (dx * 0.96, 0, dz * 0.96)], bevel_depth=0.09, mat=M["ice_blue"])
        # Side chevron prongs
        for sgn in (-1, 1):
            a2 = ang + sgn * 0.72
            p0 = (dx * 0.56, 0, dz * 0.56)
            p1 = (p0[0] + math.sin(a2) * 0.34, 0, p0[2] + math.cos(a2) * 0.34)
            make_bezier_tube(f"Prong_{i}_{sgn}", [p0, p1], bevel_depth=0.068, mat=M["ice_blue"])
    make_sphere("SnowCore", (0, -0.05, 0), radius=0.24, mat=M["icing"])
    render_to(s, "ico-film-snowy.png")

    # 8. Holly & Berries
    s, M = new_icon_scene()
    make_sphere("HLeafL", (-0.55, 0.08, 0.1), radius=0.45, scale=(1.45, 0.35, 0.72), rotation=(0.1, 0.42, 0), mat=M["pine"])
    make_sphere("HLeafR", (0.55, 0.08, 0.1), radius=0.45, scale=(1.45, 0.35, 0.72), rotation=(0.1, -0.42, 0), mat=M["pine_bright"])
    make_sphere("HB1", (-0.22, -0.25, -0.12), radius=0.26, mat=M["candy_red"])
    make_sphere("HB2", (0.22, -0.25, -0.12), radius=0.26, mat=M["candy_red"])
    make_sphere("HB3", (0.0, -0.32, 0.18), radius=0.28, mat=M["coral_heart"])
    render_to(s, "ico-theme-holly.png")

    # 9. Candy Cane (clean diagonal red peppermint bands wrapped around white cane!)
    s, M = new_icon_scene()
    cane_pts = [
        (0.28, 0, -0.88),
        (0.28, 0, 0.38),
        (0.22, 0, 0.78),
        (-0.14, 0, 0.94),
        (-0.5, 0, 0.74),
        (-0.54, 0, 0.4),
    ]
    make_bezier_tube("CaneBase", cane_pts, bevel_depth=0.2, mat=M["icing"])
    make_sphere("CaneCapBot", (0.28, 0, -0.88), radius=0.2, mat=M["icing"])
    make_sphere("CaneCapTop", (-0.54, 0, 0.4), radius=0.2, mat=M["icing"])
    for k, (sx, sz, rx, ry) in enumerate([
        (0.28, -0.58, 0.35, 0.42),
        (0.28, -0.14, 0.35, 0.42),
        (0.28, 0.3, 0.35, 0.42),
        (0.08, 0.85, 0.25, 1.15),
        (-0.46, 0.65, 0.25, -0.85),
    ]):
        make_torus(f"Stripe_{k}", (sx, 0, sz), major_r=0.195, minor_r=0.075, rotation=(rx, ry, 0), mat=M["candy_red"])
    render_to(s, "ico-theme-candy.png")

    # 10. Gingerbread Cookie
    s, M = new_icon_scene()
    make_sphere("Cookie", (0, 0, 0), radius=0.92, scale=(1.05, 0.44, 1.0), mat=M["ginger"])
    make_sphere("CEyeL", (-0.3, -0.4, 0.18), radius=0.1, mat=M["eye"])
    make_sphere("CEyeR", (0.3, -0.4, 0.18), radius=0.1, mat=M["eye"])
    make_sphere("CBlushL", (-0.48, -0.38, -0.04), radius=0.12, scale=(1.2, 0.4, 0.7), mat=M["blush"])
    make_sphere("CBlushR", (0.48, -0.38, -0.04), radius=0.12, scale=(1.2, 0.4, 0.7), mat=M["blush"])
    make_bezier_tube("CSmile", [(-0.22, -0.42, -0.12), (0, -0.45, -0.26), (0.22, -0.42, -0.12)], bevel_depth=0.052, mat=M["icing"])
    make_bezier_tube("CIcing", [(-0.62, -0.32, 0.56), (-0.28, -0.37, 0.68), (0.0, -0.39, 0.58), (0.28, -0.37, 0.68), (0.62, -0.32, 0.56)], bevel_depth=0.068, mat=M["icing"])
    render_to(s, "ico-theme-ginger.png")

    # 11. Golden Sleigh Bell (Sound On)
    s, M = new_icon_scene()
    make_sphere("Bell", (0, 0, -0.06), radius=0.84, mat=M["gold"])
    make_torus("BellRim", (0, 0, -0.12), major_r=0.84, minor_r=0.08, mat=M["gold_matte"])
    make_cylinder("BellLoop", (0, 0, 0.86), radius=0.2, depth=0.18, mat=M["gold"], bevel=0.04)
    make_torus("BellBowL", (-0.26, -0.22, 0.78), major_r=0.22, minor_r=0.09, rotation=(math.pi / 2, 0.3, 0), mat=M["candy_red"])
    make_torus("BellBowR", (0.26, -0.22, 0.78), major_r=0.22, minor_r=0.09, rotation=(math.pi / 2, -0.3, 0), mat=M["candy_red"])
    make_sphere("BellSlotL", (-0.28, -0.82, -0.28), radius=0.12, mat=M["ink"])
    make_sphere("BellSlotR", (0.28, -0.82, -0.28), radius=0.12, mat=M["ink"])
    make_bezier_tube("BellCut", [(-0.28, -0.83, -0.28), (0.28, -0.83, -0.28)], bevel_depth=0.06, mat=M["ink"])
    render_to(s, "ico-bell.png")

    # 12. Muted Bell (Sound Off)
    s, M = new_icon_scene()
    make_sphere("BellM", (0, 0, -0.06), radius=0.82, mat=M["silver"])
    make_torus("BellRimM", (0, 0, -0.12), major_r=0.82, minor_r=0.075, mat=M["cream"])
    make_bezier_tube("Slash", [(-0.88, -0.92, 0.78), (0.88, -0.92, -0.78)], bevel_depth=0.11, mat=M["candy_red"])
    render_to(s, "ico-bell-mute.png")

    # 13. Mini Photo Strip Icon
    s, M = new_icon_scene()
    make_rounded_box("StripPaper", (0, 0, 0), size=(1.08, 0.16, 1.92), bevel=0.07, rotation=(0, 0.12, 0.1), mat=M["cream"])
    for idx, z in enumerate((0.64, 0.22, -0.2, -0.62)):
        col = M["blush"] if idx % 2 == 0 else M["mint"]
        make_rounded_box(f"Slot_{idx}", (0, -0.09, z), size=(0.82, 0.06, 0.34), bevel=0.02, rotation=(0, 0.12, 0.1), mat=col)
    make_heart_mesh("StripMiniHeart", location=(0.0, -0.16, 0.64), scale=0.18, thickness=0.16, side="both", mat=M["candy_red"])
    render_to(s, "ico-strip.png")

    # 14. 2x2 Grid Collage Icon
    s, M = new_icon_scene()
    make_rounded_box("GridCard", (0, 0, 0), size=(1.76, 0.2, 1.56), bevel=0.14, rotation=(0.06, -0.08, 0.08), mat=M["cream"])
    tiles = [(-0.4, 0.34, "blush"), (0.4, 0.34, "mint"), (-0.4, -0.34, "gold_matte"), (0.4, -0.34, "coral_heart")]
    for idx, (tx, tz, c) in enumerate(tiles):
        make_rounded_box(f"Tile_{idx}", (tx, -0.12, tz), size=(0.68, 0.09, 0.56), bevel=0.06, rotation=(0.06, -0.08, 0.08), mat=M[c])
    render_to(s, "ico-grid.png")

    # 15. Sparkle Star Icon
    s, M = new_icon_scene()
    make_star_mesh("BigStar", location=(-0.08, 0, 0.04), outer_r=0.92, inner_r=0.38, points_n=4, thickness=0.16, mat=M["gold"])
    make_star_mesh("SmallStar", location=(0.74, -0.1, 0.62), outer_r=0.34, inner_r=0.14, points_n=4, thickness=0.09, mat=M["candy_red"])
    make_star_mesh("MiniStar", location=(0.68, -0.1, -0.58), outer_r=0.26, inner_r=0.11, points_n=4, thickness=0.07, mat=M["mint"])
    render_to(s, "ico-sparkle.png")

    # 16. Cozy Festive Pen Icon (Strip Signature)
    s, M = new_icon_scene()
    make_cylinder("PenBody", (0, 0, 0.08), radius=0.22, depth=1.55, rotation=(0, -0.68, 0), mat=M["candy_red"], bevel=0.05)
    make_cone("PenTip", (-0.56, 0, -0.6), r1=0.22, r2=0.03, depth=0.45, rotation=(0, -0.68 + math.pi, 0), mat=M["cream"])
    make_cylinder("PenBand", (0.36, 0, 0.54), radius=0.24, depth=0.22, rotation=(0, -0.68, 0), mat=M["gold"], bevel=0.03)
    make_sphere("PenTop", (0.58, 0, 0.8), radius=0.23, mat=M["blush"])
    render_to(s, "ico-pen.png")

    # 17. Minimalist 3D Christmas QR Gift Pass Icon
    s, M = new_icon_scene()
    make_rounded_box("QrCard", (0, 0, 0), size=(1.68, 0.22, 1.82), bevel=0.16, rotation=(0.04, -0.06, 0.08), mat=M["cream"])
    for fx, fz, col in [(-0.42, 0.44, "candy_red"), (0.42, 0.44, "candy_red"), (-0.42, -0.44, "candy_red"), (0.42, -0.44, "pine")]:
        make_rounded_box(f"QrEye_{fx}_{fz}", (fx, -0.14, fz), size=(0.44, 0.1, 0.44), bevel=0.06, rotation=(0.04, -0.06, 0.08), mat=M[col])
    make_heart_mesh("QrHeart", location=(0.0, -0.18, 0.0), scale=0.28, thickness=0.32, side="both", mat=M["gold"])
    render_to(s, "ico-qr.png")

    # 18. Minimalist 3D Download Icon (Champagne Gold Arrow + Porcelain Tray)
    s, M = new_icon_scene()
    make_rounded_box("DlTray", (0, 0, -0.66), size=(1.62, 0.42, 0.26), bevel=0.09, mat=M["pine"])
    make_cylinder("DlStem", (0, 0, 0.34), radius=0.2, depth=0.92, mat=M["gold"], bevel=0.05)
    make_cone("DlHead", (0, 0, -0.2), r1=0.46, r2=0.04, depth=0.52, rotation=(math.pi, 0, 0), mat=M["gold"])
    render_to(s, "ico-download.png")

    # 19. Minimalist 3D Share Icon (Velvet Crimson Upward Arrow + Halo)
    s, M = new_icon_scene()
    make_rounded_box("ShBox", (0, 0, -0.34), size=(1.44, 0.36, 0.94), bevel=0.14, mat=M["cream"])
    make_cylinder("ShStem", (0, -0.08, 0.14), radius=0.19, depth=0.96, mat=M["candy_red"], bevel=0.05)
    make_cone("ShHead", (0, -0.08, 0.68), r1=0.44, r2=0.04, depth=0.48, mat=M["candy_red"])
    render_to(s, "ico-share.png")

    # 20. Minimalist 3D Musical Note (Animated Side Lyrics Badge!)
    s, M = new_icon_scene()
    make_sphere("NoteHead1", (-0.48, 0, -0.56), radius=0.32, scale=(1.18, 0.72, 0.92), rotation=(0, 0.25, 0), mat=M["candy_red"])
    make_sphere("NoteHead2", (0.44, 0, -0.38), radius=0.32, scale=(1.18, 0.72, 0.92), rotation=(0, 0.25, 0), mat=M["candy_red"])
    make_cylinder("NoteStem1", (-0.24, 0, 0.12), radius=0.1, depth=1.32, mat=M["gold"], bevel=0.02)
    make_cylinder("NoteStem2", (0.68, 0, 0.28), radius=0.1, depth=1.32, mat=M["gold"], bevel=0.02)
    make_bezier_tube("NoteBeam", [(-0.24, 0, 0.76), (0.68, 0, 0.92)], bevel_depth=0.13, mat=M["gold"])
    render_to(s, "ico-music.png")


if __name__ == "__main__":
    render_all_icons()
