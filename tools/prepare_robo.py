#!/usr/bin/env python3
"""Prepare transparent sprite frames and remove painted pickups and animated machinery from Robo World map.
Requires Pillow, numpy and OpenCV. Coordinates are on the original supplied images.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parent.parent
out=root/'sprites'; out.mkdir(exist_ok=True)

def transparent(crop):
    # The supplied sheets are RGB, with a slightly noisy near-white background.
    # Keep only the connected sprite, not isolated dark speckles on the sheet.
    light=crop.min(axis=2).astype(np.int16)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(np.uint8(light < 220), 8)
    if len(stats) < 2: raise ValueError('Empty sprite')
    main=1+int(np.argmax(stats[1:,4]))
    silhouette=np.uint8(labels == main)
    silhouette=cv2.dilate(silhouette,np.ones((3,3),np.uint8),iterations=2)
    alpha=np.clip((250-light)*18,0,255).astype(np.uint8)*silhouette
    return Image.fromarray(np.dstack((crop,alpha)))

def frames(filename, prefix, rows, count, y_ranges):
    image=np.asarray(Image.open(root/filename).convert('RGB'))
    mask=np.uint8(np.min(image,axis=2)<220)
    _,_,stats,_=cv2.connectedComponentsWithStats(mask,8)
    groups=[]
    for (y0,y1), n in zip(y_ranges,count):
        candidates=[tuple(map(int,s[:4])) for s in stats[1:] if s[4]>600 and y0<=s[1]<y1]
        candidates=sorted(candidates,key=lambda b:b[0])
        if len(candidates)!=n: raise ValueError((filename,y0,len(candidates),n))
        groups.append(candidates)
    for row,boxes in zip(rows,groups):
        canvas_w=max(b[2] for b in boxes)+8; canvas_h=max(b[3] for b in boxes)+8
        for i,(x,y,w,h) in enumerate(boxes):
            crop=image[y-2:y+h+2,x-2:x+w+2].copy()
            frame=Image.new('RGBA',(canvas_w,canvas_h))
            tile=transparent(crop)
            frame.alpha_composite(tile,((canvas_w-tile.width)//2,canvas_h-tile.height))
            frame.save(out/f'{prefix}{row}_{i}.png', optimize=True)
# Both rows of the rotating coin form one continuous 22-frame sequence.
def coin_frames():
    image=np.asarray(Image.open(root/'sprite_roboCoin.png').convert('RGB'))
    _,_,stats,_=cv2.connectedComponentsWithStats(np.uint8(image.min(axis=2)<220),8)
    boxes=[]
    for lo,hi in [(70,150),(430,500)]:
        row=sorted([tuple(map(int,s[:4])) for s in stats[1:] if s[4]>600 and lo<=s[1]<hi])
        assert len(row)==11
        boxes+=row
    for i,(x,y,w,h) in enumerate(boxes):
        crop=image[y-2:y+h+2,x-2:x+w+2].copy()
        tile=transparent(crop); frame=Image.new('RGBA',(220,245))
        frame.alpha_composite(tile,((220-tile.width)//2,(245-tile.height)//2));frame.save(out/f'robo_coin_{i}.png', optimize=True)
coin_frames()
# Star rows are numbered continuously too; exclude the printed degree labels.
frames('sprite_roboStar.png','robo_star_row',['0','1','2'],[8,8,8],[(20,100),(300,350),(590,640)])
for row in range(3):
    for i in range(8): (out/f'robo_star_row{row}_{i}.png').rename(out/f'robo_star_{row*8+i}.png')
frames('sprite_robot1.png','robot1_',['right','left','death'],[9,9,9],[(135,165),(270,300),(850,930)])
# Eight spring poses share a baseline, while the three claw poses share a top anchor.
frames('пружина.png','robo_spring',[''],[8],[(140,500)])
def chain_frames():
    image=np.asarray(Image.open(root/'цепь.png').convert('RGBA'))
    for i,(left,right) in enumerate([(0,137),(137,280),(280,421)]):
        crop=image[:,left:right].copy()
        _,labels,stats,_=cv2.connectedComponentsWithStats(np.uint8(crop[:,:,3]>25),8)
        main=1+int(np.argmax(stats[1:,4]))
        silhouette=cv2.dilate(np.uint8(labels==main),np.ones((3,3),np.uint8),iterations=2)
        crop[:,:,3]*=silhouette
        x,y,w,h=map(int,stats[main,:4])
        tile=Image.fromarray(crop[max(0,y-2):min(crop.shape[0],y+h+2),max(0,x-2):min(crop.shape[1],x+w+2)])
        frame=Image.new('RGBA',(130,268));frame.alpha_composite(tile,((130-tile.width)//2,0))
        frame.save(out/f'robo_chain_{i}.png',optimize=True)
chain_frames()
coins=[(602,402),(663,402),(1217,163),(1281,163),(1438,586),(1500,586),
       (2079,225),(2145,225),(2463,682),(2529,682),(2730,340),(2792,340),(2856,340),
       (3312,484),(3378,484),(3446,484)]
stars=[(816,194),(1100,374),(2004,414),(2507,255),(3747,240)]
image=np.asarray(Image.open(root/'карта2.png').convert('RGB'))
mask=np.zeros(image.shape[:2],np.uint8)
for x,y in coins: cv2.ellipse(mask,(x,y),(26,30),0,0,360,255,-1)
for x,y in stars: cv2.ellipse(mask,(x,y),(34,34),0,0,360,255,-1)
# Inpaint the small collectibles first. For larger moving objects, interpolate
# the adjacent sky horizontally, avoiding smearing the dark platform/beam into it.
clean=cv2.inpaint(image,mask,5,cv2.INPAINT_TELEA)
def remove_horizontal(x0,y0,x1,y1):
    left=clean[y0:y1+1,x0-1].astype(np.float32)
    right=clean[y0:y1+1,x1+1].astype(np.float32)
    t=np.linspace(0,1,x1-x0+3,dtype=np.float32)[1:-1][None,:,None]
    patch=left[:,None,:]*(1-t)+right[:,None,:]*t
    # Feather the reconstruction into the background rather than leaving a box.
    patch=cv2.GaussianBlur(patch,(1,0),7)
    h,w=patch.shape[:2]
    xx=np.minimum(np.arange(w),np.arange(w)[::-1])[None,:]
    yy=np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]
    feather=np.clip(np.minimum(xx,yy)/8,0,1)[:,:,None]
    original=clean[y0:y1+1,x0:x1+1].astype(np.float32)
    clean[y0:y1+1,x0:x1+1]=np.uint8(original*(1-feather)+patch*feather)
for rect in [(1255,366,1390,475),(2140,422,2254,505)]:
    remove_horizontal(*rect)
for center in (508,2380,3724):
    remove_horizontal(center-32,48,center+32,128)
    remove_horizontal(center-78,104,center+78,230)
Image.fromarray(clean).save(out/'roboworld_map.png',optimize=True)
