export function dms(s) { const v = parseFloat(s), d = Math.floor(v / 1e4 + 1e-9), m = Math.floor((v - d * 1e4) / 100 + 1e-9); return d + m / 60 + (v - d * 1e4 - m * 100) / 3600; }
