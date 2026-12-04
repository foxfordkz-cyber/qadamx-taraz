# 7-day forecast with a range (MLP): report

Code: `apps/api/tools/range_mlp.py`, route `GET /api/v1/businesses/{id}/lab/deep-learning/range`,
UI `apps/web/src/features/seller/research/RangeForecast.tsx`, evaluation
`apps/api/tools/evaluate_range.py`, tests `apps/api/tests/test_range_mlp.py`.

## What the model is
A tiny MLP (one hidden layer of 6 tanh units, pure Python, fixed seed, 22 epochs). Inputs: the
previous 7 days, the weekday (one-hot) and the horizon (1–7). It is trained on the shop's own
daily sales when the request arrives; nothing is stored. Money is integer minor units.

## How the range is made
The last 14 days are held out. The model trained on the earlier days predicts them in 7-day
blocks; the range is `forecast ± margin`, where margin is the 80th percentile of the absolute
errors on those 14 days. The 80 % is a target, not a promise: the table below measures it.

## Baseline
"Repeat last week" (the value seven days ago). The same held-out days are scored for both and the
UI shows both errors; if the MLP is not better, the screen says so.

## Limit of 28 days
Fewer than 28 days → `state: short`, no forecast. 28+ days but fewer than 10 days with sales or a
constant series → `state: sparse`. At 28 days the model trains on 14 days and is validated on
14; this is little data: the range is wide and the margin itself is noisy. At most the last 120
days are used. A shop with only a month of history should treat the line as a rough guide.

## Measured coverage (synthetic shops, not real data)
`python -m tools.evaluate_range` (run from `apps/api`): 60 seeded synthetic shops per row
(weekday pattern, noise 8–35 %). The last 7 days are cut before the model sees them and then
compared with the forecast. Result of this run:

| History | Shops | Actual coverage of the range | MAE MLP (minor) | MAE last week (minor) | Shops where MLP is better |
|---|---|---|---|---|---|
| 35–42 days | 60 | 80.2 % | 117 372 | 132 293 | 39 / 60 |
| 49–63 days | 60 | 79.0 % | 102 543 | 129 828 | 46 / 60 |
| 77–91 days | 60 | 84.8 % | 87 853 | 117 740 | 49 / 60 |

Reading: coverage is close to the target 80 % on synthetic data and the MLP beats the baseline on
average. In 21 + 14 + 11 of 180 shops it did not (about one in four), which is why the UI shows
the comparison.

## Live check
On the live API with synthetic QA data (labelled "QA SYNTHETIC", removed afterwards): 39 days →
`ready`, coverage 0.8 target, margin 80 841, MAE 102 274 vs 130 000 for last week; 9 days →
`short` (available 9, required 28).

## Limits (honest)
- Evaluated only on synthetic series made by us; real shops can have promotions, holidays and
  gaps that the generator does not have. No real-shop coverage has been measured.
- One seed, one architecture; no tuning on the test shops, but also no cross-validation of hyper-
  parameters.
- The range is for daily sales totals, not for individual customers or profit.
