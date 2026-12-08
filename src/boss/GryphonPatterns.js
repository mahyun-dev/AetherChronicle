export const PATTERNS={
  "pulse": {
    "label": "황금 파동",
    "shape": "circle",
    "radius": 145,
    "inner": 0,
    "windup": 1000,
    "recovery": 1050,
    "multiplier": 0.95,
    "range": 175
  },
  "star": {
    "label": "별빛 낙하",
    "shape": "circle",
    "radius": 85,
    "inner": 0,
    "windup": 1150,
    "recovery": 950,
    "multiplier": 1.15,
    "range": 360
  },
  "halo": {
    "label": "천공의 고리",
    "shape": "ring",
    "radius": 245,
    "inner": 105,
    "windup": 1300,
    "recovery": 1000,
    "multiplier": 1.25,
    "range": 260
  }
};
export const PHASES=[["pulse","star"],["star","pulse","halo"],["halo","star","pulse","star"]];
export function phaseForHp(hp,max){const ratio=max>0?hp/max:0;return ratio<=.3?2:ratio<=.6?1:0}
export function insidePattern(pattern,cx,cy,x,y){const dx=x-cx,dy=y-cy,d2=dx*dx+dy*dy;return d2<=pattern.radius**2&&d2>=pattern.inner**2}
export function nextPattern(phase,index){const sequence=PHASES[Math.max(0,Math.min(2,phase))];return sequence[index%sequence.length]}
export function selectReward(pool,roll){if(!Array.isArray(pool)||!pool.length)return null;return pool[Math.max(0,Math.min(pool.length-1,Math.floor((Number.isFinite(roll)?roll:0)*pool.length)))]}
