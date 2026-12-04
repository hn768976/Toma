#!/usr/bin/env python3
"""Screen-space motion between two frames (px/frame at 898 px width), via ORB + homography."""
import sys, cv2, numpy as np
a, b, df = sys.argv[1], sys.argv[2], float(sys.argv[3])
def load(p):
    im = cv2.imread(p, cv2.IMREAD_GRAYSCALE)
    h, w = im.shape
    if abs(w / h - 898 / 506) > 0.01:
        nh = int(round(w * 506 / 898)); y0 = (h - nh) // 2; im = im[y0:y0 + nh]
    return cv2.resize(im, (898, 506), interpolation=cv2.INTER_AREA)
A, B = load(a), load(b)
orb = cv2.ORB_create(4000)
ka, da = orb.detectAndCompute(A, None); kb, db = orb.detectAndCompute(B, None)
m = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(da, db)
pa = np.float32([ka[x.queryIdx].pt for x in m]); pb = np.float32([kb[x.trainIdx].pt for x in m])
H, inl = cv2.findHomography(pa, pb, cv2.RANSAC, 2.0)
pts = np.float32([[449, 253], [100, 100], [800, 100], [100, 450], [800, 450]]).reshape(-1, 1, 2)
d = (cv2.perspectiveTransform(pts, H) - pts).reshape(-1, 2) / df
print("inliers", int(inl.sum()), "centre,TL,TR,BL,BR px/frame:", np.round(d, 2).tolist())
