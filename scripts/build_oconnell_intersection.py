"""Build the iconic Dublin O'Connell Street / GPO (An Post) perpendicular Luas intersection in Blender!
Exports: assets/models/oconnell_intersection.glb

Coordinate alignment (Blender -> glTF Y-up):
- Blender X = Three.js X (perpendicular O'Connell St runs along X from -65 to +65)
- Blender Y = Three.js -Z (so Three.js z = +3.4 is Blender y = -3.4!)
- Luas tracks sit at Blender y = -2.68 and y = -4.12 (Three.js z = +2.68 and +4.12)
- Open tramway corridor spans Blender y = -9.5 to +2.8 (Three.js z = +9.5 to -2.8) — ZERO clipping!
- Grand GPO (An Post) neoclassical granite portico sits flush at the right corner (x = +7.3..+31.3, y = +6.5 -> front at y = +3.0 / Three.js z = -3.0)
- Classic Georgian red-brick Dublin corner sits flush at the left corner (x = -7.3..-31.3, y = +6.5 -> front at y = +3.0 / Three.js z = -3.0)
- Foreground O'Connell St details right in the crossing: granite paving bands, white zebra crossing bars,
  overhead Luas catenary wires & poles, purple Luas stop shelter + amber LED arrival board,
  green An Post postbox, double-headed O'Connell St Victorian lampposts, planters with Dublin trees,
  cast-iron bollards, and recessed steel Luas tracks!
"""
import os
import math
import bpy

ROOT = r"C:\Users\user\.gemini\antigravity\scratch\henry-street-dash"
OUT_PATH = os.path.join(ROOT, "assets", "models", "oconnell_intersection.glb")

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


def add_cone(name, loc, r1, r2, h, mat, rot=(0, 0, 0), verts=16):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def add_sphere(name, loc, r, mat, scale=(1, 1, 1), segs=14, rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


# Rich Dublin Materials
m_granite = make_mat("GPO_Granite", (0.64, 0.61, 0.56), rough=0.58)
m_granite_dk = make_mat("GPO_GraniteDark", (0.44, 0.43, 0.41), rough=0.62)
m_granite_lt = make_mat("GPO_PortlandStone", (0.78, 0.75, 0.69), rough=0.50)
m_kerb = make_mat("Dublin_Kerb", (0.52, 0.53, 0.55), rough=0.35)
m_slab_lt = make_mat("Paving_GraniteLight", (0.42, 0.44, 0.47), rough=0.22, metal=0.08)
m_slab_dk = make_mat("Paving_GraniteDark", (0.20, 0.22, 0.25), rough=0.20, metal=0.12)
m_rail = make_mat("Luas_SteelRail", (0.85, 0.88, 0.92), rough=0.16, metal=0.96)
m_rail_bed = make_mat("Luas_TrackBed", (0.16, 0.17, 0.19), rough=0.35, metal=0.15)
m_iron = make_mat("Dublin_CastIron", (0.04, 0.05, 0.06), rough=0.28, metal=0.90)
m_wire = make_mat("Catenary_Wire", (0.12, 0.13, 0.15), rough=0.3, metal=0.85)
m_anpost_green = make_mat("AnPost_Green", (0.02, 0.42, 0.18), rough=0.28, metal=0.15, emit=(0.01, 0.18, 0.07), emit_str=0.6)
m_anpost_gold = make_mat("AnPost_Gold", (0.98, 0.80, 0.22), rough=0.22, metal=0.88, emit=(0.95, 0.78, 0.22), emit_str=1.6)
m_warm_win = make_mat("GPO_WarmWindow", (1.0, 0.84, 0.50), rough=0.08, emit=(1.0, 0.82, 0.45), emit_str=3.0)
m_glass = make_mat("Shelter_Glass", (0.38, 0.56, 0.72), rough=0.06, metal=0.30)
m_luas_purple = make_mat("Luas_StopPurple", (0.34, 0.10, 0.52), rough=0.30, metal=0.20, emit=(0.18, 0.04, 0.30), emit_str=0.5)
m_led = make_mat("Luas_LED", (1.0, 0.62, 0.08), rough=0.1, emit=(1.0, 0.58, 0.06), emit_str=7.0)
m_lantern = make_mat("OConnell_Lantern", (1.0, 0.86, 0.52), rough=0.1, emit=(1.0, 0.84, 0.48), emit_str=14.0)
m_yellow = make_mat("Hazard_Yellow", (0.90, 0.70, 0.08), rough=0.55)
m_white = make_mat("Crossing_White", (0.86, 0.87, 0.88), rough=0.45)
m_brick = make_mat("Dublin_Brick", (0.46, 0.17, 0.12), rough=0.72)
m_brick_dk = make_mat("Dublin_BrickDark", (0.32, 0.12, 0.09), rough=0.78)
m_shop_teal = make_mat("Dublin_ShopTeal", (0.06, 0.26, 0.24), rough=0.35)
m_bark = make_mat("Tree_Bark", (0.18, 0.13, 0.09), rough=0.90)
m_foliage = make_mat("Tree_Foliage", (0.10, 0.26, 0.11), rough=0.82)
m_flag_g = make_mat("Flag_Green", (0.06, 0.58, 0.24), rough=0.65)
m_flag_w = make_mat("Flag_White", (0.96, 0.96, 0.97), rough=0.65)
m_flag_o = make_mat("Flag_Orange", (0.96, 0.45, 0.08), rough=0.65)

# ============================================================================
# 1. DETAILED GRANITE TRAMWAY BED, PAVING BANDS, ZEBRA CROSSING & STEEL RAILS
#    (Note: Textured wet granite road sits underneath in engine3d.js at y=0.012,
#     so we build raised architectural kerbs, recessed track trough, crossing bars & granite bands!)
# ============================================================================
# Dark recessed tramway track corridor (y = -4.6..-2.2)
add_box("Luas_TrackCorridor", (0, -3.4, 0.016), (110.0, 2.55, 0.012), m_rail_bed)
# Gleaming steel Luas rails + inner groove strips
for ry in (-2.68, -4.12):
    add_box(f"LuasRail_{ry}", (0, ry, 0.032), (110.0, 0.10, 0.036), m_rail)
    add_box(f"LuasRailInner_{ry}", (0, ry + (0.08 if ry < -3.4 else -0.08), 0.022), (110.0, 0.05, 0.018), m_granite_dk)

# Raised O'Connell St granite paving kerbs flanking the tramway
add_box("NorthKerb_Left", (-33.0, 1.9, 0.07), (51.0, 2.4, 0.14), m_kerb, bevel=0.025)
add_box("NorthKerb_Right", (33.0, 1.9, 0.07), (51.0, 2.4, 0.14), m_kerb, bevel=0.025)
add_box("SouthPlazaKerb", (0.0, -7.8, 0.07), (110.0, 3.0, 0.14), m_kerb, bevel=0.025)

# Decorative granite paving bands across the O'Connell St / Henry St pedestrian plaza
for px in range(-28, 30, 4):
    add_box(f"GraniteBand_{px}", (px, -0.4, 0.018), (0.35, 3.6, 0.012), m_slab_lt)
    add_box(f"GraniteBandS_{px}", (px, -5.6, 0.018), (0.35, 1.8, 0.012), m_slab_lt)

# Iconic Dublin pedestrian zebra crossing bars right across the Luas tracks at Henry St entrance!
for zx in (-4.8, -3.2, -1.6, 0.0, 1.6, 3.2, 4.8):
    add_box(f"ZebraN_{zx}", (zx, -1.65, 0.020), (0.72, 0.85, 0.010), m_white)
    add_box(f"ZebraS_{zx}", (zx, -5.15, 0.020), (0.72, 0.85, 0.010), m_white)

# Yellow tactile Luas warning strips on both sides of the tracks
add_box("TactileStrip_N", (0, -1.05, 0.022), (14.5, 0.34, 0.014), m_yellow)
add_box("TactileStrip_S", (0, -5.85, 0.022), (14.5, 0.34, 0.014), m_yellow)

# ============================================================================
# 2. OVERHEAD LUAS CATENARY POLES, CANTILEVER ARMS & TRAM WIRES
# ============================================================================
for cx in (-18.0, -7.6, 7.6, 18.0):
    add_cyl(f"CatenaryPole_{cx}", (cx, -6.5, 3.4), 0.10, 6.8, m_iron, verts=12)
    add_cyl(f"CatenaryBase_{cx}", (cx, -6.5, 0.45), 0.18, 0.90, m_iron, verts=12)
    # Overhead cantilever arm reaching over the Luas tracks (y = -6.5 -> -2.5)
    add_box(f"CatenaryArm_{cx}", (cx, -4.5, 6.15), (0.09, 4.2, 0.11), m_iron)
    add_box(f"CatenaryBrace_{cx}", (cx, -5.3, 5.65), (0.06, 2.5, 0.06), m_iron, rot=(0.42, 0, 0))
# High-voltage overhead Luas contact wire & messenger wire spanning the entire street
add_box("LuasWire_Contact", (0, -3.4, 5.85), (105.0, 0.028, 0.028), m_wire)
add_box("LuasWire_Messenger", (0, -3.4, 6.28), (105.0, 0.024, 0.024), m_wire)
for dx in range(-24, 26, 4):
    add_box(f"LuasDropper_{dx}", (dx, -3.4, 6.06), (0.018, 0.018, 0.42), m_wire)

# ============================================================================
# 3. ICONIC LUAS STOP SHELTER, REAL-TIME LED BOARD & GREEN AN POST POSTBOX
#    Placed right at the Henry St corners (x = +/-7.0..10.5) so clearly visible!
# ============================================================================
# Purple & glass Luas stop shelter on the left corner
add_box("LuasShelter_Roof", (-9.8, -0.5, 2.95), (4.6, 1.9, 0.16), m_luas_purple, bevel=0.03)
add_box("LuasShelter_Fascia", (-9.8, -1.42, 2.95), (4.6, 0.08, 0.24), m_anpost_gold)
add_box("LuasShelter_BackGlass", (-9.8, 0.30, 1.50), (4.2, 0.08, 2.65), m_glass)
add_box("LuasShelter_AdBox", (-7.65, -0.45, 1.50), (0.18, 1.45, 2.55), m_iron, bevel=0.02)
add_box("LuasShelter_AdGlow", (-7.55, -0.45, 1.50), (0.04, 1.20, 1.90), m_warm_win)
for px in (-11.9, -9.8, -7.7):
    add_cyl(f"ShelterPost_{px}", (px, 0.30, 1.50), 0.06, 2.9, m_iron, verts=10)
add_box("LuasShelter_Bench", (-9.8, -0.15, 0.48), (3.4, 0.48, 0.10), m_iron, bevel=0.02)

# Glowing purple/amber Luas Real-Time Signpost right on the right corner (x=+7.8, y=-0.9)
add_cyl("LuasTotem_Pole", (7.8, -0.9, 1.95), 0.09, 3.9, m_luas_purple, verts=12)
add_box("LuasTotem_Display", (7.8, -0.9, 3.45), (1.55, 0.26, 0.68), m_iron, bevel=0.03)
add_box("LuasTotem_LED", (7.8, -1.04, 3.45), (1.36, 0.04, 0.40), m_led)

# Iconic Irish GREEN An Post Pillar Postbox right beside the Henry St east corner!
add_cyl("AnPostBox_Body", (6.55, -0.35, 0.68), 0.25, 1.36, m_anpost_green, verts=18)
add_cyl("AnPostBox_Base", (6.55, -0.35, 0.12), 0.29, 0.24, m_iron, verts=18)
add_cone("AnPostBox_Cap", (6.55, -0.35, 1.46), 0.30, 0.06, 0.24, m_anpost_green, verts=18)
add_box("AnPostBox_Slot", (6.55, -0.60, 1.08), (0.24, 0.04, 0.07), m_anpost_gold, bevel=0.01)

# Classic Dublin street trees in stone planters framing O'Connell St!
for tx in (-14.5, 14.5):
    ty = -0.65
    add_box(f"Planter_{tx}", (tx, ty, 0.35), (1.6, 1.6, 0.70), m_granite_dk, bevel=0.04)
    add_box(f"PlanterRim_{tx}", (tx, ty, 0.72), (1.72, 1.72, 0.10), m_granite_lt, bevel=0.02)
    add_cyl(f"TreeTrunk_{tx}", (tx, ty, 2.0), 0.14, 2.7, m_bark, verts=10)
    add_sphere(f"TreeCanopy1_{tx}", (tx, ty, 3.8), 1.35, m_foliage, scale=(1.1, 1.05, 0.92))
    add_sphere(f"TreeCanopy2_{tx}", (tx + 0.55, ty - 0.3, 3.5), 0.95, m_foliage)
    add_sphere(f"TreeCanopy3_{tx}", (tx - 0.55, ty + 0.2, 3.6), 0.90, m_foliage)

# ============================================================================
# 4. GRAND AN POST GPO NEOCLASSICAL BUILDING FLUSH AT EAST CORNER (x = +7.3..+31.3)
#    Its Ionic granite portico, triangular pediment, glowing An Post green/gold
#    fascia & Irish Tricolour sit right beside Henry St — impossible to miss!
# ============================================================================
def build_gpo_east():
    cx, cy = 19.3, 6.8  # Front wall at y = +3.3 (Three.js z = -3.3), left edge at x = +7.3!
    # Main granite block (24m wide x 15m tall)
    add_box("GPO_Body", (cx, cy, 7.5), (24.0, 7.0, 15.0), m_granite, bevel=0.06)
    # Rusticated dark granite ground-floor base plinth & stone steps
    add_box("GPO_Plinth", (cx, cy - 3.65, 1.9), (24.2, 0.45, 3.8), m_granite_dk, bevel=0.04)
    add_box("GPO_Steps", (cx, cy - 4.45, 0.22), (18.5, 1.6, 0.44), m_granite_lt, bevel=0.03)
    # Upper classical cornice & roof balustrade
    add_box("GPO_Cornice", (cx, cy - 3.7, 13.8), (24.6, 1.4, 0.95), m_granite_lt, bevel=0.04)
    add_box("GPO_Balustrade", (cx, cy - 3.5, 15.2), (24.2, 0.55, 1.1), m_granite_lt, bevel=0.03)

    # Iconic 6-column Ionic granite Portico projecting forward toward the Luas tracks!
    for col_x in (-8.5, -5.1, -1.7, 1.7, 5.1, 8.5):
        add_cyl(f"GPO_Col_{col_x}", (cx + col_x, cy - 4.6, 6.0), 0.44, 11.2, m_granite_lt, verts=18)
        add_box(f"GPO_ColBase_{col_x}", (cx + col_x, cy - 4.6, 0.65), (1.18, 1.18, 0.72), m_granite, bevel=0.04)
        add_box(f"GPO_ColCap_{col_x}", (cx + col_x, cy - 4.6, 11.65), (1.26, 1.26, 0.50), m_granite_lt, bevel=0.04)

    # Projecting portico entablature + grand triangular classical pediment + rooftop statues!
    add_box("GPO_PorticoEntab", (cx, cy - 4.4, 12.25), (19.6, 2.5, 1.15), m_granite_lt, bevel=0.04)
    add_box("GPO_PedimentL", (cx - 4.7, cy - 4.5, 13.55), (10.0, 2.3, 0.52), m_granite_lt, rot=(0, 0.23, 0), bevel=0.03)
    add_box("GPO_PedimentR", (cx + 4.7, cy - 4.5, 13.55), (10.0, 2.3, 0.52), m_granite_lt, rot=(0, -0.23, 0), bevel=0.03)
    add_box("GPO_PedimentFill", (cx, cy - 4.3, 13.25), (14.5, 1.8, 1.15), m_granite)
    # 3 classical GPO rooftop statues (Hibernia, Mercury, Fidelity silhouettes!)
    for sx, sz in ((-9.2, 13.5), (0.0, 15.1), (9.2, 13.5)):
        add_cyl(f"GPO_Statue_{sx}", (cx + sx, cy - 4.5, sz), 0.28, 1.85, m_granite_lt, verts=12)

    # Glowing An Post Green & Gold fascia across the portico!
    add_box("AnPost_Sign", (cx, cy - 3.68, 4.4), (14.5, 0.30, 1.15), m_anpost_green, bevel=0.03)
    add_box("AnPost_GoldTop", (cx, cy - 3.85, 4.92), (14.0, 0.08, 0.12), m_anpost_gold)
    add_box("AnPost_GoldBot", (cx, cy - 3.85, 3.88), (14.0, 0.08, 0.12), m_anpost_gold)

    # Warm glowing classical tall windows across 2 storeys
    for wz in (2.2, 8.2):
        for wx in (-9.6, -6.4, -3.2, 0.0, 3.2, 6.4, 9.6):
            add_box(f"GPO_Win_{wz}_{wx}", (cx + wx, cy - 3.54, wz), (1.75, 0.16, 3.0), m_warm_win)
            add_box(f"GPO_Sill_{wz}_{wx}", (cx + wx, cy - 3.70, wz - 1.58), (2.05, 0.36, 0.18), m_granite_lt, bevel=0.02)

    # Irish Tricolour flying proudly above the GPO!
    add_cyl("GPO_Flagpole", (cx - 2.0, cy - 4.2, 18.2), 0.06, 6.2, m_granite_lt, verts=10)
    add_box("GPO_FlagG", (cx - 4.3, cy - 4.2, 20.5), (0.95, 0.06, 1.45), m_flag_g)
    add_box("GPO_FlagW", (cx - 3.35, cy - 4.2, 20.5), (0.95, 0.06, 1.45), m_flag_w)
    add_box("GPO_FlagO", (cx - 2.40, cy - 4.2, 20.5), (0.95, 0.06, 1.45), m_flag_o)


def build_georgian_west():
    # Iconic red-brick Dublin Georgian O'Connell St corner + green Irish shopfront (x = -31.3..-7.3)
    cx, cy = -19.3, 6.8
    add_box("OConnell_West_Body", (cx, cy, 7.2), (24.0, 7.0, 14.4), m_brick, bevel=0.05)
    add_box("OConnell_West_Cornice", (cx, cy - 3.65, 13.8), (24.5, 1.1, 0.7), m_granite_lt, bevel=0.04)
    add_box("OConnell_West_Shopfront", (cx, cy - 3.60, 2.0), (24.2, 0.40, 4.0), m_shop_teal, bevel=0.03)
    add_box("OConnell_West_Fascia", (cx, cy - 3.82, 3.85), (23.6, 0.18, 0.65), m_anpost_gold)
    # Stone quoins on the Henry St corner edge
    for qz in range(1, 14, 2):
        add_box(f"WestQuoin_{qz}", (-7.35, cy - 3.55, qz), (0.55, 0.45, 0.85), m_granite_lt, bevel=0.02)
    for wz in (2.0, 6.6, 10.6):
        for wx in (-9.2, -5.6, -2.0, 1.6, 5.2, 8.8):
            add_box(f"OW_Win_{wz}_{wx}", (cx + wx, cy - 3.56, wz), (1.65, 0.16, 2.35), m_warm_win)
            add_box(f"OW_Sill_{wz}_{wx}", (cx + wx, cy - 3.70, wz - 1.22), (1.92, 0.32, 0.16), m_granite_lt)


build_gpo_east()
build_georgian_west()

# ============================================================================
# 5. ICONIC DOUBLE-HEADED O'CONNELL STREET VICTORIAN LAMPPOSTS & BOLLARDS
# ============================================================================
for lx in (-15.5, -7.2, 7.2, 15.5):
    ly = -0.85
    add_cyl(f"OCLamp_Base_{lx}", (lx, ly, 0.55), 0.22, 1.1, m_iron, verts=12)
    add_cyl(f"OCLamp_Pole_{lx}", (lx, ly, 3.1), 0.08, 5.2, m_iron, verts=12)
    add_box(f"OCLamp_Crossbar_{lx}", (lx, ly, 5.6), (1.45, 0.10, 0.10), m_iron, bevel=0.02)
    for ox in (-0.66, 0.66):
        add_cone(f"OCLamp_Globe_{lx}_{ox}", (lx + ox, ly, 5.95), 0.16, 0.26, 0.58, m_lantern, verts=8)
        add_cone(f"OCLamp_Cap_{lx}_{ox}", (lx + ox, ly, 6.32), 0.30, 0.03, 0.22, m_iron, verts=8)

# Black cast-iron Dublin bollards lining the crossing
for bx in (-12.5, -10.5, -6.0, 6.0, 10.5, 12.5):
    add_cyl(f"OCBollard_{bx}", (bx, -0.95, 0.48), 0.095, 0.96, m_iron, verts=12)
    add_sphere(f"OCBollardCap_{bx}", (bx, -0.95, 0.98), 0.10, m_anpost_gold, segs=10, rings=8)

bpy.ops.export_scene.gltf(
    filepath=OUT_PATH,
    export_format="GLB",
    use_selection=False,
    export_apply=True,
    export_materials="EXPORT",
)
print("Exported upgraded O'Connell St & GPO intersection:", OUT_PATH, flush=True)
