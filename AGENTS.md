# Develop WinElKar

Work through the WinElKar master specification one milestone at a time. Read it and [PROGRESS.md](PROGRESS.md) before changing the application. Follow the specification for scope, architecture, milestone order and acceptance criteria.

## Check the workspace

1. Check Git status, branch history and the fetch and push URLs for `origin`. Preserve existing work.
2. Verify SSH with `ssh -T git@github.com`. Expect GitHub to greet `AhmedGhorbel04`. The successful greeting can accompany exit code 1.
3. Verify repository access with `git ls-remote git@github.com:AhmedGhorbel04/WinElKar.git`. Only configure that SSH origin after confirming the repository exists and is accessible.
4. Fetch and inspect existing remote history before the first push. Preserve Git author settings. Never force push.
5. Check required skills against the specification and `skills-lock.json`. Read and use the relevant installed skills for each task.

## Complete each milestone

1. Implement the next feature and add tests for its acceptance criteria. Use free services only.
2. Update [PROGRESS.md](PROGRESS.md) after each milestone with changes, verification results, remaining blockers and the next step.
3. Before each commit, run tests, linting, type checking and builds for the affected projects. Record any unavailable checks. Fix errors and rerun checks before committing or moving on.
4. Stage only related files and review the staged diff. Never commit secrets, passwords, private SSH keys, credentials or any `.env` file. Keep local tool installations and generated files out of Git.
5. Keep commits focused on individual features. Use short, natural messages such as `initial setup`, `add bus map` or `fix gps updates`.
6. Commit and push each successfully completed milestone to GitHub. Verify the remote branch contains the commit. Report any failed push and preserve local work.

Ask only for essential credentials, permissions or decisions. Avoid unnecessary permission requests. Report actual results and remaining blockers without exposing secrets.
