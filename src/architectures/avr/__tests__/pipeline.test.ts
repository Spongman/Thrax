import { describe, expect, it } from 'vitest'
import { DEFAULT_PIPELINE_SETTINGS, PipelineModel } from '../../../tools/pipeline'
import { assembleAvr } from '../assembler'
import { AvrProgram } from '../program'
import { AvrRuntime } from '../runtime'

function run(code: string) {
	const result = assembleAvr({ files: [{ name: 'main.asm', code }], entries: ['main.asm'] })
	expect(result.diagnostics).toEqual([])
	const cpu = new AvrRuntime(new AvrProgram(result.image, result.diagnostics, 'main.asm'), { speed: null, historyLimit: 100 })
	const model = new PipelineModel({ ...DEFAULT_PIPELINE_SETTINGS, prediction: 'two-bit' })
	model.onConfigure(cpu.toolConfig())
	cpu.observers.push(model)
	for (let n = 0; n < 100 && !cpu.halted; n++) cpu.step()
	expect(cpu.halted).toBe(true)
	return { cpu, model, snapshot: model.snapshot() }
}

describe('classic AVR pipeline', () => {
	it('runs dependent ALU instructions every cycle', () => {
		const { snapshot } = run('ldi r16, 2\nadd r16, r16\nmov r17, r16\nbreak')
		expect(snapshot.rows.map(row => row.cycles)).toEqual([[1, 2], [2, 3], [3, 4], [4, 5]])
		expect(snapshot.dataStalls).toBe(0)
		expect(snapshot.settings.prediction).toBe('none')
	})

	it('holds execute for multiply, SRAM and stack operations without extra RAW stalls', () => {
		const { snapshot } = run('ldi r16, 3\nmul r16, r16\nmov r17, r0\npush r17\npop r18\nsts 0x100, r18\nlds r19, 0x100\nadd r19, r18\nbreak')
		expect(snapshot.rows.map(row => row.durations![1])).toEqual([1, 2, 1, 2, 2, 2, 2, 1, 1])
		expect(snapshot.cycles).toBe(15)
		expect(snapshot.dataStalls + snapshot.loadUseStalls).toBe(0)
	})

	it.each([['nop', 1], ['lds r17, 0x100', 2]] as const)('charges a taken skip over %s and replays its target-dependent refill', (skipped, penalty) => {
		const { cpu, model, snapshot } = run(`cpse r0, r0\n${skipped}\nbreak`)
		expect(snapshot.instructions).toBe(2)
		expect(snapshot.controlFlushes).toBe(penalty)
		expect(snapshot.cycles).toBe(3 + penalty)
		for (let n = 0; n < 2; n++) cpu.stepBack()
		for (let n = 0; n < 2; n++) cpu.step()
		expect(model.snapshot()).toEqual(snapshot)
		model.configure({ ...DEFAULT_PIPELINE_SETTINGS, dataHazards: 'none' })
		expect(model.snapshot().cycles).toBe(snapshot.cycles)
	})

	it('does not flush on an untaken skip or branch', () => {
		const { snapshot } = run('ldi r16, 1\ncpse r0, r16\nnop\nbreq done\ndone: break')
		expect(snapshot.controlFlushes).toBe(0)
		expect(snapshot.cycles).toBe(6)
	})

	it.each([['rcall', 3], ['call', 4]] as const)('models %s and RET stack latency plus refill', (call, cycles) => {
		const { snapshot } = run(`${call} sub\nbreak\nsub: ret`)
		expect(snapshot.rows.map(row => row.op)).toEqual([call, 'ret', 'break'])
		expect(snapshot.controlFlushes).toBe(2)
		expect(snapshot.cycles).toBe(cycles + 4 + 2)
	})
})
