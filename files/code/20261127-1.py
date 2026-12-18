from vpython import *

START_ROWS = 9
START_COLS = 11
MAX_ROWS = 25
MAX_COLS = 35
SPEED = 60
WAIT = 1.5
NEXT_WAIT = 2

scene.title = "VPython 無限迷宮"
scene.width = 800
scene.height = 600
scene.background = color.white
scene.forward = vec(0, 0.6, -1)

DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]

def pos_of(r, c):
    return vec(c, -r, 0)

def make_grid(rows, cols, value):
    g = []
    for r in range(rows):
        row = []
        for c in range(cols):
            row.append(value)
        g.append(row)
    return g

def make_maze(rows, cols):
    grid = make_grid(rows, cols, 1)
    stack = [[1, 1]]
    grid[1][1] = 0
    while len(stack) > 0:
        cur = stack[len(stack) - 1]
        r = cur[0]
        c = cur[1]
        neighbors = []
        for d in DIRS:
            nr = r + d[0] * 2
            nc = c + d[1] * 2
            if nr > 0 and nr < rows - 1 and nc > 0 and nc < cols - 1 and grid[nr][nc] == 1:
                neighbors.append([nr, nc, d[0], d[1]])
        if len(neighbors) > 0:
            pick = neighbors[int(random() * len(neighbors))]
            grid[r + pick[2]][c + pick[3]] = 0
            grid[pick[0]][pick[1]] = 0
            stack.append([pick[0], pick[1]])
        else:
            stack.pop()
    return grid

ball = None
step = 0
level = 1
rows = START_ROWS
cols = START_COLS

def show_caption(text):
    scene.caption = "\n第 " + str(level) + " 關（" + str(rows) + " x " + str(cols) + "）　" + text

def move_to(r, c):
    global step
    target = pos_of(r, c)
    begin = vec(ball.pos.x, ball.pos.y, ball.pos.z)
    for i in range(1, 11):
        rate(SPEED)
        ball.pos = begin + (target - begin) * i / 10
    step = step + 1
    print(step)
    show_caption("步數：" + str(step))

while True:
    maze = make_maze(rows, cols)
    goal_r = rows - 2
    goal_c = cols - 2
    objects = []

    scene.center = vec((cols - 1) / 2, -(rows - 1) / 2, 0)
    scene.range = max(rows, cols) * 0.6

    objects.append(box(pos=vec((cols - 1) / 2, -(rows - 1) / 2, -0.55),
                       size=vec(cols, rows, 0.1), color=color.white))
    for r in range(rows):
        for c in range(cols):
            if maze[r][c] == 1:
                objects.append(box(pos=pos_of(r, c), size=vec(1, 1, 1),
                                   color=vec(0.1, 0.1, 0.1)))
    objects.append(box(pos=pos_of(goal_r, goal_c) + vec(0, 0, -0.45),
                       size=vec(0.9, 0.9, 0.05), color=color.green))
    ball = sphere(pos=pos_of(1, 1), radius=0.3, color=color.red,
                  make_trail=False, trail_radius=0.12)
    objects.append(ball)

    print("===== 第 " + str(level) + " 關 =====")
    show_caption("準備中…")
    sleep(WAIT)

    ball.make_trail = True
    step = 0
    visited = make_grid(rows, cols, False)
    visited[1][1] = True
    path = [[1, 1]]

    while len(path) > 0:
        cur = path[len(path) - 1]
        r = cur[0]
        c = cur[1]
        if r == goal_r and c == goal_c:
            break
        moved = False
        for d in DIRS:
            nr = r + d[0]
            nc = c + d[1]
            if maze[nr][nc] == 0 and not visited[nr][nc]:
                visited[nr][nc] = True
                move_to(nr, nc)
                path.append([nr, nc])
                moved = True
                break
        if not moved:
            path.pop()
            if len(path) > 0:
                back = path[len(path) - 1]
                move_to(back[0], back[1])

    print("win")
    print("use " + str(step) + " steps")
    show_caption("過關！用了 " + str(step) + " 步　→ 準備下一關")
    sleep(NEXT_WAIT)

    ball.clear_trail()
    for obj in objects:
        obj.visible = False

    level = level + 1
    rows = min(rows + 2, MAX_ROWS)
    cols = min(cols + 2, MAX_COLS)
