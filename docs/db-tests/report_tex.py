"""Generowanie tabel LaTeX (booktabs + longtable) z polskimi naglowkami."""


def esc(s):
    s = str(s)
    for a, b in (("\\", r"\textbackslash{}"), ("&", r"\&"), ("%", r"\%"), ("$", r"\$"), ("#", r"\#"),
                 ("_", r"\_"), ("{", r"\{"), ("}", r"\}"), ("~", r"\textasciitilde{}"), ("^", r"\^{}"),
                 (">", r"$>$"), ("<", r"$<$")):
        s = s.replace(a, b)
    return s


def functional_tex(rows):
    out = ["% Wymaga pakietow: booktabs, longtable, array",
           r"\begin{longtable}{@{}l >{\raggedright\arraybackslash}p{2.1cm} >{\raggedright\arraybackslash}p{4.6cm} >{\raggedright\arraybackslash}p{3.5cm} >{\raggedright\arraybackslash}p{2.0cm} l@{}}",
           r"\toprule",
           r"ID & Kategoria & Opis testu & Oczekiwany wynik & Wynik rzeczywisty & Status \\",
           r"\midrule", r"\endhead", r"\bottomrule", r"\endfoot"]
    for cid, cat, desc, exp, act, st in rows:
        out.append(" & ".join([esc(cid), esc(cat), esc(desc), esc(exp), esc(act[:120]), esc(st)]) + r" \\")
    out.append(r"\end{longtable}")
    return "\n".join(out) + "\n"


def perf_tex(rows):
    """rows: lista dict z kluczami query, n, ms_with, ms_without, plan_with, plan_without."""
    out = ["% Wymaga pakietow: booktabs, longtable",
           r"\begin{longtable}{@{}>{\raggedright\arraybackslash}p{3.6cm} r r r r >{\raggedright\arraybackslash}p{1.9cm} >{\raggedright\arraybackslash}p{1.9cm}@{}}",
           r"\toprule",
           r"Zapytanie & $N$ & z ind. [ms] & bez ind. [ms] & przysp. & plan (z) & plan (bez) \\",
           r"\midrule", r"\endhead", r"\bottomrule", r"\endfoot"]
    for r in rows:
        w, wo = r["ms_with"], r["ms_without"]
        sp = f"{wo / w:.1f}$\\times$" if w and wo and w > 0 else "--"
        out.append(" & ".join([esc(r["query"]), f"{r['n']:,}".replace(",", r"\,"), f"{w:.3f}", f"{wo:.3f}", sp,
                               esc(r["plan_with"]), esc(r["plan_without"])]) + r" \\")
    out.append(r"\end{longtable}")
    return "\n".join(out) + "\n"
