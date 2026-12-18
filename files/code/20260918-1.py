from vpython import *

S1 = sphere(pos=vec(0, 0, 0), radius=2, color=color.cyan,opacity=1)

count = 0
while (count < 5):

   count = count + 1



while (True):
   rate(60)
   S1.pos.y =S1.pos.y + 0.1
   S1.radius =S1.radius + 0.01
   S1.opacity =S1.opacity - 0.01
