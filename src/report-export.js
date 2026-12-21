// Safe CSV serialization for dashboard exports (UTF-8 with BOM).
const FORMULA_PREFIX=/^[\s\u0000-\u001f]*[=+@-]/;
function cell(value){
 const raw=String(value??'');
 const safe=FORMULA_PREFIX.test(raw)?"'"+raw:raw;
 return '"'+safe.replace(/"/g,'""')+'"';
}
export function toCsv(rows){
 if(!Array.isArray(rows)||rows.some(row=>!Array.isArray(row)))throw new TypeError('Dữ liệu CSV phải là mảng hai chiều.');
 return '\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n');
}
