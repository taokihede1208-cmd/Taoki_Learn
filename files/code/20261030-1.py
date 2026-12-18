from vpython import *


scene.width = 900
scene.height = 600
scene.background = color.black
scene.range = 40
scene.title = "克卜勒運動：太陽系模擬（滑鼠右鍵拖曳可旋轉、滾輪縮放）\n"

GM = 1000

sun = sphere(pos=vec(0, 0, 0), radius=3, color=color.yellow, emissive=True)


data = [
    ["水星", 8,  0.20, 0.6, color.gray(0.7)],
    ["金星", 12, 0.05, 0.9, color.orange],
    ["地球", 16, 0.05, 1.0, color.cyan],
    ["火星", 22, 0.10, 0.8, color.red],
    ["彗星", 6,  0.80, 0.5, color.white],
    ["凃神星", 30,  0.03, 0.8, color.white]
]

planets = []
for d in data:
    name = d[0]
    rp   = d[1]
    e    = d[2]

    p = sphere(pos=vec(rp, 0, 0), radius=d[3], color=d[4],
               make_trail=True, retain=3000)

    vp = sqrt(GM * (1 + e) / rp)
    p.v = vec(0, vp, 0)

    p.name = name
    p.semi = rp / (1 - e)
    p.done = False
    p.tag = label(pos=p.pos, text=name, xoffset=12, yoffset=12,
                  height=12, box=False, line=False)
    planets.append(p)


dt = 0.002
t = 0

while True:
    rate(500)
    for p in planets:
        r = p.pos - sun.pos
        acc = -GM * norm(r) / mag(r)**2

        p.v = p.v + acc * dt
        old_y = p.pos.y
        p.pos = p.pos + p.v * dt
        p.tag.pos = p.pos

        if old_y < 0 and p.pos.y >= 0 and p.pos.x > 0 and p.done == False:
            p.done = True
            print(p.name, "  週期 T =", round(t, 2),
                  "  半長軸 a =", round(p.semi, 1),
                  "  T²/a³ =", round(t**2 / p.semi**3, 4))
    t = t + dt
