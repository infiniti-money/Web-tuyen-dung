"""Concurrent read-only benchmark on the disposable PostgreSQL fixture."""
import concurrent.futures
import json
import math
import statistics
import subprocess
import time
from pathlib import Path

def query(i):
    page = [1, 100, 8334][i % 3]
    sql = ("set statement_timeout='30s'; set role anon; "
           "select public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>"
           + str(page) + ");")
    start = time.perf_counter()
    result = subprocess.run(["psql","-h","127.0.0.1","-U","postgres","-d","hyjobs_test",
                             "-X","-qAt","-v","ON_ERROR_STOP=1","-c",sql],
                            capture_output=True,text=True,check=True,timeout=35)
    elapsed = (time.perf_counter()-start)*1000
    data = json.loads(result.stdout.strip())
    assert data["total"] == 100000
    assert len(data["items"]) == (4 if page == 8334 else 12)
    assert all(item["companies"]["status"]=="approved" for item in data["items"])
    return elapsed

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    samples = sorted(pool.map(query,range(12)))
report = {"dataset":100000,"clients":4,"requests":12,"p50_ms":round(statistics.median(samples),2),
          "p95_ms":round(samples[math.ceil(.95*len(samples))-1],2),"max_ms":round(max(samples),2),
          "all_results_valid":True,"scope":"isolated fixture, includes psql startup"}
Path("qa-postgres-load.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report))
