import numpy as np
# Display-space additive flare model: sum of components, then hard clip to [0,1].
# Coordinates in frame-height units, centred on the frame centre (u right, v down).
BROAD = ['w_r','w_g','w_b','w_cx','w_cy','w_sx','w_sy','w_p',
         'g_r','g_g','g_b','g_s','g_asp','g_p',
         'c_a','c_r','c_g','c_b','c_s','c_asp','c_p',
         'd_r','d_g','d_b','d_sx','d_sy','d_edge',
         'f_r','f_g','f_b']
STREAK = ['s_r','s_g','s_b',
          'a_a','a_ang','a_w','a_len','a_hw','a_ha','a_tap','a_tapl',
          'b_a','b_ang','b_w','b_len','b_hw','b_ha',
          'r_a','r_dy','r_len','r_w']
NAMES = BROAD + STREAK

def ell(u, v, cx, cy, sx, sy, p, dia=0.0):
    qx, qy = (u-cx)/sx, (v-cy)/sy
    r = (1-dia)*np.sqrt(qx**2 + qy**2) + dia*(np.abs(qx) + np.abs(qy))  # dia: 0 ellipse .. 1 diamond
    return np.exp(-np.power(np.maximum(r, 1e-6), p))

def streak(u, v, ang, w, length, hw, ha, tap=0.0, tapl=0.1):
    ca, sa = np.cos(ang), np.sin(ang)
    al = u*ca + v*sa
    pe = -u*sa + v*ca
    ww = w*(1+tap*np.exp(-np.abs(al)/tapl))
    hh = hw*(1+tap*np.exp(-np.abs(al)/tapl))
    return np.exp(-np.abs(al)/length)*(np.exp(-(pe/ww)**2) + ha*np.exp(-np.abs(pe)/hh))

def parts(d, u, v):
    cd, wd = d.get('cdia', 0.0), d.get('cdia', 0.0) * d.get('wdia', 0.0)
    wash = ell(u, v, d['w_cx'], d['w_cy'], d['w_sx'], d['w_sy'], d['w_p'], wd)
    glow = ell(u, v, 0, 0, d['g_s']*d['g_asp'], d['g_s'], d['g_p'], wd)
    core = ell(u, v, 0, 0, d['c_s']*d['c_asp'], d['c_s'], d['c_p'], cd)
    rd = np.sqrt((u/d['d_sx'])**2 + (v/d['d_sy'])**2)
    disc = 1/(1+np.exp((rd-1)/max(d['d_edge'],1e-3)))
    sa = streak(u, v, d['a_ang'], d['a_w'], d['a_len'], d['a_hw'], d['a_ha'], d['a_tap'], d['a_tapl'])
    sb = streak(u, v, d['b_ang'], d['b_w'], d['b_len'], d['b_hw'], d['b_ha'])
    # anamorphic short bars (pairs above/below the horizontal axis)
    bars = (np.exp(-((v-d['r_dy'])/d['r_w'])**2) + np.exp(-((v+d['r_dy'])/d['r_w'])**2)) * np.exp(-(u/d['r_len'])**2)
    return wash, glow, core, disc, sa, sb, bars

def render(P, u, v, names=NAMES):
    d = dict(zip(names, P))
    wash, glow, core, disc, sa, sb, bars = parts(d, u, v)
    out = np.zeros(u.shape+(3,))
    for i, c in enumerate('rgb'):
        out[..., i] = (d['w_'+c]*wash + d['g_'+c]*glow + d['c_a']*d['c_'+c]*core + d['d_'+c]*disc
                       + d['s_'+c]*(d['a_a']*sa + d['b_a']*sb + d['r_a']*bars) + d['f_'+c])
    return np.clip(out, 0, 1)
