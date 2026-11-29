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
} = {}) {
  let attempted = 0
  let reviewPrompt
  async function agent(prompt, { label }) {
    if (label === 'ground') {
      return { summary: '', machinery: [], reusePlan: [], numericalCriteria: criteria, blockers: [] }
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
  const args = { charter: 'Verify the agreed criteria. ' + criteria.join(', '), maxIterations: attempts.length }
  const result = await workflow(args, agent, tasks => Promise.all(tasks.map(task => task())), () => {}, budget, () => {})
  return { result, reviewPrompt }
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
