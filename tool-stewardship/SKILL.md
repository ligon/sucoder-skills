---
name: tool-stewardship
description: >-
  Use when introducing, maintaining, or retiring a tool that independent work
  relies on, or when deciding how to report or fix a defect in such a tool.
  Find existing capabilities, protect callers, and route fixes to the owner.
license: Apache-2.0
---

# Tool Stewardship

## When a tool is shared

A tool is shared when work outside the originating task is expected to rely on
its interface. That includes an entry point deliberately offered for reuse,
even with one caller, and an undocumented entry point already relied on by an
independent workflow. It can be a command, script, library API, or workflow.
It need not cross repositories. A private helper or a script kept solely to
reproduce one result does not become shared just because it is committed or
called more than once. If an independent caller relies on an internal
interface, account for it and decide whether to support it or move the caller.

## Find the tool and its owner

Search project docs, entry points, and related repositories by capability.
Read the closest tool's contract and try a small case with a known result
before relying on it. Prefer reuse, then an extension in the owning repo,
then a thin wrapper. If none fits, record what you checked and why you need
a new tool. Use [prior-art-ledger](../prior-art-ledger/SKILL.md) for existing
machinery and for the runnable known-answer handoff.

## Maintain the caller contract

Find callers before changing inputs, outputs, defaults, or failure behavior.
Preserve the interface or plan and verify a migration for affected callers.
Run the existing checks and capture the motivating case as a regression test.
If a duplicate is being retired, carry over the tests for cases only it
handled and leave a pointer to the replacement.

For a new or changed shared tool, update the owning repo's existing discovery
entry and usage docs in the same change. Say what the tool does, when to use
it, what its output and failure signals mean, and how to check the result.
Record caller-visible changes where users look for release or upgrade notes.

## Send defects and fixes to the owner

1. Reproduce the defect on the version in use. Check the owner's contribution
   guidance and look for an existing issue, fix, or newer release. Keep the
   reproducer small and shareable.
2. Without a verified fix, prepare a report with the version, input, command,
   expected behavior, and observed behavior. With a verified fix, prefer a
   focused upstream patch and its regression test. Link an existing issue
   if there is one. Follow the owner's process for deciding whether both
   an issue and a pull request are useful.
3. If a local patch is needed meanwhile, record where it is applied, the
   upstream version it is based on, and the release or condition that will
   let you drop it. Keep it separate from unrelated local work.
4. Preparing evidence or a patch is separate from posting it. Submit an
   issue or pull request only when authorized and share only material cleared
   for that destination.

## Source

Inspired by [BootLoops 1.0 tool-stewardship](https://github.com/BootLoops-ai/skills/blob/ca892277dcf0468d995f0036f3bd6d753a8afe7d/skills/tool-stewardship/SKILL.md),
created by Matthew D. Schwartz, copyright 2026 Anthropic, PBC. The upstream
text is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
