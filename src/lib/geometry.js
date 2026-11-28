export const shapes = [
  { id:'circle', label:'Circle', dim:'2D', description:'Perfectly round', fields:[['r','Radius',3]] },
  { id:'rectangle', label:'Rectangle', dim:'2D', description:'Four right angles', fields:[['w','Width',6],['h','Height',4]] },
  { id:'triangle', label:'Right triangle', dim:'2D', description:'A useful classic', fields:[['b','Base',6],['h','Height',4]] },
  { id:'sphere', label:'Sphere', dim:'3D', description:'A circle in space', fields:[['r','Radius',3]] },
  { id:'cuboid', label:'Cuboid', dim:'3D', description:'A rectangular solid', fields:[['w','Width',6],['h','Height',4],['d','Depth',3]] },
  { id:'cylinder', label:'Cylinder', dim:'3D', description:'Two circular faces', fields:[['r','Radius',3],['h','Height',6]] },
  { id:'cone', label:'Cone', dim:'3D', description:'Round to a point', fields:[['r','Radius',3],['h','Height',6]] },
];
export function defaultDimensions(shapeId) {
  const s = shapes.find(x => x.id === shapeId) || shapes[0];
  return Object.fromEntries(s.fields.map(([key,,value]) => [key,String(value)]));
}
export function calculateShape(shapeId, values) {
  const shape = shapes.find(s=>s.id===shapeId);
  if (!shape) throw new Error('Choose a shape.');
  const v = {};
  for (const [key,label] of shape.fields) {
    v[key] = Number(values[key]);
    if (!String(values[key] ?? '').trim() || !Number.isFinite(v[key]) || v[key] <= 0) throw new Error(`Enter a positive ${label.toLowerCase()}.`);
  }
  const {r,w,h,b,d} = v;
  const m = (label,value,formula,power) => ({label,value,formula,power});
  switch (shapeId) {
    case 'circle': return [m('Area',Math.PI*r*r,'π × r²',2),m('Circumference',2*Math.PI*r,'2 × π × r',1),m('Diameter',2*r,'2 × r',1)];
    case 'rectangle': return [m('Area',w*h,'w × h',2),m('Perimeter',2*(w+h),'2 × (w + h)',1),m('Diagonal',Math.hypot(w,h),'√(w² + h²)',1)];
    case 'triangle': return [m('Area',b*h/2,'½ × b × h',2),m('Hypotenuse',Math.hypot(b,h),'√(b² + h²)',1),m('Perimeter',b+h+Math.hypot(b,h),'b + h + hypotenuse',1)];
    case 'sphere': return [m('Volume',4*Math.PI*r**3/3,'⁴⁄₃ × π × r³',3),m('Surface area',4*Math.PI*r*r,'4 × π × r²',2),m('Diameter',2*r,'2 × r',1)];
    case 'cuboid': return [m('Volume',w*h*d,'w × h × d',3),m('Surface area',2*(w*h+w*d+h*d),'2 × (wh + wd + hd)',2),m('Space diagonal',Math.hypot(w,h,d),'√(w² + h² + d²)',1)];
    case 'cylinder': return [m('Volume',Math.PI*r*r*h,'π × r² × h',3),m('Surface area',2*Math.PI*r*(r+h),'2 × π × r × (r + h)',2),m('Lateral area',2*Math.PI*r*h,'2 × π × r × h',2)];
    case 'cone': return [m('Volume',Math.PI*r*r*h/3,'⅓ × π × r² × h',3),m('Surface area',Math.PI*r*(r+Math.hypot(r,h)),'π × r × (r + slant)',2),m('Slant height',Math.hypot(r,h),'√(r² + h²)',1)];
    default: return [];
  }
}
