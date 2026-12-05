from lib import Escena

def crear():
    e = Escena('bosque', 'Naturaleza', 'Bosque')
    e.piso('Tierra', tam=40)
    e.cielo('Bosque (amanecer)')
    verdes = ['#3f7a3a', '#2f6a34', '#4a8a40', '#37703a']
    e.disperso('pine', 26, 14, 36, escala=(0.9, 1.35), colores=['#2f5a36', '#27503a', '#355f3a'], color2='#5a4632', height=15, width=3, layers=5)
    e.disperso('tree', 22, 14, 36, escala=(0.9, 1.3), colores=verdes, color2='#5a4632', height=13, crown=4.4, trunk=0.8, puffs=4)
    e.disperso('log', 3, 12, 22, color='#6e5035', color2='#c9a56a', length=5, radius=0.55, pose='lying')
    e.disperso('rock', 9, 12, 34, escala=(0.8, 1.6), color='#8a8a82', size=2.4, squash=0.6, irreg=0.6, seed=7)
    e.disperso('bush', 14, 11, 32, escala=(0.8, 1.3), colores=['#3f7a3a', '#2f6a34', '#5a8a3a'], width=2.8, height=1.6, masses=5)
    e.disperso('flower', 8, 11, 24, escala=(0.9, 1.3), colores=['#f2c230', '#f4f0e6', '#8a4bd6'], color2='#4f7a3a', height=1.4, head=0.45, petals=6)
    e.camaras_base(general=((0, -60, 26), (0, 4, 3), 46), esquina=((40, -42, 24), (0, 4, 3), 48), extra=[('Entre los árboles', (-9, -8, 3.4), (8, 16, 5), 56)])
    return e
