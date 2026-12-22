// Kiểm tra sơ bộ CV trên trình duyệt; Storage cũng áp dụng giới hạn 5 MB và MIME.
// Chỉ kiểm tra chữ ký PDF, không phân tích nội dung nhúng hoặc mã độc.
export const MAX_CV_BYTES=5*1024*1024;
const PDF_HEADER=new TextEncoder().encode('%PDF-');
const HEADER_SCAN_BYTES=1024;

export async function validateCvPdf(file){
  if(!file||typeof file.slice!=='function'||typeof file.arrayBuffer!=='function'){
    throw Error('Vui lòng chọn tệp CV PDF hợp lệ.');
  }
  if(!/\.pdf$/i.test(String(file.name||''))){
    throw Error('Tên tệp CV phải có phần mở rộng .pdf.');
  }
  if(file.type&&file.type!=='application/pdf'){
    throw Error('Chỉ cho phép CV định dạng PDF.');
  }
  if(!Number.isSafeInteger(file.size)||file.size<PDF_HEADER.length||file.size>MAX_CV_BYTES){
    throw Error('CV PDF phải có nội dung và không vượt quá 5 MB.');
  }
  const bytes=new Uint8Array(await file.slice(0,Math.min(file.size,HEADER_SCAN_BYTES)).arrayBuffer());
  let hasHeader=false;
  for(let offset=0;offset<=bytes.length-PDF_HEADER.length;offset++){
    if(PDF_HEADER.every((byte,index)=>bytes[offset+index]===byte)){hasHeader=true;break;}
  }
  if(!hasHeader){
    throw Error('Không tìm thấy chữ ký PDF hợp lệ trong phần đầu tệp. Vui lòng chọn CV PDF khác.');
  }
  return true;
}
