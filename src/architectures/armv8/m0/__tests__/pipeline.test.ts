import { describe, expect, it } from 'vitest'
import { DEFAULT_PIPELINE_SETTINGS, PipelineModel } from '../../../../tools/pipeline'
import { decode } from '../isa'
import { describe as effects, REGISTER_IDS } from '../instructions'
import { M0_PIPELINE } from '../pipeline'

function analyse(words: (number | [number, number])[], branch?: boolean) {
	const model = new PipelineModel(DEFAULT_PIPELINE_SETTINGS)
	model.onConfigure({ delayedBranching: false, instructions: {
		pipeline: M0_PIPELINE, registerNames: REGISTER_IDS, encodings: ['Thumb16', 'Thumb32'],
		describe: value => effects(value as NonNullable<ReturnType<typeof decode>>), decodeExecuted: () => null,
	} })
	words.forEach((word, index) => {
		const [first, second] = typeof word === 'number' ? [word, 0] : word
		const instruction = decode(first, second)
		expect(instruction).not.toBeNull()
		model.onInstruction(index * 2, instruction, index)
		if (index === 0 && branch !== undefined) model.onBranch(0, branch, 8)
	})
	return model.snapshot()
}

describe('Cortex-M0 pipeline', () => {
	it('executes a dependent ALU chain in consecutive cycles', () => {
		const snapshot = analyse([0x2001, 0x3001, 0x3001]) // MOVS r0,#1; ADDS r0,#1; ADDS r0,#1
		expect(snapshot.rows.map(row => row.cycles)).toEqual([[1, 2, 3], [2, 3, 4], [3, 4, 5]])
		expect(snapshot.dataStalls).toBe(0)
	})

	it('holds the shared execute stage for a two-cycle load before its consumer', () => {
		const snapshot = analyse([0x6808, 0x3001, 0xbf00]) // LDR r0,[r1]; ADDS r0,#1; NOP
		expect(snapshot.rows.map(row => row.cycles)).toEqual([[1, 2, 3], [2, 3, 5], [3, 5, 6]])
		expect(snapshot.rows[0].durations).toEqual([1, 1, 2])
		expect(snapshot.cycles).toBe(6)
		expect(snapshot.multiCycleCycles).toBe(1)
	})

	it.each([[false, 4], [true, 6]] as const)('charges refill only when a conditional branch is taken: %s', (taken, cycles) => {
		const snapshot = analyse([0xd000, 0xbf00], taken)
		expect(snapshot.cycles).toBe(cycles)
		expect(snapshot.controlFlushes).toBe(taken ? 2 : 0)
	})

	it('models BL as four cycles including its refill', () => {
		const snapshot = analyse([[0xf000, 0xf800], 0xbf00])
		expect(snapshot.cycles).toBe(7)
		expect(snapshot.controlFlushes).toBe(2)
	})

	it.each([
		[0xb503, 0, 4], // PUSH {r0,r1,lr}: 1+N
		[0xbc03, 0, 3], // POP {r0,r1}: 1+N
		[0xbd03, 0, 5], // POP {r0,r1,pc}: execute N+2, plus two refill cycles
		[0xc803, 0, 3], // LDM r0!,{r0,r1}: 1+N
		[0x4348, 0, 1], // MULS r0,r1: fast multiplier
		[0xf3ef, 0x8010, 4], // MRS r0,PRIMASK
		[0xf3bf, 0x8f5f, 4], // DMB
	])('models instruction %s/%s execute occupancy as %s', (word, second, cycles) => {
		const snapshot = analyse([[word, second], 0xbf00])
		expect(snapshot.rows[0].durations![2]).toBe(cycles)
	})
})
