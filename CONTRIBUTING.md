# Contributing

## Language

Everything in the repository is English: code, comments, docs, commit messages, PRs, issues.

## Commits

- **Conventional Commits**: `type(scope): summary` in the imperative, ≤ 72 chars.
  - Types: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `chore`, `ci`, `build`.
  - Scopes: usually omitted; `deps` or `license` where one helps.
- **Small and frequent**: one logical change per commit, committed as soon as it builds and its tests pass.
- Body explains *why*, and cites evidence (test name, manual check) when it makes a claim.
- **AI use**: AI-assisted commits carry a `Co-Authored-By:` trailer; see [AI use](#ai-use).

## Branches and PRs

- Branch from `main`, and open the pull request into `main`.
- Every PR fills in the checklist in [.github/pull_request_template.md](.github/pull_request_template.md).
- There is no CI workflow. The author runs the commands in the README, under [Checks](README.md#checks), and the pull request says which ones ran, and at which commit.

## Releases

There is no release and no tag yet. A release tag is `vX.Y.Z`, signed, on a commit of the release branch. A maintainer creates it.

## Decisions and follow-ups

- The daemon, its commands and its rules belong to Zenvoy402. This mock shows them and does not define them: when they change there, the sample screens follow.
- The mock stays offline and on sample data. `tests/boundaries.test.mjs` refuses the browser networking APIs and loopback addresses in `src/`, `scripts/` and `src-tauri/`, and fixes the content security policy, which allows no connection and only local assets. It does not recognise networking in Rust: review `src-tauri/` by hand. A change to that is a decision of its own, agreed in an issue first.
- Anything deferred becomes a GitHub issue. No orphan TODOs.
- Claims about security, speed or privacy need evidence next to them. What was not checked is listed as not checked in [BUILD-NOTES.md](BUILD-NOTES.md).

## AI use

- A commit prepared with the help of an AI tool **must** carry a `Co-Authored-By:` trailer naming the AI system and its version, e.g. `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; use the bare form `Co-Authored-By: Claude <noreply@anthropic.com>` only if the version is unknown. A commit written by hand carries none. Do not add a "Generated with …" line.
- Commits and pull requests carry no link to an AI session or conversation. A session can hold more than the change shows, and a link in the history cannot be withdrawn; the repository's tool configuration keeps session links off.
- The author of a commit is the person who directed and reviewed the work, under their own identity. Nobody commits under another person's name. The human author is solely responsible for the change; "the AI generated it" is not a justification in review.
- Pull requests state AI use in the description: the tool, the scope (what it wrote: code, tests, docs, the PR text), who reviewed it, and which automated reviews or audits were run.
- Issues, ADRs and docs carry no in-text marker; the commit trailer and this policy cover them. Public texts (posts, proposals) carry a standing statement of AI use and are signed by a person.
