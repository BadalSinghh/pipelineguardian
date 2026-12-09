"""Regression tests for AST ordering in leakage_detector._find_split_line.

Verifies that _find_split_line() returns the smallest source line number
among all train_test_split() calls rather than the first node visited by
ast.walk() (breadth-first).
"""
import ast
from pipelineguardian.tools.leakage_detector import _find_split_line


def test_find_split_line_nested_before_toplevel():
    code = (
        "def make_split(X, y):\n"
        "    return train_test_split(X, y)  # line 2 (nested)\n"
        "\n"
        "X_tr, X_te, y_tr, y_te = train_test_split(X, y)  # line 4 (top-level)\n"
    )
    tree = ast.parse(code)
    # Old ast.walk() BFS implementation returned 4; fixed implementation returns 2.
    assert _find_split_line(tree) == 2


def test_find_split_line_multiple_splits():
    code = (
        "if True:\n"
        "    if True:\n"
        "        a = train_test_split(X, y)  # line 3 (deeply nested)\n"
        "b = train_test_split(X, y)  # line 4 (top-level)\n"
        "c = train_test_split(X, y)  # line 5 (top-level)\n"
    )
    tree = ast.parse(code)
    assert _find_split_line(tree) == 3


def test_find_split_line_no_split():
    code = "x = StandardScaler().fit_transform(X)\n"
    tree = ast.parse(code)
    assert _find_split_line(tree) is None
