from vpython import *

scene.width = 1080
scene.height = 1080
scene.background = color.black

L = 5
t = 0.3
r = 0.3

wall_R = box(pos=vec( L, 0, 0), size=vec(t, 2*L, 2*L), color=color.red)
wall_L = box(pos=vec(-L, 0, 0), size=vec(t, 2*L, 2*L), color=color.red)
wall_T = box(pos=vec(0,  L, 0), size=vec(2*L, t, 2*L), color=color.blue)
wall_B = box(pos=vec(0, -L, 0), size=vec(2*L, t, 2*L), color=color.blue)
wall_K = box(pos=vec(0, 0, -L), size=vec(2*L, 2*L, t), color=color.white)
wall_F = box(pos=vec(0, 0,  L), size=vec(2*L, 2*L, t), color=color.white)

walls = [wall_R, wall_L, wall_T, wall_B, wall_K, wall_F]
normals = [vec(1,0,0), vec(-1,0,0), vec(0,1,0), vec(0,-1,0), vec(0,0,-1), vec(0,0,1)]

ball = sphere(pos=vec(0, 0, 0), radius=r, color=color.green,
              make_trail=True, trail_color=color.green,
              trail_radius=0.08, retain=200)
ball.v = vec(2.5, 3.2, -1.8)*2

running = True
def pause(b):
    global running
    running = not running

dt = 0.01
limit = L - t/2 - r

while True:
    rate(100)

    cam = scene.camera.pos
    for i in range(6):
        if dot(cam, normals[i]) > L:
            walls[i].opacity = 0
        else:
            walls[i].opacity = 1

    if running:
        ball.pos = ball.pos + ball.v * dt

        if abs(ball.pos.x) > limit:
            ball.v.x = -ball.v.x
        if abs(ball.pos.y) > limit:
            ball.v.y = -ball.v.y
        if abs(ball.pos.z) > limit:
            ball.v.z = -ball.v.z
