// Chỉ lưu tùy chọn hiển thị, không lưu dữ liệu tài khoản.
const key='hyjobs-theme',choices=['system','light','dark'];
const system=matchMedia('(prefers-color-scheme: dark)');
let mode='system';
function readMode(){
 try{const saved=localStorage.getItem(key);return choices.includes(saved)?saved:'system'}catch{return 'system'}
}
mode=readMode();
function apply(){
 const dark=mode==='dark'||(mode==='system'&&system.matches);
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.documentElement.style.colorScheme=dark?'dark':'light';
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=dark?'#0f1b28':'#eef4fa';
 for(const select of document.querySelectorAll('[data-theme-select]'))select.value=mode;
}
for(const select of document.querySelectorAll('[data-theme-select]'))select.addEventListener('change',()=>{
 mode=choices.includes(select.value)?select.value:'system';
 try{localStorage.setItem(key,mode)}catch{}
 apply();
});
// Đồng bộ tùy chọn khi một tab cùng website thay đổi hoặc xóa localStorage.
window.addEventListener('storage',event=>{
 if(event.key!==key&&event.key!==null)return;
 try{if(event.storageArea!==localStorage)return}catch{return}
 mode=readMode();
 apply();
});
system.addEventListener?.('change',apply);
apply();
