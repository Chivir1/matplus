import * as math from 'mathjs';

const allowedFunctions = new Set([
  'sin','cos','tan','asin','acos','atan','sinh','cosh','tanh',
  'sqrt','cbrt','abs','log','log10','exp','floor','ceil','round','sign',
  'factorial','nthRoot','min','max','conj','re','im','arg'
]);
const allowedConstants = new Set(['pi','e','i','Infinity','ans','Ans']);
const allowedNodeTypes = new Set(['ConstantNode','SymbolNode','ParenthesisNode','OperatorNode','FunctionNode']);
const allowedOperators = new Set(['+','-','*','/','^','!','%']);

export function normalizeExpression(expression) {
  return String(expression ?? '')
    .trim()
    .replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-')
    .replace(/π/g, 'pi').replace(/√\s*\(/g, 'sqrt(')
    .replace(/²/g, '^2').replace(/³/g, '^3')
    .replace(/\bln\s*\(/gi, 'log(');
}

export function cleanGraphExpression(expression, dimension = 2) {
  const normalized = normalizeExpression(expression);
  // Accept convenient explicit prefixes, but do not claim implicit equation support.
  const prefix = dimension === 3 ? /^\s*(?:z|f\s*\(\s*x\s*,\s*y\s*\))\s*=\s*/i : /^\s*(?:y|f\s*\(\s*x\s*\)|g\s*\(\s*x\s*\))\s*=\s*/i;
  return normalized.replace(prefix, '');
}

function trigScope(angleMode) {
  const factor = angleMode === 'DEG' ? Math.PI / 180 : 1;
  return {
    sin: (x) => math.sin(math.multiply(x, factor)),
    cos: (x) => math.cos(math.multiply(x, factor)),
    tan: (x) => math.tan(math.multiply(x, factor)),
    asin: (x) => math.divide(math.asin(x), factor),
    acos: (x) => math.divide(math.acos(x), factor),
    atan: (x) => math.divide(math.atan(x), factor),
    arg: (x) => math.divide(math.arg(x), factor),
  };
}

export function compileExpression(expression, { variables = [], angleMode = 'RAD' } = {}) {
  const source = normalizeExpression(expression);
  if (!source) throw new Error('Enter an expression to get started.');
  if (source.length > 512) throw new Error('Expression is too long.');
  let node;
  try { node = math.parse(source); }
  catch { throw new Error('Check the expression and try again.'); }
  let count = 0;
  node.traverse((part) => {
    count += 1;
    if (count > 200) throw new Error('Expression is too complex.');
    if (!allowedNodeTypes.has(part.type)) throw new Error('That expression is not supported.');
    if (part.type === 'OperatorNode' && !allowedOperators.has(part.op)) throw new Error('That operator is not supported.');
    if (part.type === 'FunctionNode' && (part.fn.type !== 'SymbolNode' || !allowedFunctions.has(part.fn.name))) {
      throw new Error('Unknown function. Try sin, cos, sqrt or log10.');
    }
    if (part.type === 'SymbolNode' && !allowedConstants.has(part.name) && !allowedFunctions.has(part.name) && !variables.includes(part.name)) {
      throw new Error(`Unknown variable “${part.name}”.`);
    }
  });
  const compiled = node.compile();
  return (scope = {}) => compiled.evaluate({ ...trigScope(angleMode), ans: 0, Ans: 0, ...scope });
}

export function evaluateExpression(expression, { angleMode = 'RAD', ans = 0, variables = {} } = {}) {
  const stored = value => value && typeof value === 'object' && Number.isFinite(value.re) && Number.isFinite(value.im)
    ? math.complex(value.re, value.im) : (typeof value === 'number' && Number.isFinite(value) ? value : 0);
  const answer = stored(ans);
  const scope = {};
  for (const [name, variable] of Object.entries(variables || {})) {
    if (/^(A|B|C|D|E|F|M|x|y)$/.test(name)) scope[name] = stored(variable);
  }
  const value = compileExpression(expression, { angleMode, variables: Object.keys(scope) })({ ...scope, ans: answer, Ans: answer });
  if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('Result is undefined.');
  if (math.isComplex(value) && (!Number.isFinite(value.re) || !Number.isFinite(value.im))) throw new Error('Result is undefined.');
  return value;
}

export function realNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  if (math.isComplex(value)) return value.im === 0 && Number.isFinite(value.re) ? value.re : NaN;
  try { const n = Number(value); return Number.isFinite(n) ? n : NaN; } catch { return NaN; }
}

export function formatNumber(value, precision = 10) {
  if (value === null || value === undefined) return '—';
  try {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return 'Undefined';
      if (Object.is(value, -0)) return '0';
    }
    return math.format(value, { precision, notation: 'auto', lowerExp: -6, upperExp: 10 });
  } catch { return String(value); }
}

export function storableAnswer(value) {
  if (math.isComplex(value) && Number.isFinite(value.re) && Number.isFinite(value.im)) return {re:value.re, im:value.im};
  const n = realNumber(value);
  return Number.isFinite(n) ? n : null;
}

function polyAdd(a,b,sign=1) { return [0,1,2].map(i => (a[i] ?? 0) + sign * (b[i] ?? 0)); }
function polyMultiply(a,b) {
  const result = [0,0,0,0,0];
  a.forEach((x,i) => b.forEach((y,j) => { result[i+j] += x*y; }));
  if (result[3] !== 0 || result[4] !== 0) throw new Error('Only equations up to degree 2 are supported for now.');
  return result.slice(0,3);
}
function constantOf(node) {
  const v = realNumber(compileExpression(node.toString())());
  if (!Number.isFinite(v)) throw new Error('Coefficients must be real, finite numbers.');
  return v;
}
function polynomial(node) {
  if (node.type === 'ParenthesisNode') return polynomial(node.content);
  if (node.type === 'ConstantNode') return [Number(node.value),0,0];
  if (node.type === 'SymbolNode') {
    if (node.name === 'x') return [0,1,0];
    if (node.name === 'pi') return [Math.PI,0,0];
    if (node.name === 'e') return [Math.E,0,0];
    throw new Error('Use x as the only variable.');
  }
  if (node.type === 'FunctionNode') {
    let hasX = false;
    node.traverse(part => { if (part.type === 'SymbolNode' && part.name === 'x') hasX = true; });
    if (hasX) throw new Error('The solver currently supports polynomial equations only.');
    return [constantOf(node),0,0];
  }
  if (node.type !== 'OperatorNode') throw new Error('The solver currently supports polynomial equations only.');
  const args = node.args;
  if (node.op === '-' && args.length === 1) return polynomial(args[0]).map(v => -v);
  if (node.op === '+' && args.length === 1) return polynomial(args[0]);
  if (args.length !== 2) throw new Error('The solver currently supports polynomial equations only.');
  const left = polynomial(args[0]);
  const right = polynomial(args[1]);
  if (node.op === '+') return polyAdd(left,right);
  if (node.op === '-') return polyAdd(left,right,-1);
  if (node.op === '*') return polyMultiply(left,right);
  if (node.op === '/') {
    if (right[1] !== 0 || right[2] !== 0) throw new Error('The variable cannot appear in the denominator.');
    if (right[0] === 0) throw new Error('Cannot divide by zero.');
    return left.map(v => v/right[0]);
  }
  if (node.op === '^') {
    if (right[1] !== 0 || right[2] !== 0 || !Number.isInteger(right[0]) || right[0] < 0 || right[0] > 2) {
      throw new Error('Only polynomial powers up to 2 are supported.');
    }
    let result = [1,0,0];
    for (let i=0;i<right[0];i++) result = polyMultiply(result,left);
    return result;
  }
  throw new Error('The solver currently supports polynomial equations only.');
}

export function solvePolynomial(equation) {
  let source = normalizeExpression(equation);
  if (!source) throw new Error('Enter an equation in x.');
  if (source.length > 512) throw new Error('Equation is too long.');
  const sides = source.split('=');
  if (sides.length > 2 || sides.some(s => !s.trim())) throw new Error('Use one equals sign, with an expression on each side.');
  const left = sides[0]; const right = sides.length === 2 ? sides[1] : '0';
  let lhs, rhs;
  try { lhs = math.parse(left); rhs = math.parse(right); }
  catch { throw new Error('Check the equation and try again.'); }
  const [c,b,a] = polyAdd(polynomial(lhs),polynomial(rhs),-1);
  if (![a,b,c].every(Number.isFinite)) throw new Error('Coefficients must be finite numbers.');
  const graphExpression = `(${left}) - (${right})`;
  if (a === 0 && b === 0) return {
    kind: 'constant', roots: [], a:0,b:0,c, graphExpression,
    summary: c === 0 ? 'Infinitely many solutions' : 'No solution',
    detail: c === 0 ? 'Both sides are equal for every value of x.' : 'The simplified equation is never true.'
  };
  if (a === 0) {
    const root = -c/b;
    if (!Number.isFinite(root)) throw new Error('The result exceeds the numerical range.');
    return {kind:'linear', a:0,b,c, roots:[formatNumber(root)], rawRoots:[root], graphExpression, summary:'One real solution', detail:'A linear equation crosses zero once.'};
  }
  // Normalize before taking the discriminant so tiny coefficients don't underflow.
  // The q-form of the quadratic formula also avoids cancellation of a small root.
  const scale = Math.max(Math.abs(a),Math.abs(b),Math.abs(c));
  const aa = a/scale, bb = b/scale, cc = c/scale;
  if ((a !== 0 && aa === 0) || (b !== 0 && bb === 0) || (c !== 0 && cc === 0)) throw new Error('Coefficients span too wide a numerical range.');
  // Decimal arithmetic prevents values like 0.2² − 4(1)(0.01) being misclassified.
  const bigB=math.bignumber(b), bigA=math.bignumber(a), bigC=math.bignumber(c), bigScale=math.bignumber(scale);
  const bigDiscriminant=math.subtract(math.multiply(bigB,bigB),math.multiply(math.bignumber(4),math.multiply(bigA,bigC)));
  const scaledDiscriminant=math.number(math.divide(bigDiscriminant,math.multiply(bigScale,bigScale)));
  if (scaledDiscriminant === 0 && !bigDiscriminant.isZero()) throw new Error('The roots are too close for this numerical solver.');
  const discriminantNumber=math.number(bigDiscriminant);
  const discriminant=Number.isFinite(discriminantNumber) && (discriminantNumber !== 0 || bigDiscriminant.isZero()) ? discriminantNumber : bigDiscriminant;
  if (scaledDiscriminant === 0) {
    const root=-bb/(2*aa);
    if (!Number.isFinite(root)) throw new Error('The result exceeds the numerical range.');
    return {kind:'quadratic',a,b,c,discriminant:0,roots:[formatNumber(root)],rawRoots:[root],graphExpression,summary:'One repeated real solution',detail:'The parabola touches the x-axis once.'};
  }
  if (scaledDiscriminant > 0) {
    const d = Math.sqrt(scaledDiscriminant);
    const q = -0.5*(bb + (bb >= 0 ? d : -d));
    const first=q/aa, second=cc/q;
    if (![first,second].every(Number.isFinite)) throw new Error('The result exceeds the numerical range.');
    if (first===second) throw new Error('The roots are too close for this numerical solver.');
    let roots=[formatNumber(first),formatNumber(second)];
    if (roots[0]===roots[1]) roots=[formatNumber(first,17),formatNumber(second,17)];
    return {kind:'quadratic',a,b,c,discriminant,roots,rawRoots:[first,second],graphExpression,summary:'Two real solutions',detail:'The parabola crosses the x-axis twice.'};
  }
  const re = -bb/(2*aa); const im = Math.abs(Math.sqrt(-scaledDiscriminant)/(2*aa));
  if (![re,im].every(Number.isFinite)) throw new Error('The result exceeds the numerical range.');
  return {kind:'quadratic',a,b,c,discriminant,roots:[`${formatNumber(re)} + ${formatNumber(im)}i`,`${formatNumber(re)} − ${formatNumber(im)}i`],graphExpression,summary:'Two complex solutions',detail:'No real x-intercepts: the discriminant is negative.'};
}
