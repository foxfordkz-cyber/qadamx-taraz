import json

import pytest

from tools.coursework_lab import DATA, retrieve
from tools.neural_lab import MODELS, backtest, checkpoint, occlusion, scenario
from tools.retail_autoencoder import anomaly_report, train


@pytest.mark.parametrize("model", MODELS)
def test_heldout_predictions_and_scenarios(model):
    report = backtest(30)
    reference = (
        json.loads((DATA / "reference.json").read_text())
        if model == "GRU"
        else [checkpoint(model)["reference"][day] for day in report["dates"]]
    )
    base = report["forecasts"][model]
    assert base == pytest.approx(reference, abs=0.01)
    assert backtest(7)["forecasts"][model] == base[:7]
    assert scenario(model, 30, 7, 0)["forecast"] == base
    adjusted = scenario(model, 7, 7, 25)
    assert adjusted["forecast"] != base[:7]
    assert adjusted["end"] < report["dates"][0]
    assert backtest(30)["forecasts"][model] == base
    memory = occlusion(model)
    assert memory["baseline"] == base[0]
    assert len({e["start"] for e in memory["effects"]}) == 4
    assert all(e["end"] < memory["date"] for e in memory["effects"])
    assert abs(memory["effects"][0]["delta"]) > 0


def test_autoencoder_train_calibrate_evaluate():
    assert train() == json.loads((DATA / "autoencoder42.json").read_text())
    report = anomaly_report()
    assert report["calibration_count"] == 54
    assert len(report["windows"]) == 30
    assert report["thresholds"]["90"] < report["thresholds"]["95"] < report["thresholds"]["99"]
    assert all(r["end"] >= "2011-11-09" for r in report["windows"])
    assert report["windows"][0]["score"] > report["thresholds"]["90"]
    assert report["windows"][0]["score"] < report["thresholds"]["95"]


def test_neural_sources_and_parameter_bounds():
    docs = retrieve("Как устроена архитектура LSTM?", "ru", coursework_only=True)
    assert docs and all(p[0].startswith("page-") for p in docs)
    assert not retrieve(
        "Как проверить результат повторного создания клиента?", "ru", coursework_only=True
    )
    with pytest.raises(ValueError):
        scenario("MLP", 30, 28, 100)
