import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCvPdf,MAX_CV_BYTES} from '../src/pdf-safety.js';

const pdf=(name,bytes,type='application/pdf')=>new File([Uint8Array.from(bytes)],name,{type});

test('accepts a PDF signature at byte zero',async()=>{
 assert.equal(await validateCvPdf(pdf('cv.pdf',[...Buffer.from('%PDF-'),1,2,3])),true);
});

test('accepts valid PDF header with permitted leading bytes',async()=>{
 const prefix=new Uint8Array(128).fill(0);
 const bytes=Buffer.concat([prefix,Buffer.from('%PDF-1.7\n')]);
 assert.equal(await validateCvPdf(new File([bytes],'cv.PDF',{type:'application/pdf'})),true);
});

test('rejects a PDF signature outside the permitted header window',async()=>{
 const prefix=new Uint8Array(HEADER_SCAN_BYTES+1).fill(0);
 const bytes=Buffer.concat([prefix,Buffer.from('%PDF-1.7')]);
 await assert.rejects(()=>validateCvPdf(new File([bytes],'cv.pdf',{type:'application/pdf'})),/chữ ký PDF hợp lệ/);
});

test('rejects mismatched extension, MIME, empty and oversized files',async()=>{
 await assert.rejects(()=>validateCvPdf(pdf('cv.txt',[...Buffer.from('%PDF-')])),/phần mở rộng/);
 await assert.rejects(()=>validateCvPdf(pdf('cv.pdf',[...Buffer.from('%PDF-')],'text/plain')),/định dạng PDF/);
 await assert.rejects(()=>validateCvPdf(pdf('cv.pdf',[])),/không vượt quá 5 MB/);
 await assert.rejects(()=>validateCvPdf(new File([new Uint8Array(MAX_CV_BYTES+1)],'cv.pdf',{type:'application/pdf'})),/không vượt quá 5 MB/);
});
