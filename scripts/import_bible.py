"""
성경 txt('창1:1 <소제목> 본문' 형식) → 앱용 JSON 변환기
사용: python3 scripts/import_bible.py <원본.txt 또는 폴더> <출력.json> <버전코드>
  예) python3 scripts/import_bible.py 개역개정.txt data/bible/krv.json krv
      python3 scripts/import_bible.py 쉬운성경-텍스트 data/bible/easy.json easy
  - 폴더를 주면 '구약','신약' 하위 폴더의 txt를 파일명 순서대로 합칩니다.
  - 인코딩은 UTF-8 → CP949 순서로 자동 판별합니다.
  - 4번째 인자로 패치 파일을 주면 빈 절을 채웁니다.
      python3 scripts/import_bible.py 쉬운성경-텍스트 data/bible/easy.json easy data/easy-patch.json

자동 복구하는 원본 결함
 1) 책 경계에서 다음 책 1:1이 앞 줄 끝에 붙어 있음  → 분리
 2) '창35:야곱의 <소제목> 아들은 …'처럼 절 번호가 빠진 줄 → 절 중간에 소제목이 끼어 쪼개진 것.
    앞 절 뒤에 이어 붙이고, 소제목은 hm(절 중간 소제목)으로 보존
 3) '시42:제이권' 같은 시편 권 구분 표시               → 절이 아니므로 제외
 4) '신6:18-19 …' 묶음 절(번역상 두 절을 한 문장으로) → v=18, ve=19 로 보존
"""
import re, sys, json, collections

ABBR = ['창','출','레','민','신','수','삿','룻','삼상','삼하','왕상','왕하','대상','대하','스','느','에','욥','시','잠','전','아','사','렘','애','겔','단','호','욜','암','옵','욘','미','나','합','습','학','슥','말','마','막','눅','요','행','롬','고전','고후','갈','엡','빌','골','살전','살후','딤전','딤후','딛','몬','히','약','벧전','벧후','요일','요이','요삼','유','계']
NAMES = "창세기 출애굽기 레위기 민수기 신명기 여호수아 사사기 룻기 사무엘상 사무엘하 열왕기상 열왕기하 역대상 역대하 에스라 느헤미야 에스더 욥기 시편 잠언 전도서 아가 이사야 예레미야 예레미야애가 에스겔 다니엘 호세아 요엘 아모스 오바댜 요나 미가 나훔 하박국 스바냐 학개 스가랴 말라기 마태복음 마가복음 누가복음 요한복음 사도행전 로마서 고린도전서 고린도후서 갈라디아서 에베소서 빌립보서 골로새서 데살로니가전서 데살로니가후서 디모데전서 디모데후서 디도서 빌레몬서 히브리서 야고보서 베드로전서 베드로후서 요한1서 요한2서 요한3서 유다서 요한계시록".split()
BNO = {a: i+1 for i, a in enumerate(ABBR)}
BNO_NAME = {i+1: a for i, a in enumerate(ABBR)}
AB = '|'.join(sorted(map(re.escape, ABBR), key=len, reverse=True))
HEAD = re.compile(rf'^({AB})(\d+):(\d+)(?:-(\d+))?\s(.*)$')
LOST = re.compile(rf'^({AB})(\d+):(\D.*)$')
GLUE = re.compile(rf'(?:{AB})1:1\s')   # 다음 책 1:1이 붙은 지점
DIVISION = re.compile(r'^제[이삼사오]권$')

def split_heading(t):
    m = re.match(r'^\s*<([^>]*)>\s*(.*)$', t)
    if m: return m.group(1), m.group(2)
    m = re.match(r'^(\S+)\s*<([^>]*)>\s*(.*)$', t)   # '야곱의 <소제목> 아들은…' 형태
    if m: return m.group(2), (m.group(1) + ' ' + m.group(3)).strip()
    return None, t.strip()

def read_any(path):
    b = open(path, 'rb').read()
    for enc in ('utf-8-sig', 'cp949'):
        try: return b.decode(enc)
        except UnicodeDecodeError: pass
    raise ValueError('인코딩 판별 실패: ' + path)

def load(src):
    import os
    if os.path.isfile(src): return read_any(src)
    files = []
    for sub in ('구약', '신약'):
        d = os.path.join(src, sub)
        files += [os.path.join(d, f) for f in sorted(os.listdir(d)) if f.endswith('.txt')]
    assert len(files) == 66, f'txt 파일이 66개가 아닙니다: {len(files)}'
    return '\n'.join(read_any(f) for f in files)

def main(src, out, ver, patch=None):
    raw = load(src).replace('\r\n', '\n')
    lines, glued = [], 0
    for l in raw.split('\n'):
        cuts = [m.start() for m in GLUE.finditer(l) if m.start() > 0]
        glued += len(cuts)
        for a, b in zip([0] + cuts, cuts + [len(l)]):
            if l[a:b].strip(): lines.append(l[a:b])
    recs, pending, log = [], [], collections.Counter()
    for l in lines:
        m = HEAD.match(l)
        if m:
            a, c, v, ve, t = m.groups()
            recs.append([a, int(c), int(v), int(ve) if ve else None, t])
            if ve: log['묶음 절'] += 1
            continue
        m = LOST.match(l)
        if m:
            a, c, t = m.group(1), int(m.group(2)), m.group(3)
            if DIVISION.match(t.strip()): log['시편 권 구분(제외)'] += 1; continue
            p = recs[-1]
            assert (p[0], p[1]) == (a, c), l[:40]
            h, body = split_heading(t)
            p[4] = p[4].rstrip() + ' ' + body
            if h: p.append(h)
            log['쪼개진 절 병합'] += 1
            continue
        raise ValueError('해석 불가 줄: ' + l[:60])
    if patch:   # 빈 절 채우기 (t가 비어 있지 않은 항목만)
        P = {(BNO_NAME[x['b']], x['c'], x['v']): x for x in json.load(open(patch, encoding='utf-8'))['patches'] if x['t'].strip()}
        drop = set()
        for r in recs:
            x = P.get((r[0], r[1], r[2]))
            if x:
                r[4] = x['t'].strip(); log['패치 적용'] += 1
                if x.get('ve'):
                    r[3] = int(x['ve']); drop |= {(r[0], r[1], v) for v in range(r[2]+1, r[3]+1)}
        recs = [r for r in recs if (r[0], r[1], r[2]) not in drop]
    out_recs, chap, empty = [], collections.defaultdict(list), []
    for a, c, v, ve, t, *mid in recs:
        h, body = split_heading(t)
        m = re.search(r'\s*<([^>]*)>\s*', body)          # 절 중간에 남은 소제목
        if m:
            mid = mid or [m.group(1)]
            body = (body[:m.start()] + ' ' + body[m.end():]).strip()
        rec = {"b": BNO[a], "c": c, "v": v, "t": body}
        if not body: empty.append(f"{a}{c}:{v}")
        if ve: rec["ve"] = ve
        if h: rec["h"] = h
        if mid: rec["hm"] = mid[0]
        out_recs.append(rec)
        chap[(a, c)] += list(range(v, (ve or v) + 1))
    # 검증
    probs = [(f"{k[0]}{k[1]}", sorted(set(range(1, max(vs)+1)) - set(vs)), len(vs) - len(set(vs)))
             for k, vs in chap.items() if sorted(vs) != list(range(1, max(vs)+1))]
    data = {"version": ver, "books": [{"b": i+1, "abbr": a, "name": NAMES[i]} for i, a in enumerate(ABBR)],
            "verses": out_recs}
    json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f"줄 {len(out_recs)} / 절(묶음 펼침) {sum(len(v) for v in chap.values())} / 장 {len(chap)} / 책 {len({k[0] for k in chap})}")
    print("복구 내역:", dict(log), "| 책 경계에 붙은 줄 분리:", glued)
    print("원본에 내용이 비어 있는 절:", empty if empty else "없음")
    print("절 순서 문제 장 (장, 빠진 절, 중복 수):", probs if probs else "없음")

if __name__ == '__main__':
    main(*sys.argv[1:])
