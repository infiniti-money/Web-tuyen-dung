"""Kiểm tra cấu hình, không truy cập mạng hoặc production."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
roles=json.loads((root/'docs/agent-control/registry.json').read_text(encoding='utf-8'))
assert roles['repository']=='infiniti-money/Web-tuyen-dung'
assert [r['id'] for r in roles['roles']]==[f'A{i:02}' for i in range(1,25)]
assert len(list((root/'.agents/rules').glob('hyjobs-*.md')))==3
skills=list((root/'.agents/skills').glob('hyjobs-*/SKILL.md'))
assert len(skills)==5
for p in skills:
    assert f'name: {p.parent.name}' in p.read_text(encoding='utf-8')
    assert (root/'.agents/workflows'/f'{p.parent.name}.md').is_file()
assert (root/'docs/agent-control/acceptance.md').read_text(encoding='utf-8').count('- [ ] ')==27
assert (root/'AGENTS.md').is_file()
print('Đạt: 24 vai trò, 27 tiêu chí, 3 rules, 5 skills/workflows')
