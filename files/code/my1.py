from vpython import *

scene = canvas(title='4D 方塊', width=800, height=800, background=color.black)
scene.camera.pos = vector(3, 3, 5)
scene.camera.axis = vector(-3, -3, -5)

vertices_4d = []
for x in [-1, 1]:
    for y in [-1, 1]:
        for z in [-1, 1]:
            for w in [-1, 1]:
                vertices_4d.append([x, y, z, w])

edges = []
for i in range(len(vertices_4d)):
    for j in range(i + 1, len(vertices_4d)):
        diff_count = 0
        for k in range(4):
            if vertices_4d[i][k] != vertices_4d[j][k]:
                diff_count += 1
        if diff_count == 1:
            edges.append((i, j))

cylinders = []
for edge in edges:
    cyl = cylinder(radius=0.06, color=color.cyan)
    cylinders.append(cyl)

angle_xw = 0
angle_yz = 0
d = 3.0

while True:
    rate(60)
    angle_xw += 0.02
    angle_yz += 0.01

    cos_xw, sin_xw = cos(angle_xw), sin(angle_xw)
    cos_yz, sin_yz = cos(angle_yz), sin(angle_yz)

    projected_3d = []

    for v in vertices_4d:
        x, y, z, w = v[0], v[1], v[2], v[3]

        x_rot = x * cos_xw - w * sin_xw
        w_rot = x * sin_xw + w * cos_xw

        y_rot = y * cos_yz - z * sin_yz
        z_rot = y * sin_yz + z * cos_yz

        distance = d - w_rot
        scale = d / distance if distance != 0 else 1.0

        p3d = vector(x_rot * scale, y_rot * scale, z_rot * scale)
        projected_3d.append(p3d)

    for idx, (i, j) in enumerate(edges):
        p1 = projected_3d[i]
        p2 = projected_3d[j]
        cylinders[idx].pos = p1
        cylinders[idx].axis = p2 - p1
