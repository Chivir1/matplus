import { compileExpression, realNumber } from './math.js';

const cellPattern = /\b[A-E](?:10|[1-9])\b/gi;
const rangePattern = /\b(SUM|MEAN)\s*\(\s*([A-E](?:10|[1-9]))\s*:\s*([A-E](?:10|[1-9]))\s*\)/gi;
const validCell = /^[A-E](?:10|[1-9])$/;

function coordinates(id) { return [id.charCodeAt(0)-65, Number(id.slice(1))-1]; }
function expandRanges(source) {
  return source.replace(rangePattern, (_, operation, first, last) => {
    const [c1,r1]=coordinates(first.toUpperCase()), [c2,r2]=coordinates(last.toUpperCase());
    const cells=[];
    for(let r=Math.min(r1,r2); r<=Math.max(r1,r2); r++) for(let c=Math.min(c1,c2); c<=Math.max(c1,c2); c++) cells.push(`${String.fromCharCode(65+c)}${r+1}`);
    const sum=`(${cells.join('+')})`;
    return operation.toUpperCase()==='MEAN' ? `(${sum}/${cells.length})` : sum;
  });
}

// A deliberately small, safe spreadsheet: A1:E10, numbers and arithmetic,
// references and SUM/MEAN ranges. It detects circular references and uses the
// same restricted expression parser as the rest of MaT+.
export function evaluateSheet(cells, angleMode = 'DEG') {
  const input = cells && typeof cells === 'object' ? cells : {};
  const memo = {}, visiting = new Set();
  function valueFor(id) {
    id=String(id).toUpperCase();
    if (!validCell.test(id)) return { error:'Invalid cell reference.' };
    if (Object.hasOwn(memo,id)) return memo[id];
    if (visiting.has(id)) return { error:'Circular reference.' };
    const raw=String(input[id] ?? '').trim();
    if (!raw) return memo[id]={ value:0, empty:true };
    if (raw.length>256) return memo[id]={ error:'Cell content is too long.' };
    if (!raw.startsWith('=')) {
      const n=Number(raw);
      return memo[id]=Number.isFinite(n) ? {value:n} : {error:'Enter a number or a formula starting with =.'};
    }
    visiting.add(id);
    try {
      let source=expandRanges(raw.slice(1)).replace(cellPattern, match=>match.toUpperCase());
      const refs=[...new Set(source.match(cellPattern) || [])];
      const scope={};
      for (const ref of refs) {
        const dependency=valueFor(ref);
        if (dependency.error) throw new Error(dependency.error);
        scope[ref]=dependency.value;
      }
      const result=realNumber(compileExpression(source,{ variables:refs, angleMode })(scope));
      if (!Number.isFinite(result)) throw new Error('Result is undefined.');
      return memo[id]={ value:result };
    } catch (error) {
      return memo[id]={ error:error.message || 'Invalid formula.' };
    } finally { visiting.delete(id); }
  }
  const result={};
  for(let r=1;r<=10;r++) for(let c=0;c<5;c++) { const id=`${String.fromCharCode(65+c)}${r}`; result[id]=valueFor(id); }
  return result;
}
