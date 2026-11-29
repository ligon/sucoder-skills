// Run from the repository root: node --test workshop-problem/test-workflow.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const script = readFileSync(new URL('./assets/workflow.js', import.meta.url), 'utf8')
// The host consumes the metadata export and runs the remaining script as an async body.
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
const workflow = new AsyncFunction('args', 'agent', 'parallel', 'phase', 'budget', 'log',
  script.replace('export const meta =', 'const meta ='))

const means = {
  criterion: 'Available-case column means',
  candidate: 'Observed (4, 7), equal to the hand-computed means.',
  fault: 'Dropping incomplete rows yielded (2, 4), rejected on both columns.',
  verified: true,
}
const holds = { lens: 'criteria', verdict: 'holds', findings: [], numericalChecks: [means] }
const approval = { verdict: 'approve', mustFix: [], residualRisks: [], summary: 'All criteria hold.' }

async function run({
  criteria = [means.criterion], attempts = [holds], review = approval, budget = {},
  charter = 'Verify the agreed criteria. ' + criteria.join(', '), grounding = {},
} = {}) {
  let attempted = 0
  let reviewPrompt
  const calls = []
  async function agent(prompt, { label }) {
    calls.push({ label, prompt })
    if (label === 'ground') {
      return { summary: '', machinery: [], reusePlan: [], numericalCriteria: criteria, blockers: [], ...grounding }
    }
    if (label === 'implement' || label.startsWith('converge:')) {
      return { summary: 'Attempted the charter.', changes: [] }
    }
    if (label === 'redteam:criteria') return attempts[attempted++]
    if (label.startsWith('redteam:')) return { lens: label.slice(8), verdict: 'holds', findings: [] }
    assert.equal(label, 'review')
    reviewPrompt = prompt
    return review
  }
  const args = { charter, maxIterations: attempts.length }
  const result = await workflow(args, agent, tasks => Promise.all(tasks.map(task => task())), () => {}, budget, () => {})
  return { result, reviewPrompt, calls }
}

test('the reviewer and caller receive both observed outcomes', async () => {
  const { result, reviewPrompt } = await run()
  assert.equal(result.status, 'green')
  assert.deepEqual(result.numericalChecks, [means])
  assert.ok(reviewPrompt.includes(means.candidate))
  assert.ok(reviewPrompt.includes(means.fault))
})

test('a qualitative charter can pass without numerical checks', async () => {
  const { result } = await run({ criteria: [], attempts: [{ ...holds, numericalChecks: [] }] })
  assert.equal(result.status, 'green')
})

for (const [name, report] of [
  ['missing criteria reviewer', null],
  ['unsure reviewer', { ...holds, verdict: 'unsure' }],
  ['omitted check', { ...holds, numericalChecks: [] }],
  ['omitted outcome array', { lens: 'criteria', verdict: 'holds', findings: [] }],
  ['duplicate check', { ...holds, numericalChecks: [means, means] }],
  ['failed comparison', { ...holds, numericalChecks: [{ ...means, verified: false }] }],
  ['missing candidate observation', { ...holds, numericalChecks: [{ ...means, candidate: '' }] }],
  ['missing fault observation', { ...holds, numericalChecks: [{ ...means, fault: '  ' }] }],
]) {
  test(name + ' prevents green despite final approval', async () => {
    const { result } = await run({ attempts: [report] })
    assert.equal(result.status, 'not-converged')
    assert.ok(result.openFindings.length > 0)
  })
}

test('each agreed comparison needs its own evidence', async () => {
  const { result } = await run({ criteria: [means.criterion, 'Row means'] })
  assert.equal(result.green, false)
  assert.ok(result.openFindings.some(f => f.criterion === 'Row means'))
})

for (const [name, review] of [
  ['missing final review', null],
  ['rejected final review', { ...approval, verdict: 'reject', summary: 'Comparison unsupported.' }],
  ['outstanding must-fix item', { ...approval, mustFix: ['Repeat comparison.'] }],
]) {
  test(name + ' prevents green despite a passing numerical check', async () => {
    const { result } = await run({ review })
    assert.equal(result.green, false)
    assert.ok(result.openFindings.some(f => f.criterion === 'Final review'))
  })
}

test('a fresh comparison on a revised attempt can pass', async () => {
  const { result } = await run({ attempts: [null, holds] })
  assert.equal(result.status, 'green')
  assert.equal(result.iterations, 2)
  assert.deepEqual(result.openFindings, [])
})

test('a revision cannot inherit evidence when its review is skipped', async () => {
  const balances = [100_000, 0]
  const budget = { total: balances[0], remaining: () => balances.shift() }
  const { result, reviewPrompt } = await run({ attempts: [{ ...holds, verdict: 'unsure' }, holds], budget })
  assert.equal(result.green, false)
  assert.deepEqual(result.numericalChecks, [])
  assert.ok(!reviewPrompt.includes(means.fault))
})

const pooledMeanClaim = 'For any two nonempty groups, averaging the group means gives the pooled mean.'
const witness = 'Groups [0] and [2, 2] are nonempty. Their means average to 1 and their pooled mean is 4/3.'

test('a witness against a required theorem goes back to the human before proof drafting', async () => {
  const blockers = [{ question: witness, blocks: 'Proof of the agreed statement' }]
  const { result, calls } = await run({ charter: 'Prove: ' + pooledMeanClaim, grounding: { summary: witness, blockers } })
  assert.deepEqual(calls.map(call => call.label), ['ground'])
  assert.ok(calls[0].prompt.includes(pooledMeanClaim))
  assert.match(calls[0].prompt, /skeptic before a proof is drafted/)
  assert.equal(result.status, 'blocked')
  assert.deepEqual(result.blockers, blockers)
})

test('a permitted refutation reaches implementation and final review', async () => {
  const { calls, reviewPrompt } = await run({ charter: 'Prove or refute: ' + pooledMeanClaim, grounding: { summary: witness } })
  assert.ok(calls.find(call => call.label === 'implement').prompt.includes(witness))
  assert.ok(reviewPrompt.includes(witness))
})

test('an inconclusive search leaves the proof obligation with the final reviewer', async () => {
  const summary = 'Tested singleton pairs only. No counterexample found. The unequal-size case remains open.'
  const review = { ...approval, verdict: 'reject', mustFix: ['A proof is still missing.'] }
  const { result, reviewPrompt } = await run({ charter: 'Prove: ' + pooledMeanClaim, grounding: { summary }, review })
  assert.ok(reviewPrompt.includes(summary))
  assert.match(reviewPrompt, /search that found no counterexample leaves the claim open/)
  assert.equal(result.green, false)
})
