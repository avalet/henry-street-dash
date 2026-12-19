import os
import math
import bpy

OUT_DIR = r"C:\Users\user\.gemini\antigravity\scratch\henry-street-dash\assets\cast"
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.6, metallic=0.0, emission=None, em_str=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission and em_str > 0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = em_str
    return m


def smooth(obj):
    if obj.type == "MESH":
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.shade_smooth()


def add_box(name, loc, scale, mat, rot=(0, 0, 0), bevel=0.02):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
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
    smooth(o)
    return o


def add_sphere(name, loc, r, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    smooth(o)
    return o


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_materials="EXPORT",
    )
    print("Exported:", path)


# Convention: Feet at Z=0, Head around Z=1.72, Facing -Y in Blender (= +Z toward camera in Three.js)
def build_person_base(
    skin_col=(0.90, 0.72, 0.58),
    hair_col=(0.18, 0.12, 0.08),
    top_col=(0.12, 0.35, 0.22),
    pants_col=(0.12, 0.16, 0.26),
    shoe_col=(0.88, 0.88, 0.90),
    height_scale=1.0,
    torso_width=1.0,
    hat_col=None,
    cap_brim=False,
    hood=False,
    scarf_col=None,
    stripe_col=None,
    arm_pose="walk",
):
    m_skin = make_mat("Skin", skin_col, roughness=0.58)
    m_hair = make_mat("Hair", hair_col, roughness=0.72)
    m_top = make_mat("Top", top_col, roughness=0.62)
    m_pants = make_mat("Pants", pants_col, roughness=0.75)
    m_shoe = make_mat("Shoe", shoe_col, roughness=0.45)
    m_eye = make_mat("Eye", (0.04, 0.04, 0.05), roughness=0.1)

    hs = height_scale
    tw = torso_width

    # Shoes & Legs
    for sx in (-0.13, 0.13):
        add_box(f"Shoe_{sx}", (sx, -0.05, 0.06 * hs), (0.13, 0.25, 0.11 * hs), m_shoe, bevel=0.025)
        add_cyl(f"Leg_{sx}", (sx, 0.0, 0.48 * hs), 0.085 * tw, 0.78 * hs, m_pants)

    # Pelvis & Torso
    add_sphere("Pelvis", (0, 0, 0.88 * hs), 0.17 * tw, m_pants, scale=(1.15, 0.85, 0.75))
    add_cyl("Torso", (0, 0, 1.18 * hs), 0.20 * tw, 0.54 * hs, m_top)
    add_sphere("Shoulders", (0, 0, 1.41 * hs), 0.21 * tw, m_top, scale=(1.18, 0.78, 0.65))

    # Optional GAA jersey chest stripe
    if stripe_col:
        m_str = make_mat("Stripe", stripe_col, roughness=0.5)
        add_cyl("ChestStripe", (0, 0, 1.22 * hs), 0.206 * tw, 0.14 * hs, m_str)

    # Optional Scarf
    if scarf_col:
        m_sc = make_mat("Scarf", scarf_col, roughness=0.8)
        add_cyl("ScarfRing", (0, 0, 1.47 * hs), 0.14, 0.09, m_sc)
        add_box("ScarfTail", (0.06, -0.17 * tw, 1.32 * hs), (0.09, 0.04, 0.28 * hs), m_sc, bevel=0.01)

    # Neck & Head (facing -Y)
    add_cyl("Neck", (0, 0, 1.50 * hs), 0.065, 0.12 * hs, m_skin)
    add_sphere("Head", (0, 0, 1.64 * hs), 0.145, m_skin, scale=(0.94, 1.0, 1.08))
    # Eyes & nose on -Y face
    for sx in (-0.048, 0.048):
        add_sphere(f"Eye_{sx}", (sx, -0.13, 1.66 * hs), 0.017, m_eye)
    add_sphere("Nose", (0, -0.15, 1.62 * hs), 0.022, m_skin)

    # Hair or Hat
    if hat_col:
        m_hat = make_mat("Hat", hat_col, roughness=0.7)
        add_sphere("HatDome", (0, 0.01, 1.70 * hs), 0.156, m_hat, scale=(1.0, 1.05, 0.72))
        if cap_brim:
            add_box("CapBrim", (0, -0.15, 1.69 * hs), (0.20, 0.15, 0.025), m_hat, bevel=0.008)
    else:
        add_sphere("HairCap", (0, 0.02, 1.69 * hs), 0.152, m_hair, scale=(1.0, 1.04, 0.82))

    if hood:
        add_sphere("HoodBack", (0, 0.14, 1.56 * hs), 0.16, m_top, scale=(1.05, 0.85, 0.8))

    # Arms
    l_rot = (0.18, 0.0, 0.0) if arm_pose == "walk" else (0.65, 0.0, 0.0)
    r_rot = (-0.18, 0.0, 0.0) if arm_pose == "walk" else (0.75, 0.0, 0.0)
    if arm_pose == "pint":
        r_rot = (1.15, 0.0, 0.0)
    if arm_pose == "bike":
        l_rot = (1.05, 0.0, 0.0)
        r_rot = (1.05, 0.0, 0.0)

    add_cyl("LeftArm", (-0.27 * tw, -0.05 if arm_pose != "walk" else 0, 1.18 * hs), 0.068, 0.48 * hs, m_top, rot=l_rot)
    add_cyl("RightArm", (0.27 * tw, -0.12 if arm_pose in ("pint", "bike") else 0, 1.18 * hs), 0.068, 0.48 * hs, m_top, rot=r_rot)
    add_sphere("LeftHand", (-0.27 * tw, -0.22 if arm_pose == "bike" else -0.04, 0.94 * hs if arm_pose == "walk" else 1.15 * hs), 0.055, m_skin)
    add_sphere("RightHand", (0.27 * tw, -0.28 if arm_pose in ("pint", "bike") else 0.04, 0.94 * hs if arm_pose == "walk" else 1.24 * hs), 0.055, m_skin)


# 1. PLAYER: Civilian Dublin runner (emerald puffer, yellow beanie, backpack, jeans, white trainers)
def build_player():
    reset_scene()
    build_person_base(
        skin_col=(0.92, 0.75, 0.62),
        top_col=(0.04, 0.45, 0.25),
        pants_col=(0.12, 0.20, 0.38),
        shoe_col=(0.95, 0.95, 0.95),
        hat_col=(0.92, 0.68, 0.08),
    )
    m_pack = make_mat("Backpack", (0.09, 0.11, 0.15), roughness=0.65)
    add_box("Backpack", (0, 0.23, 1.18), (0.32, 0.16, 0.44), m_pack, bevel=0.04)
    export_glb("player_dublin.glb")


# 2. IRISH ELDER (Tweed coat, flat cap, red scarf)
def build_elder():
    reset_scene()
    build_person_base(
        skin_col=(0.91, 0.74, 0.63),
        hair_col=(0.82, 0.82, 0.84),
        top_col=(0.36, 0.30, 0.22),
        pants_col=(0.22, 0.22, 0.24),
        shoe_col=(0.22, 0.14, 0.09),
        height_scale=0.94,
        hat_col=(0.28, 0.25, 0.20),
        cap_brim=True,
        scarf_col=(0.65, 0.12, 0.14),
    )
    export_glb("pedestrian_elder.glb")


# 3. DIVERSE DUBLINER (Person of color, stylish mustard jacket, navy scarf, brown Penneys bag)
def build_diverse():
    reset_scene()
    build_person_base(
        skin_col=(0.30, 0.18, 0.11),
        hair_col=(0.05, 0.04, 0.04),
        top_col=(0.76, 0.48, 0.10),
        pants_col=(0.10, 0.13, 0.20),
        shoe_col=(0.94, 0.94, 0.96),
        scarf_col=(0.12, 0.22, 0.42),
    )
    m_bag = make_mat("PenneysBag", (0.64, 0.44, 0.22), roughness=0.82)
    add_box("ShopBag", (0.36, -0.05, 0.62), (0.14, 0.34, 0.42), m_bag, bevel=0.015)
    export_glb("pedestrian_diverse.glb")


# 4. ALL-GREY TRACKSUIT LAD / KID (Matching grey hoodie, grey joggers, cap, trainers)
def build_tracksuit_lad():
    reset_scene()
    build_person_base(
        skin_col=(0.92, 0.76, 0.65),
        top_col=(0.56, 0.58, 0.61),
        pants_col=(0.52, 0.54, 0.57),
        shoe_col=(0.95, 0.95, 0.98),
        height_scale=0.86,
        hat_col=(0.12, 0.12, 0.14),
        cap_brim=True,
        hood=True,
    )
    export_glb("tracksuit_lad.glb")


# 5. IRISH PUB GUY (Green/gold striped GAA jersey + pint of Guinness!)
def build_gaa_fan():
    reset_scene()
    build_person_base(
        skin_col=(0.93, 0.74, 0.62),
        hair_col=(0.45, 0.22, 0.10),
        top_col=(0.05, 0.42, 0.18),
        pants_col=(0.14, 0.18, 0.30),
        shoe_col=(0.20, 0.16, 0.12),
        torso_width=1.12,
        stripe_col=(0.92, 0.76, 0.12),
        arm_pose="pint",
    )
    # Pint of Guinness in right hand
    m_stout = make_mat("GuinnessBlack", (0.03, 0.02, 0.02), roughness=0.12)
    m_foam = make_mat("GuinnessHead", (0.96, 0.93, 0.85), roughness=0.45)
    add_cyl("PintGlass", (0.27, -0.34, 1.32), 0.048, 0.17, m_stout)
    add_cyl("PintHead", (0.27, -0.34, 1.415), 0.050, 0.035, m_foam)
    export_glb("gaa_pub_fan.glb")


# 6. DUBLIN NIGHT-OUT PARTYGOER (Bright magenta evening outfit & gold clutch)
def build_nightout():
    reset_scene()
    build_person_base(
        skin_col=(0.90, 0.70, 0.56),
        hair_col=(0.82, 0.68, 0.30),
        top_col=(0.88, 0.14, 0.52),
        pants_col=(0.10, 0.08, 0.12),
        shoe_col=(0.88, 0.14, 0.52),
        torso_width=1.08,
    )
    m_purse = make_mat("Clutch", (0.95, 0.80, 0.20), roughness=0.25, metallic=0.8)
    add_box("Handbag", (-0.34, -0.06, 0.86), (0.09, 0.24, 0.18), m_purse, bevel=0.02)
    export_glb("nightout_crew.glb")


# 7. DELIVERY RIDER ON E-BIKE (Glowing headlight + bright teal square thermal backpack)
def build_delivery_ebike():
    reset_scene()
    m_frame = make_mat("BikeFrame", (0.08, 0.09, 0.11), roughness=0.32, metallic=0.85)
    m_tire = make_mat("Tire", (0.05, 0.05, 0.06), roughness=0.85)
    m_teal = make_mat("DeliverooTeal", (0.0, 0.78, 0.72), roughness=0.35, emission=(0.0, 0.6, 0.55), em_str=0.35)
    m_light = make_mat("Headlight", (1.0, 0.96, 0.82), roughness=0.1, emission=(1.0, 0.95, 0.75), em_str=6.0)

    for wy in (-0.68, 0.68):
        add_cyl(f"Wheel_{wy}", (0, wy, 0.34), 0.34, 0.09, m_tire, rot=(0, math.pi / 2, 0), verts=20)
    add_box("FrameBar", (0, 0.0, 0.56), (0.08, 1.32, 0.12), m_frame, bevel=0.01)
    add_cyl("Fork", (0, -0.58, 0.74), 0.035, 0.75, m_frame, rot=(0.22, 0, 0))
    add_cyl("Handlebar", (0, -0.50, 1.06), 0.025, 0.68, m_frame, rot=(0, math.pi / 2, 0))
    add_sphere("Headlight", (0, -0.64, 0.98), 0.065, m_light)

    build_person_base(
        skin_col=(0.68, 0.48, 0.34),
        hair_col=(0.08, 0.06, 0.05),
        top_col=(0.06, 0.14, 0.22),
        pants_col=(0.10, 0.11, 0.14),
        hat_col=(0.12, 0.14, 0.18),
        arm_pose="bike",
    )
    add_box("DeliveryCube", (0, 0.38, 1.28), (0.48, 0.44, 0.50), m_teal, bevel=0.035)
    export_glb("delivery_ebike.glb")


# 8. DUBLIN BUSKER MUSICIAN (Acoustic guitar + portable amp)
def build_busker():
    reset_scene()
    build_person_base(
        skin_col=(0.90, 0.73, 0.60),
        hair_col=(0.24, 0.15, 0.09),
        top_col=(0.14, 0.28, 0.55),
        pants_col=(0.10, 0.12, 0.16),
        hat_col=(0.18, 0.12, 0.08),
        arm_pose="pint",
    )
    m_wood = make_mat("GuitarWood", (0.72, 0.40, 0.14), roughness=0.35)
    m_neck = make_mat("NeckWood", (0.22, 0.12, 0.06), roughness=0.45)
    m_amp = make_mat("Amp", (0.08, 0.08, 0.10), roughness=0.65)
    add_cyl("GuitarBody", (0.04, -0.25, 1.08), 0.20, 0.09, m_wood, rot=(math.pi / 2, 0.35, 0))
    add_box("GuitarNeck", (-0.24, -0.25, 1.24), (0.48, 0.05, 0.07), m_neck, rot=(0, -0.45, 0), bevel=0.01)
    add_box("AmpBox", (-0.58, -0.18, 0.28), (0.42, 0.32, 0.56), m_amp, bevel=0.03)
    export_glb("busker_musician.glb")


# 9. DUBLIN STREET SLEEPER (Sleeping bag & cardboard mat along kerb with coffee cup)
def build_sleeper():
    reset_scene()
    m_card = make_mat("Cardboard", (0.54, 0.40, 0.24), roughness=0.9)
    m_bag = make_mat("SleepingBag", (0.14, 0.26, 0.38), roughness=0.8)
    m_skin = make_mat("Skin", (0.86, 0.68, 0.56), roughness=0.6)
    m_beanie = make_mat("Beanie", (0.30, 0.18, 0.14), roughness=0.85)
    m_cup = make_mat("Cup", (0.88, 0.88, 0.90), roughness=0.4)

    add_box("CardboardMat", (0, 0, 0.02), (0.95, 1.85, 0.04), m_card, bevel=0.005)
    add_cyl("SleepingBagBody", (0, 0.1, 0.22), 0.26, 1.35, m_bag, rot=(math.pi / 2, 0, 0))
    add_sphere("Head", (0, -0.68, 0.24), 0.15, m_skin)
    add_sphere("Beanie", (0, -0.73, 0.27), 0.158, m_beanie, scale=(1, 1, 0.8))
    add_cyl("CoffeeCup", (0.38, -0.58, 0.08), 0.055, 0.13, m_cup)
    export_glb("street_sleeper.glb")


# 10. DUBLIN HORSE & JAUNTING CARRIAGE (Iconic horse-drawn carriage with brass canopy posts & 4 wheels)
def build_horse_carriage():
    reset_scene()
    m_horse = make_mat("HorseCoat", (0.28, 0.16, 0.09), roughness=0.65)
    m_mane = make_mat("HorseMane", (0.06, 0.04, 0.03), roughness=0.8)
    m_wood = make_mat("CarriageWood", (0.34, 0.14, 0.08), roughness=0.42)
    m_brass = make_mat("CarriageBrass", (0.88, 0.68, 0.20), roughness=0.25, metallic=0.9)
    m_seat = make_mat("LeatherSeat", (0.14, 0.06, 0.05), roughness=0.4)
    m_wheel = make_mat("WheelRim", (0.12, 0.10, 0.09), roughness=0.5, metallic=0.4)

    add_cyl("HorseBarrel", (0, -1.55, 1.28), 0.36, 1.35, m_horse, rot=(math.pi / 2, 0, 0))
    add_cyl("HorseNeck", (0, -2.18, 1.66), 0.19, 0.72, m_horse, rot=(-0.55, 0, 0))
    add_box("HorseHead", (0, -2.52, 1.92), (0.24, 0.52, 0.26), m_horse, rot=(0.35, 0, 0), bevel=0.06)
    add_box("HorseMane", (0, -2.12, 1.78), (0.08, 0.45, 0.28), m_mane, rot=(-0.55, 0, 0), bevel=0.02)
    add_cyl("HorseTail", (0, -0.82, 1.05), 0.06, 0.68, m_mane, rot=(0.35, 0, 0))
    for lx in (-0.22, 0.22):
        for ly in (-2.05, -1.05):
            add_cyl(f"HorseLeg_{lx}_{ly}", (lx, ly, 0.56), 0.075, 1.12, m_horse)

    for sx in (-0.42, 0.42):
        add_cyl(f"Shaft_{sx}", (sx, -0.55, 1.08), 0.032, 2.2, m_wood, rot=(math.pi / 2, 0, 0))

    add_box("CarriageFloor", (0, 1.15, 0.85), (1.45, 2.0, 0.16), m_wood, bevel=0.03)
    add_box("CarriageBack", (0, 2.08, 1.55), (1.45, 0.14, 1.3), m_wood, bevel=0.03)
    add_box("CarriageSeat", (0, 1.72, 1.22), (1.32, 0.55, 0.24), m_seat, bevel=0.04)
    add_box("CarriageCanopy", (0, 1.25, 2.32), (1.52, 2.1, 0.12), m_seat, bevel=0.04)
    for px in (-0.68, 0.68):
        for py in (0.35, 2.02):
            add_cyl(f"Post_{px}_{py}", (px, py, 1.6), 0.035, 1.45, m_brass)
    for wx in (-0.82, 0.82):
        add_cyl(f"FrontWheel_{wx}", (wx, 0.45, 0.52), 0.52, 0.09, m_wheel, rot=(0, math.pi / 2, 0), verts=20)
        add_cyl(f"RearWheel_{wx}", (wx, 1.85, 0.64), 0.64, 0.09, m_wheel, rot=(0, math.pi / 2, 0), verts=20)

    export_glb("horse_carriage.glb")


# 11. HORSE POOP (Jump hazard)
def build_horse_poop():
    reset_scene()
    m_poop = make_mat("HorseManure", (0.24, 0.15, 0.07), roughness=0.72)
    add_sphere("BaseMound", (0, 0, 0.10), 0.32, m_poop, scale=(1.2, 1.0, 0.45))
    add_sphere("MidMound", (0.04, -0.02, 0.22), 0.21, m_poop, scale=(1.05, 1.0, 0.55))
    add_sphere("TopMound", (0.02, 0.0, 0.32), 0.11, m_poop, scale=(1.0, 1.0, 0.7))
    export_glb("horse_poop.glb")


# 12. SEAGULL EATING FOOD ON THE STREET
def build_seagull_eating():
    reset_scene()
    m_white = make_mat("White", (0.95, 0.96, 0.98), roughness=0.45)
    m_grey = make_mat("Grey", (0.45, 0.50, 0.55), roughness=0.5)
    m_beak = make_mat("Orange", (0.95, 0.58, 0.06), roughness=0.35)
    m_box = make_mat("ChipBox", (0.92, 0.90, 0.84), roughness=0.75)
    m_chip = make_mat("Chips", (0.92, 0.74, 0.22), roughness=0.6)

    add_box("TakeawayBox", (0, -0.35, 0.07), (0.34, 0.26, 0.12), m_box, bevel=0.015)
    add_box("Chips", (0, -0.35, 0.14), (0.26, 0.18, 0.06), m_chip, bevel=0.01)

    add_sphere("Body", (0, 0.12, 0.34), 0.20, m_white, scale=(0.85, 1.45, 0.8))
    add_sphere("WingL", (-0.16, 0.16, 0.36), 0.16, m_grey, scale=(0.35, 1.4, 0.65))
    add_sphere("WingR", (0.16, 0.16, 0.36), 0.16, m_grey, scale=(0.35, 1.4, 0.65))
    add_sphere("Head", (0, -0.14, 0.30), 0.12, m_white)
    add_cyl("Beak", (0, -0.28, 0.22), 0.032, 0.16, m_beak, rot=(1.1, 0, 0))
    for lx in (-0.07, 0.07):
        add_cyl(f"Leg_{lx}", (lx, 0.10, 0.12), 0.016, 0.24, m_beak)

    export_glb("seagull_eating.glb")


build_player()
build_elder()
build_diverse()
build_tracksuit_lad()
build_gaa_fan()
build_nightout()
build_delivery_ebike()
build_busker()
build_sleeper()
build_horse_carriage()
build_horse_poop()
build_seagull_eating()
print("ALL 12 DUBLIN CAST BLENDER GLBS EXPORTED CLEANLY!")
