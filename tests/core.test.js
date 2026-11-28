import test from 'node:test';
import assert from 'node:assert/strict';
import {compileExpression, evaluateExpression, formatNumber, realNumber, solvePolynomial, storableAnswer} from '../src/lib/math.js';
import {calculateShape, defaultDimensions, shapes} from '../src/lib/geometry.js';
import {convertUnit} from '../src/lib/units.js';

const near = (actual, expected, tolerance=1e-10) => assert.ok(Math.abs(actual-expected)<=tolerance, `${actual} != ${expected}`);

test('scientific expressions respect degree and radian modes',()=>{
  near(evaluateExpression('sin(30)',{angleMode:'DEG'}),.5);
  near(evaluateExpression('sin(pi/2)',{angleMode:'RAD'}),1);
  near(evaluateExpression('asin(0.5)',{angleMode:'DEG'}),30);
  near(evaluateExpression('128 × sin(45)',{angleMode:'DEG'}),Math.SQRT1_2*128);
});
test('scientific keypad expressions, constants and percent',()=>{
  near(evaluateExpression('√(144) + 2^3'),20);
  near(evaluateExpression('ln(e) + log10(100)'),3);
  near(evaluateExpression('5!'),120);
  near(evaluateExpression('50%'),.5);
  near(evaluateExpression('2π'),2*Math.PI);
  near(evaluateExpression('1e-3'),.001);
  near(evaluateExpression('1e+3'),1000);
  near(evaluateExpression('cbrt(27)'),3);
  near(evaluateExpression('10^(3)'),1000);
  near(evaluateExpression('exp(1)'),Math.E);
});
test('small results remain nonzero and complex answers can be reused',()=>{
  assert.equal(formatNumber(1e-14),'1e-14');
  const complex=evaluateExpression('sqrt(-1)');
  assert.ok(Number.isNaN(realNumber(complex)));
  assert.deepEqual(storableAnswer(complex),{re:0,im:1});
  near(realNumber(evaluateExpression('Ans*Ans',{ans:storableAnswer(complex)})),-1);
});
test('expression parser rejects assignments, unknown variables and unsafe calls',()=>{
  assert.throws(()=>compileExpression('x=2'));
  assert.throws(()=>compileExpression('import(1)'));
  assert.throws(()=>compileExpression('secret + 1'));
  assert.throws(()=>compileExpression('sqrt.constructor(1)'));
  assert.throws(()=>evaluateExpression('1/0'));
});
test('2D and 3D compiled functions evaluate with supplied scopes',()=>{
  const f=compileExpression('2*sin(x)',{variables:['x']}); near(f({x:Math.PI/2}),2);
  const z=compileExpression('sin(x)*cos(y)',{variables:['x','y']}); near(z({x:Math.PI/2,y:0}),1);
});
test('solver handles linear, real quadratic, repeated and complex roots',()=>{
  assert.deepEqual(solvePolynomial('2x+3=7').roots,['2']);
  assert.deepEqual(solvePolynomial('x^2-5x+6=0').roots,['3','2']);
  assert.deepEqual(new Set(solvePolynomial('(x+1)^2=9').roots),new Set(['2','-4']));
  assert.equal(solvePolynomial('x^2-4x+4=0').summary,'One repeated real solution');
  assert.deepEqual(solvePolynomial('x^2+0.2x+0.01=0').roots,['-0.1']);
  assert.equal(solvePolynomial('x^2+1=0').summary,'Two complex solutions');
  assert.equal(solvePolynomial('x=x').summary,'Infinitely many solutions');
  assert.equal(solvePolynomial('x=x+1').summary,'No solution');
});
test('solver handles scaled equations and avoids catastrophic cancellation',()=>{
  assert.deepEqual(solvePolynomial('1e-12*x=1e-12').roots,['1']);
  assert.deepEqual(solvePolynomial('x/(1e-12)=1').roots,['1e-12']);
  assert.ok(solvePolynomial('x^2+100000000x+1=0').roots.includes('-1e-8'));
  assert.equal(solvePolynomial('1e-200*x^2+1e-200*x+1e-200=0').summary,'Two complex solutions');
  assert.deepEqual(new Set(solvePolynomial('x^2-2.00000000001x+1.00000000001=0').roots),new Set(['1','1.00000000001']));
});
test('solver rejects unsupported equations rather than returning a false answer',()=>{
  assert.throws(()=>solvePolynomial('x^3=0'),/degree|powers/);
  assert.throws(()=>solvePolynomial('1e-12*x^2*x=0'),/degree/);
  assert.throws(()=>solvePolynomial('x/(1e-12*x+1)=1'),/denominator/);
  assert.throws(()=>solvePolynomial('sin(x)=0'),/polynomial/);
  assert.throws(()=>solvePolynomial('y+2=0'),/variable/);
  assert.throws(()=>solvePolynomial('x!=2'),/polynomial/);
});
test('all preset shapes have valid default dimensions',()=>{
  for(const shape of shapes){const results=calculateShape(shape.id,defaultDimensions(shape.id));assert.ok(results.length>=3);assert.ok(results.every(r=>Number.isFinite(r.value)&&r.value>0));}
});
test('2D shape measurements and formulas',()=>{
  const circle=calculateShape('circle',{r:'5'});near(circle[0].value,25*Math.PI);near(circle[1].value,10*Math.PI);
  const rectangle=calculateShape('rectangle',{w:'3',h:'4'});near(rectangle[0].value,12);near(rectangle[1].value,14);near(rectangle[2].value,5);
  const triangle=calculateShape('triangle',{b:'3',h:'4'});near(triangle[0].value,6);near(triangle[1].value,5);near(triangle[2].value,12);
});
test('3D shape measurements and validation',()=>{
  const sphere=calculateShape('sphere',{r:'2'});near(sphere[0].value,32*Math.PI/3);near(sphere[1].value,16*Math.PI);
  const box=calculateShape('cuboid',{w:'2',h:'3',d:'4'});near(box[0].value,24);near(box[1].value,52);near(box[2].value,Math.sqrt(29));
  const cylinder=calculateShape('cylinder',{r:'2',h:'3'});near(cylinder[0].value,12*Math.PI);near(cylinder[1].value,20*Math.PI);
  const cone=calculateShape('cone',{r:'3',h:'4'});near(cone[0].value,12*Math.PI);near(cone[2].value,5);
  assert.throws(()=>calculateShape('circle',{r:'0'}),/positive/);
  assert.throws(()=>calculateShape('circle',{r:''}),/positive/);
});
test('unit conversions include affine temperatures and standard factors',()=>{
  near(convertUnit('Length','1','m','cm'),100);
  near(convertUnit('Length','1','mi','km'),1.609344);
  near(convertUnit('Area','1','ft²','in²'),144);
  near(convertUnit('Volume','1','gal','L'),3.785411784);
  near(convertUnit('Mass','1','lb','kg'),0.45359237);
  near(convertUnit('Speed','1','m/s','km/h'),3.6);
  near(convertUnit('Angle','180','°','rad'),Math.PI);
  near(convertUnit('Temperature','0','°C','°F'),32);
  near(convertUnit('Temperature','32','°F','K'),273.15);
  assert.throws(()=>convertUnit('Temperature','-1','K','°C'),/absolute zero/);
  assert.throws(()=>convertUnit('Length','','m','cm'),/valid number/);
});
