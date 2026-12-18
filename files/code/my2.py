from vpython import *
from vpython import *

scene = canvas(title="動態多邊形碰撞彈跳", width=800, height=800, center=vector(0,0,0))
scene.background = color.black

sides = 3
radius = 4
ball_radius = 0.2

ball = sphere(pos=vector(0, 0, 0), radius=ball_radius, color=color.cyan, make_trail=True, trail_type="points", interval=5, retain=50)
ball.v = vector(3, 2, 0)

label_info = label(pos=vector(0, 5, 0), text=f"Sides: {sides}", height=20, box=False, color=color.white)

def get_polygon_vertices(n, r):
    vertices = []
    angle_offset = pi / 2
    for i in range(n):
        angle = angle_offset + i * (2 * pi / n)
        x = r * cos(angle)
        y = r * sin(angle)
        vertices.append(vector(x, y, 0))
    return vertices

def create_polygon_lines(vertices):
    lines = []
    n = len(vertices)
    for i in range(n):
        p1 = vertices[i]
        p2 = vertices[(i + 1) % n]
        edge = cylinder(pos=p1, axis=p2 - p1, radius=0.08, color=color.yellow)
        lines.append(edge)
    return lines

current_vertices = get_polygon_vertices(sides, radius)
current_lines = create_polygon_lines(current_vertices)

dt = 0.005

while True:
    rate(200)

    ball.pos = ball.pos + ball.v * dt

    collided = False
    n = len(current_vertices)

    for i in range(n):
        A = current_vertices[i]
        B = current_vertices[(i + 1) % n]

        edge_vec = B - A
        edge_unit = edge_vec.hat

        normal = vector(-edge_unit.y, edge_unit.x, 0)
        mid_point = (A + B) / 2
        if normal.dot(-mid_point) < 0:
            normal = -normal

        ball_to_A = ball.pos - A
        projection = ball_to_A.dot(edge_unit)

        if 0 <= projection <= edge_vec.mag:
            dist = (ball_to_A - projection * edge_unit).mag

            if dist <= ball.radius and ball.v.dot(normal) < 0:
                ball.v = ball.v - 2 * ball.v.dot(normal) * normal
                collided = True
                break

    if collided:
        sides += 1
        label_info.text = f"Sides: {sides}"

        for line in current_lines:
            line.visible = False
            del line

        current_vertices = get_polygon_vertices(sides, radius)
        current_lines = create_polygon_lines(current_vertices)
