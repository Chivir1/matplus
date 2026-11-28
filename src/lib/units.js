// Factors are expressed in SI base units. Temperature uses the affine functions below.
export const unitCategories = {
  Length: [ ['m','Metres',1],['km','Kilometres',1000],['cm','Centimetres',0.01],['mm','Millimetres',0.001],['mi','Miles',1609.344],['yd','Yards',0.9144],['ft','Feet',0.3048],['in','Inches',0.0254] ],
  Area: [ ['m²','Square metres',1],['km²','Square kilometres',1000000],['cm²','Square centimetres',0.0001],['ha','Hectares',10000],['ac','Acres',4046.8564224],['ft²','Square feet',0.09290304],['in²','Square inches',0.00064516] ],
  Volume: [ ['L','Litres',1],['mL','Millilitres',0.001],['m³','Cubic metres',1000],['gal','US gallons',3.785411784],['qt','US quarts',0.946352946],['ft³','Cubic feet',28.316846592] ],
  Mass: [ ['kg','Kilograms',1],['g','Grams',0.001],['mg','Milligrams',0.000001],['lb','Pounds',0.45359237],['oz','Ounces',0.028349523125],['t','Metric tonnes',1000] ],
  Temperature: [ ['°C','Celsius',1],['°F','Fahrenheit',1],['K','Kelvin',1] ],
  Time: [ ['s','Seconds',1],['min','Minutes',60],['hr','Hours',3600],['day','Days',86400],['wk','Weeks',604800] ],
  Speed: [ ['m/s','Metres per second',1],['km/h','Kilometres per hour',1/3.6],['mph','Miles per hour',0.44704],['kn','Knots',0.5144444444444445] ],
  Angle: [ ['°','Degrees',Math.PI/180],['rad','Radians',1],['grad','Gradians',Math.PI/200] ],
  Pressure: [ ['Pa','Pascals',1],['kPa','Kilopascals',1000],['bar','Bar',100000],['psi','Pounds per square inch',6894.757293168],['atm','Atmospheres',101325] ],
};
export function convertUnit(category,value,from,to) {
  const n = Number(value);
  if (value === '' || !Number.isFinite(n)) throw new Error('Enter a valid number.');
  const units = unitCategories[category];
  const a = units?.find(x=>x[0]===from); const b=units?.find(x=>x[0]===to);
  if (!a || !b) throw new Error('Choose valid units.');
  if (category === 'Temperature') {
    const c = from === '°C' ? n : from === '°F' ? (n-32)*5/9 : n-273.15;
    if (c < -273.15 - 1e-10) throw new Error('Temperature is below absolute zero.');
    return to === '°C' ? c : to === '°F' ? c*9/5+32 : c+273.15;
  }
  return n*a[2]/b[2];
}
