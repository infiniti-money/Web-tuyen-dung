import test from 'node:test';
import assert from 'node:assert/strict';
import {toCsv} from '../src/report-export.js';

test('serializes Vietnamese text, commas, quotes and newlines as valid CSV cells',()=>{
 const csv=toCsv([['Khoảng','Ghi chú'],['Tuần','Hưng Yên, "Việt Nam"']]);
 assert.equal(csv,'\ufeff"Khoảng","Ghi chú"\r\n"Tuần","Hưng Yên, ""Việt Nam"""');
});

test('neutralizes spreadsheet formula prefixes including leading whitespace',()=>{
 const csv=toCsv([['Tên'],['=1+1'],[' +SUM(A1:A2)'],['@cmd'],['-2']]);
 assert.equal(csv,'\ufeff"Tên"\r\n"\'=1+1"\r\n"\' +SUM(A1:A2)"\r\n"\'@cmd"\r\n"\'-2"');
});

test('rejects malformed row structures',()=>{
 assert.throws(()=>toCsv('not rows'),/mảng hai chiều/);
 assert.throws(()=>toCsv([['ok'],null]),/mảng hai chiều/);
});
