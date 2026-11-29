export const meta = {
  name: 'workshop-problem-engine',
  description: 'Engine for phases 2–6 of the workshop-problem lifecycle: ground in prior art, implement, adversarially red-team, converge until green on the charter, then review. Phases 0–1 (scope + charter) happen in conversation BEFORE this runs; the agreed charter is the input contract and the loop oracle.',
  phases: [
    { title: 'Ground', detail: 'inventory existing machinery; early-exit on blockers' },
    { title: 'Implement', detail: 'attempt the solution against charter + ledger' },
    { title: 'Red-team', detail: 'adversarial panel attacks the attempt vs charter §2' },
    { title: 'Converge', detail: 'fix findings; loop until green or cap' },
    { title: 'Review', detail: 'final adversarial / PR-style review' },
  ],
}

// ---- input contract -------------------------------------------------------
// args = {
//   charter:       string  (REQUIRED — full text of the agreed charter; §2 is the oracle)
//   ledgerPath?:   string  (where to write/read the prior-art ledger; code-in-a-repo only)
//   maxIterations?:number  (hard cap on the implement↔red-team loop; default 3)
// }
const charter = args && args.charter
const ledgerPath = (args && args.ledgerPath) || '.coder/ledger.md'
const MAX_ITERS = (args && args.maxIterations) || 3

if (!charter || typeof charter !== 'string') {
  // No charter => phases 0–1 were skipped. Refuse rather than guess the question.
  return { status: 'no-charter', message: 'workshop-problem engine requires an agreed charter (phases 0–1) as args.charter.' }
}

// ---- schemas --------------------------------------------------------------
const GROUND = {
  type: 'object', additionalProperties: false,
  properties: {
    summary: { type: 'string', description: 'what already exists that bears on this problem' },
    machinery: { type: 'array', items: { type: 'string' }, description: 'existing tested symbols/modules to reuse or extend (path:line)' },
    reusePlan: { type: 'array', items: { type: 'string' }, description: 'per quantity: reuse / extend / new + one-line reason' },
    numericalCriteria: {
      type: 'array', items: { type: 'string' },
      description: 'Distinct numerical correctness checks agreed in charter §2. Give each a stable name. Group the candidate and its planted fault as one check. Return [] when none apply.',
    },
    blockers: {
      type: 'array',
      description: 'blocking unknowns or signs the charter is mis-scoped; non-empty => engine must stop and return to the human',
      items: {
        type: 'object', additionalProperties: false,
        properties: { question: { type: 'string' }, blocks: { type: 'string' } },
        required: ['question', 'blocks'],
      },
    },
  },
  required: ['summary', 'machinery', 'reusePlan', 'numericalCriteria', 'blockers'],
}

const IMPLEMENT = {
  type: 'object', additionalProperties: false,
  properties: {
    summary: { type: 'string' },
    changes: { type: 'array', items: { type: 'string' }, description: 'files/symbols added or changed' },
    tests: { type: 'array', items: { type: 'string' }, description: 'tests added/run and their result' },
    openItems: { type: 'array', items: { type: 'string' } },
  },
  required: ['summary', 'changes'],
}

const REDTEAM = {
  type: 'object', additionalProperties: false,
  properties: {
    lens: { type: 'string' },
    findings: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          criterion: { type: 'string', description: 'which charter §2 criterion (or invariant) is at risk' },
          problem: { type: 'string' },
          severity: { type: 'string', enum: ['high', 'medium', 'low'] },
          real: { type: 'boolean', description: 'true only if you can substantiate it; default false when unsure' },
        },
        required: ['criterion', 'problem', 'severity', 'real'],
      },
    },
    verdict: { type: 'string', enum: ['breaks', 'holds', 'unsure'] },
  },
  required: ['lens', 'findings', 'verdict'],
}

// Only the criteria reviewer runs the numerical checks.
const CRITERIA = {
  ...REDTEAM,
  properties: {
    ...REDTEAM.properties,
    numericalChecks: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          criterion: { type: 'string', description: 'Name from the grounding inventory' },
          candidate: { type: 'string', description: 'Observed candidate result compared with the agreed reference and tolerance' },
          fault: { type: 'string', description: 'Observed faulty result and why the same check rejected or accepted it' },
          verified: { type: 'boolean', description: 'True only if the candidate passed and the faulty case failed for the expected reason' },
        },
        required: ['criterion', 'candidate', 'fault', 'verified'],
      },
    },
  },
  required: [...REDTEAM.required, 'numericalChecks'],
}

const REVIEW = {
  type: 'object', additionalProperties: false,
  properties: {
    verdict: { type: 'string', enum: ['approve', 'approve-with-nits', 'reject'] },
    mustFix: { type: 'array', items: { type: 'string' } },
    residualRisks: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['verdict', 'mustFix', 'residualRisks', 'summary'],
}

const CHARTER_BLOCK = `--- CHARTER (the contract; §2 is the definition-of-done you are judged against) ---\n${charter}\n--- END CHARTER ---`

// ---- Phase 2: Ground ------------------------------------------------------
phase('Ground')
const conjecturePrompt = `If the charter concerns a conjecture, act as the skeptic before a proof is drafted.
Use the exact statement and assumptions. Seek a case satisfying every assumption that violates the conclusion.
Record the witness and verify those two facts in your summary. If proving the statement is required, return
the counterexample as a blocker. If refutation satisfies the charter, pass the witness on for verification.
If you find no witness, record the cases examined and the limits in your summary. The conjecture remains open.`
const ground = await agent(
  `${CHARTER_BLOCK}\n\nApply the prior-art-ledger discipline to THIS problem. Read-only except the ledger file (${ledgerPath}). Inventory the existing, tested machinery, the local definitions/conventions, and the invariants that bear on the charter. Decide reuse / extend / new for each quantity the task needs. Then judge the framing: if a load-bearing unknown remains, or the charter looks mis-scoped or self-contradictory, record it as a BLOCKER — do NOT paper over it. Return the structured result; enumerate the numerical correctness checks agreed in §2 and write or refresh the ledger at ${ledgerPath}.\n\n${conjecturePrompt}`,
  { phase: 'Ground', label: 'ground', schema: GROUND },
)

if (!ground) return { status: 'error', phase: 'Ground', message: 'grounding agent failed' }
if (ground.blockers && ground.blockers.length) {
  log(`Ground surfaced ${ground.blockers.length} blocker(s) — returning to the human rather than guessing.`)
  return { status: 'blocked', blockers: ground.blockers, ground }
}
if (!Array.isArray(ground.numericalCriteria)) {
  return { status: 'error', phase: 'Ground', message: 'missing numerical criteria inventory', ground }
}
const GROUND_BLOCK = `--- GROUNDING (prior art; honor reuse plan, definitions, invariants) ---\nsummary: ${ground.summary}\nmachinery: ${ground.machinery.join('; ')}\nreusePlan: ${ground.reusePlan.join('; ')}\n--- END GROUNDING ---`

// ---- Phase 3: Implement ---------------------------------------------------
phase('Implement')
let impl = await agent(
  `${CHARTER_BLOCK}\n\n${GROUND_BLOCK}\n\nImplement the solution. Prefer reuse/extend over new per the grounding. Honor every definition and invariant. Add tests (delegate in spirit to test-generator) for new behavior and run them. Aim squarely at making every charter §2 criterion true. Return what you changed.`,
  { phase: 'Implement', label: 'implement', schema: IMPLEMENT },
)
if (!impl) return { status: 'error', phase: 'Implement', message: 'implementation agent failed', ground }

// ---- Phases 4–5: Red-team ↔ Converge loop ---------------------------------
const LENSES = [
  { key: 'criteria', focus: 'Go criterion by criterion through charter §2. For each, try to show it does NOT yet hold. For numerical correctness, trace the expected value to its source and examine shared dependencies. Run the agreed check on the candidate and the faulty case. Report any missing evidence or failure to reject the faulty case for the expected reason. A criterion you cannot decide is itself a finding. Return one numericalChecks entry per agreed check using these exact names: ' + JSON.stringify(ground.numericalCriteria) },
  { key: 'invariants', focus: 'Attack the assumptions and invariants from the grounding. Find an input or state that violates one and breaks the result.' },
  { key: 'edges', focus: 'Hunt edge cases, boundary conditions, and failure modes the implementation glosses over.' },
]

let green = false
let iters = 0
let lastFindings = []
let numericalChecks = []

while (iters < MAX_ITERS) {
  iters++
  // Budget guard: stop spending if the turn's token target is nearly exhausted.
  if (budget.total && budget.remaining() < 60_000) {
    lastFindings = [{ criterion: 'Charter §2', problem: 'Budget ended before the current attempt could be checked.', severity: 'high', real: true }]
    log(`Stopping converge loop early at iteration ${iters}: token budget nearly exhausted.`)
    break
  }

  phase('Red-team')
  const implBlock = `--- CURRENT ATTEMPT (iteration ${iters}) ---\nsummary: ${impl.summary}\nchanges: ${impl.changes.join('; ')}\ntests: ${(impl.tests || []).join('; ')}\nopen: ${(impl.openItems || []).join('; ')}\n--- END ATTEMPT ---`
  const panel = await parallel(LENSES.map((lens) => () =>
    agent(
      `${CHARTER_BLOCK}\n\n${implBlock}\n\nYou are an adversarial reviewer. Your lens name is ${lens.key}. ${lens.focus} Be skeptical; mark a finding real:true ONLY if you can substantiate it, and default real:false when unsure. Verdict 'breaks' if any real high/medium finding stands.`,
      { phase: 'Red-team', label: `redteam:${lens.key}`, schema: lens.key === 'criteria' ? CRITERIA : REDTEAM },
    )))

  const surviving = panel.filter(Boolean)
    .flatMap((p) => p.findings)
    .filter((f) => f.real && (f.severity === 'high' || f.severity === 'medium'))
  const [criteria] = panel // Same order as LENSES.
  numericalChecks = Array.isArray(criteria?.numericalChecks) ? criteria.numericalChecks : []
  if (criteria?.verdict !== 'holds' || !Array.isArray(criteria.numericalChecks)) {
    surviving.push({ criterion: 'Charter §2', problem: 'The criteria reviewer did not confirm the charter criteria.', severity: 'high', real: true })
  }
  for (const check of numericalChecks) {
    if (!ground.numericalCriteria.includes(check.criterion)) {
      surviving.push({ criterion: check.criterion, problem: 'Numerical check does not match the agreed inventory.', severity: 'high', real: true })
    }
  }
  for (const criterion of ground.numericalCriteria) {
    const matches = numericalChecks.filter(check => check.criterion === criterion)
    const [check] = matches
    if (matches.length !== 1 || check.verified !== true || !check.candidate?.trim() || !check.fault?.trim()) {
      const observations = check ? ` Candidate: ${check.candidate}. Fault: ${check.fault}.` : ''
      surviving.push({ criterion, problem: 'Expected one verified candidate and faulty-case comparison.' + observations, severity: 'high', real: true })
    }
  }
  lastFindings = surviving

  if (surviving.length === 0) {
    green = true
    log(`Iteration ${iters}: red-team checks passed; proceeding to final review.`)
    break
  }
  log(`Iteration ${iters}: ${surviving.length} surviving finding(s); feeding back to implementation.`)

  if (iters >= MAX_ITERS) break // hit cap with findings still open

  phase('Converge')
  const findingsBlock = surviving.map((f, i) => `${i + 1}. [${f.severity}] (${f.criterion}) ${f.problem}`).join('\n')
  impl = await agent(
    `${CHARTER_BLOCK}\n\n${GROUND_BLOCK}\n\n--- PRIOR ATTEMPT ---\n${impl.summary}\nchanges: ${impl.changes.join('; ')}\n--- RED-TEAM FINDINGS TO FIX ---\n${findingsBlock}\n\nRevise the implementation to resolve every finding above without violating the charter or the grounding. Re-run tests. Return the updated state.`,
    { phase: 'Converge', label: `converge:${iters}`, schema: IMPLEMENT },
  )
  if (!impl) return { status: 'error', phase: 'Converge', message: 'fix agent failed', ground, iterations: iters }
  // This revision still needs its own observations.
  numericalChecks = []
}

// ---- Phase 6: Review ------------------------------------------------------
phase('Review')
const review = await agent(
  `${CHARTER_BLOCK}\n\n--- FINAL ATTEMPT ---\nsummary: ${impl.summary}\nchanges: ${impl.changes.join('; ')}\ntests: ${(impl.tests || []).join('; ')}\nGrounding summary: ${ground.summary}\nNumerical checks agreed during grounding: ${JSON.stringify(ground.numericalCriteria)}\nObserved numerical checks for this attempt: ${JSON.stringify(numericalChecks)}\n--- END ---\n\nFinal adversarial review, PR-style (code-reviewer for code, technical-editor for prose). For a conjecture, verify the proof or counterexample required by the charter. A search that found no counterexample leaves the claim open. Confirm each charter §2 criterion, including coverage of all numerical criteria and whether the recorded observations support them. List anything that MUST be fixed before sign-off and any residual risks the human should know. Be honest: do not approve if a §2 criterion is unmet.`,
  { phase: 'Review', label: 'review', schema: REVIEW },
)

const approved = review && ['approve', 'approve-with-nits'].includes(review.verdict)
if (!approved || review.mustFix.length) {
  green = false
  const problems = review?.mustFix?.length ? review.mustFix : [review?.summary || 'Final review did not confirm completion.']
  for (const problem of problems) {
    lastFindings.push({ criterion: 'Final review', problem, severity: 'high', real: true })
  }
}

return {
  status: green ? 'green' : 'not-converged',
  green,
  iterations: iters,
  openFindings: green ? [] : lastFindings,
  ground,
  implementation: impl,
  numericalChecks,
  review,
  note: green
    ? 'Met the charter definition-of-done; see review for residual risks. Human sign-off still required.'
    : 'The workflow could not verify completion. Return the review and open findings to the human.',
}
