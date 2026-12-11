// Golden hour and sunset for one place and day (NOAA low-precision formulas, good to about 2 minutes).
// Returns minutes after local midnight in SAST (UTC+2): [sun at 6 degrees, sunset at -0.833 degrees].
export function sunTimes(y, m, d, lat = -26.6454, lon = 27.9726) {
  const rad = Math.PI / 180, n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1);
  const eqt = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const noon = 720 - 4 * lon - eqt + 120;
  const at = h => noon + 4 * Math.acos((Math.sin(h * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec))) / rad;
  return [at(6), at(-.833)];
}
export const hhmm = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.round(t % 60) % 60).padStart(2, '0')}`;
