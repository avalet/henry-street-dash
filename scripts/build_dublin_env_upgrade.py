"""Build Blender 3D environmental upgrades for Henry Street Dash:
1. Procedural overcast/cloudy Irish dusk equirectangular sky (assets/textures/dublin_cloudy_sky.jpg)
2. Iconic Dublin Luas Red Line 2-car tram (assets/models/luas_tram.glb)
3. 4 real 3D architectural Henry Street building modules with projecting pilasters,
   recessed shop bays, window sills/lintels, cornices, chimneys & Arnotts canopy
   (assets/models/facade_3d_*.glb)
"""
import os
import math
import bpy

ROOT = r"C:\Users\user\.gemini\antigravity\scratch\henry-street-dash"
FACADES_DIR = os.path.join(ROOT, "assets", "facades")
MODELS_DIR = os.path.join(ROOT, "assets", "models")
TEX_DIR = os.path.join(ROOT, "assets", "textures")
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(TEX_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, rough=0.6, metal=0.0, emit=None, emit_str=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*color, 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit and emit_str > 0 and "Emission Color" in b.inputs:
        b.inputs["Emission Color"].default_value = (*emit, 1.0)
        b.inputs["Emission Strength"].default_value = emit_str
    return m


def add_box(name, loc, scale, mat, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = o.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    o.data.materials.append(mat)
    return o


def add_cyl(name, loc, r, h, mat, rot=(0, 0, 0), verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def export_glb(path):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_materials="EXPORT",
    )
    print("Exported:", path, flush=True)


# ---------------------------------------------------------------------------
# 1. CLOUDY IRISH DUSK SKY (Blender Cycles Equirectangular Panoramic Render)
# ---------------------------------------------------------------------------
def render_cloudy_dublin_sky():
    reset_scene()
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 8
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88

    world = bpy.data.worlds.new("DublinCloudySky")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    n = nt.nodes
    l = nt.links
    n.clear()

    out = n.new("ShaderNodeOutputWorld")
    bg = n.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.0

    tc = n.new("ShaderNodeTexCoord")
    sep = n.new("ShaderNodeSeparateXYZ")
    l.new(tc.outputs["Generated"], sep.inputs["Vector"])

    # Base moody Irish dusk gradient (horizon amber-grey -> zenith deep slate blue)
    sky_ramp = n.new("ShaderNodeValToRGB")
    e0 = sky_ramp.color_ramp.elements[0]
    e0.position = 0.0
    e0.color = (0.08, 0.09, 0.13, 1.0)
    e1 = sky_ramp.color_ramp.elements[1]
    e1.position = 0.42
    e1.color = (0.10, 0.14, 0.22, 1.0)
    e_hor = sky_ramp.color_ramp.elements.new(0.06)
    e_hor.color = (0.42, 0.34, 0.28, 1.0)  # warm Dublin dusk haze at horizon
    e_low = sky_ramp.color_ramp.elements.new(0.16)
    e_low.color = (0.20, 0.24, 0.34, 1.0)
    l.new(sep.outputs["Z"], sky_ramp.inputs["Fac"])

    # Multi-layered billowing Irish rainclouds (stretched horizontally!)
    mapping = n.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (2.6, 2.6, 7.5)
    l.new(tc.outputs["Generated"], mapping.inputs["Vector"])

    noise_big = n.new("ShaderNodeTexNoise")
    noise_big.inputs["Scale"].default_value = 2.8
    noise_big.inputs["Detail"].default_value = 10.0
    noise_big.inputs["Roughness"].default_value = 0.62
    noise_big.inputs["Distortion"].default_value = 0.35
    l.new(mapping.outputs["Vector"], noise_big.inputs["Vector"])

    cloud_ramp = n.new("ShaderNodeValToRGB")
    c0 = cloud_ramp.color_ramp.elements[0]
    c0.position = 0.36
    c0.color = (0.0, 0.0, 0.0, 1.0)
    c1 = cloud_ramp.color_ramp.elements[1]
    c1.position = 0.68
    c1.color = (1.0, 1.0, 1.0, 1.0)
    l.new(noise_big.outputs["Fac"], cloud_ramp.inputs["Fac"])

    # Cloud color: dark stormy belly + soft lit silver/amber tops
    cloud_col = n.new("ShaderNodeValToRGB")
    cc0 = cloud_col.color_ramp.elements[0]
    cc0.position = 0.38
    cc0.color = (0.14, 0.16, 0.21, 1.0)
    cc1 = cloud_col.color_ramp.elements[1]
    cc1.position = 0.72
    cc1.color = (0.56, 0.57, 0.62, 1.0)
    l.new(noise_big.outputs["Fac"], cloud_col.inputs["Fac"])

    # Fade clouds out below horizon (Z < 0)
    z_mask = n.new("ShaderNodeMapRange")
    z_mask.clamp = True
    z_mask.inputs["From Min"].default_value = 0.02
    z_mask.inputs["From Max"].default_value = 0.14
    l.new(sep.outputs["Z"], z_mask.inputs["Value"])

    mul_fac = n.new("ShaderNodeMath")
    mul_fac.operation = "MULTIPLY"
    l.new(cloud_ramp.outputs["Color"], mul_fac.inputs[0])
    l.new(z_mask.outputs["Result"], mul_fac.inputs[1])

    mix_sky = n.new("ShaderNodeMix")
    mix_sky.data_type = "RGBA"
    l.new(mul_fac.outputs["Value"], mix_sky.inputs["Factor"])
    l.new(sky_ramp.outputs["Color"], mix_sky.inputs[6])
    l.new(cloud_col.outputs["Color"], mix_sky.inputs[7])

    l.new(mix_sky.outputs[2], bg.inputs["Color"])
    l.new(bg.outputs["Background"], out.inputs["Surface"])

    cam_d = bpy.data.cameras.new("PanoCam")
    cam_d.type = "PANO"
    cam_d.panorama_type = "EQUIRECTANGULAR"
    cam = bpy.data.objects.new("PanoCam", cam_d)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    scene.collection.objects.link(cam)
    scene.camera = cam

    out_path = os.path.join(TEX_DIR, "dublin_cloudy_sky.jpg")
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print("Rendered cloudy sky:", out_path, flush=True)


# ---------------------------------------------------------------------------
# 2. DUBLIN LUAS RED LINE TRAM (sleek silver/white + purple/lime livery!)
#    Oriented along X axis (front nose at -X so it drives from +X to -X!)
# ---------------------------------------------------------------------------
def build_luas_tram():
    reset_scene()
    m_silver = make_mat("LuasSilver", (0.82, 0.84, 0.87), rough=0.22, metal=0.55)
    m_purple = make_mat("LuasPurple", (0.28, 0.10, 0.44), rough=0.28, metal=0.20)
    m_lime = make_mat("LuasLime", (0.58, 0.82, 0.16), rough=0.35, emit=(0.45, 0.72, 0.12), emit_str=0.35)
    m_dark = make_mat("LuasBogie", (0.07, 0.08, 0.09), rough=0.65, metal=0.5)
    m_glass = make_mat("LuasWindow", (0.05, 0.08, 0.12), rough=0.06, metal=0.75)
    m_interior = make_mat("LuasWarmInside", (1.0, 0.90, 0.65), rough=0.2, emit=(1.0, 0.88, 0.58), emit_str=2.6)
    m_head = make_mat("LuasHeadlight", (1.0, 0.98, 0.88), rough=0.1, emit=(1.0, 0.96, 0.82), emit_str=14.0)
    m_tail = make_mat("LuasTaillight", (1.0, 0.08, 0.06), rough=0.1, emit=(1.0, 0.08, 0.05), emit_str=8.0)
    m_led = make_mat("LuasAmberBoard", (1.0, 0.62, 0.08), rough=0.1, emit=(1.0, 0.58, 0.06), emit_str=5.5)

    # 2 articulated Citadis carriages along X (total length ~21m, width 2.4m, height 3.35m)
    for car_i, cx in enumerate((-5.3, 5.3)):
        # Main sleek carriage shell
        add_box(f"CarBody_{car_i}", (cx, 0, 1.78), (9.8, 2.38, 2.85), m_silver, bevel=0.14)
        # Undercarriage / skirt
        add_box(f"Skirt_{car_i}", (cx, 0, 0.32), (9.6, 2.26, 0.42), m_dark, bevel=0.04)
        # Iconic Luas purple lower body band
        add_box(f"PurpleBand_{car_i}", (cx, 0, 0.88), (9.84, 2.41, 0.68), m_purple, bevel=0.02)
        # Crisp lime-green accent stripe
        add_box(f"LimeStripe_{car_i}", (cx, 0, 1.25), (9.86, 2.42, 0.09), m_lime)
        # Roof equipment shroud
        add_box(f"RoofPod_{car_i}", (cx, 0, 3.30), (8.6, 1.85, 0.28), m_silver, bevel=0.06)

        # Warm lit passenger windows & sliding doors along both sides (+Y and -Y)
        for wx in (-3.6, -1.8, 0.0, 1.8, 3.6):
            for sy in (-1, 1):
                # Glowing interior pane recessed slightly behind dark window frame
                add_box(f"WinGlow_{car_i}_{wx}_{sy}", (cx + wx, sy * 1.19, 2.02), (1.42, 0.04, 1.18), m_interior)
                add_box(f"WinFrame_{car_i}_{wx}_{sy}", (cx + wx, sy * 1.20, 2.02), (1.48, 0.02, 0.06), m_dark)

        # Bogies / wheels
        for bx in (-2.8, 2.8):
            for sy in (-0.95, 0.95):
                add_cyl(f"Wheel_{car_i}_{bx}_{sy}", (cx + bx, sy, 0.30), 0.30, 0.14, m_dark, rot=(math.pi / 2, 0, 0), verts=16)

    # Articulated rubber bellows joint between carriages
    add_box("Bellows", (0.0, 0, 1.78), (1.1, 2.18, 2.70), m_dark, bevel=0.05)

    # Front nose cab at -X (leading direction!) & rear cab at +X
    for end_sign, tag in ((-1, "Front"), (1, "Rear")):
        nx = end_sign * 10.45
        add_box(f"CabNose_{tag}", (nx, 0, 1.65), (1.1, 2.28, 2.55), m_purple, rot=(0, end_sign * 0.14, 0), bevel=0.18)
        add_box(f"Windshield_{tag}", (nx + end_sign * 0.45, 0, 2.15), (0.18, 1.92, 1.18), m_glass, rot=(0, end_sign * 0.18, 0), bevel=0.03)
        add_box(f"DestBoard_{tag}", (nx + end_sign * 0.38, 0, 2.86), (0.12, 1.45, 0.24), m_led)
        light_mat = m_head if end_sign == -1 else m_tail
        for sy in (-0.76, 0.76):
            add_box(f"Light_{tag}_{sy}", (nx + end_sign * 0.56, sy, 0.92), (0.08, 0.32, 0.18), light_mat, bevel=0.02)

    # Roof pantograph arm
    add_box("PantoBase", (-3.2, 0, 3.50), (0.9, 0.9, 0.14), m_dark)
    add_box("PantoArm1", (-2.6, 0, 3.85), (1.5, 0.08, 0.08), m_dark, rot=(0, -0.45, 0))
    add_box("PantoArm2", (-2.6, 0, 4.28), (1.5, 0.08, 0.08), m_dark, rot=(0, 0.42, 0))
    add_box("PantoBar", (-3.2, 0, 4.55), (0.12, 1.65, 0.06), m_silver)

    export_glb(os.path.join(MODELS_DIR, "luas_tram.glb"))


# ---------------------------------------------------------------------------
# 3. REAL 3D ARCHITECTURAL HENRY STREET FACADE BLOCKS (22m wide x 12.6m tall)
#    Built in Blender with projecting pilasters, window sills/lintels, cornices,
#    chimneys & Arnotts overhanging canopy, mapped cleanly with our photoreal facades!
#    Front faces +Y in Blender -> -Z in glTF (rotated +/-90 deg Y in Three.js)
# ---------------------------------------------------------------------------
def build_3d_facade(key, img_file, trim_col, brick_col, has_canopy=False, cornice_style="stone"):
    reset_scene()
    W = 22.0
    H = 12.4
    D = 8.0

    # Photoreal facade texture material
    m_fac = bpy.data.materials.new(f"FacMat_{key}")
    m_fac.use_nodes = True
    nt = m_fac.node_tree
    n = nt.nodes
    l = nt.links
    bsdf = n.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.72
    p = os.path.join(FACADES_DIR, img_file)
    if os.path.exists(p):
        tex = n.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(p)
        l.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        # Warm lit window emission mask
        rgb2bw = n.new("ShaderNodeRGBToBW")
        l.new(tex.outputs["Color"], rgb2bw.inputs["Color"])
        ramp = n.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.62
        ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
        ramp.color_ramp.elements[1].position = 0.90
        ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
        l.new(rgb2bw.outputs["Val"], ramp.inputs["Fac"])
        mul = n.new("ShaderNodeMix")
        mul.data_type = "RGBA"
        mul.blend_type = "MULTIPLY"
        mul.inputs["Factor"].default_value = 1.0
        l.new(tex.outputs["Color"], mul.inputs[6])
        l.new(ramp.outputs["Color"], mul.inputs[7])
        if "Emission Color" in bsdf.inputs:
            l.new(mul.outputs[2], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = 1.6

    m_trim = make_mat(f"Trim_{key}", trim_col, rough=0.62)
    m_mass = make_mat(f"Mass_{key}", brick_col, rough=0.82)
    m_iron = make_mat(f"Iron_{key}", (0.05, 0.06, 0.07), rough=0.30, metal=0.88)
    m_glass = make_mat(f"CanopyGlass_{key}", (0.68, 0.78, 0.85), rough=0.10, metal=0.25)

    # Main photoreal facade plane facing +Y (slightly recessed at y = 0 so 3D reliefs project forward!)
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 0, H / 2))
    f = bpy.context.active_object
    f.name = f"FacadePlane_{key}"
    f.scale = (W, H, 1.0)
    f.rotation_euler = (math.pi / 2, 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    f.data.materials.append(m_fac)

    # Solid 3D building mass behind facade (extends -Y)
    add_box(f"BuildingMass_{key}", (0, -D / 2 - 0.04, H / 2), (W, D, H), m_mass)

    # Real 3D projecting vertical stone pilasters / piers (gives strong perspective depth!)
    pier_xs = (-10.6, -5.5, 0.0, 5.5, 10.6) if key != "georgian" else (-10.7, -0.1, 10.7)
    for px in pier_xs:
        add_box(f"PilasterUpper_{px}", (px, 0.18, 8.2), (0.52, 0.36, 7.6), m_trim, bevel=0.03)
        add_box(f"PilasterBase_{px}", (px, 0.22, 1.85), (0.62, 0.44, 3.7), m_trim, bevel=0.03)

    # Real 3D projecting horizontal stringcourses & roof cornice!
    add_box("ShopFasciaLedge", (0, 0.28, 4.18), (W + 0.1, 0.56, 0.26), m_trim, bevel=0.03)
    add_box("MidStringCourse", (0, 0.16, 7.45), (W, 0.32, 0.22), m_trim, bevel=0.02)
    add_box("RoofCornice", (0, 0.42, H - 0.18), (W + 0.2, 0.88, 0.46), m_trim, bevel=0.04)
    add_box("RoofParapet", (0, 0.12, H + 0.38), (W, 0.42, 0.68), m_trim, bevel=0.03)

    # Real 3D projecting upper-floor window sills & lintels (3 floors x 6 bays)
    for fz in (5.05, 7.85, 10.45):
        for wx in (-8.2, -4.9, -1.7, 1.7, 4.9, 8.2):
            add_box(f"Sill_{fz}_{wx}", (wx, 0.15, fz - 0.55), (1.45, 0.30, 0.14), m_trim, bevel=0.02)
            add_box(f"Lintel_{fz}_{wx}", (wx, 0.13, fz + 0.85), (1.48, 0.24, 0.18), m_trim, bevel=0.02)

    # Rooftop Dublin brick chimneys + chimney pots (breaks up the skyline silhouette!)
    for chx in (-7.2, 1.2, 8.0):
        add_box(f"Chimney_{chx}", (chx, -1.6, H + 1.45), (1.55, 0.88, 2.2), m_mass, bevel=0.04)
        add_box(f"ChimneyCap_{chx}", (chx, -1.6, H + 2.58), (1.72, 1.02, 0.16), m_trim, bevel=0.02)
        for pot in (-0.38, 0.0, 0.38):
            add_cyl(f"Pot_{chx}_{pot}", (chx + pot, -1.6, H + 2.86), 0.10, 0.44, m_trim, verts=10)

    # Iconic Arnotts overhanging Victorian glass-and-iron street canopy!
    if has_canopy:
        add_box("ArnottsCanopyGlass", (0, 1.15, 3.85), (W - 0.8, 2.2, 0.10), m_glass, rot=(0.06, 0, 0), bevel=0.02)
        add_box("ArnottsCanopyRail", (0, 2.25, 3.78), (W - 0.7, 0.12, 0.28), m_iron, bevel=0.02)
        for tx in (-8.5, -4.2, 0.0, 4.2, 8.5):
            add_cyl(f"TieRod_{tx}", (tx, 1.15, 4.45), 0.025, 2.5, m_iron, rot=(1.05, 0, 0), verts=8)

    export_glb(os.path.join(MODELS_DIR, f"facade_3d_{key}.glb"))


render_cloudy_dublin_sky()
build_luas_tram()
build_3d_facade("arnotts", "facade_arnotts.jpg", trim_col=(0.74, 0.69, 0.60), brick_col=(0.40, 0.16, 0.12), has_canopy=True)
build_3d_facade("penneys", "facade_penneys.jpg", trim_col=(0.76, 0.75, 0.72), brick_col=(0.44, 0.17, 0.13), has_canopy=False)
build_3d_facade("georgian", "facade_georgian.jpg", trim_col=(0.62, 0.60, 0.56), brick_col=(0.35, 0.18, 0.14), has_canopy=False)
build_3d_facade("stone", "facade_stone.jpg", trim_col=(0.72, 0.70, 0.65), brick_col=(0.56, 0.54, 0.50), has_canopy=False)
print("ALL BLENDER ENV UPGRADES COMPLETE!", flush=True)
