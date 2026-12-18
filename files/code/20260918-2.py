from vpython import *

ground = box(pos=vec(0, -10, 0), size=vec(60, 0.5, 10), color=color.green)
S1 = sphere(pos=vec(-20, -8, 0), radius=1, color=color.cyan, make_trail=True, trail_type="curve")

dt = 0.01
g = -10

vx = 10
vy = 15

while S1.pos.y >= (ground.pos.y + S1.radius):
    rate(100)

    S1.pos.x = S1.pos.x + vx * dt
    S1.pos.y = S1.pos.y + vy * dt

    vy = vy + g * dt
