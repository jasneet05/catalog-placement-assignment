const fs = require('fs');

function charToVal(ch) {
  if (ch >= '0' && ch <= '9') return BigInt(ch.charCodeAt(0) - 48);
  if (ch >= 'a' && ch <= 'z') return BigInt(ch.charCodeAt(0) - 97 + 10);
  throw new Error('Unsupported digit: ' + ch);
}

function baseToBigInt(str, base) {
  const b = BigInt(base);
  let res = 0n;
  for (const chRaw of str) {
    const ch = chRaw.toLowerCase();
    const v = charToVal(ch);
    if (v >= b) throw new Error(`Digit ${ch} >= base ${base}`);
    res = res * b + v;
  }
  return res;
}

function absBig(n) { return n < 0n ? -n : n; }
function gcdBig(a,b) {
  a = absBig(a); b = absBig(b);
  while (b !== 0n) { const t = a % b; a = b; b = t; }
  return a;
}
function lcmBig(a,b) {
  if (a === 0n || b === 0n) return 0n;
  return absBig((a / gcdBig(a,b)) * b);
}

// read input file
const infile = process.argv[2] || 'input.json';
const text = fs.readFileSync(infile, 'utf8');
const data = JSON.parse(text);

const n = data.keys.n;
const k = data.keys.k;

// gather points, sort keys numerically to pick first k deterministically
const keys = Object.keys(data).filter(kc => kc !== 'keys').map(x => Number(x)).sort((a,b)=>a-b);

const points = [];
for (const x of keys) {
  const obj = data[String(x)];
  const base = Number(obj.base);
  const value = obj.value;
  const y = baseToBigInt(value, base);
  points.push({ x: BigInt(x), y });
}

if (points.length < k) {
  console.error('Not enough points in JSON vs k');
  process.exit(1);
}

const pts = points.slice(0, k);

// compute each term's denominator and numerator exactly:
// term_i = y_i * product_{j!=i} (-x_j) / product_{j!=i} (x_i - x_j)
const denoms = [];
const numerators = [];

for (let i = 0; i < k; i++) {
  let denom = 1n;
  let numer = pts[i].y; // BigInt
  for (let j = 0; j < k; j++) {
    if (i === j) continue;
    denom *= (pts[i].x - pts[j].x);       // (x_i - x_j)
    numer *= (-pts[j].x);                 // multiply by (-x_j)
  }
  denoms.push(denom);       // may be negative
  numerators.push(numer);   // may be negative
}

// find common denominator D = lcm(|denom_i|)
let D = 1n;
for (const d of denoms) {
  D = lcmBig(D, absBig(d));
}

// scale numerators to common denominator and sum
let totalNum = 0n;
for (let i = 0; i < k; i++) {
  const denom = denoms[i];
  const denomAbs = absBig(denom);
  const factor = D / denomAbs;   // integer
  // if denom < 0, flip sign of factor
  const signedFactor = denom < 0n ? -factor : factor;
  totalNum += numerators[i] * signedFactor;
}

// now c = totalNum / D (should be integer)
if (totalNum % D !== 0n) {
  console.warn('Warning: result is not an integer; returning rational as quotient');
}
const c = totalNum / D;

console.log('Decoded points used (first k):');
for (let i = 0; i < k; i++) {
  console.log(`x=${pts[i].x.toString()}  y=${pts[i].y.toString()}`);
}
console.log('Secret c =', c.toString());
