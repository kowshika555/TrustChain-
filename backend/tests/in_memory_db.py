"""Minimal async in-memory MongoDB test double (used ONLY in automated tests)."""

import re
from copy import deepcopy
from typing import Any


class _FakeCursor:
    def __init__(self, docs: list[dict[str, Any]]) -> None:
        self._docs = docs

    def sort(self, field: str, direction: int = 1) -> "_FakeCursor":
        reverse = direction < 0
        self._docs = sorted(
            self._docs,
            key=lambda d: (d.get(field) is None, d.get(field)),
            reverse=reverse,
        )
        return self

    def skip(self, count: int) -> "_FakeCursor":
        self._docs = self._docs[count:]
        return self

    def limit(self, count: int) -> "_FakeCursor":
        self._docs = self._docs[:count]
        return self

    async def to_list(self, length: int | None = None) -> list[dict[str, Any]]:
        docs = self._docs if length is None else self._docs[:length]
        return [deepcopy(d) for d in docs]


def _matches_value(actual: Any, expected: Any) -> bool:
    if isinstance(expected, dict):
        if "$regex" in expected:
            flags = re.IGNORECASE if "i" in expected.get("$options", "") else 0
            return isinstance(actual, str) and re.search(expected["$regex"], actual, flags) is not None
        if "$in" in expected:
            return actual in expected["$in"]
    return actual == expected


def _matches(doc: dict[str, Any], query: dict[str, Any]) -> bool:
    for key, expected in query.items():
        if key == "$or":
            if not any(_matches(doc, sub) for sub in expected):
                return False
        elif not _matches_value(doc.get(key), expected):
            return False
    return True


class InMemoryCollection:
    def __init__(self) -> None:
        self._docs: list[dict[str, Any]] = []

    async def create_index(self, *args: Any, **kwargs: Any) -> str:
        return "ok"

    async def insert_one(self, doc: dict[str, Any]) -> None:
        self._docs.append(deepcopy(doc))

    async def find_one(self, query: dict[str, Any]) -> dict[str, Any] | None:
        for doc in self._docs:
            if _matches(doc, query):
                return deepcopy(doc)
        return None

    def find(self, query: dict[str, Any]) -> _FakeCursor:
        return _FakeCursor([d for d in self._docs if _matches(d, query)])

    async def count_documents(self, query: dict[str, Any]) -> int:
        return sum(1 for d in self._docs if _matches(d, query))

    async def update_one(
        self,
        query: dict[str, Any],
        update: dict[str, Any],
        upsert: bool = False,
    ) -> None:
        for doc in self._docs:
            if _matches(doc, query):
                if "$set" in update:
                    doc.update(deepcopy(update["$set"]))
                return
        if upsert:
            new_doc = deepcopy(query)
            if "$set" in update:
                new_doc.update(deepcopy(update["$set"]))
            self._docs.append(new_doc)


class InMemoryDatabase:
    def __init__(self) -> None:
        self._collections: dict[str, InMemoryCollection] = {}

    def __getitem__(self, name: str) -> InMemoryCollection:
        if name not in self._collections:
            self._collections[name] = InMemoryCollection()
        return self._collections[name]

    async def command(self, name: str) -> dict[str, int]:
        if name == "ping":
            return {"ok": 1}
        raise ValueError(f"Unsupported command: {name}")
