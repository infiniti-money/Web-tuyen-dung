# Đối chứng cùng runner/dữ liệu; không tự triển khai SQL production.
import concurrent.futures, json, math, statistics, subprocess, time
from pathlib import Path
def run(variant,page):
    fn={"baseline":"search_public_jobs_ab_baseline","candidate":"search_public_jobs_v2"}[variant]
    sql=f"set statement_timeout='30s'; set role anon; select public.{fn}(p_keyword=>'nhan vien kiem thu',p_page=>{page});"
    start=time.perf_counter()
    result=subprocess.run(["psql","-h","127.0.0.1","-U","postgres","-d","hyjobs_test","-X","-qAt","-v","ON_ERROR_STOP=1","-c",sql],capture_output=True,text=True,check=True,timeout=35)
    data=json.loads(result.stdout.strip())
    assert data["total"]==100000 and len(data["items"])==(4 if page==8334 else 12)
    return (time.perf_counter()-start)*1000,data
for page in (1,100,8334):
    _,a=run("baseline",page)
    _,b=run("candidate",page)
    for key in ("locations","industries"):
        a[key]=sorted(a[key]);b[key]=sorted(b[key])
    assert a==b, "RPC result mismatch"
samples={"baseline":[],"candidate":[]}
for order in (("baseline","candidate"),("candidate","baseline")):
    for variant in order:
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            samples[variant].extend(x[0] for x in pool.map(lambda i:run(variant,[1,100,8334][i%3]),range(12)))
report={}
for variant,values in samples.items():
    values.sort()
    report[variant]={"requests":len(values),"p50_ms":round(statistics.median(values),2),"p95_ms":round(values[math.ceil(.95*len(values))-1],2),"max_ms":round(max(values),2)}
report["scope"]="same runner, synthetic 100000 rows, 4 clients, psql startup included; no production SLA"
Path("qa-postgres-ab.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report))
