# Shared advance renderer: code-only reconstructable patch

This directory is the Git-safe program input. It contains four exact code edits and a small guarded reconstructor. It does **not** contain the first-line card conditions/text or the completed runtime file. Those remain external local material.

Input source must have SHA256 `119483b882d48f1f442f184bc2fe75d0a7d33794e0f1bfe72bc182cf1c712f20`. The original first data line is copied byte-for-byte; edits are restricted to the renderer below it. CRLF is preserved. Final output must have SHA256 `59319d098872047b35f4f58f56fe3a29f64cad8a55a392b7ce90e82e5621c102`, otherwise nothing is written. Foreign input/patch and existing output are refused. No code execution of the supplied runtime is needed.

Rebuild (explicit new destination):

    python -B reconstruct_advance_renderer.py --parent <external-pinned-parent.js> --output <new-output.js>

Check using real local parent and expected target without touching runtime:

    python -B test_reconstruct.py --parent <external-pinned-parent.js> --expected-target <external-current-target.js> --output-dir <G-local-QA-directory>

Only this `program` directory is intended for program-only indexing. Do not index the generated QA bodies or full runtime reconstruction. This candidate does not stage, commit, push, replace the live APP, or change its provider/conditions/media.
