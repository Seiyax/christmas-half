"""
Blender 5.3 Cozy Kawaii Toy-Studio Helper
==========================================
Shared scene setup, 3-point pastel holiday studio lighting, Cycles + OpenImageDenoise,
rich tactile clay/plush/velvet/icing/metallic Principled BSDF materials, and clean
procedural modeling primitives.
"""

import math
import os
import bpy
from mathutils import Vector, Euler

OUT_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "assets", "img", "3d")
)
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    return scene


def configure_render(scene, width=512, height=512, samples=36, transparent=True):
    """Configures Cycles CPU + OpenImageDenoise with AgX punchy color management."""
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 8

    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 85

    # Warm, vivid toy-studio tone mapping
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        try:
            scene.view_settings.view_transform = "Standard"
        except Exception:
            pass
    scene.view_settings.exposure = 0.25


def setup_world(scene, color=(1.0, 0.96, 0.92, 1.0), strength=0.65):
    world = bpy.data.worlds.new("HolidayStudioWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = color
    bg.inputs[1].default_value = strength


def add_area_light(name, location, target, energy, color, size=3.5):
    data = bpy.data.lights.new(name=name, type="AREA")
    data.energy = energy
    data.color = color
    data.shape = "DISK"
    data.size = size
    obj = bpy.data.objects.new(name=name, object_data=data)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(location)
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return obj


def setup_studio_lights(scene, target=(0, 0, 0.5), scale=1.0):
    """3-point pastel toy studio lighting: warm cream key, cool mint fill, butter-gold rim."""
    setup_world(scene, (1.0, 0.95, 0.93, 1.0), strength=0.62)
    t = Vector(target)
    add_area_light(
        "KeyLight",
        t + Vector((3.4 * scale, -4.2 * scale, 4.2 * scale)),
        t,
        energy=290 * (scale ** 2),
        color=(1.0, 0.95, 0.88),
        size=4.0 * scale,
    )
    add_area_light(
        "FillLight",
        t + Vector((-4.2 * scale, -3.2 * scale, 2.3 * scale)),
        t,
        energy=135 * (scale ** 2),
        color=(0.86, 0.96, 1.0),
        size=4.8 * scale,
    )
    add_area_light(
        "RimLight",
        t + Vector((0.3 * scale, 4.5 * scale, 3.8 * scale)),
        t,
        energy=220 * (scale ** 2),
        color=(1.0, 0.88, 0.62),
        size=3.2 * scale,
    )
    # Gentle under-bounce so toy chins & lower curves stay soft and luminous
    add_area_light(
        "BounceLight",
        t + Vector((0.0, -2.5 * scale, -2.8 * scale)),
        t,
        energy=45 * (scale ** 2),
        color=(1.0, 0.9, 0.92),
        size=5.0 * scale,
    )


def setup_camera(scene, location, target=(0, 0, 0), lens=55, ortho_scale=None):
    cam_data = bpy.data.cameras.new("StudioCam")
    if ortho_scale is not None:
        cam_data.type = "ORTHO"
        cam_data.ortho_scale = ortho_scale
    else:
        cam_data.type = "PERSP"
        cam_data.lens = lens
    cam_obj = bpy.data.objects.new("StudioCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = Vector(location)
    direction = Vector(target) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj
    return cam_obj


def srgb_to_linear(hex_str):
    h = hex_str.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))
    def conv(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (conv(r), conv(g), conv(b), 1.0)


def _set_input(bsdf, names, value):
    for n in names:
        if n in bsdf.inputs:
            bsdf.inputs[n].default_value = value
            return


def make_material(
    name,
    hex_color,
    roughness=0.45,
    metallic=0.0,
    coat=0.0,
    coat_roughness=0.12,
    subsurface=0.0,
    sheen=0.0,
    emission_hex=None,
    emission_strength=0.0,
    bump_scale=0.0,
    bump_strength=0.0,
):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")

    col = srgb_to_linear(hex_color)
    _set_input(bsdf, ("Base Color",), col)
    _set_input(bsdf, ("Roughness",), roughness)
    _set_input(bsdf, ("Metallic",), metallic)
    _set_input(bsdf, ("Coat Weight", "Clearcoat"), coat)
    _set_input(bsdf, ("Coat Roughness", "Clearcoat Roughness"), coat_roughness)
    _set_input(bsdf, ("Subsurface Weight", "Subsurface"), subsurface)
    if subsurface > 0:
        _set_input(bsdf, ("Subsurface Scale",), 0.08)
    _set_input(bsdf, ("Sheen Weight", "Sheen"), sheen)
    if emission_hex and emission_strength > 0:
        _set_input(bsdf, ("Emission Color", "Emission"), srgb_to_linear(emission_hex))
        _set_input(bsdf, ("Emission Strength",), emission_strength)

    if bump_scale > 0 and bump_strength > 0:
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 4.0
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.02
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def get_palette_materials():
    """Minimalist Luxury Christmas Porcelain, Botanical Pine & Champagne-Gold Studio Materials."""
    return {
        "snow": make_material("PorcelainSnow", "#FCF9F4", roughness=0.44, subsurface=0.18, sheen=0.35, coat=0.2),
        "cream": make_material("PorcelainCream", "#FAF4EA", roughness=0.38, subsurface=0.12, coat=0.25),
        "ginger": make_material("ArtisanGinger", "#C27541", roughness=0.52, subsurface=0.15, sheen=0.16, bump_scale=46, bump_strength=0.06),
        "icing": make_material("PearlIcing", "#FFFDF9", roughness=0.16, coat=0.8, coat_roughness=0.07),
        "candy_red": make_material("VelvetCrimson", "#C92732", roughness=0.24, coat=0.58, coat_roughness=0.1, subsurface=0.08),
        "cranberry": make_material("DeepCrimson", "#981924", roughness=0.42, sheen=0.65, coat=0.2),
        "coral_heart": make_material("RoseCrimson", "#E34950", roughness=0.28, coat=0.5, subsurface=0.12, sheen=0.2),
        "pine": make_material("EvergreenPine", "#164637", roughness=0.46, sheen=0.42, coat=0.18),
        "pine_bright": make_material("BotanicalSage", "#22654F", roughness=0.36, coat=0.35, sheen=0.2),
        "mint": make_material("FrostSage", "#CBE4D7", roughness=0.3, coat=0.38, subsurface=0.1),
        "blush": make_material("SilkBlush", "#F5B8C6", roughness=0.42, subsurface=0.22, sheen=0.2),
        "gold": make_material("ChampagneGold", "#DFB256", roughness=0.22, metallic=0.92, coat=0.5),
        "gold_matte": make_material("SoftGold", "#E6BE6A", roughness=0.32, metallic=0.45, coat=0.4),
        "silver": make_material("FrostedSilver", "#DDE4EC", roughness=0.24, metallic=0.82, coat=0.3),
        "eye": make_material("ObsidianGlaze", "#1E1219", roughness=0.05, coat=1.0, coat_roughness=0.02),
        "ink": make_material("EspressoInk", "#2C1D25", roughness=0.34, coat=0.25),
        "carrot": make_material("TerracottaNose", "#E87A3E", roughness=0.42, subsurface=0.12),
        "ice_blue": make_material("FrostCrystal", "#CFEBF5", roughness=0.14, coat=0.9, coat_roughness=0.05, subsurface=0.22),
        "candle_glow": make_material("WarmFlame", "#FFE082", roughness=0.2, emission_hex="#FFB838", emission_strength=4.2),
        "glass_lens": make_material("OpticLens", "#171D26", roughness=0.04, metallic=0.25, coat=1.0, coat_roughness=0.02),
    }


def smooth_shade(obj):
    if obj.type != "MESH":
        return
    for p in obj.data.polygons:
        p.use_smooth = True


def add_subsurf(obj, levels=2):
    mod = obj.modifiers.new("Subsurf", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    smooth_shade(obj)
    return mod


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def make_sphere(name, location, radius=1.0, scale=(1, 1, 1), rotation=(0, 0, 0), mat=None, segs=32, rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.rotation_euler = rotation
    smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def make_cylinder(name, location, radius=0.5, depth=1.0, scale=(1, 1, 1), rotation=(0, 0, 0), mat=None, verts=32, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.rotation_euler = rotation
    if bevel > 0:
        b = obj.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 4
    smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def make_cone(name, location, r1=0.2, r2=0.02, depth=0.6, rotation=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r1, radius2=r2, depth=depth, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = rotation
    smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def make_torus(name, location, major_r=0.5, minor_r=0.14, scale=(1, 1, 1), rotation=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=40, minor_segments=18, major_radius=major_r, minor_radius=minor_r, location=location
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.rotation_euler = rotation
    smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def make_rounded_box(name, location, size=(1, 1, 1), bevel=0.14, rotation=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    obj.rotation_euler = rotation
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = obj.modifiers.new("Bevel", "BEVEL")
    b.width = bevel
    b.segments = 5
    smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def make_curve_tube(name, points, bevel_depth=0.05, mat=None, cyclic=False, location=(0, 0, 0), rotation=(0, 0, 0)):
    curve_data = bpy.data.curves.new(name=name + "_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = bevel_depth
    curve_data.bevel_resolution = 6
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for i, pt in enumerate(points):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
    spline.use_cyclic_u = cyclic

    # Convert to NURBS-like smoothness via curve type or Catmull-like subdiv
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if mat:
        assign_mat(obj, mat)
    return obj


def make_bezier_tube(name, points, bevel_depth=0.05, mat=None, cyclic=False, location=(0, 0, 0), rotation=(0, 0, 0)):
    curve_data = bpy.data.curves.new(name=name + "_Bezier", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = bevel_depth
    curve_data.bevel_resolution = 8
    curve_data.resolution_u = 20
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for i, pt in enumerate(points):
        bp = spline.bezier_points[i]
        bp.co = Vector(pt)
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
    spline.use_cyclic_u = cyclic

    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if mat:
        assign_mat(obj, mat)
    return obj


def make_heart_mesh(name, location=(0, 0, 0), scale=1.0, thickness=0.32, side="both", mat=None):
    """
    Creates a mathematically smooth, spike-free, inflated 3D pillow-heart mesh
    (full, left half, or exact mirror right half) using bmesh + Subdivision Surface.
    """
    import bmesh

    def heart_pt(t):
        # Classic heart silhouette with gentle tip softening so normals stay spotless
        x = 16.0 * (math.sin(t) ** 3) / 16.0
        z = (13.0 * math.cos(t) - 5.0 * math.cos(2 * t) - 2.0 * math.cos(3 * t) - math.cos(4 * t)) / 16.0
        return x * scale, z * scale

    rings = 8
    segs = 56 if side == "both" else 30
    cx, cz = 0.0, 0.06 * scale
    depth = thickness * scale

    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()

    if side == "both":
        # Full inflated pillow heart: concentric rings from center to rim on front & back
        front_rings = []
        back_rings = []
        v_fc = bm.verts.new((cx, -depth, cz))
        v_bc = bm.verts.new((cx, depth, cz))

        for r_i in range(1, rings + 1):
            r = r_i / rings
            y_off = depth * math.cos(r * math.pi * 0.5)
            f_row = []
            b_row = []
            for s_i in range(segs):
                t = (2.0 * math.pi * s_i) / segs
                bx, bz = heart_pt(t)
                px = cx + (bx - cx) * r
                pz = cz + (bz - cz) * r
                if r_i == rings:
                    v_rim = bm.verts.new((px, 0.0, pz))
                    f_row.append(v_rim)
                    b_row.append(v_rim)
                else:
                    f_row.append(bm.verts.new((px, -y_off, pz)))
                    b_row.append(bm.verts.new((px, y_off, pz)))
            front_rings.append(f_row)
            back_rings.append(b_row)

        # Center fans
        for s_i in range(segs):
            s_n = (s_i + 1) % segs
            bm.faces.new((v_fc, front_rings[0][s_n], front_rings[0][s_i]))
            bm.faces.new((v_bc, back_rings[0][s_i], back_rings[0][s_n]))

        # Concentric quad strips
        for r_i in range(rings - 1):
            for s_i in range(segs):
                s_n = (s_i + 1) % segs
                bm.faces.new((front_rings[r_i][s_i], front_rings[r_i][s_n], front_rings[r_i + 1][s_n], front_rings[r_i + 1][s_i]))
                bm.faces.new((back_rings[r_i][s_n], back_rings[r_i][s_i], back_rings[r_i + 1][s_i], back_rings[r_i + 1][s_n]))
    else:
        # Half pillow heart: build clean left half (x <= 0), mirror X for exact right half!
        mirror = 1.0 if side == "right" else -1.0
        # Build radial fan along outer lobe t in [0, pi] (x >= 0), then multiply x by mirror
        seam_f = []
        seam_b = []
        v_fc = bm.verts.new((0.0, -depth * 0.92, cz))
        v_bc = bm.verts.new((0.0, depth * 0.92, cz))

        front_rings = []
        back_rings = []
        for r_i in range(1, rings + 1):
            r = r_i / rings
            y_off = depth * math.cos(r * math.pi * 0.5)
            f_row = []
            b_row = []
            for s_i in range(segs + 1):
                t = (math.pi * s_i) / segs  # t=0 top notch (x=0), t=pi bottom tip (x=0)
                bx, bz = heart_pt(t)
                px = (cx + (bx - cx) * r) * mirror
                pz = cz + (bz - cz) * r
                if r_i == rings:
                    v_rim = bm.verts.new((px, 0.0, pz))
                    f_row.append(v_rim)
                    b_row.append(v_rim)
                else:
                    f_row.append(bm.verts.new((px, -y_off, pz)))
                    b_row.append(bm.verts.new((px, y_off, pz)))
            front_rings.append(f_row)
            back_rings.append(b_row)
            seam_f.append((f_row[0], f_row[-1]))
            seam_b.append((b_row[0], b_row[-1]))

        # Center fans
        for s_i in range(segs):
            bm.faces.new((v_fc, front_rings[0][s_i + 1], front_rings[0][s_i]))
            bm.faces.new((v_bc, back_rings[0][s_i], back_rings[0][s_i + 1]))

        # Concentric quad strips
        for r_i in range(rings - 1):
            for s_i in range(segs):
                bm.faces.new((front_rings[r_i][s_i], front_rings[r_i][s_i + 1], front_rings[r_i + 1][s_i + 1], front_rings[r_i + 1][s_i]))
                bm.faces.new((back_rings[r_i][s_i + 1], back_rings[r_i][s_i], back_rings[r_i + 1][s_i], back_rings[r_i + 1][s_i + 1]))

        # Clean flat inner seam wall along x = 0 (connecting front & back along top-seam and bottom-seam edges)
        bm.faces.new((v_fc, seam_f[0][0], seam_b[0][0], v_bc))
        bm.faces.new((v_bc, seam_b[0][1], seam_f[0][1], v_fc))
        for r_i in range(rings - 1):
            if r_i == rings - 2:
                bm.faces.new((seam_f[r_i][0], seam_f[r_i + 1][0], seam_b[r_i][0]))
                bm.faces.new((seam_b[r_i][1], seam_f[r_i + 1][1], seam_f[r_i][1]))
            else:
                bm.faces.new((seam_f[r_i][0], seam_f[r_i + 1][0], seam_b[r_i + 1][0], seam_b[r_i][0]))
                bm.faces.new((seam_b[r_i][1], seam_b[r_i + 1][1], seam_f[r_i + 1][1], seam_f[r_i][1]))

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(location)
    smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def make_star_mesh(name, location=(0, 0, 0), outer_r=0.35, inner_r=0.17, points_n=5, thickness=0.09, mat=None, rotation=(0, 0, 0)):
    curve = bpy.data.curves.new(name + "_StarCurve", type="CURVE")
    curve.dimensions = "2D"
    curve.fill_mode = "BOTH"
    curve.extrude = thickness
    curve.bevel_depth = thickness * 0.6
    curve.bevel_resolution = 5

    spline = curve.splines.new("POLY")
    total = points_n * 2
    spline.points.add(total - 1)
    for k in range(total):
        r = inner_r if k % 2 else outer_r
        a = math.pi / 2 + (k * math.pi) / points_n
        spline.points[k].co = (math.cos(a) * r, math.sin(a) * r, 0.0, 1.0)
    spline.use_cyclic_u = True

    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler((math.pi / 2 + rotation[0], rotation[1], rotation[2]), "XYZ")
    if mat:
        assign_mat(obj, mat)
    return obj


def make_3d_text(name, text, location=(0, 0, 0), size=1.0, extrude=0.1, bevel=0.03, mat=None):
    curve = bpy.data.curves.new(name=name + "_Font", type="FONT")
    curve.body = text
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.size = size
    curve.extrude = extrude
    curve.bevel_depth = bevel
    curve.bevel_resolution = 5
    # Try loading a thick rounded font from Windows fonts if available
    for fp in (
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\segoeuib.ttf",
        r"C:\Windows\Fonts\comicbd.ttf",
    ):
        if os.path.exists(fp):
            try:
                curve.font = bpy.data.fonts.load(fp)
                break
            except Exception:
                pass
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler((math.pi / 2, 0.0, 0.0), "XYZ")
    if mat:
        assign_mat(obj, mat)
    return obj


def render_to(scene, filename):
    path = os.path.join(OUT_DIR, filename) if not os.path.isabs(filename) else filename
    os.makedirs(os.path.dirname(path), exist_ok=True)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"[blender-studio] Rendered {path}")
    return path
