// Solar position for Muttukadu, Chennai. Low-precision NOAA method, good to a fraction of a degree.
import * as THREE from 'three';

const LAT = 12.82, LON = 80.25, IST_MERIDIAN = 82.5;
const rad = Math.PI / 180;

export function sunAt(date, minutes) {
  const day = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 864e5);
  const g = (2 * Math.PI / 365) * (day - 1 + (minutes / 60 - 12) / 24);
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const hour = ((minutes + eqTime + 4 * (LON - IST_MERIDIAN)) / 4 - 180) * rad;
  const lat = LAT * rad;
  const up = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(hour);
  const east = -Math.cos(decl) * Math.sin(hour);
  const north = Math.cos(lat) * Math.sin(decl) - Math.sin(lat) * Math.cos(decl) * Math.cos(hour);
  // Model axes: +z is east (the sea), +x is north.
  return { dir: new THREE.Vector3(north, up, east), altitude: Math.asin(up) / rad };
}

// Minutes of the day when direct sun reaches a point, as [start, end] ranges.
export function sunWindows(date, point, blockers) {
  const ray = new THREE.Raycaster();
  const out = [];
  for (let m = 300; m <= 1140; m += 5) {
    const s = sunAt(date, m);
    let lit = false;
    if (s.altitude > 0.5) {
      ray.set(point, s.dir);
      lit = ray.intersectObjects(blockers, false).length === 0;
    }
    const open = out.length && out[out.length - 1][1] === m - 5;
    if (lit && open) out[out.length - 1][1] = m;
    else if (lit) out.push([m, m]);
  }
  return out.filter(([a, b]) => b > a);
}
