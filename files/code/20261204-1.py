from vpython import *

scene.background = vec(0.6, 0.85, 1)
scene.center = vec(17, 18, 0)
scene.range = 28

g = -10
dt = 0.01

ground = box(pos=vec(17, -1, 0), size=vec(80, 2, 10), color=vec(0.3, 0.75, 0.3))

wood = vec(0.55, 0.3, 0.1)
pole = cylinder(pos=vec(0, 0, 0), axis=vec(0, 4, 0), radius=0.5, color=wood)
armL = cylinder(pos=vec(0, 4, 0), axis=vec(-1.5, 3, 0), radius=0.4, color=wood)
armR = cylinder(pos=vec(0, 4, 0), axis=vec(1.5, 3, 0), radius=0.4, color=wood)

topL = armL.pos + armL.axis
topR = armR.pos + armR.axis
S = (topL + topR) / 2

band_color = vec(0.3, 0.15, 0.05)
bandL = cylinder(pos=topL, axis=S - topL, radius=0.2, color=band_color)
bandR = cylinder(pos=topR, axis=S - topR, radius=0.2, color=band_color)

def update_bands(p):
    bandL.axis = p - topL
    bandR.axis = p - topR

R = 1
body = sphere(pos=vec(0, 0, 0), radius=R, color=color.red)
eye1 = sphere(pos=vec(0.15, 0.35, 0.85), radius=0.25, color=color.white)
eye2 = sphere(pos=vec(0.6, 0.35, 0.7), radius=0.25, color=color.white)
beak = cone(pos=vec(0.8, 0, 0.3), axis=vec(0.6, -0.1, 0), radius=0.3, color=color.orange)
B1 = compound([body, eye1, eye2, beak], origin=vec(0, 0, 0), pos=S)

pillar = box(pos=vec(40, 9, 0), size=vec(2, 18, 2), color=vec(0.6, 0.6, 0.6))
T1 = sphere(pos=vec(40, 20, 0), radius=2, color=vec(0.4, 0.9, 0.3))

msg = label(pos=vec(17, 40, 0), text="點一下畫面，開始拉弓！", height=20)
scene.waitfor('click')
msg.visible = False

P = S + vec(-6, -4, 0)
steps = 60
for i in range(steps + 1):
    rate(60)
    B1.pos = S + (P - S) * i / steps
    update_bands(B1.pos)

sleep(0.5)

d = S - P
theta = atan2(d.y, d.x)
dx = T1.pos.x - P.x
dy = T1.pos.y - P.y
v = sqrt(-g * dx**2 / (2 * cos(theta)**2 * (dx * tan(theta) - dy)))
k = v / mag(d)
print("發射角度 =", round(theta * 180 / pi, 1), "度")
print("發射速度 =", round(v, 1))
print("彈力係數 k =", round(k, 2))

vx = v * cos(theta)
vy = v * sin(theta)

update_bands(S)
trail = curve(color=color.white, radius=0.15)

hit = False
while True:
    rate(50)
    vy = vy + g * dt
    B1.pos = B1.pos + vec(vx * dt, vy * dt, 0)
    trail.append(B1.pos)

    if mag(B1.pos - T1.pos) <= R + T1.radius:
        hit = True
        break
    if B1.pos.y <= R:
        break

if hit:
    print("hit the target")
    T1.color = color.red
    pvx = vx * 0.6
    pvy = 8
    vx = vx * 0.2
    vy = 0
    pig_down = False
    bird_down = False
    while not (pig_down and bird_down):
        rate(50)
        if not pig_down:
            pvy = pvy + g * dt
            T1.pos = T1.pos + vec(pvx * dt, pvy * dt, 0)
            T1.rotate(angle=-0.1, axis=vec(0, 0, 1))
            if T1.pos.y <= T1.radius:
                pig_down = True
        if not bird_down:
            vy = vy + g * dt
            B1.pos = B1.pos + vec(vx * dt, vy * dt, 0)
            if B1.pos.y <= R:
                bird_down = True
    label(pos=vec(17, 40, 0), text="命中！", height=30, color=color.red)
else:
    print("miss")
    label(pos=vec(17, 40, 0), text="沒打中，調整拉弓方向再試試！", height=20)
