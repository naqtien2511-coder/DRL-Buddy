# Experimental evidence used in the course report

These are the original saved outputs of the report's evaluation. They were recovered from the report workspace and copied here without changing their contents. They are not new runs against the latest application. Features and tests added after the oral examination, including the journey planner, are outside this evidence set.

## Files and recorded results

| File | Recorded result / purpose |
| --- | --- |
| `focused-tests.txt` | Selected backend regressions: 80 passed in 9.86 seconds. This short output does not retain the original test-selection command. |
| `full-tests.txt` | Full Python run: 251 passed, 7 failed, 4 warnings in 18.98 seconds; includes failure details. |
| `node-tests.txt` | JavaScript run: 48 passed, 1 failed; includes individual test results. |
| `benchmark.json` | Synthetic text-classification experiment: 25 training / 11 test examples, predicted labels, metrics, confusion matrices and three-fold cross-validation results. |
| `frontend-build.txt` | Successful Vite production build, including the bundle-size warning. |
| `ui-compact.txt` | Saved summary of the compact Account page browser test. |
| `ui-tutorial.txt` | Saved summary of the guided tutorial browser test. |
| `ui-video.txt` | Saved summary of the native video browser test. |
| `baseline-core-before-scope.txt` | Earlier comparison of the core tests; the seven reported failures also appear in that comparison. It is not another full-suite result. |
| `test-summary.json` | Original summary and environment information for these runs. |
| `SHA256SUMS.txt` | Checksums of the ten unchanged evidence files. |

## Interpretation

- Passing the selected backend tests does **not** mean that the full suite passed. The Python and JavaScript failures are intentionally retained.
- The original summary records Python 3.13.18. Exact execution times and warnings depend on the environment.
- The benchmark contains 36 synthetic examples across four labels. Test accuracy of 1.0 on eleven examples is not a claim of real-world accuracy or date/time extraction accuracy.
- Browser evidence files are text summaries, not videos, screenshots or complete execution traces. The tests described there used mocked data; they do not prove compatibility with every physical device or live university service.
- Build success is not a security audit or a correctness proof.
- The application has developed further since these runs. Running current tests can produce different counts and outcomes. Do not replace these historical outputs with later results while retaining the old report claims.

## Repeating the checks

From the project root, install the dependencies and use a separate, disposable test environment. Do not run account-writing browser scripts against a service containing real student records.

```bash
pip install -r requirements-dev.txt
npm ci --prefix frontend

python -m pytest -q
node --test tests/*.test.mjs
npm run build --prefix frontend
```

The synthetic benchmark can be repeated in Python:

```python
from drl.ml_benchmark import run_benchmark

result = run_benchmark(random_state=42, test_size=0.3, run_cv=True)
print(result.n_train, result.n_test)
print(result.metrics_baseline)
print(result.metrics_ml)
print(result.cv_scores)
```

The browser scripts are in `devtests/`. They require Playwright and a running local application. Check the setup and safety guards at the top of each script before using it.

For convenient reading, start with `test-summary.json`, then inspect the corresponding raw output rather than relying only on the summary. Current continuous-integration results are available separately in the repository's **Actions** tab.
