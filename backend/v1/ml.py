"""Benchmark ML: Baseline từ khoá vs TF-IDF classifier."""
from __future__ import annotations

from fastapi import APIRouter

from ..deps import _clean

router = APIRouter(prefix="/ml", tags=["ml"])


@router.post("/run")
def run():
    from drl import ml_benchmark as ml
    r = ml.run_benchmark()
    return _clean({
        "labels": r.labels,
        "n_train": r.n_train,
        "n_test": r.n_test,
        "metrics_ml": r.metrics_ml,
        "metrics_baseline": r.metrics_baseline,
        "report_ml": r.report_ml,
        "report_baseline": r.report_baseline,
        "confusion_ml": r.confusion_ml.tolist(),
        "confusion_baseline": r.confusion_baseline.tolist(),
        "cv_scores": r.cv_scores,
        "top_features": r.top_features,
    })
