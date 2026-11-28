import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateExpression, realNumber } from '../src/lib/math.js';
import { baseCalculate, distributionValue, exactFraction, inverseNormal, linearRegression, matrixOperation, numberTable, numericalSolve, numericalTool, parsePairs, quadraticInequality, ratioSolution, solveSystem, statistics, vectorOperation } from '../src/lib/classwiz.js';
import { evaluateSheet } from '../src/lib/spreadsheet.js';

const near = (actual, expected, tolerance=1e-8) => assert.ok(Math.abs(actual-expected) <= tolerance, `${actual} != ${expected}`);

test('exact fraction conversion is limited to rational arithmetic', () => {
  assert.equal(exactFraction('1/3 + 1/6'),'1/2');
  assert.equal(exactFraction('0.25 + 50%'),'3/8'); // percentage increase
  assert.equal(exactFraction('2^(-2)'),'1/4');
  assert.equal(exactFraction('0.3333333333'),'3333333333/10000000000');
  assert.equal(exactFraction('1e-12'),'1/1000000000000');
  assert.equal(exactFraction('1.0000000000000001'),'10000000000000001/10000000000000000');
  assert.throws(()=>exactFraction('1e1000'),/too large/i);
  assert.throws(()=>exactFraction('sqrt(2)'),/rational|unavailable/i);
  assert.throws(()=>exactFraction('1/0'));
});
test('stored variables and complex operations can be evaluated safely', () => {
  near(evaluateExpression('A + B*2',{variables:{A:3,B:4}}),11);
  near(evaluateExpression('arg(i)',{angleMode:'DEG'}),90);
  near(realNumber(evaluateExpression('re(conj(3+4i))')),3);
  assert.throws(()=>evaluateExpression('secret+1',{variables:{secret:3}}));
});
test('base-N calculations validate digits and retain exact integers', () => {
  assert.deepEqual(baseCalculate({a:'FF',b:'1',base:16,operation:'+'}),{bin:'100000000',oct:'400',dec:'256',hex:'100'});
  assert.equal(baseCalculate({a:'1010',b:'1100',base:2,operation:'AND'}).bin,'1000');
  assert.equal(baseCalculate({a:'-9',b:'2',base:10,operation:'/'}).dec,'-4');
  assert.throws(()=>baseCalculate({a:'102',b:'1',base:2,operation:'+'}),/not valid/);
  assert.throws(()=>baseCalculate({a:'1',b:'0',base:10,operation:'/'}),/zero/);
});
test('matrix operations include arithmetic, determinant, inverse and validation', () => {
  const A=[[1,2],[3,4]], B=[[2,0],[1,2]];
  assert.deepEqual(matrixOperation(A,B,'add'),[[3,2],[4,6]]);
  assert.deepEqual(matrixOperation(A,B,'multiply'),[[4,4],[10,8]]);
  near(matrixOperation(A,B,'determinant'),-2);
  assert.deepEqual(matrixOperation(A,B,'inverse'),[[-2,1],[1.5,-.5]]);
  assert.deepEqual(matrixOperation(A,B,'transpose'),[[1,3],[2,4]]);
  assert.throws(()=>matrixOperation([[1,2],[2,4]],B,'inverse'),/singular/i);
});
test('vectors support dot product, cross product and degree/radian angles', () => {
  assert.deepEqual(vectorOperation([1,2,3],[4,5,6],'add'),[5,7,9]);
  assert.deepEqual(vectorOperation([1,0,0],[0,1,0],'cross'),[0,0,1]);
  near(vectorOperation([1,0],[0,1],'angle','DEG'),90);
  near(vectorOperation([1,0],[0,1],'angle','RAD'),Math.PI/2);
  near(vectorOperation([1.7e308,1.7e308],[1.7e308,1.7e308],'angle','DEG'),0);
  near(vectorOperation([5e-324,5e-324],[5e-324,0],'angle','DEG'),45);
  assert.throws(()=>vectorOperation([0,0],[1,0],'angle'),/zero vector/);
});
test('one-variable statistics and linear regression distinguish sample and population', () => {
  const s=statistics([1,2,3]);
  near(s.mean,2); near(s.populationSD,Math.sqrt(2/3)); near(s.sampleSD,1); near(s.median,2);
  assert.equal(statistics([4]).sampleSD,null);
  const r=linearRegression(parsePairs('1,3\n2,5\n3,7'));
  near(r.slope,2); near(r.intercept,1); near(r.correlation,1);
  assert.throws(()=>linearRegression([[1,2],[1,3]]),/different x/);
});
test('normal, inverse-normal, binomial and Poisson distributions', () => {
  near(distributionValue('normal-pd',{x:0,mean:0,sigma:1}),1/Math.sqrt(2*Math.PI));
  near(distributionValue('normal-cd',{lower:-1.96,upper:1.96,mean:0,sigma:1}),0.9500042097);
  near(distributionValue('normal-cd',{lower:9,upper:10,mean:0,sigma:1}),1.1285122074e-19,1e-29);
  near(distributionValue('normal-cd',{lower:-10,upper:-9,mean:0,sigma:1}),1.1285122074e-19,1e-29);
  near(inverseNormal(.975),1.95996398454);
  near(distributionValue('binomial-pd',{n:10,k:3,p:.5}),.1171875);
  near(distributionValue('binomial-cd',{n:2,k:1,p:.5}),.75);
  near(distributionValue('poisson-pd',{lambda:2,k:0}),Math.exp(-2));
  near(distributionValue('poisson-cd',{lambda:0,k:3}),1);
  assert.throws(()=>inverseNormal(1),/between/);
  assert.throws(()=>distributionValue('normal-pd',{x:0,mean:0,sigma:0}),/positive/);
});
test('number tables enforce bounded ranges and report invalid samples', () => {
  const rows=numberTable({f:'x^2',g:'1/x',start:0,end:2,step:1});
  assert.deepEqual(rows.map(r=>r.f),[0,1,4]);
  assert.equal(rows[0].g,null); near(rows[2].g,.5);
  assert.throws(()=>numberTable({f:'x',start:0,end:1000,step:1}),/100 rows/);
  assert.throws(()=>numberTable({f:'x',start:0,end:1,step:0}),/nonzero/);
});
test('numerical calculus and root finding give approximate verified results', () => {
  near(numericalTool({kind:'derivative',expression:'x^2',point:3}),6,1e-7);
  near(numericalTool({kind:'integral',expression:'x^2',lower:0,upper:1}),1/3,1e-8);
  near(numericalTool({kind:'integral',expression:'x^2',lower:1,upper:0}),-1/3,1e-8);
  near(numericalTool({kind:'sum',expression:'x',lower:1,upper:10}),55);
  near(numericalSolve('x^2=2',1).root,Math.SQRT2,1e-8);
  near(numericalSolve('1e-12*(x-2)',1).root,2,1e-8);
  assert.throws(()=>numericalSolve('1e-12',1),/slope/i);
  assert.throws(()=>numericalTool({kind:'integral',expression:'1/x',lower:-1,upper:1}),/not finite|undefined/);
});
test('simultaneous systems and proportions validate their domains', () => {
  assert.deepEqual(solveSystem([[2,1,5],[1,-1,1]]),[2,1]);
  assert.throws(()=>solveSystem([[1,1,2],[2,2,4]]),/unique|singular/);
  near(ratioSolution({a:2,b:3,c:4,form:'A:B=C:X'}),6);
  near(ratioSolution({a:2,b:3,d:6,form:'A:B=X:D'}),4);
  assert.throws(()=>ratioSolution({a:1,b:0,c:2,form:'A:B=C:X'}),/zero/);
});
test('linear and quadratic inequalities handle endpoints and repeated roots', () => {
  assert.equal(quadraticInequality({a:1,b:0,c:-4,relation:'>='}),'(−∞, -2] ∪ [2, ∞)');
  assert.equal(quadraticInequality({a:1,b:0,c:-4,relation:'<'}),'(-2, 2)');
  assert.equal(quadraticInequality({a:1,b:-2,c:1,relation:'<='}),'{1}');
  assert.equal(quadraticInequality({a:1,b:-2,c:1,relation:'>='}),'All real numbers');
  assert.equal(quadraticInequality({a:0,b:2,c:-4,relation:'>'}),'(2, ∞)');
  assert.equal(quadraticInequality({a:0,b:0,c:-1,relation:'>'}),'No real solution');
  assert.equal(quadraticInequality({a:1,b:-2.00000000001,c:1.00000000001,relation:'<'}),'(1, 1.00000000001)');
});
test('small spreadsheet evaluates references and detects cycles', () => {
  const sheet=evaluateSheet({A1:'10',A2:'20',A3:'=SUM(A1:A2)',B1:'=MEAN(A1:A3)',B2:'=A3/2'});
  assert.equal(sheet.A3.value,30); assert.equal(sheet.B1.value,20); assert.equal(sheet.B2.value,15);
  const cyclic=evaluateSheet({A1:'=B1',B1:'=A1'});
  assert.match(cyclic.A1.error,/Circular/); assert.match(cyclic.B1.error,/Circular/);
  assert.match(evaluateSheet({A1:'=1/0'}).A1.error,/undefined/);
  assert.match(evaluateSheet({A1:'=evil(1)'}).A1.error,/Unknown function/);
});
