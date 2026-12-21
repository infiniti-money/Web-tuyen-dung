import {createBookmarks} from './bookmarks.js';

// Public marketplace uses published jobs and approved companies only.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const pageSize=12;
const publicJobFields='id,company_id,title,description,requirements,location,industry,salary_min,salary_max,created_at,companies!inner(id,name,status)';

// Tìm kiếm tiếng Việt có dấu hoặc không dấu, không phụ thuộc thứ tự từ.
export function normalizeJobSearch(value){
  return String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('vi').replace(/đ/g,'d').replace(/\s+/g,' ').trim();
}
export function matchesJobKeyword(job,keyword){
  const terms=normalizeJobSearch(keyword).split(' ').filter(Boolean);
  const searchable=normalizeJobSearch([job.title,job.industry,job.description,job.requirements,job.location,job.companies?.name].join(' '));
  return terms.every(term=>searchable.includes(term));
}
function publicJobsQuery(db){
  return db.from('jobs').select(publicJobFields).eq('status','published').eq('companies.status','approved');
}
// Lấy tin đã lưu theo ID, kể cả tin cũ ngoài giới hạn danh sách khám phá.
export async function loadSavedPublicJobs(db,request,ids){
  const valid=[...new Set(ids.filter(id=>typeof id==='string'&&uuid.test(id)))].slice(0,1000);
  const found=new Map();
  for(let start=0;start<valid.length;start+=100){
    const rows=await request(publicJobsQuery(db).in('id',valid.slice(start,start+100)));
    for(const job of rows)if(job.companies?.status==='approved')found.set(job.id,job);
  }
  return valid.map(id=>found.get(id)).filter(Boolean);
}
// Chỉ bật bằng cấu hình staging do người vận hành quản lý.
export async function searchJobsOnServer(db,request,filters,page,company){
 const bounded=(value,max)=>String(value??'').trim().slice(0,max);
 const salaryOptions=new Set(['','negotiable','lt10','10to15','15to25','ge25']);
 const sortOptions=new Set(['newest','oldest','salarydesc','salaryasc']);
 const salary=bounded(filters.salary,24),sort=bounded(filters.sort,24);
 const data=await request(db.rpc('search_public_jobs_v2',{
 p_keyword:bounded(filters.keyword,90),p_location:bounded(filters.location,80),p_industry:bounded(filters.industry,80),
 p_company:typeof company==='string'&&uuid.test(company)?company:null,
 p_page:Math.max(1,Math.min(10000,Math.trunc(Number(page))||1)),p_size:pageSize,
 p_salary:salaryOptions.has(salary)?salary:'',p_sort:sortOptions.has(sort)?sort:'newest'
 }));
 if(!data||!Number.isSafeInteger(data.total)||data.total<0||!Number.isSafeInteger(data.publicTotal)||data.publicTotal<0||!Array.isArray(data.items)||!Array.isArray(data.locations)||!Array.isArray(data.industries)||data.items.length>pageSize||data.total>data.publicTotal||data.items.length>data.total||[...data.locations,...data.industries].some(v=>typeof v!=='string')||data.items.some(j=>!j||!uuid.test(j.id)||j.companies?.status!=='approved'))throw Error('Kết quả tìm kiếm không hợp lệ');
 return data;
}
const filterDefaults=()=>({keyword:'',location:'',industry:'',salary:'',sort:'newest'});
const cash=n=>n==null?'Thỏa thuận':new Intl.NumberFormat('vi-VN').format(Number(n))+' triệu';
function salaryLabel(job){
  if(job.salary_min==null&&job.salary_max==null)return 'Thỏa thuận';
  if(job.salary_min==null)return 'Đến '+cash(job.salary_max);
  if(job.salary_max==null)return 'Từ '+cash(job.salary_min);
  return cash(job.salary_min)+' – '+cash(job.salary_max);
}
function matchesSalary(job,band){
  const low=job.salary_min,high=job.salary_max;
  if(!band)return true;
  if(band==='negotiable')return low==null&&high==null;
  if(low==null&&high==null)return false;
  if(band==='lt10')return low!=null&&low<10;
  if(band==='10to15')return (high??low)>=10&&(low??high)<=15;
  if(band==='15to25')return (high??low)>=15&&(low??high)<=25;
  if(band==='ge25')return (high??low)>=25;
  return true;
}
export function createMarketplace({db,root,request,e,heading,onApply,onMessage=()=>{},onCloudSave=async()=>{},serverSearch=false}){
  let allJobs=null,loadedAt=0,filters=filterDefaults(),currentPage=1,selectedCompany='';
  const bookmarks=createBookmarks();
  let cloudOwner=null,cloudSaved=new Set();
  const allSaved=()=>cloudOwner?[...cloudSaved]:bookmarks.all();
  const hasSaved=id=>cloudOwner?cloudSaved.has(id):bookmarks.has(id);
  function setCloudSaved(owner,ids){cloudOwner=owner;cloudSaved=new Set((ids||[]).filter(id=>uuid.test(id)));updateSavedCount()}
  const savedText=id=>hasSaved(id)?'♥ Đã lưu':'♡ Lưu tin';
  const savedAction=id=>'<button type="button" class="save-job secondary" data-save="'+e(id)+'" aria-pressed="'+hasSaved(id)+'" aria-label="'+(hasSaved(id)?'Bỏ lưu tin':'Lưu tin tuyển dụng')+'">'+savedText(id)+'</button>';
  function updateSavedCount(){for(const id of ['savedCounter','savedSummary']){const badge=document.getElementById(id);if(badge)badge.textContent=String(allSaved().length)}}
  async function loadJobs(){if(!allJobs||Date.now()-loadedAt>60000){allJobs=await fetchJobs();loadedAt=Date.now()}return allJobs}
  function shareJob(id,title){
    if(!uuid.test(id))return;
    const url=window.location.origin+window.location.pathname+'#job/'+id;
    if(navigator.share){navigator.share({title,url}).catch(error=>{if(error?.name!=='AbortError')onMessage('Không thể chia sẻ liên kết')});return}
    if(navigator.clipboard?.writeText){navigator.clipboard.writeText(url).then(()=>onMessage('Đã sao chép liên kết việc làm')).catch(()=>onMessage('Không thể sao chép liên kết trên trình duyệt này'));return}
    onMessage('Trình duyệt không hỗ trợ chia sẻ tự động. Bạn có thể sao chép liên kết trên thanh địa chỉ.')
  }
  const link=(text,href,css='')=>'<a class="'+css+'" href="'+href+'">'+e(text)+'</a>';
  const empty=message=>'<div class="empty-state"><strong>'+e(message)+'</strong><p>Thử điều chỉnh bộ lọc hoặc quay lại danh sách việc làm.</p></div>';
  async function fetchJobs(){
    // Supabase/PostgREST caps individual queries; gather bounded recent batches.
    const results=[],size=200,max=1000;
    for(let start=0;start<max;start+=size){
      const batch=await request(publicJobsQuery(db).order('created_at',{ascending:false}).order('id',{ascending:true}).range(start,start+size-1));
      results.push(...batch.filter(job=>job.companies?.status==='approved'));
      if(batch.length<size)break;
    }
    return results;
  }
  function option(value,label,selected){
    return '<option value="'+e(value)+'"'+(value===selected?' selected':'')+'>'+e(label)+'</option>';
  }
  function jobCard(job){
    const name=job.companies?.name||'Doanh nghiệp Hưng Yên',initial=String(name).charAt(0).toUpperCase()||'H';
    return '<article class="job marketplace-job">'+
      '<div class="job-top"><div class="job-logo" aria-hidden="true">'+e(initial)+'</div><div class="job-main"><h3 class="job-title">'+link(job.title,'#job/'+job.id)+'</h3>'+
      '<a class="job-company company-text-link" href="#company/'+e(job.company_id)+'">'+e(name)+'</a></div>'+savedAction(job.id)+'</div>'+
      '<p class="job-description">'+e(String(job.description||'').slice(0,175))+(String(job.description||'').length>175?'…':'')+'</p>'+
      '<div class="job-meta"><span class="pill">⌖ '+e(job.location)+'</span><span class="pill">◈ '+e(job.industry)+'</span><span class="pill salary">'+e(salaryLabel(job))+'</span></div>'+
      '<div class="job-actions"><span class="hint">Đăng '+e(new Date(job.created_at).toLocaleDateString('vi-VN'))+'</span><div class="inline-actions">'+
      '<button type="button" class="share-job secondary" data-share="'+e(job.id)+'" data-title="'+e(job.title)+'" aria-label="Chia sẻ '+e(job.title)+'">↗ Chia sẻ</button><a class="button secondary" href="#job/'+e(job.id)+'">Xem chi tiết</a>'+
      '<button type="button" data-apply="'+e(job.id)+'">Ứng tuyển</button></div></div></article>';
  }
  function bindApply(){
    root.querySelectorAll('[data-apply]').forEach(button=>button.onclick=()=>onApply(button.dataset.apply));
    root.querySelectorAll('[data-save]').forEach(button=>button.onclick=async()=>{
      const id=button.dataset.save,desired=!hasSaved(id);
      button.disabled=true;
      let result;
      try{
        if(cloudOwner){
          await onCloudSave(id,desired,cloudOwner);
          if(desired)cloudSaved.add(id);else cloudSaved.delete(id);
          result={saved:desired,ok:true};
        }else result=bookmarks.toggle(id);
        if(!result.ok)throw Error('Không thể lưu việc làm trên thiết bị');
      }catch(error){onMessage(error.message||'Không thể đồng bộ việc làm');button.disabled=false;return}
      button.disabled=false;
      updateSavedCount();
      root.querySelectorAll('[data-save="'+button.dataset.save+'"]').forEach(b=>{
        b.setAttribute('aria-pressed',String(result.saved));b.textContent=savedText(button.dataset.save);
        b.setAttribute('aria-label',result.saved?'Bỏ lưu tin':'Lưu tin tuyển dụng');
      });
      if(root.querySelector('#savedList'))saved().catch(()=>onMessage('Không thể làm mới danh sách đã lưu'));
      else onMessage(result.saved?(cloudOwner?'Đã đồng bộ tin vào tài khoản':'Đã lưu tin trên thiết bị'):'Đã bỏ lưu tin tuyển dụng');
    });
    root.querySelectorAll('[data-share]').forEach(button=>button.onclick=()=>shareJob(button.dataset.share,button.dataset.title));
  }
  async function jobs(){
    const initial=serverSearch?await searchJobsOnServer(db,request,filters,currentPage,selectedCompany):null;
    if(!serverSearch)await loadJobs();
    updateSavedCount();
    const locations=(initial?initial.locations:[...new Set(allJobs.map(j=>j.location).filter(Boolean))]).sort((a,b)=>a.localeCompare(b,'vi'));
    const industries=(initial?initial.industries:[...new Set(allJobs.map(j=>j.industry).filter(Boolean))]).sort((a,b)=>a.localeCompare(b,'vi'));
    const currentCompany=selectedCompany&&((initial?initial.items:allJobs).find(j=>j.company_id===selectedCompany)?.companies?.name||'Doanh nghiệp đã chọn');
    root.innerHTML=
      '<section class="workspace-hero"><span class="eyebrow">✦ Cơ hội nghề nghiệp tại Hưng Yên</span>'+
      '<h1>Việc làm phù hợp.<br>Ứng tuyển dễ dàng.</h1><p>Lọc công việc theo ngành, mức lương và khu vực. Xem chi tiết trước khi gửi hồ sơ trực tiếp đến doanh nghiệp.</p>'+
      '<span class="hero-count"><b>'+(initial?initial.publicTotal:allJobs.length)+'</b> tin đang tuyển'+(!initial&&allJobs.length>=1000?' (1000 tin mới nhất)':'')+'</span></section>'+
      '<section class="panel advanced-search" aria-label="Bộ lọc việc làm">'+
      '<div class="advanced-search-head"><h2>Bộ lọc tìm việc</h2><div class="inline-actions"><a class="button secondary" href="#saved">♥ Đã lưu (<span id="savedSummary">'+allSaved().length+'</span>)</a><button type="button" class="secondary" id="refreshJobs">↻ Làm mới</button><button type="button" class="secondary" id="clearFilters">Đặt lại bộ lọc</button></div></div>'+
      '<div class="advanced-fields"><div><label for="search">Vị trí hoặc doanh nghiệp</label><input type="search" id="search" maxlength="90" placeholder="Ví dụ: ke toan hung yen" aria-describedby="searchHelp"><small id="searchHelp" class="small-note">Tìm có dấu hoặc không dấu, theo nhiều từ khóa.</small></div>'+
      '<div><label for="region">Khu vực làm việc</label><select id="region">'+option('','Tất cả khu vực',filters.location)+locations.map(v=>option(v,v,filters.location)).join('')+'</select></div>'+
      '<div><label for="industry">Ngành nghề</label><select id="industry">'+option('','Tất cả ngành nghề',filters.industry)+industries.map(v=>option(v,v,filters.industry)).join('')+'</select></div>'+
      '<div><label for="salary">Mức lương (triệu/tháng)</label><select id="salary">'+[
        ['','Tất cả mức lương'],['lt10','Dưới 10 triệu'],['10to15','10 – 15 triệu'],
        ['15to25','15 – 25 triệu'],['ge25','Từ 25 triệu'],['negotiable','Thỏa thuận']
      ].map(([v,t])=>option(v,t,filters.salary)).join('')+'</select></div></div>'+
      (currentCompany?'<div class="active-company-filter">Đang xem việc làm của <strong>'+e(currentCompany)+'</strong><button type="button" class="secondary" id="clearCompany">Bỏ lọc doanh nghiệp</button></div>':'')+
      '<div class="quick-filters"><span>Ngành nổi bật:</span>'+industries.slice(0,4).map(v=>'<button type="button" class="quick-filter'+(filters.industry===v?' active':'')+'" data-quick="'+e(v)+'">'+e(v)+'</button>').join('')+'</div></section><section class="marketplace-results" aria-label="Kết quả tuyển dụng">'+
      '<div class="results-heading"><div><span class="eyebrow">VIỆC LÀM ĐÃ DUYỆT</span><h2>Cơ hội mới nhất</h2><div class="result-count" aria-live="polite"><strong id="resultCount">0</strong> việc làm phù hợp</div></div>'+
      '<div><label for="sort">Sắp xếp</label><select id="sort">'+[
        ['newest','Mới nhất'],['oldest','Cũ nhất'],['salarydesc','Lương cao trước'],['salaryasc','Lương thấp trước']
      ].map(([v,t])=>option(v,t,filters.sort)).join('')+'</select></div></div>'+
      '<div id="list" class="job-grid"></div><nav class="pagination" id="pagination" aria-label="Phân trang tin tuyển dụng"></nav></section>';
    const input=root.querySelector('#search');input.value=filters.keyword;
    let revision=0;
    async function draw(preloaded=null){
      const turn=++revision,keyword=filters.keyword;
      root.querySelectorAll('[data-quick]').forEach(b=>{const selected=filters.industry===b.dataset.quick;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))});
      let response=null;
      if(serverSearch){root.querySelector('#list').setAttribute('aria-busy','true');try{response=preloaded||await searchJobsOnServer(db,request,filters,currentPage,selectedCompany)}catch(error){if(turn===revision&&input.isConnected){root.querySelector('#list').setAttribute('aria-busy','false');onMessage('Không thể tải kết quả tìm kiếm')}return}if(turn!==revision||!input.isConnected)return;root.querySelector('#list').setAttribute('aria-busy','false')}
      let visible=response?response.items:allJobs.filter(j=>
        matchesJobKeyword(j,keyword)&&
        (!filters.location||j.location===filters.location)&&
        (!filters.industry||j.industry===filters.industry)&&matchesSalary(j,filters.salary)&&
        (!selectedCompany||j.company_id===selectedCompany));
      if(!response&&filters.sort==='oldest')visible.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
      else if(!response&&filters.sort==='salarydesc')visible.sort((a,b)=>(b.salary_max??b.salary_min??-1)-(a.salary_max??a.salary_min??-1));
      else if(!response&&filters.sort==='salaryasc')visible.sort((a,b)=>(a.salary_min??a.salary_max??Infinity)-(b.salary_min??b.salary_max??Infinity));
      const total=response?response.total:visible.length,pages=Math.max(1,Math.min(10000,Math.ceil(total/pageSize)));
      if(response&&currentPage>pages){currentPage=pages;return draw()}
      currentPage=Math.min(Math.max(1,currentPage),pages);
      root.querySelector('#resultCount').textContent=total;
      root.querySelector('#list').innerHTML=(response?visible:visible.slice((currentPage-1)*pageSize,currentPage*pageSize)).map(jobCard).join('')||empty('Không tìm thấy vị trí phù hợp');
      bindApply();
      const nav=root.querySelector('#pagination');
      nav.innerHTML=pages<=1?'':'<button type="button" class="secondary" data-page-number="'+(currentPage-1)+'"'+(currentPage===1?' disabled':'')+'>← Trước</button>'+
        '<span>Trang '+currentPage+' / '+pages+'</span>'+
        '<button type="button" class="secondary" data-page-number="'+(currentPage+1)+'"'+(currentPage===pages?' disabled':'')+'>Sau →</button>';
      nav.querySelectorAll('[data-page-number]').forEach(b=>b.onclick=()=>{
        const next=Number(b.dataset.pageNumber);
        if(next<1||next>pages)return;
        currentPage=next;draw();
        root.querySelector('.marketplace-results').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
      });
    }
    root.querySelectorAll('[data-quick]').forEach(button=>button.onclick=()=>{filters.industry=filters.industry===button.dataset.quick?'':button.dataset.quick;root.querySelector('#industry').value=filters.industry;currentPage=1;draw()});
    let debounce;
    input.oninput=()=>{filters.keyword=input.value;currentPage=1;clearTimeout(debounce);if(serverSearch){revision++;debounce=setTimeout(()=>{if(input.isConnected)draw()},250)}else draw()};
    for(const [id,key] of [['region','location'],['industry','industry'],['salary','salary'],['sort','sort']])
      root.querySelector('#'+id).onchange=event=>{filters[key]=event.target.value;currentPage=1;draw()};
    root.querySelector('#clearFilters').onclick=()=>{filters=filterDefaults();selectedCompany='';currentPage=1;return jobs()};
    root.querySelector('#refreshJobs').onclick=()=>{allJobs=null;currentPage=1;jobs().catch(()=>onMessage('Không thể tải lại danh sách việc làm'))};
    if(root.querySelector('#clearCompany'))root.querySelector('#clearCompany').onclick=()=>{selectedCompany='';currentPage=1;jobs()};
    draw(initial);
  }

  async function saved(){
    updateSavedCount();
    const ids=allSaved(),items=await loadSavedPublicJobs(db,request,ids);
    root.innerHTML=heading('Cơ hội yêu thích','Việc làm đã lưu',(cloudOwner?'Việc làm đã đồng bộ theo tài khoản, có thể xem trên các thiết bị đăng nhập.':'Các tin lưu trên thiết bị này sẽ được chuyển vào tài khoản khi bạn đăng nhập.'))+
      '<div class="saved-overview panel"><div><span class="eyebrow">DANH SÁCH CỦA BẠN</span><h2>'+items.length+' tin tuyển dụng còn hiệu lực</h2>'+
      '<p class="muted">Chỉ hiển thị tin đang tuyển. Tin đã đóng sẽ không xuất hiện; liên kết chia sẻ vẫn kiểm tra quyền công khai.</p></div>'+
      '<a href="#jobs" class="button">Khám phá việc làm →</a></div>'+
      '<div id="savedList" class="job-grid saved-grid">'+(items.length?items.map(jobCard).join('')+
      '':empty('Bạn chưa lưu công việc nào đang tuyển'))+'</div>';
    bindApply();
  }
  async function jobDetail(id){
    if(!uuid.test(id)){root.innerHTML=empty('Đường dẫn công việc không hợp lệ');return}
    const job=await request(db.from('jobs')
      .select('id,company_id,title,description,requirements,location,industry,salary_min,salary_max,created_at,companies(id,name,description,location,status,industry,company_size)')
      .eq('id',id).eq('status','published').maybeSingle());
    if(!job||job.companies?.status!=='approved'){root.innerHTML=empty('Tin tuyển dụng không còn được công khai');return}
    const company=job.companies;
    root.innerHTML='<div class="detail-breadcrumb">'+link('← Quay lại việc làm','#jobs')+'</div>'+
      '<div class="detail-layout"><article class="panel detail-primary">'+
      '<span class="eyebrow">TIN TUYỂN DỤNG ĐÃ KIỂM DUYỆT</span><h1>'+e(job.title)+'</h1>'+
      '<div class="detail-company">'+link(company.name,'#company/'+e(company.id),'company-text-link')+'</div><div class="detail-social-actions">'+savedAction(job.id)+'<button type="button" class="secondary" data-share="'+e(job.id)+'" data-title="'+e(job.title)+'">↗ Chia sẻ tin</button></div>'+
      '<div class="job-meta detail-chips"><span class="pill">⌖ '+e(job.location)+'</span><span class="pill">◈ '+e(job.industry)+'</span><span class="pill salary">'+e(salaryLabel(job))+'</span></div>'+
      '<h2>Giới thiệu công việc</h2><div class="long-copy">'+e(job.description||'Chưa có mô tả')+'</div>'+
      '<h2>Yêu cầu ứng viên</h2><div class="long-copy">'+e(job.requirements||'Nhà tuyển dụng chưa cập nhật yêu cầu chi tiết.')+'</div>'+
      '<p class="small-note">Tin đăng '+e(new Date(job.created_at).toLocaleDateString('vi-VN'))+'</p></article>'+
      '<aside class="detail-aside"><div class="panel"><span class="eyebrow">CƠ HỘI DÀNH CHO BẠN</span><h2>Ứng tuyển vị trí này</h2><p class="muted">Gửi thông tin giới thiệu và CV PDF an toàn đến doanh nghiệp.</p>'+
      '<button type="button" id="detailApply" class="wide-button">Ứng tuyển ngay →</button><p class="small-note">Tệp CV được lưu trong khu vực riêng tư.</p></div>'+
      '<div class="panel company-mini"><h2>Thông tin doanh nghiệp</h2><div class="company-avatar">'+e(company.name.charAt(0))+'</div><strong>'+e(company.name)+'</strong>'+
      '<p class="muted">⌖ '+e(company.location)+'</p><p>'+e(String(company.description||'').slice(0,180)||'Doanh nghiệp đã được kiểm duyệt trên Hưng Yên Jobs.')+'</p>'+
      link('Xem hồ sơ doanh nghiệp →','#company/'+e(company.id),'text-link')+'</div></aside></div>';
    root.querySelector('#detailApply').onclick=()=>onApply(job.id);
    bindApply();
  }
  function safeWebsite(value){
    if(typeof value!=='string'||!value.trim()||value.length>2048)return null;
    try{
      const url=new URL(value.trim());
      if(url.protocol!=='https:'||!url.hostname.includes('.')||url.username||url.password)return null;
      if(!/^[a-z0-9.-]+$/i.test(url.hostname)||url.hostname.startsWith('.')||url.hostname.endsWith('.')||url.hostname.includes('..'))return null;
      return url.href;
    }catch{return null}
  }
  async function companyProfile(id){
    if(!uuid.test(id)){root.innerHTML=empty('Đường dẫn doanh nghiệp không hợp lệ');return}
    const company=await request(db.from('companies').select('id,name,description,location,status,industry,company_size,founded_year,website,benefits')
      .eq('id',id).eq('status','approved').maybeSingle());
    if(!company){root.innerHTML=empty('Hồ sơ doanh nghiệp chưa được công khai');return}
    const companyJobs=await request(db.from('jobs')
      .select('id,company_id,title,description,location,industry,salary_min,salary_max,created_at,companies(id,name)')
      .eq('company_id',company.id).eq('status','published').order('created_at',{ascending:false}).limit(100));
    root.innerHTML='<div class="detail-breadcrumb">'+link('← Quay lại việc làm','#jobs')+'</div>'+
      '<section class="company-profile-hero"><div class="company-profile-logo">'+e(company.name.charAt(0).toUpperCase())+'</div>'+
      '<div><span class="eyebrow">HỒ SƠ DOANH NGHIỆP ĐÃ DUYỆT</span><h1>'+e(company.name)+'</h1><p>⌖ '+e(company.location)+'</p></div></section>'+
      '<div class="detail-layout"><div class="panel detail-primary"><h2>Giới thiệu doanh nghiệp</h2>'+
      '<div class="company-facts">'+
      (company.industry?'<span class="pill">Lĩnh vực: '+e(company.industry)+'</span>':'')+
      (company.company_size?'<span class="pill">Quy mô: '+e(company.company_size)+'</span>':'')+
      (company.founded_year?'<span class="pill">Thành lập: '+e(company.founded_year)+'</span>':'')+
      '</div><div class="long-copy">'+e(company.description||'Doanh nghiệp chưa cập nhật phần giới thiệu. Vui lòng xem các vị trí đang tuyển phía dưới.')+'</div>'+
      (company.benefits?'<h2>Phúc lợi và môi trường làm việc</h2><div class="long-copy">'+e(company.benefits)+'</div>':'')+
      (safeWebsite(company.website)?'<p><a class="button secondary" href="'+e(safeWebsite(company.website))+'" target="_blank" rel="noopener noreferrer">Truy cập website doanh nghiệp ↗</a></p>':'')+
      '<div class="results-heading"><h2>Vị trí đang tuyển</h2><span class="result-count">'+companyJobs.length+' công việc</span></div>'+
      '<div class="company-job-grid">'+(companyJobs.length?companyJobs.map(jobCard).join(''):empty('Doanh nghiệp chưa có vị trí đang tuyển'))+'</div></div>'+
      '<aside class="detail-aside"><div class="panel"><h2>Thông tin tuyển dụng</h2>'+
      '<div class="company-summary-number">'+companyJobs.length+'</div><p class="muted">Tin tuyển dụng đã xuất bản</p>'+
      '<button id="viewCompanyJobs" type="button" class="wide-button">Tìm việc tại doanh nghiệp →</button></div></aside></div>';
    bindApply();
    root.querySelector('#viewCompanyJobs').onclick=()=>{selectedCompany=company.id;currentPage=1;location.hash='jobs'};
  }
  return {jobs,saved,jobDetail,companyProfile,bookmarks,setCloudSaved};
}
