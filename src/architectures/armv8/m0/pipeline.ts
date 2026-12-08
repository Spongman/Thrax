import { PipelineResult, type PipelineModel } from '../../contracts'
import type { Instruction } from './isa'

/** ARM DDI 0432C table 3-1, zero-wait-state memory, fast multiplier option. */
export const M0_PIPELINE: PipelineModel = {
	name: 'Cortex-M0 fetch/decode/execute',
	description: 'Three-stage, zero-wait-state estimate with a single-cycle multiplier, multi-cycle transfers, special-register/barrier operations and two-cycle taken-branch refill. Excludes bus contention, sleep duration and exception/debug entry.',
	stages: [
		{ label: 'IF', name: 'Instruction fetch', kind: 'if' },
		{ label: 'ID', name: 'Instruction decode', kind: 'id' },
		{ label: 'EX', name: 'Execute, memory and write back', kind: 'ex' },
	],
	readStage: 1,
	writeStage: 2,
	prediction: false,
	hazards: [{ value: 'forwarding', label: 'Native interlocks', useStage: 2, writeThenRead: true,
		bypasses: [{ from: 2, results: PipelineResult.ALU | PipelineResult.LOAD }] }],
	branches: [{ value: 'ex', label: 'EX (2 refill)', stage: 2 }],
	jumps: [{ value: 'ex', label: 'EX (2 refill)', stage: 2 }],
	delaySlots: 0,
	stageCycles(value, stage) {
		if (stage !== 2) return 1
		const i = value as Instruction
		if (i.format === 'list' || i.format === 'multiple') {
			let count = 0
			for (let bits = i.list; bits; bits &= bits - 1) count++
			return count + (i.name === 'pop' && (i.list & 0x8000) ? 2 : 1)
		}
		if (i.name.startsWith('ldr') || i.name.startsWith('str') || i.name === 'bl' || ['wfe', 'wfi'].includes(i.name)) return 2
		if (['mrs', 'msr', 'dmb', 'dsb', 'isb'].includes(i.name)) return 4
		return 1
	},
}
