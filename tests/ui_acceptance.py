#!/usr/bin/env python3
"""Browser-level acceptance tests for public Hưng Yên Jobs and isolated admin UI.

Public checks use the deployed GitHub Pages and actual public Supabase reads.
Admin checks mock the authentication/data adapter in the browser (NO real credentials,
NO DB mutations); real admin RLS is checked separately by Supabase SQL.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("HYJOBS_URL", "https://infiniti-money.github.io/Web-tuyen-dung/app.html")
JOB = "6b11db28-62f5-48f3-91d7-404a356cf31d"
COMPANY = "2ee1ec80-0d62-4f4a-822c-efb6f5c8af07"
TITLE = "[TEST] Nhân viên kho Hưng Yên"
ORG = "CTY KIỂM THỬ HƯNG YÊN"
ARTIFACTS = Path(os.environ.get("UI_ARTIFACT_DIR", "qa-browser-artifacts"))
ARTIFACTS.mkdir(parents=True, exist_ok=True)
results = []

# This mock is used *only* for testing the visual Admin interface.
# It must not be deployed or used to claim that real Admin login succeeded.
ADMIN_MOCK = r"""
const ADMIN = '6de4092d-e022-4295-8ec9-1abe37978b2b';
const COMPANY = '2ee1ec80-0d62-4f4a-822c-efb6f5c8af07';
const testCompany = {id:COMPANY, owner_id:'fake-owner',name:'CTY KIỂM THỬ HƯNG YÊN',
  status:'approved',location:'Hưng Yên',created_at:'2026-10-31T00:00:00Z'};
const jobs = [
 {id:'6b11db28-62f5-48f3-91d7-404a356cf31d',title:'[TEST] Nhân viên kho Hưng Yên',
  status:'published',location:'Mỹ Hào, Hưng Yên',company_id:COMPANY,
  companies:{name:testCompany.name,status:'approved'},created_at:'2026-10-31T00:00:00Z'},
 {id:'d20ab8d3-416c-42e2-8174-1431a7fbd6c4',title:'nhân viên kho',
  status:'closed',location:'Hưng Yên',company_id:COMPANY,
  companies:{name:testCompany.name,status:'approved'},created_at:'2026-10-31T01:00:00Z'},
];
const source={profiles:[{id:ADMIN,role:'admin',full_name:'QA Admin'}],
  companies:[testCompany],jobs};
class Query {
 constructor(table){this.table=table;this.conditions=[];this.max=1000;}
 select(fields,options){this.countOnly=options?.head===true;return this;}
 eq(field,value){this.conditions.push([field,value]);return this;}
 gte(field,value){this.conditions.push([field,value,'gte']);return this;}
 lt(field,value){this.conditions.push([field,value,'lt']);return this;}
 order(){return this;}
 limit(max){this.max=max;return this;}
 _items(){return (source[this.table]||[]).filter(row=>this.conditions.every(([key,value,op])=>
   op==='gte'?row[key]>=value:op==='lt'?row[key]<value:row[key]===value)).slice(0,this.max);}
 then(resolve,reject){const items=this._items();return Promise.resolve({data:this.countOnly?null:items,count:this.countOnly?items.length:null,error:null}).then(resolve,reject);}
 single(){const data=this._items()[0];return Promise.resolve({data:data||null,
   error:data?null:{message:'not found'}});}
 maybeSingle(){return Promise.resolve({data:this._items()[0]||null,error:null});}
}
export function createClient(){
  return {
    auth:{getUser:async()=>({data:{user:{id:ADMIN,email:'qa-admin@example.invalid'}}})},
    from:(table)=>new Query(table),
    rpc:async()=>({data:[],error:null})
  };
}
"""

def check(name, callback):
    try:
        callback()
        results.append({"check": name, "status": "PASS"})
        print("PASS", name, flush=True)
    except Exception as exc:
        results.append({"check": name, "status": "FAIL", "error": str(exc)})
        print("FAIL", name, str(exc), flush=True)
        raise

def wait_ready(page, selector):
    page.locator(selector).first.wait_for(state="visible", timeout=45000)

def no_horizontal_overflow(page):
    dims = page.evaluate("""() => ({
        viewport:window.innerWidth,
        document:document.documentElement.scrollWidth,
        body:document.body.scrollWidth
    })""")
    assert dims["document"] <= dims["viewport"] + 3, f"Horizontal overflow: {dims}"

def test_mobile_filters(browser, width, height):
    context = browser.new_context(viewport={"width":width,"height":height},
        device_scale_factor=1,is_mobile=True,has_touch=True)
    page = context.new_page()
    try:
        page.goto(BASE + "#jobs", wait_until="domcontentloaded", timeout=65000)
        wait_ready(page, "#list .job")
        assert TITLE in page.locator("#list").inner_text()
        assert page.locator("#resultCount").inner_text().strip() == "1"
        no_horizontal_overflow(page)
        # Real dropdown interactions on mobile viewport
        page.locator("#industry").select_option(label="Kho vận")
        assert page.locator("#resultCount").inner_text().strip() == "1"
        page.locator("#region").select_option(label="Mỹ Hào, Hưng Yên")
        assert page.locator("#resultCount").inner_text().strip() == "1"
        page.locator("#salary").select_option("ge25")
        assert page.locator("#resultCount").inner_text().strip() == "0"
        page.locator("#salary").select_option("10to15")
        assert page.locator("#resultCount").inner_text().strip() == "1"
        page.locator("#search").fill("cong-viec-chac-chan-khong-co-qa-999")
        assert page.locator("#resultCount").inner_text().strip() == "0"
        page.locator("#clearFilters").click()
        assert page.locator("#resultCount").inner_text().strip() == "1"
        page.locator("#sort").select_option("salarydesc")
        assert TITLE in page.locator("#list").inner_text()
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS / f"mobile-filters-{width}.png"),full_page=True)
    finally:
        context.close()

def test_public_detail(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,
                                device_scale_factor=1,has_touch=True)
    page=context.new_page()
    errors=[]
    page.on("pageerror", lambda ex: errors.append(str(ex)))
    try:
        # Deep link must load directly, not only after coming from the listing page.
        page.goto(BASE+"#job/"+JOB,wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,".detail-primary h1")
        assert TITLE in page.locator(".detail-primary h1").inner_text()
        assert ORG in page.locator(".detail-company").inner_text()
        assert page.get_by_role("button",name="Ứng tuyển ngay").is_visible()
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"job-detail-mobile.png"),full_page=True)
        # Use the real on-screen company link.
        page.locator(".detail-company a").click()
        try:
            page.locator(".company-profile-hero h1").wait_for(state="visible",timeout=12000)
        except Exception:
            print("DEBUG company navigation:",page.url,flush=True)
            print("DEBUG company root:",page.locator("#root").inner_text()[:1400],flush=True)
            print("DEBUG runtime errors:",errors,flush=True)
            page.screenshot(path=str(ARTIFACTS/"company-navigation-debug.png"),full_page=True)
            raise
        assert ORG in page.locator(".company-profile-hero h1").inner_text()
        assert TITLE in page.locator(".company-job-grid").inner_text()
        assert page.locator("#viewCompanyJobs").is_visible()
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"company-profile-mobile.png"),full_page=True)
        # Opening a company deep link in a new page must also succeed.
        page.goto(BASE+"#company/"+COMPANY,wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,".company-profile-hero h1")
        assert ORG in page.locator(".company-profile-hero h1").inner_text()
    finally:
        context.close()

def test_invalid_detail(browser):
    page=browser.new_page(viewport={"width":390,"height":844})
    try:
        page.goto(BASE+"#job/00000000-0000-4000-8000-000000000000",
                  wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,".empty-state")
        assert "không còn được công khai" in page.locator(".empty-state").inner_text().lower()
        assert page.locator(".detail-primary").count()==0
    finally:page.close()

def test_admin_visual_mock(browser):
    context=browser.new_context(viewport={"width":390,"height":844},
                                is_mobile=True,has_touch=True)
    async_errors=[]
    page=context.new_page()
    page.on("pageerror",lambda e:async_errors.append(str(e)))
    page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",
       lambda route:route.fulfill(status=200,content_type="text/javascript",
          headers={"access-control-allow-origin":"*"},body=ADMIN_MOCK))
    try:
        page.goto(BASE+"?qa_admin=1#dashboard",wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,"#adminJobCount")
        assert page.locator("#adminJobCount").inner_text().strip()=="0 tin tuyển dụng"
        page.locator("#jobFilter").select_option("published")
        assert page.locator("#adminJobCount").inner_text().strip()=="1 tin tuyển dụng"
        assert TITLE in page.locator("#adminJobs").inner_text()
        page.locator("#jobFilter").select_option("closed")
        assert page.locator("#adminJobCount").inner_text().strip()=="1 tin tuyển dụng"
        assert "nhân viên kho" in page.locator("#adminJobs").inner_text().lower()
        page.locator("#adminSearch").fill("cong-ty-khong-co-qa-999")
        assert page.locator("#adminJobCount").inner_text().strip()=="0 tin tuyển dụng"
        page.locator("#adminSearch").fill("")
        page.locator("#companyFilter").select_option("approved")
        assert page.locator("#adminCompanyCount").inner_text().strip()=="1 doanh nghiệp"
        assert "CTY KIỂM THỬ HƯNG YÊN" in page.locator("#adminCompanies").inner_text()
        page.locator("#jobFilter").select_option("pending")
        assert page.get_by_role("heading",name="Hồ sơ tuyển dụng theo trạng thái").is_visible()
        assert page.get_by_role("heading",name="Xu hướng hồ sơ theo tuần").is_visible()
        assert page.get_by_role("heading",name="Báo cáo ngày, tuần, tháng").is_visible()
        page.locator("#reportPeriod").select_option("2")
        assert page.locator("#reportCards .stat-card").count()==1
        assert page.locator("#reportChart progress").count()==1
        with page.expect_download() as download:
            page.locator("#exportReport").click()
        csv=Path(download.value.path()).read_text(encoding="utf-8-sig")
        assert "Tháng trước" in csv and "Hôm qua" not in csv and "@" not in csv
        page.locator("#reportPeriod").select_option("all")
        assert page.locator("#reportCards .stat-card").count()==3
        assert page.locator("#reportChart progress").count()==3
        page.locator("[data-theme-select]").select_option("dark")
        assert page.locator("html").get_attribute("data-theme")=="dark"
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"admin-dark-mobile.png"),full_page=True)
        page.locator("[data-theme-select]").select_option("light")
        assert page.locator("html").get_attribute("data-theme")=="light"
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"admin-filters-mocked-mobile.png"),full_page=True)
        assert not async_errors, async_errors
    finally:context.close()

# Separate isolated employer scenario; uses synthetic data, no real credentials or writes.
EMPLOYER_MOCK = (ADMIN_MOCK
    .replace("owner_id:'fake-owner'", "owner_id:ADMIN")
    .replace("role:'admin'", "role:'employer'")
    .replace("rpc:async()=>({data:[],error:null})", """rpc:async()=>({data:[{
      id:'fe100000-0000-4000-8000-000000000056',
      job_id:'6b11db28-62f5-48f3-91d7-404a356cf31d',
      full_name:'Ứng viên thử nghiệm',status:'reviewing',
      cover_letter:'Hồ sơ mô phỏng kiểm thử bộ lọc',cv_path:null
    }],error:null})"""))

def test_saved_jobs_mobile(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,
                                has_touch=True,device_scale_factor=1)
    page=context.new_page()
    try:
        page.goto(BASE+"#jobs",wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,"#list [data-save]")
        page.locator("#list [data-save]").first.click()
        assert page.locator("#savedCounter").inner_text()=="1"
        assert page.locator("#savedSummary").inner_text()=="1"
        page.locator('a[href="#saved"]').first.click()
        wait_ready(page,"#savedList .job")
        assert TITLE in page.locator("#savedList").inner_text()
        page.reload(wait_until="domcontentloaded")
        wait_ready(page,"#savedList .job")
        assert TITLE in page.locator("#savedList").inner_text()
        assert page.locator("#savedCounter").inner_text()=="1"
        page.locator('#savedList [data-save]').first.click()
        wait_ready(page,'.empty-state')
        assert page.locator("#savedCounter").inner_text()=="0"
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"saved-jobs-mobile.png"),full_page=True)
    finally:context.close()

def test_employer_review_filters_mock(browser):
    context=browser.new_context(viewport={"width":390,"height":844},
                                is_mobile=True,has_touch=True)
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda ex:errors.append(str(ex)))
    page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",
      lambda route:route.fulfill(status=200,content_type="text/javascript",
        headers={"access-control-allow-origin":"*"},body=EMPLOYER_MOCK))
    try:
        page.goto(BASE+"?qa_recruiter=1#dashboard",wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,"#applicantSearch")
        assert page.locator("#interviewCalendar").is_visible()
        assert page.locator("#applicantCount").inner_text()=="1 / 1 hồ sơ"
        page.locator("#applicantFilter").select_option("submitted")
        assert page.locator("#applicantCount").inner_text()=="0 / 1 hồ sơ"
        page.locator("#applicantFilter").select_option("reviewing")
        assert page.locator("#applicantCount").inner_text()=="1 / 1 hồ sơ"
        page.locator("#applicantSearch").fill("ho-so-khong-ton-tai")
        assert page.locator("#applicantCount").inner_text()=="0 / 1 hồ sơ"
        page.locator("#applicantSearch").fill("")
        assert page.locator("#applicantCount").inner_text()=="1 / 1 hồ sơ"
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"employer-applicant-filters-mobile.png"),full_page=True)
        assert not errors,errors
    finally:context.close()


# Isolated candidate render checks: Supabase client is mocked; no real personal data.
CANDIDATE_MOCK = ADMIN_MOCK.replace("role:'admin'","role:'candidate'")

def test_candidate_alert_and_cv_routes_mock(browser):
    context=browser.new_context(viewport={"width":390,"height":844},
                                is_mobile=True,has_touch=True)
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",
       lambda route:route.fulfill(status=200,content_type="text/javascript",
         headers={"access-control-allow-origin":"*"},body=CANDIDATE_MOCK))
    try:
        page.goto(BASE+"?qa_candidate=1#alerts",wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,"#alertPrefsForm")
        assert page.get_by_text("Thông báo việc làm phù hợp").is_visible()
        assert page.locator("#alertKeyword").count()==1
        assert page.locator("#alertSalary").count()==1
        assert page.locator('input[name="email_opt_in"]').count()==1
        assert not page.locator('input[name="email_opt_in"]').is_checked()
        assert page.locator("#enablePush").is_disabled()  # Missing public VAPID key, fail closed
        assert page.locator("#disablePush").count()==1
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"alerts-mobile-mocked.png"),full_page=True)
        page.goto(BASE+"?qa_candidate=1#cv",wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,"#cvLibraryForm")
        assert page.locator("#cvLibraryInput").count()==1
        page.locator("#cvName").fill("Ứng viên QA <script>")
        page.locator("#cvRole").fill("Kế toán")
        page.locator("#cvCertificates").fill("Chứng chỉ QA")
        assert "Chứng chỉ QA" in page.locator("#cvPreview").inner_text()
        page.locator("#cvTemplate").select_option("modern")
        assert page.locator("#cvPreview").get_attribute("data-template")=="modern"
        page.locator("#cvLanguages").fill("Tiếng Anh QA")
        page.locator("#cvTemplate").select_option("executive")
        assert page.locator("#cvPreview").get_attribute("data-template")=="executive"
        assert "Tiếng Anh QA" in page.locator("#cvPreview").inner_text()
        page.locator("#cvDensity").select_option("compact")
        assert page.locator("#cvPreview").get_attribute("data-density")=="compact"
        page.locator("#cvProjects").fill("Dự án QA")
        assert "Dự án QA" in page.locator("#cvPreview").inner_text()
        page.locator("#cvAccent").select_option("teal")
        assert page.locator("#cvPreview").get_attribute("data-accent")=="teal"
        assert page.locator("#cvPreview").inner_text().find("Ứng viên QA <script>")>=0
        assert page.locator("#cvPreview script").count()==0
        page.evaluate("window.print=()=>{window.__printClass=document.body.classList.contains('printing-cv')}")
        page.locator("#cvPreviewToggle").click()
        assert page.locator("#cvPreviewToggle").get_attribute("aria-expanded")=="false"
        assert not page.locator("#cvPreview").is_visible()
        page.locator("#cvBuilder button[type=submit]").click()
        assert page.evaluate("window.__printClass") is True
        page.evaluate("document.body.classList.add('printing-cv')")
        page.emulate_media(media="print")
        assert not page.locator("#cvBuilder").is_visible()
        assert page.locator("#cvPreview").is_visible()
        for template in ["classic","modern","compact","executive"]:
            page.locator("#cvPreview").evaluate("(el,t)=>el.dataset.template=t",template)
            pdf=page.pdf(format="A4")
            assert pdf.startswith(b"%PDF-") and len(pdf)>1000
        page.emulate_media(media="screen")
        page.evaluate("document.body.classList.remove('printing-cv')")
        page.locator("#cvPreviewToggle").click()
        assert page.locator("#cvPreviewToggle").get_attribute("aria-expanded")=="true"
        page.locator("#cvBuilder button[type=reset]").click()
        assert page.locator("#cvPreview").inner_text()==""
        assert "CV của tôi" in page.locator("#root").inner_text()
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"cv-library-mobile-mocked.png"),full_page=True)
        page.goto(BASE+"?qa_candidate=1#account",wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,"#profilePhone")
        assert page.locator("#accountEmail").is_visible()
        assert page.locator("#accountEmail").get_attribute("readonly") is not None
        assert page.locator("#profileBirthDate").get_attribute("type")=="date"
        assert page.locator("#profilePhone").get_attribute("type")=="tel"
        page.locator("#profilePhone").fill("not-a-number")
        page.locator("#updateProfile").click()
        assert "Số điện thoại" in page.locator("#alert").inner_text()
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"candidate-contact-profile-mobile-mocked.png"),full_page=True)
        assert not errors,errors
    finally:context.close()


def test_privacy_rights_mobile(browser):
    # Public notice uses the actual site. Account-role views are safely mocked.
    public=browser.new_page(viewport={"width":390,"height":844})
    try:
        public.goto(BASE+"#privacy",wait_until="domcontentloaded",timeout=65000)
        wait_ready(public,".privacy-article")
        assert "xóa dữ liệu" in public.locator(".privacy-article").inner_text().lower()
        assert public.locator('a[href="#data-rights"]').count()>=1
        no_horizontal_overflow(public)
        public.screenshot(path=str(ARTIFACTS/"privacy-public-mobile.png"),full_page=True)
    finally: public.close()
    for role,stub,selector in [
        ("candidate",CANDIDATE_MOCK,"#dataRightsForm"),
        ("admin",ADMIN_MOCK,"#rightsStatusFilter")
    ]:
        context=browser.new_context(viewport={"width":390,"height":844},
                                    is_mobile=True,has_touch=True)
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda ex:errors.append(str(ex)))
        def serve_test_supabase(route):
            route.fulfill(status=200,content_type="text/javascript",
                headers={"access-control-allow-origin":"*"},body=stub)
        page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",serve_test_supabase)
        try:
            page.goto(BASE+("#data-rights" if role=="candidate" else "#admin-rights"),
                      wait_until="domcontentloaded",timeout=65000)
            wait_ready(page,selector)
            if role=="candidate":
                assert page.locator("#exportMyData").is_visible()
                assert page.locator("#rightsKind").count()==1
                assert "Lịch sử yêu cầu" in page.locator("#root").inner_text()
            else:
                assert page.locator("#rightsQueueCount").inner_text().startswith("0 / 0")
                assert "xóa" in page.locator("#root").inner_text().lower()
            no_horizontal_overflow(page)
            page.screenshot(path=str(ARTIFACTS/f"privacy-{role}-mobile-mocked.png"),full_page=True)
            assert not errors,errors
        finally:context.close()


# Browser-only simulation. Does not use real Cloudflare keys or Supabase Auth accounts.
AUTH_CAPTCHA_MOCK = r"""
export function createClient() {
  return {auth:{
    getUser:async()=>({data:{user:null},error:null}),
    signInWithPassword:async payload=>{
      (window.__authCalls??=[]).push({kind:"login",payload});
      return {data:{user:null},error:null};
    },
    signUp:async payload=>{
      (window.__authCalls??=[]).push({kind:"register",payload});
      return {data:{user:null},error:null};
    },
    resend:async payload=>{
      (window.__authCalls??=[]).push({kind:"resend",payload});
      return {data:{},error:null};
    }
  }};
}
"""
FAKE_TURNSTILE = r"""
window.__captchaReset = 0;
window.turnstile = {
 render(holder,settings) {
  const btn=document.createElement('button');
  btn.type='button'; btn.className='fake-captcha-verify';
  btn.textContent='Verify mock challenge';
  btn.addEventListener('click',()=>settings.callback('mock-browser-challenge-token'));
  holder.append(btn);
  return holder;
 },
 reset(widget) {window.__captchaReset++;},
 remove() {}
};
"""

def test_turnstile_auth_verification_mock(browser):
    context=browser.new_context(viewport={"width":390,"height":844},
                                is_mobile=True,has_touch=True)
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.route("**/config.turnstile.js",lambda route:route.fulfill(
      status=200,content_type="text/javascript",
      body="window.HYJOBS_TURNSTILE = {enabled:true,siteKey:'public-qa-site-key-123'};"))
    page.route("**/challenges.cloudflare.com/turnstile/v0/api.js*",
      lambda route:route.fulfill(status=200,content_type="text/javascript",
        headers={"access-control-allow-origin":"*"},body=FAKE_TURNSTILE))
    page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",
      lambda route:route.fulfill(status=200,content_type="text/javascript",
        headers={"access-control-allow-origin":"*"},body=AUTH_CAPTCHA_MOCK))
    try:
        page.goto(BASE+"?qa_turnstile=1#account",wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,"#login .fake-captcha-verify")
        assert page.locator("#register .fake-captcha-verify").count()==1
        assert page.locator("#resendConfirmation .fake-captcha-verify").count()==1
        page.locator("#login input[name=email]").fill("qa@example.invalid")
        page.locator("#login input[name=password]").fill("safe-password-123")
        page.locator("#login button").last.click()
        assert "cần hoàn thành xác minh" in page.locator("#alert").inner_text().lower()
        assert page.evaluate("window.__authCalls?.length || 0")==0
        page.locator("#login .fake-captcha-verify").click()
        page.locator("#login button").last.click()
        page.wait_for_function("window.__authCalls?.length===1",timeout=15000)
        calls=page.evaluate("window.__authCalls")
        assert calls[0]["kind"]=="login"
        assert calls[0]["payload"]["options"]["captchaToken"]=="mock-browser-challenge-token"
        assert page.evaluate("window.__captchaReset")>=1
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"turnstile-auth-mobile-mocked.png"),full_page=True)
        assert not errors,errors
    finally:context.close()


GOOGLE_AUTH_MOCK = r"""
export function createClient(){
 return {auth:{
  getUser:async()=>({data:{user:null},error:null}),
  signInWithOAuth:async payload=>{
    window.__googleOAuthCalls??=[];
    window.__googleOAuthCalls.push(payload);
    return {data:{url:'https://accounts.google.com/mock-consent'},error:null};
  }
 }};
}
"""

def test_google_auth_mobile_mock(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("**/config.google.js",lambda route:route.fulfill(status=200,
        content_type="text/javascript",body="window.HYJOBS_GOOGLE_AUTH = {enabled:true};"))
    page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",
      lambda route:route.fulfill(status=200,content_type="text/javascript",
        headers={"access-control-allow-origin":"*"},body=GOOGLE_AUTH_MOCK))
    try:
        page.goto(BASE+"?qa_google=1#account",wait_until="domcontentloaded",timeout=65000)
        wait_ready(page,"#googleLogin")
        assert page.locator("#googleLogin").is_visible()
        assert page.locator("#login input[type=password]").is_visible()
        no_horizontal_overflow(page)
        page.locator("#googleLogin").click()
        page.wait_for_function("window.__googleOAuthCalls?.length===1",timeout=15000)
        call=page.evaluate("window.__googleOAuthCalls[0]")
        assert call["provider"]=="google"
        assert call["options"]["redirectTo"] == BASE.split("?")[0]
        page.screenshot(path=str(ARTIFACTS/"google-oauth-mobile-mocked.png"),full_page=True)
        assert not errors,errors
    finally:context.close()


SERVER_SEARCH_MOCK = r"""
const data=Array.from({length:25},(_,i)=>({id:'30000000-0000-4000-8000-'+String(i+1).padStart(12,'0'),company_id:'10000000-0000-4000-8000-000000000001',title:'Kế toán '+(i+1),description:'QA',location:'Hưng Yên',industry:'Tài chính',salary_min:10,salary_max:15,created_at:'2026-10-31T00:00:00Z',companies:{status:'approved',name:'Đông Á'}}));
export function createClient(){return {auth:{getUser:async()=>({data:{user:null}})},rpc:async(name,p)=>{
 if(name!=='search_public_jobs_v2')throw Error('Unexpected RPC');
 window.__searchCalls??=[];window.__searchCalls.push(p);
 const items=p.p_keyword==='none'?[]:data;
 return {data:{total:items.length,publicTotal:data.length,locations:['Hưng Yên'],industries:['Tài chính'],items:items.slice((p.p_page-1)*12,p.p_page*12)},error:null};
}}}
"""
def test_server_search_mock(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,service_workers="block")
    page=context.new_page()
    try:
        page.route("**/config.public.js",lambda route:route.fulfill(status=200,content_type="text/javascript",body="window.HYJOBS_CONFIG={url:'https://qa.supabase.co',anonKey:'sb_publishable_fixture',serverSearch:true};"))
        page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",lambda route:route.fulfill(status=200,content_type="text/javascript",headers={"access-control-allow-origin":"*"},body=SERVER_SEARCH_MOCK))
        page.goto(BASE+"#jobs",wait_until="domcontentloaded")
        wait_ready(page,"#list .job")
        assert page.locator("#resultCount").inner_text()=="25"
        assert page.locator("#list .job").count()==12
        assert page.evaluate("window.__searchCalls.length")==1
        page.locator('#pagination button').last.click()
        page.wait_for_function("document.querySelector('#pagination').innerText.includes('2 / 3')")
        assert "Kế toán 13" in page.locator("#list").inner_text()
        page.locator("#search").fill("none")
        page.wait_for_function("document.querySelector('#resultCount').innerText==='0'")
        assert page.locator("#list .job").count()==0
        assert page.evaluate("window.__searchCalls.at(-1).p_page")==1
        no_horizontal_overflow(page)
    finally:context.close()


def test_interview_inbox_mock(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,service_workers="block")
    page=context.new_page()
    try:
        mock=CANDIDATE_MOCK.replace("companies:[testCompany],jobs};", """companies:[testCompany],jobs,
          interview_events:[{id:'80000000-0000-4000-8000-000000000001',recipient_id:ADMIN,
          kind:'scheduled',created_at:'2026-12-01T00:00:00Z',read_at:null}]};""").replace(
          "rpc:async()=>({data:[],error:null})",
          "rpc:async(name,args)=>{if(name==='mark_interview_event_read'){window.__readEvent=args.p_event;return {data:true,error:null}}return {data:[],error:null}}")
        page.route("**/config.public.js",lambda route:route.fulfill(status=200,content_type="text/javascript",body="window.HYJOBS_CONFIG={url:'https://qa.supabase.co',anonKey:'sb_publishable_fixture',interviews:true};"))
        page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",lambda route:route.fulfill(status=200,content_type="text/javascript",headers={"access-control-allow-origin":"*"},body=mock))
        page.goto(BASE+"#interviews",wait_until="domcontentloaded")
        wait_ready(page,"#interviewFilter")
        page.locator("#interviewFilter").select_option("unread")
        assert page.get_by_text("Có lịch phỏng vấn mới").is_visible()
        page.locator("[data-read-event]").click()
        page.wait_for_function("document.querySelector('#inboxCount').innerText.startsWith('0 ')")
        assert page.evaluate("window.__readEvent")=="80000000-0000-4000-8000-000000000001"
        page.locator("#interviewFilter").select_option("all")
        assert page.get_by_text("Đã đọc",exact=True).is_visible()
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"interview-inbox-mobile-mocked.png"),full_page=True)
    finally:context.close()


def test_admin_review_mock(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,service_workers="block")
    page=context.new_page()
    calls=[]
    try:
        mock=ADMIN_MOCK.replace("rpc:async()=>({data:[],error:null})", """rpc:async(name,args)=>{
          if(name==='admin_job_review_signals'){window.__reviewCalls=(window.__reviewCalls||0)+1;return {data:[{job_id:'30000000-0000-4000-8000-000000000099',title:'QA <script>',company_name:'QA',job_status:'pending',signals:['advance_payment'],updated_at:'2026-12-01T00:00:00Z'}],error:null}}
          return {data:[],error:null}}""")
        page.route("**/config.public.js",lambda route:route.fulfill(status=200,content_type="text/javascript",body="window.HYJOBS_CONFIG={url:'https://qa.supabase.co',anonKey:'sb_publishable_fixture',reviewSignals:true};"))
        page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",lambda route:route.fulfill(status=200,content_type="text/javascript",headers={"access-control-allow-origin":"*"},body=mock))
        page.goto(BASE+"#admin-review",wait_until="domcontentloaded")
        wait_ready(page,"#reviewSignal")
        assert page.get_by_text("QA <script>",exact=True).is_visible()
        assert page.locator("#reviewItems script").count()==0
        page.locator("#reviewSignal").select_option("credential_request")
        assert "0 tin" in page.locator("#reviewCount").inner_text()
        page.locator("#reviewSignal").select_option("")
        assert "1 tin" in page.locator("#reviewCount").inner_text()
        page.locator("#reviewState").select_option("reviewed")
        assert "0 tin" in page.locator("#reviewCount").inner_text()
        page.locator("#reviewState").select_option("all")
        no_horizontal_overflow(page)
        page.screenshot(path=str(ARTIFACTS/"review-signals-mocked-mobile.png"),full_page=True)
        page.unroute("**/esm.sh/@supabase/supabase-js@2.75.0*")
        page.route("**/esm.sh/@supabase/supabase-js@2.75.0*",lambda route:route.fulfill(status=200,content_type="text/javascript",headers={"access-control-allow-origin":"*"},body=mock.replace("role:'admin'","role:'candidate'")))
        page.reload(wait_until="domcontentloaded")
        page.get_by_role("heading",name="Không có quyền truy cập").wait_for()
        assert page.evaluate("window.__reviewCalls||0")==0
    finally:context.close()

def test_theme_sync_across_tabs(browser):
    context=browser.new_context(color_scheme="dark",service_workers="block")
    origin="https://hyjobs-theme.test/"
    source=(Path(__file__).resolve().parents[1]/"src"/"theme.js").read_text(encoding="utf-8")
    shell='<meta name="theme-color"><select data-theme-select><option value="system">Hệ thống</option><option value="light">Sáng</option><option value="dark">Tối</option></select><script src="/theme.js"></script>'
    context.route(origin+"**",lambda route:route.fulfill(
        content_type="text/javascript" if route.request.url.endswith("/theme.js") else "text/html; charset=utf-8",
        body=source if route.request.url.endswith("/theme.js") else shell))
    try:
        first,second=context.new_page(),context.new_page()
        first.goto(origin)
        second.goto(origin)
        expect(second.locator("html")).to_have_attribute("data-theme","dark")
        first.locator("[data-theme-select]").select_option("light")
        expect(second.locator("[data-theme-select]")).to_have_value("light")
        expect(second.locator("html")).to_have_attribute("data-theme","light")
        first.evaluate("localStorage.removeItem('hyjobs-theme')")
        expect(second.locator("[data-theme-select]")).to_have_value("system")
        expect(second.locator("html")).to_have_attribute("data-theme","dark")
    finally:context.close()

def main():
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox"])
        try:
            check("Theme sync — two tabs with isolated localStorage",lambda:test_theme_sync_across_tabs(browser))
            check("Admin review signals — permission and filter mock",lambda:test_admin_review_mock(browser))
            check("Interview inbox — isolated recipient and receipt mock",lambda:test_interview_inbox_mock(browser))
            check("Server search feature flag — mocked RPC pagination",lambda:test_server_search_mock(browser))
            check("Mobile 390px — live public filters and sorting",
                  lambda:test_mobile_filters(browser,390,844))
            check("Mobile 360px — live filters without overflow",
                  lambda:test_mobile_filters(browser,360,780))
            check("Job/company deep links — live public pages",
                  lambda:test_public_detail(browser))
            check("Invalid unpublished job is not displayed",
                  lambda:test_invalid_detail(browser))
            check("Admin moderation filter UI — mocked authenticated admin",
                  lambda:test_admin_visual_mock(browser))
            check("Saved jobs persist across mobile reload and can be removed",
                  lambda:test_saved_jobs_mobile(browser))
            check("Employer applicant search/status filters — isolated mock",
                  lambda:test_employer_review_filters_mock(browser))
            check("Candidate CV library and job alerts — isolated account mock",
                  lambda:test_candidate_alert_and_cv_routes_mock(browser))
            check("Privacy notice, own requests, Admin review — phone viewport",
                  lambda:test_privacy_rights_mobile(browser))
            check("Turnstile Auth rejects absent token and forwards solved token (mock)",
                  lambda:test_turnstile_auth_verification_mock(browser))
            check("Google OAuth button routes to Supabase on mobile (mock)",
                  lambda:test_google_auth_mobile_mock(browser))
        finally:
            browser.close()
    (ARTIFACTS/"results.json").write_text(
        json.dumps({"url":BASE,"result":results,
            "caveat":"Admin visual checks used a mocked account; no production login or mutation."},
            ensure_ascii=False,indent=2),encoding="utf-8")
    print("Browser acceptance checks PASS.",flush=True)

if __name__=="__main__":
    try: main()
    except Exception:
        (ARTIFACTS/"results.json").write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding="utf-8")
        raise
