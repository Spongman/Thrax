import { PipelineResult, type PipelineModel } from '../contracts'
import type { Instruction } from './isa'

/** Classic AVRe, with a two-byte return address and zero-wait-state memory. */
export const AVR_PIPELINE: PipelineModel = {
	name: 'Classic AVR fetch/execute',
	description: 'Two-stage AVRe estimate with multi-cycle memory, multiply and stack operations, taken-branch refill and one/two-word skips. Assumes zero wait states and a two-byte return address; excludes interrupt entry and peripherals.',
	stages: [
		{ label: 'IF', name: 'Instruction fetch', kind: 'if' },
		{ label: 'EX', name: 'Decode, register read, execute and write back', kind: 'ex' },
	],
	readStage: 0,
	writeStage: 1,
	prediction: false,
	hazards: [{ value: 'forwarding', label: 'Native register timing', useStage: 1, writeThenRead: true,
		bypasses: [{ from: 1, results: PipelineResult.ALU | PipelineResult.LOAD }] }],
	branches: [{ value: 'ex', label: 'EX (1 refill; long skip: 2)', stage: 1 }],
	jumps: [{ value: 'ex', label: 'EX (1 refill)', stage: 1 }],
	delaySlots: 0,
	branchCycles(value, address, target) {
		const i = value as Instruction
		return ['cpse', 'sbrc', 'sbrs'].includes(i.name) ? (target - address - i.size) / 2 : 1
	},
	stageCycles(value, stage) {
		if (stage !== 1) return 1
		switch ((value as Instruction).name) {
			case 'mul': case 'ld': case 'st': case 'lds': case 'sts': case 'push': case 'pop':
			case 'jmp': case 'rcall': case 'icall': return 2
			case 'lpm': case 'call': case 'ret': return 3
			default: return 1
		}
	},
}
