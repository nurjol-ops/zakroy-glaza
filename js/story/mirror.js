// Мама в зеркале ванной и в зеркале Лидиной комнаты, пока играем за неё
const PARTS = ['momBody', 'momFace', 'momEyeL', 'momEyeR'], EYE = { side: .0325, up: 1.5685, out: .1195 }, BEHIND = .06;
export function reflectMother(g) {
  const P = g.props; for (const n of PARTS) { P[n].seen({ mirror: true }); P[n].visible = true; P[n].lift = 1.8; }
  return g.every(0, () => {
    const p = g.player, turn = p.yaw + Math.PI, s = Math.sin(turn), c = Math.cos(turn), x = p.x - s * BEHIND, z = p.z - c * BEHIND;
    for (const n of PARTS.slice(0, 2)) { P[n].position.set(x, 0, z); P[n].rotation.set(0, turn, 0); }
    PARTS.slice(2).forEach((n, i) => { const k = (i ? 1 : -1) * EYE.side; P[n].position.set(x + c * k + s * EYE.out, EYE.up, z - s * k + c * EYE.out); P[n].rotation.set(p.pitch, turn, 0, 'YXZ'); });
  });
}
