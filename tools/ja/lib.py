# Builds Japanese lesson JSON in the same shape as the English/German lessons.
# Lessons are written by hand (data files a1.py, a2.py, b1.py); exercises are partly generated from the vocab.
import json, random, sys
REV = {"by": "ai-author", "changes": [], "at": "2026-11-30", "humanReviewed": False}

def P(w, rom, arp, ar, pos, ex, exar):
    return {"w": w, "ar": ar, "pron": f"{arp} · {rom}", "pos": pos, "ex": ex, "ex_ar": exar}

def mk(level, unit, unit_title, order, title, goal, explain, vocab, gram, dialogue, tf=(), fill=(), orders=(), mcqs=(), kana=None, seed=0, uid=None):
    rnd = random.Random(f"{level}{unit}{order}{seed}")
    V = [P(*v) for v in vocab]
    ex = []
    def opts(correct, pool):
        pool = [p for p in dict.fromkeys(pool) if p != correct]
        rnd.shuffle(pool); o = [correct] + pool[:3]; rnd.shuffle(o); return o, o.index(correct)
    # kana reading questions
    if kana:
        ks = list(kana.items()); rnd.shuffle(ks)
        for k, r in ks[:3]:
            o, a = opts(r, [v for v in kana.values()])
            ex.append({"type": "mcq", "q": f"ما قراءة الحرف: {k} ؟", "options": o, "answer": a, "why": f"{k} = {r}"})
        for k, r in ks[3:5]:
            o, a = opts(k, list(kana.keys()))
            ex.append({"type": "mcq", "q": f"أي حرف يُقرأ: {r} ؟", "options": o, "answer": a, "why": f"{r} = {k}"})
    vs = V[:]; rnd.shuffle(vs)
    nja = 2 if kana else 3
    for v in vs[:nja]:
        w = v["w"].split("（")[0]
        o, a = opts(v["ar"], [x["ar"] for x in V])
        ex.append({"type": "mcq", "q": f"ما معنى: {w}", "options": o, "answer": a, "why": f"{v['w']} ({v['pron']}) = {v['ar']}"})
    for v in vs[nja:nja + 1]:
        o, a = opts(v["w"], [x["w"] for x in V])
        ex.append({"type": "mcq", "q": f"كيف تقول بالياباني: {v['ar']}", "options": o, "answer": a, "why": f"{v['ar']} = {v['w']} ({v['pron']})"})
    for q, ans, why in tf: ex.append({"type": "tf", "q": q, "answer": ans, "why": why})
    for q, ans, why in fill: ex.append({"type": "fill", "q": q, "answers": ans, "why": why})
    for toks, hint in orders:
        ex.append({"type": "order", "words": toks[:], "answer": " ".join(toks), "hint": hint})
    for q, o, a, why in mcqs: ex.append({"type": "mcq", "q": q, "options": o, "answer": a, "why": why})
    # make sure order exercise words are shuffled differently than the answer
    for e in ex:
        if e["type"] == "order":
            w = e["words"][:]
            for _ in range(10):
                rnd.shuffle(w)
                if w != e["words"] and " ".join(w) != e["answer"]: break
            e["words"] = w
    # keep a stable, varied order: mcq, tf, fill, order interleaved
    by = {t: [e for e in ex if e["type"] == t] for t in ("mcq", "tf", "fill", "order")}
    inter = []
    while any(by.values()):
        for t in ("mcq", "tf", "fill", "mcq", "order"):
            if by[t]: inter.append(by[t].pop(0))
    quiz = []
    qv = vs[nja + 1:nja + 3] if len(vs) > nja + 2 else vs[:2]
    for v in qv:
        o, a = opts(v["ar"], [x["ar"] for x in V])
        quiz.append({"type": "mcq", "q": f"ما معنى: {v['w'].split('（')[0]}", "options": o, "answer": a, "why": f"{v['w']} = {v['ar']}"})
    if orders:
        toks, hint = orders[-1]; w = toks[:]
        for _ in range(10):
            rnd.shuffle(w)
            if w != toks: break
        quiz.append({"type": "order", "words": w, "answer": " ".join(toks), "hint": hint})
    else:
        quiz.append({"type": "mcq", "q": "اختر الصحيح", "options": ["a", "b", "c", "d"], "answer": 0, "why": ""})
    while len(quiz) < 3:
        v = rnd.choice(V); o, a = opts(v["w"], [x["w"] for x in V])
        quiz.append({"type": "mcq", "q": f"كيف تقول بالياباني: {v['ar']}", "options": o, "answer": a, "why": f"{v['ar']} = {v['w']}"})
    gtitle, gar, gex = gram
    lid = uid or f"ja-{level.lower()}-u{unit}-l{order}"
    return {"id": lid, "lang": "ja", "level": level, "unit": unit, "unit_title": unit_title, "order": order, "title": title, "goal": goal,
            "explain_ar": explain, "vocab": V, "grammar": {"title": gtitle, "ar": gar, "examples": [list(x) for x in gex]},
            "dialogue": [{"spk": s, "text": t, "ar": a} for s, t, a in dialogue], "exercises": inter, "quiz": quiz, "reviewed": REV}

def write(level, lessons, path):
    json.dump(lessons, open(path, "w"), ensure_ascii=False, indent=0)
