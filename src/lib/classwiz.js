// The ClassWiz-inspired tools are deliberately bounded numerical prototypes.
// They are not a bit-for-bit emulation of a physical calculator.
import * as math from 'mathjs';
import { compileExpression, formatNumber, realNumber, solvePolynomial } from './math.js';

// A separate parser preserves the digits of decimal literals; converting the
// already-rounded JS Number to a fraction can silently invent e.g. 1/3.
const exactParser = math.create(math.all, { number:'BigNumber', precision:80 });

export function finite(value, label = 'Value') {
  if ((typeof value === 'string' && !value.trim()) || value === null || value === undefined) throw new Error(`${label} is required.`);
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error(`${label} must be a finite number.`);
  return number;
}
function integer(value, label, min, max) {
  const n = finite(value, label);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${label} must be an integer from ${min} to ${max}.`);
  return n;
}

// Exact rational output for expressions containing only rational arithmetic.
// Functions, constants, variables and complex results are intentionally not
// guessed from their floating-point approximations.
export function exactFraction(expression) {
  const source = String(expression || '').trim().replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3');
  if (!source || source.length > 512) throw new Error('Exact fraction is unavailable for this expression.');
  let node;
  try { node = exactParser.parse(source); } catch { throw new Error('Exact fraction is unavailable for this expression.'); }
  let count = 0;
  function visit(part) {
    if (++count > 200) throw new Error('Expression is too complex.');
    if (part.type === 'ConstantNode') {
      const v=part.value;
      if (math.isBigNumber(v)) {
        if (!v.isFinite() || Math.abs(v.e)>50 || v.sd()>50) throw new Error('Exact fraction is too large.');
        return math.fraction(v.toFixed());
      }
      if (typeof v === 'number' && Number.isFinite(v)) return math.fraction(String(v));
      throw new Error('Exact fraction is available for rational arithmetic only.');
    }
    if (part.type === 'ParenthesisNode') return visit(part.content);
    if (part.type !== 'OperatorNode') throw new Error('Exact fraction is available for rational arithmetic only.');
    const args = part.args.map(visit);
    if (args.length === 1 && part.op === '-') return math.unaryMinus(args[0]);
    if (args.length === 1 && part.op === '+') return args[0];
    if (args.length !== 2) throw new Error('Exact fraction is available for rational arithmetic only.');
    let result;
    if (part.op === '+') result = math.add(args[0], args[1]);
    else if (part.op === '-') result = math.subtract(args[0], args[1]);
    else if (part.op === '*') result = math.multiply(args[0], args[1]);
    else if (part.op === '/') result = math.divide(args[0], args[1]);
    else if (part.op === '^') {
      const exponent = Number(args[1]);
      if (!Number.isInteger(exponent) || Math.abs(exponent) > 20) throw new Error('Exact fraction is available for small integer powers only.');
      result = math.pow(args[0], exponent);
    } else throw new Error('Exact fraction is available for rational arithmetic only.');
    if (!math.isFraction(result) || String(result.n).length > 50 || String(result.d).length > 50) throw new Error('Exact fraction is too large.');
    return result;
  }
  try { return visit(node).toFraction(); }
  catch (e) { throw new Error(e.message || 'Exact fraction is unavailable.'); }
}

function parseBase(value, base) {
  const raw = String(value ?? '').trim().toUpperCase();
  if (!/^[+-]?[0-9A-Z]+$/.test(raw) || raw.replace(/^[+-]/, '').length > 128) throw new Error('Enter an integer of at most 128 digits.');
  const sign = raw.startsWith('-') ? -1n : 1n;
  let number = 0n;
  for (const char of raw.replace(/^[+-]/, '')) {
    const digit = parseInt(char, 36);
    if (digit >= base) throw new Error(`Digit ${char} is not valid in base ${base}.`);
    number = number * BigInt(base) + BigInt(digit);
  }
  return number * sign;
}
function printBase(value, base) {
  return (value < 0n ? '-' : '') + (value < 0n ? -value : value).toString(base).toUpperCase();
}
export function baseCalculate({ a, b, base, operation }) {
  const radix = Number(base);
  if (![2, 8, 10, 16].includes(radix)) throw new Error('Choose binary, octal, decimal, or hexadecimal.');
  const x = parseBase(a, radix), y = parseBase(b, radix);
  let result;
  if (operation === '+') result = x + y;
  else if (operation === '-') result = x - y;
  else if (operation === '*') result = x * y;
  else if (operation === '/') { if (y === 0n) throw new Error('Cannot divide by zero.'); result = x / y; }
  else if (operation === 'AND') result = x & y;
  else if (operation === 'OR') result = x | y;
  else if (operation === 'XOR') result = x ^ y;
  else throw new Error('Choose an operation.');
  return { bin: printBase(result, 2), oct: printBase(result, 8), dec: printBase(result, 10), hex: printBase(result, 16) };
}

function numericMatrix(matrix) {
  if (!Array.isArray(matrix) || matrix.length < 2 || matrix.length > 4 || matrix.some(row => !Array.isArray(row) || row.length !== matrix.length)) throw new Error('Use a square matrix from 2×2 to 4×4.');
  return matrix.map((row, r) => row.map((value, c) => finite(value, `Cell ${r + 1},${c + 1}`)));
}
export function matrixOperation(a, b, operation) {
  const A = numericMatrix(a);
  const B = ['add', 'subtract', 'multiply'].includes(operation) ? numericMatrix(b) : null;
  if (B && A.length !== B.length) throw new Error('Matrices must have matching sizes.');
  try {
    let result;
    if (operation === 'add') result = math.add(A, B);
    else if (operation === 'subtract') result = math.subtract(A, B);
    else if (operation === 'multiply') result = math.multiply(A, B);
    else if (operation === 'transpose') result = math.transpose(A);
    else if (operation === 'determinant') result = math.det(A);
    else if (operation === 'inverse') result = math.inv(A);
    else throw new Error('Choose a matrix operation.');
    const values = Array.isArray(result) ? result.flat() : [result];
    if (!values.every(v => typeof v === 'number' && Number.isFinite(v))) throw new Error('The result is outside the numerical range.');
    return result;
  } catch (error) {
    if (/singular|zero pivot|Cannot calculate inverse/i.test(error.message)) throw new Error('Matrix A is singular and has no inverse.');
    throw error;
  }
}

export function vectorOperation(a, b, operation, angleMode = 'DEG') {
  if (!Array.isArray(a) || !Array.isArray(b) || ![2, 3].includes(a.length) || a.length !== b.length) throw new Error('Use matching 2D or 3D vectors.');
  const A = a.map((v, i) => finite(v, `A${i + 1}`));
  const B = operation === 'magnitude' ? [] : b.map((v, i) => finite(v, `B${i + 1}`));
  const dot = operation === 'magnitude' ? 0 : A.reduce((sum, n, i) => sum + n * B[i], 0);
  let result;
  if (operation === 'add') result = A.map((n, i) => n + B[i]);
  else if (operation === 'subtract') result = A.map((n, i) => n - B[i]);
  else if (operation === 'dot') result = dot;
  else if (operation === 'magnitude') result = Math.hypot(...A);
  else if (operation === 'cross') {
    if (A.length !== 3) throw new Error('Cross product is available for 3D vectors.');
    result = [A[1]*B[2]-A[2]*B[1], A[2]*B[0]-A[0]*B[2], A[0]*B[1]-A[1]*B[0]];
  } else if (operation === 'angle') {
    // Scaling first avoids overflowing or underflowing a vector magnitude.
    const unit = vector => {
      const scale=Math.max(...vector.map(Math.abs));
      if (!scale) throw new Error('The angle of a zero vector is undefined.');
      const scaled=vector.map(v=>v/scale), magnitude=Math.hypot(...scaled);
      return scaled.map(v=>v/magnitude);
    };
    const uA=unit(A), uB=unit(B), dotUnit=uA.reduce((sum,n,i)=>sum+n*uB[i],0);
    const crossMagnitude=uA.length===2 ? Math.abs(uA[0]*uB[1]-uA[1]*uB[0]) : Math.hypot(uA[1]*uB[2]-uA[2]*uB[1],uA[2]*uB[0]-uA[0]*uB[2],uA[0]*uB[1]-uA[1]*uB[0]);
    result = Math.atan2(crossMagnitude,dotUnit) * (angleMode === 'DEG' ? 180 / Math.PI : 1);
  } else throw new Error('Choose a vector operation.');
  if (!(Array.isArray(result) ? result : [result]).every(Number.isFinite)) throw new Error('The result is outside the numerical range.');
  return result;
}

export function parseNumberList(text) {
  const parts = String(text ?? '').trim().split(/[\s,;]+/).filter(Boolean);
  if (!parts.length || parts.length > 1000) throw new Error('Enter between 1 and 1000 numbers.');
  return parts.map((v, i) => finite(v, `Value ${i + 1}`));
}
export function statistics(values) {
  if (!Array.isArray(values) || values.length < 1 || values.length > 1000) throw new Error('Enter between 1 and 1000 numbers.');
  let mean = 0, m2 = 0, sum = 0;
  values.forEach((v, i) => { const x = finite(v, `Value ${i + 1}`); sum += x; const delta = x - mean; mean += delta / (i + 1); m2 += delta * (x - mean); });
  if (![sum, mean, m2].every(Number.isFinite)) throw new Error('The result is outside the numerical range.');
  const sorted = values.map(Number).sort((a,b) => a-b), n = values.length;
  return { n, sum, mean, populationSD: Math.sqrt(Math.max(0, m2) / n), sampleSD: n > 1 ? Math.sqrt(Math.max(0, m2) / (n - 1)) : null, min: sorted[0], max: sorted[n - 1], median: n % 2 ? sorted[(n - 1)/2] : (sorted[n/2 - 1] + sorted[n/2]) / 2 };
}
export function linearRegression(pairs) {
  if (!Array.isArray(pairs) || pairs.length < 2 || pairs.length > 1000) throw new Error('Enter 2 to 1000 x, y pairs.');
  let mx=0, my=0, sxx=0, syy=0, sxy=0;
  pairs.forEach((pair, i) => {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Use one x, y pair per line.');
    const x=finite(pair[0], `x${i+1}`), y=finite(pair[1], `y${i+1}`), n=i+1;
    const dx=x-mx, dy=y-my; mx+=dx/n; my+=dy/n; sxx+=dx*(x-mx); syy+=dy*(y-my); sxy+=dx*(y-my);
  });
  if (![mx,my,sxx,syy,sxy].every(Number.isFinite)) throw new Error('The result is outside the numerical range.');
  if (sxx === 0) throw new Error('Regression requires at least two different x values.');
  const slope=sxy/sxx, intercept=my-slope*mx;
  if (![slope,intercept].every(Number.isFinite)) throw new Error('The result is outside the numerical range.');
  return { n:pairs.length, slope, intercept, correlation:syy > 0 ? Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx) / Math.sqrt(syy))) : null };
}
export function parsePairs(text) {
  const lines = String(text ?? '').trim().split(/\n+/).map(line => line.trim()).filter(Boolean);
  return lines.map((line, i) => {
    const parts = line.split(/[,;\s]+/).filter(Boolean);
    if (parts.length !== 2) throw new Error(`Line ${i+1} needs an x, y pair.`);
    return parts.map((v, j) => finite(v, j ? `y${i+1}` : `x${i+1}`));
  });
}

// The upper normal tail. A continued fraction for the Mills ratio avoids
// subtracting two nearly-equal numbers in the far tails (e.g. P(9 < Z < 10)).
function normalTail(z) {
  if (z < 3) return 0.5 * (1 - math.erf(z / Math.SQRT2));
  if (z === Infinity) return 0;
  let fraction=0;
  for (let n=60;n>=1;n--) fraction=n/(z+fraction);
  return Math.exp(-z*z/2) / Math.sqrt(2*Math.PI) / (z+fraction);
}
function normalCDF(z) { return z < 0 ? normalTail(-z) : 1-normalTail(z); }
function normalInterval(lower,upper) {
  if (lower>=3) return Math.max(0, normalTail(lower)-normalTail(upper));
  if (upper<=-3) return Math.max(0, normalTail(-upper)-normalTail(-lower));
  return Math.max(0, Math.min(1, 0.5 * (math.erf(upper / Math.SQRT2)-math.erf(lower / Math.SQRT2))));
}
function zScore(x, mean, sigma) {
  const difference=x-mean;
  return Number.isFinite(difference) ? difference/sigma : x/sigma-mean/sigma;
}
// Peter J. Acklam's rational approximation, followed by one correction where safe.
export function inverseNormal(p) {
  p = finite(p, 'Probability');
  if (!(p > 0 && p < 1)) throw new Error('Probability must be between 0 and 1, excluding the endpoints.');
  const a=[-3.969683028665376e1,2.209460984245205e2,-2.759285104469687e2,1.383577518672690e2,-3.066479806614716e1,2.506628277459239];
  const b=[-5.447609879822406e1,1.615858368580409e2,-1.556989798598866e2,6.680131188771972e1,-1.328068155288572e1];
  const c=[-7.784894002430293e-3,-3.223964580411365e-1,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783];
  const d=[7.784695709041462e-3,3.224671290700398e-1,2.445134137142996,3.754408661907416];
  let x, q, r;
  if (p < 0.02425) { q=Math.sqrt(-2*Math.log(p)); x=(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  else if (p > 1-0.02425) { q=Math.sqrt(-2*Math.log1p(-p)); x=-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  else { q=p-.5; r=q*q; x=(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1); }
  if (p > 1e-10 && p < 1-1e-10) {
    const pdf=Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
    const error=x<0 ? normalCDF(x)-p : (1-p)-normalTail(x);
    x -= error/pdf;
  }
  return x;
}
function logFactorials(n) { const list=[0]; for(let i=1;i<=n;i++) list.push(list[i-1]+Math.log(i)); return list; }
export function distributionValue(type, data) {
  if (type.startsWith('normal') || type === 'inverse-normal') {
    const mean=finite(data.mean,'Mean'), sigma=finite(data.sigma,'Standard deviation');
    if (sigma <= 0) throw new Error('Standard deviation must be positive.');
    if (type === 'normal-pd') {
      const x=finite(data.x,'x'), z=zScore(x,mean,sigma);
      const density=Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)/sigma;
      if (!Number.isFinite(density)) throw new Error('The result is outside the numerical range.');
      return density;
    }
    if (type === 'normal-cd') {
      const lower=finite(data.lower,'Lower bound'), upper=finite(data.upper,'Upper bound');
      if (upper < lower) throw new Error('Upper bound must not be less than lower bound.');
      return normalInterval(zScore(lower,mean,sigma),zScore(upper,mean,sigma));
    }
    if (type === 'inverse-normal') {
      const value=mean+sigma*inverseNormal(data.p);
      if (!Number.isFinite(value)) throw new Error('The result is outside the numerical range.');
      return value;
    }
  }
  if (type.startsWith('binomial')) {
    const n=integer(data.n,'n',0,1000), k=integer(data.k,'x',0,1000), p=finite(data.p,'Probability');
    if (p<0 || p>1) throw new Error('Probability must be between 0 and 1.');
    const logs=logFactorials(n);
    const pmf = i => i>n ? 0 : p===0 ? (i===0 ? 1 : 0) : p===1 ? (i===n ? 1 : 0) : Math.exp(logs[n]-logs[i]-logs[n-i]+i*Math.log(p)+(n-i)*Math.log1p(-p));
    if (type === 'binomial-pd') return pmf(k);
    if (type === 'binomial-cd') { let sum=0; for(let i=0;i<=Math.min(k,n);i++) sum+=pmf(i); return Math.min(1,sum); }
  }
  if (type.startsWith('poisson')) {
    const lambda=finite(data.lambda,'Mean λ'), k=integer(data.k,'x',0,5000);
    if (lambda<0 || lambda>1000) throw new Error('Mean λ must be between 0 and 1000.');
    const logs=logFactorials(k);
    const pmf=i => lambda===0 ? (i===0 ? 1 : 0) : Math.exp(-lambda+i*Math.log(lambda)-logs[i]);
    if (type === 'poisson-pd') return pmf(k);
    if (type === 'poisson-cd') { let sum=0; for(let i=0;i<=k;i++) sum+=pmf(i); return Math.min(1,sum); }
  }
  throw new Error('Choose a supported distribution.');
}

function functionOfX(source, angleMode = 'RAD', extra = {}) {
  const fn = compileExpression(source, { variables: ['x', ...Object.keys(extra)], angleMode });
  return x => {
    const value = realNumber(fn({ ...extra, x }));
    if (!Number.isFinite(value)) throw new Error('The function is not finite at a sampled point.');
    return value;
  };
}
export function numberTable({ f, g = '', start, end, step, angleMode = 'RAD' }) {
  const from=finite(start,'Start'), to=finite(end,'End'), increment=finite(step,'Step');
  if (!increment || (to-from)*increment < 0 || from+increment===from) throw new Error('Choose a nonzero step that moves from start toward end.');
  const count=Math.floor((to-from)/increment + 1e-10)+1;
  if (!Number.isFinite(count) || count<1 || count>100) throw new Error('Choose a range with at most 100 rows.');
  const fFn=functionOfX(f,angleMode), gFn=g.trim() ? functionOfX(g,angleMode) : null;
  const safe=(fn,x)=>{ try { return fn(x); } catch { return null; } };
  return Array.from({length:count},(_,i)=>{ const x=from+i*increment; return {x, f:safe(fFn,x), g:gFn ? safe(gFn,x) : null}; });
}
export function numericalTool({ kind, expression, point, lower, upper, angleMode = 'RAD' }) {
  const f=functionOfX(expression,angleMode);
  if (kind === 'derivative') {
    const x=finite(point,'x'), h=Math.cbrt(Number.EPSILON)*Math.max(1,Math.abs(x));
    const value=(f(x+h)-f(x-h))/(2*h);
    if (!Number.isFinite(value)) throw new Error('Could not estimate the derivative.');
    return value;
  }
  if (kind === 'integral') {
    let a=finite(lower,'Lower bound'), b=finite(upper,'Upper bound');
    if (a===b) return 0;
    let sign=1; if(a>b){[a,b]=[b,a]; sign=-1;}
    function simpson(n) { const h=(b-a)/n; let sum=f(a)+f(b); for(let i=1;i<n;i++) sum+=(i%2 ? 4 : 2)*f(a+i*h); return sum*h/3; }
    let before=simpson(32);
    for(let n=64;n<=8192;n*=2) { const after=simpson(n); if(!Number.isFinite(after)) throw new Error('The integral is not finite.'); if(Math.abs(after-before)<=1e-8*(1+Math.abs(after))) return sign*(after+(after-before)/15); before=after; }
    throw new Error('The integral did not converge. Check the interval for discontinuities.');
  }
  if (kind === 'sum') {
    const a=integer(lower,'Start',-10000,10000), b=integer(upper,'End',-10000,10000);
    if (b<a || b-a>10000) throw new Error('Use an increasing range of at most 10001 integers.');
    let sum=0, correction=0;
    for(let x=a;x<=b;x++) { const term=f(x)-correction, next=sum+term; correction=(next-sum)-term; sum=next; }
    if (!Number.isFinite(sum)) throw new Error('The sum is outside the numerical range.');
    return sum;
  }
  throw new Error('Choose a numerical tool.');
}
export function numericalSolve(equation, initial, angleMode = 'RAD') {
  const sides=String(equation ?? '').split('=');
  if (sides.length>2 || sides.some(s=>!s.trim())) throw new Error('Enter an expression or equation in x.');
  const f=functionOfX(sides.length===2 ? `(${sides[0]})-(${sides[1]})` : sides[0], angleMode);
  let x=finite(initial,'Initial guess');
  for(let i=0;i<80;i++) {
    const y=f(x);
    if (y===0) return { root:x, residual:y };
    const h=Math.cbrt(Number.EPSILON)*Math.max(1,Math.abs(x));
    const derivative=(f(x+h)-f(x-h))/(2*h);
    if (!Number.isFinite(derivative) || derivative===0) throw new Error('Slope is too small. Try another initial guess.');
    const step=y/derivative, next=x-step;
    if (!Number.isFinite(next) || Math.abs(next)>1e100) throw new Error('The solver diverged. Try another initial guess.');
    // An absolute residual alone is misleading: e.g. 1e-12*(x-2) at x=1
    // is small but not a root. Require a small Newton step instead.
    if (Math.abs(step)<=1e-10*Math.max(1,Math.abs(next))) return {root:next,residual:f(next)};
    x=next;
  }
  throw new Error('No convergence. Try another initial guess.');
}
export function solveSystem(rows) {
  if (!Array.isArray(rows) || rows.length<2 || rows.length>4 || rows.some(row=>!Array.isArray(row) || row.length!==rows.length+1)) throw new Error('Use a system of 2 to 4 equations.');
  const values=rows.map((row,r)=>row.map((v,c)=>finite(v,`Coefficient ${r+1},${c+1}`))), n=values.length;
  const singular=() => new Error('No unique solution, or the system is numerically singular.');
  // Normalize each equation, then use partial pivoting. Explicitly reject a
  // missing/near-zero pivot: some libraries return one arbitrary solution for
  // a consistent singular system, which would falsely imply uniqueness.
  const matrix=values.map(row=>{
    const scale=Math.max(...row.slice(0,n).map(Math.abs));
    if (!scale) throw singular();
    const scaled=row.map(v=>v/scale);
    if (!scaled.every(Number.isFinite)) throw singular();
    return scaled;
  });
  const tolerance=128*Number.EPSILON;
  for(let c=0;c<n;c++) {
    let pivot=c;
    for(let r=c+1;r<n;r++) if(Math.abs(matrix[r][c])>Math.abs(matrix[pivot][c])) pivot=r;
    if(Math.abs(matrix[pivot][c])<=tolerance) throw singular();
    [matrix[c],matrix[pivot]]=[matrix[pivot],matrix[c]];
    for(let r=c+1;r<n;r++) {
      const factor=matrix[r][c]/matrix[c][c];
      for(let j=c;j<=n;j++) matrix[r][j]-=factor*matrix[c][j];
    }
  }
  const result=Array(n).fill(0);
  for(let r=n-1;r>=0;r--) {
    let rhs=matrix[r][n];
    for(let c=r+1;c<n;c++) rhs-=matrix[r][c]*result[c];
    result[r]=rhs/matrix[r][r];
  }
  if(!result.every(Number.isFinite)) throw singular();
  return result;
}
export function ratioSolution({ a, b, c, d, form }) {
  const A=finite(a,'A'), B=finite(b,'B');
  if (B===0) throw new Error('B must not be zero in a ratio.');
  if (form === 'A:B=C:X') {
    const C=finite(c,'C');
    if (A===0) throw new Error(C===0 ? 'Any nonzero X satisfies this proportion.' : 'There is no solution.');
    const x=B*C/A;
    if (x===0) throw new Error('There is no solution with a nonzero ratio denominator.');
    if (!Number.isFinite(x)) throw new Error('The result is outside the numerical range.');
    return x;
  }
  if (form === 'A:B=X:D') {
    const D=finite(d,'D');
    if (D===0) throw new Error('D must not be zero in a ratio.');
    const x=A*D/B;
    if (!Number.isFinite(x)) throw new Error('The result is outside the numerical range.');
    return x;
  }
  throw new Error('Choose a proportion.');
}

// Linear/quadratic inequalities only; coefficients and endpoints are numeric.
export function quadraticInequality({ a, b, c, relation }) {
  const A=finite(a,'a'), B=finite(b,'b'), C=finite(c,'c');
  if (!['>','>=','<','<='].includes(relation)) throw new Error('Choose an inequality sign.');
  const greater=relation.startsWith('>'), inclusive=relation.length===2;
  const signMatches=value => greater ? value>0 : value<0;
  if (A===0 && B===0) return (signMatches(C) || (inclusive && C===0)) ? 'All real numbers' : 'No real solution';
  const solved=solvePolynomial(`(${A})*x^2+(${B})*x+(${C})=0`);
  const open=inclusive ? '[' : '(', close=inclusive ? ']' : ')';
  if (A===0) {
    const root=solved.roots[0], right=greater ? B>0 : B<0;
    return right ? `${open}${root}, ∞)` : `(−∞, ${root}${close}`;
  }
  if (solved.summary==='Two complex solutions') return signMatches(A) ? 'All real numbers' : 'No real solution';
  if (solved.roots.length===1) {
    const root=solved.roots[0];
    if (signMatches(A)) return inclusive ? 'All real numbers' : `(−∞, ${root}) ∪ (${root}, ∞)`;
    return inclusive ? `{${root}}` : 'No real solution';
  }
  const rawRoots=solved.rawRoots.slice().sort((x,y)=>x-y);
  if (rawRoots[0]===rawRoots[1]) throw new Error('The roots are too close for this numerical solver.');
  let roots=rawRoots.map(x=>formatNumber(x,12));
  if (roots[0]===roots[1]) roots=rawRoots.map(x=>formatNumber(x,17));
  return signMatches(A) ? `(−∞, ${roots[0]}${close} ∪ ${open}${roots[1]}, ∞)` : `${open}${roots[0]}, ${roots[1]}${close}`;
}
