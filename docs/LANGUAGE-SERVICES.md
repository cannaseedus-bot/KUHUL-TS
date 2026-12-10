# Language Services (roadmap)

Deterministic language services over the grammar + phase state: syntax validation (parser
productions), grammar-position autocomplete (valid next productions), type-aware IntelliSense
(ValueExpr + operation signatures), diagnostics (compiler + Ch'en receipts), go-to-definition /
find-references (`is_a` / `a_b` graphs), refactoring (AST transforms), debugging (fold inspection +
replay receipts), mathematical workspace (typed numerical results). Model-assisted ranking is
optional at the candidate layer; the language service itself stays deterministic. Delivered via an
LSP adapter once KEY-RESOLUTION completes.