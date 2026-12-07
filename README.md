# Expense pipeline

A minimal expense pipeline: submit an expense, get it approved or rejected under enforced permission rules, keep the ledger in Postgres, and total approved spending by category every night.

The code behind the Perceptron Papers paper [Expense pipeline](https://perceptronpapers.com/posts/expense-pipeline), published here automatically when an editor approved the submission. What is in this repo is the validated tree from the submitted archive, not the raw archive: the exact files the desk's validation extracted, scanned and hashed.

- Article: https://perceptronpapers.com/posts/expense-pipeline
- Runs on: floo
- Perceptron submission 86d79fc1-6660-4822-a379-d044e3a90e63 (marker line: repo publishing checks for it, do not remove)

## Validation

Archive expense-pipeline.zip, sha256 480db1ad155d21a1..., validated 2026-12-07T07:26:37.495Z. 8 files in the validated tree.

- extract: passed. 8 files extracted under the size and path guards; 0 entries excluded.
- secret scan: passed. No known secret patterns or secret-bearing filenames in the extracted files.
- structure: passed. package.json found (perceptron-expense-pipeline); scripts: migrate, start, summarize.
- build smoke: skipped. Submitted code is never executed in the web service. Install, build and run checks belong to a sandbox runner, which is not wired in yet.

## Run it

This is a Node project. Install its dependencies, then use its declared scripts: `npm run migrate`, `npm run start`, `npm run summarize`.
