#!/usr/bin/env python3
"""Generates api-docs.tex (LaTeX API reference) from openapi.yaml.

Run after changing the spec:   python3 api-docs/build-latex.py
Needs PyYAML (pip install pyyaml). Compile the result with: pdflatex api-docs.tex (run it twice for the
table of contents), or upload it to Overleaf.
"""

import re
import sys
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
SPEC = yaml.safe_load((HERE / "openapi.yaml").read_text(encoding="utf-8"))
OUT = HERE / "api-docs.tex"

METHOD_COLORS = {
    "get": "getc",
    "post": "postc",
    "put": "putc",
    "patch": "patchc",
    "delete": "deletec",
}
METHODS = ["get", "post", "put", "patch", "delete"]


# ---------------------------------------------------------------- text helpers

def esc(text):
    """Escapes LaTeX special characters in plain text."""
    if text is None:
        return ""
    text = str(text)
    repl = {
        "\\": r"\textbackslash{}",
        "{": r"\{",
        "}": r"\}",
        "$": r"\$",
        "&": r"\&",
        "#": r"\#",
        "^": r"\textasciicircum{}",
        "_": r"\_",
        "%": r"\%",
        "~": r"\textasciitilde{}",
        "<": r"\textless{}",
        ">": r"\textgreater{}",
        "|": r"\textbar{}",
        '"': r"\textquotedbl{}",
    }
    return "".join(repl.get(ch, ch) for ch in text)


def code(text):
    """Monospace text that may break at / _ - so long paths fit in table cells."""
    out = esc(text)
    out = out.replace("/", r"/\allowbreak{}").replace(r"\_", r"\_\allowbreak{}")
    return r"\texttt{" + out + "}"


def md(text):
    """Converts the bit of Markdown used in the spec (`code`, **bold**, lists) to LaTeX."""
    if not text:
        return ""
    lines = str(text).strip().split("\n")
    out, in_list = [], False
    for line in lines:
        item = re.match(r"^\s*-\s+(.*)", line)
        if item:
            if not in_list:
                out.append(r"\begin{itemize}")
                in_list = True
            out.append(r"\item " + inline_md(item.group(1)))
            continue
        if in_list:
            out.append(r"\end{itemize}")
            in_list = False
        out.append(inline_md(line))
    if in_list:
        out.append(r"\end{itemize}")
    return "\n".join(out)


def inline_md(text):
    parts = re.split(r"(`[^`]+`|\*\*[^*]+\*\*)", text)
    res = []
    for part in parts:
        if part.startswith("`") and part.endswith("`"):
            res.append(code(part[1:-1]))
        elif part.startswith("**") and part.endswith("**"):
            res.append(r"\textbf{" + esc(part[2:-2]) + "}")
        else:
            res.append(esc(part))
    return "".join(res)


# ---------------------------------------------------------------- spec helpers

def resolve(obj):
    """Follows a $ref (only local refs are used in the spec)."""
    while isinstance(obj, dict) and "$ref" in obj:
        node = SPEC
        for key in obj["$ref"].lstrip("#/").split("/"):
            node = node[key]
        obj = node
    return obj


def ref_name(obj):
    if isinstance(obj, dict) and "$ref" in obj:
        return obj["$ref"].split("/")[-1]
    return None


def type_of(schema):
    """Short human-readable type of a schema, e.g. 'integer', 'array of Post', 'Comment'."""
    if not isinstance(schema, dict):
        return ""
    name = ref_name(schema)
    if name:
        return name
    if "allOf" in schema and len(schema["allOf"]) == 1 and ref_name(schema["allOf"][0]):
        base = ref_name(schema["allOf"][0])
        return base + (" or null" if schema.get("nullable") else "")
    for key in ("oneOf", "anyOf"):
        if key in schema:
            return " or ".join(type_of(s) for s in schema[key])
    t = schema.get("type", "object")
    if t == "array":
        t = "array of " + (type_of(schema.get("items", {})) or "object")
    elif schema.get("format") in ("date", "date-time", "email", "binary", "password"):
        t = f"{t} ({schema['format']})"
    if schema.get("nullable"):
        t += " or null"
    return t


def constraints(schema):
    """Enum values, defaults and limits of a schema, as LaTeX."""
    s = resolve(schema) if isinstance(schema, dict) else {}
    bits = []
    if "enum" in s:
        bits.append("one of " + ", ".join(code(v) for v in s["enum"]))
    if "default" in s:
        bits.append("default " + code(s["default"]))
    for key, label in (("minimum", "min"), ("maximum", "max"), ("minLength", "min length"),
                       ("maxLength", "max length"), ("maxItems", "max items")):
        if key in s:
            bits.append(f"{label} {esc(s[key])}")
    return "; ".join(bits)


def properties_of(schema):
    """(properties, required) of an object schema, following refs and allOf."""
    schema = resolve(schema)
    props, required = {}, set(schema.get("required", []))
    for part in schema.get("allOf", []):
        p, r = properties_of(part)
        props.update(p)
        required |= r
    props.update(schema.get("properties", {}))
    return props, required


def field_rows(schema):
    props, required = properties_of(schema)
    rows = []
    for name, prop in props.items():
        desc = md(resolve(prop).get("description") if ref_name(prop) is None else prop.get("description", ""))
        extra = constraints(prop)
        text = "; ".join(x for x in (desc, extra) if x)
        rows.append((code(name), esc(type_of(prop)), "yes" if name in required else "", text))
    return rows


def access_level(op):
    """Who may call the endpoint, from its security and summary text."""
    if not any("cookieAuth" in s for s in op.get("security", [])):
        return "Public"
    summary = op.get("summary", "").lower()
    if "admin only" in summary:
        return "Login, admin only"
    if "owner or admin" in summary:
        return "Login, community owner or admin"
    if "owner only" in summary:
        return "Login, community owner only"
    if "owner or moderator" in summary or "(moderator)" in summary:
        return "Login, community moderator"
    if "author only" in summary:
        return "Login, author only"
    return "Login required"


# ---------------------------------------------------------------- LaTeX blocks

def table(header, rows, spec_cols):
    if not rows:
        return ""
    out = [r"\begin{longtable}{" + spec_cols + "}", r"\toprule",
           " & ".join(r"\textbf{" + h + "}" for h in header) + r" \\", r"\midrule", r"\endhead"]
    for row in rows:
        out.append(" & ".join(row) + r" \\")
    out += [r"\bottomrule", r"\end{longtable}"]
    return "\n".join(out)


FIELD_COLS = r"@{}p{0.22\linewidth}p{0.2\linewidth}p{0.08\linewidth}p{0.44\linewidth}@{}"


def endpoint(method, path, path_params, op):
    out = []
    badge = r"\method{" + METHOD_COLORS[method] + "}{" + method.upper() + "}"
    out.append(r"\subsection*{" + badge + r"\ \texttt{" + esc(path) + "}}")
    out.append(r"\addcontentsline{toc}{subsection}{" + method.upper() + " " + esc(path) + "}")
    out.append(r"\textbf{" + esc(op.get("summary", "")) + r"}\\")
    out.append(r"\textit{Access:} " + esc(access_level(op)))
    if op.get("description"):
        out.append("")
        out.append(md(op["description"]))

    params = [resolve(p) for p in path_params + op.get("parameters", [])]
    if params:
        out.append(r"\paragraph{Parameters}")
        rows = []
        for p in params:
            schema = p.get("schema", {})
            text = "; ".join(x for x in (md(p.get("description", "")), constraints(schema)) if x)
            rows.append((code(p["name"]), esc(p["in"]), esc(type_of(schema)),
                         "yes" if p.get("required") else "", text))
        out.append(table(["Name", "In", "Type", "Req.", "Description"], rows,
                         r"@{}p{0.16\linewidth}p{0.07\linewidth}p{0.13\linewidth}p{0.06\linewidth}p{0.48\linewidth}@{}"))

    body = op.get("requestBody")
    if body:
        media, content = next(iter(body["content"].items()))
        schema = content["schema"]
        out.append(r"\paragraph{Request body} (" + code(media) + ")")
        name = ref_name(schema)
        if name:
            out.append(r"Schema: \hyperref[schema:" + name + "]{" + code(name) + "}.")
        rows = field_rows(schema)
        out.append(table(["Field", "Type", "Req.", "Description"], rows, FIELD_COLS))
        example = resolve(schema).get("example")
        if example is not None:
            out.append(r"\noindent Example:")
            out.append(r"\begin{lstlisting}" + "\n" + to_json(example) + "\n" + r"\end{lstlisting}")

    out.append(r"\paragraph{Responses}")
    rows = []
    for status, resp in op.get("responses", {}).items():
        resp = resolve(resp)
        schema = None
        if resp.get("content"):
            schema = next(iter(resp["content"].values())).get("schema")
        rows.append((code(status), esc(resp.get("description", "")), schema_link(schema)))
    out.append(table(["Status", "Description", "Body"], rows,
                     r"@{}p{0.1\linewidth}p{0.42\linewidth}p{0.42\linewidth}@{}"))
    return "\n".join(out)


def schema_link(schema):
    if not schema:
        return "--"
    name = ref_name(schema)
    if name:
        return r"\hyperref[schema:" + name + "]{" + code(name) + "}"
    # inline wrapper such as { success, data: X } or { posts: [Post] }: list its fields
    props, _ = properties_of(schema)
    if props:
        parts = []
        for key, prop in props.items():
            inner = type_of(prop)
            inner_name = ref_name(prop) or ref_name(prop.get("items", {}) if isinstance(prop, dict) else {})
            label = esc(inner)
            if inner_name:
                label = label.replace(esc(inner_name), r"\hyperref[schema:" + inner_name + "]{" + esc(inner_name) + "}")
            parts.append(code(key) + ": " + label)
        return r"\{ " + ", ".join(parts) + r" \}"
    return esc(type_of(schema))


def to_json(value, indent=0):
    import json
    return json.dumps(value, indent=2, ensure_ascii=False)


# ---------------------------------------------------------------- document

def build():
    info = SPEC["info"]
    server = SPEC["servers"][0]["url"]
    doc = [r"""\documentclass[11pt,a4paper]{article}
\usepackage[T1]{fontenc}
\usepackage[utf8]{inputenc}
\usepackage{lmodern}
\usepackage[margin=2.2cm]{geometry}
\usepackage{longtable}
\usepackage{booktabs}
\usepackage{array}
\usepackage[table]{xcolor}
\usepackage{listings}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}

\definecolor{getc}{HTML}{2E7D32}
\definecolor{postc}{HTML}{1565C0}
\definecolor{putc}{HTML}{EF6C00}
\definecolor{patchc}{HTML}{6A1B9A}
\definecolor{deletec}{HTML}{C62828}
\newcommand{\method}[2]{\colorbox{#1}{\textcolor{white}{\ttfamily\bfseries\small #2}}}

\lstset{basicstyle=\ttfamily\small, columns=fullflexible, breaklines=true,
  frame=single, rulecolor=\color{gray!50}, backgroundcolor=\color{gray!6}}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0.5em}
\renewcommand{\arraystretch}{1.25}
\setcounter{tocdepth}{2}
""",
           r"\title{" + esc(info["title"]) + r" Documentation}",
           r"\author{Version " + esc(info["version"]) + "}",
           r"\date{\today}",
           r"\begin{document}",
           r"\maketitle",
           r"\tableofcontents",
           r"\newpage",
           r"\section{Overview}",
           "Base URL (local development): " + code(server) + ".",
           "",
           "All request and response bodies are JSON unless stated otherwise (file uploads use "
           + code("multipart/form-data") + ").",
           ]

    # the spec's introduction (Authentication, Errors, ...) split on its "## " headings
    intro = info.get("description", "")
    for chunk in re.split(r"^## ", intro, flags=re.M)[1:]:
        title, _, body = chunk.partition("\n")
        doc.append(r"\subsection{" + esc(title.strip()) + "}")
        doc.append(md(body))

    # endpoint summary table
    doc.append(r"\subsection{Endpoint summary}")
    rows = []
    for path, item in SPEC["paths"].items():
        for method in METHODS:
            if method in item:
                op = item[method]
                rows.append((r"\method{" + METHOD_COLORS[method] + "}{" + method.upper() + "}",
                             code(path), esc(op.get("summary", "")), esc(access_level(op))))
    doc.append(table(["Method", "Path", "Summary", "Access"], rows,
                     r"@{}p{0.1\linewidth}p{0.33\linewidth}p{0.35\linewidth}p{0.16\linewidth}@{}"))

    # one section per tag
    for tag in SPEC.get("tags", []):
        name = tag["name"]
        ops = []
        for path, item in SPEC["paths"].items():
            for method in METHODS:
                if method in item and name in item[method].get("tags", []):
                    ops.append((method, path, item.get("parameters", []), item[method]))
        if not ops:
            continue
        doc.append(r"\newpage")
        doc.append(r"\section{" + esc(name) + "}")
        for op in ops:
            doc.append(endpoint(*op))
            doc.append(r"\medskip\hrule\medskip")

    # data models
    doc.append(r"\newpage")
    doc.append(r"\section{Data models}")
    doc.append("The objects that requests and responses refer to.")
    for name, schema in SPEC["components"]["schemas"].items():
        doc.append(r"\subsection{" + esc(name) + r"}\label{schema:" + name + "}")
        if schema.get("description"):
            doc.append(md(schema["description"]))
        rows = field_rows(schema)
        if rows:
            doc.append(table(["Field", "Type", "Req.", "Description"], rows, FIELD_COLS))
        else:
            doc.append("Type: " + esc(type_of(schema)) + ".")

    doc.append(r"\end{document}")
    OUT.write_text("\n".join(doc) + "\n", encoding="utf-8")
    print(f"Wrote {OUT.relative_to(Path.cwd()) if OUT.is_relative_to(Path.cwd()) else OUT}")


if __name__ == "__main__":
    sys.exit(build())
