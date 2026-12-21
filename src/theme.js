// Chỉ lưu tùy chọn hiển thị, không lưu dữ liệu tài khoản.
const key='hyjobs-theme',choices=['system','light','dark'];
const system=matchMedia('(prefers-color-scheme: dark)');
let mode='system';
try{const saved=localStorage.getItem(key);if(choices.includes(saved))mode=saved}catch{}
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
system.addEventListener?.('change',apply);
apply();
