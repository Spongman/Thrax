import { describe, expect, it } from 'vitest'
import { activateArchitecture, knownArchitectures } from '../registry'
import { variantOf } from '../contracts'
import { architectureVariants } from './helpers'
import { dataRuns, valueOf } from '../../components/symbolValue'
import { RamInspector } from '../../core/ramInspector'

describe.each(knownArchitectures())('%s symbol data inspection', id => {
	it('keeps data inspectable across selectable variants', async () => {
		const { definition } = await activateArchitecture(id), services = definition.createServices()
		try {
			for (const settings of architectureVariants(definition)) {
				await services.prepare?.(settings)
				for (const key of ['hello', 'mandelbrot']) {
					const example = variantOf(definition, settings).examples[key]
					if (!example) continue
					const program = services.assemble({ files: [{ name: 'main.asm', code: example.code }], entries: ['main.asm'] }, settings)
					expect(program.diagnostics).toEqual([])
					const runs = dataRuns(program.data)
					expect(runs).toHaveLength(program.data.length)
					for (const run of runs) expect(run.directive.length).toBeGreaterThan(0)
				}
			}
		} finally { services.dispose() }
	}, 30_000)
})

it.each([
	['z80', 'item: DW -2', 'DW', '-2'],
	['z80', 'item: DB "hi", 0', 'DB', '104'],
	['z80', 'item: DEFM "hi"', '.ascii', '"hi"'],
	['pdp11', '.data\nitem: .flt2 1.5', '.flt2', '1.5'],
	['vax', '.data\nitem: .double 2.5', '.d_floating', '2.5'],
] as const)('formats %s native data: %s', async (id, code, directive, expected) => {
	const { definition } = await activateArchitecture(id), services = definition.createServices()
	try {
		const program = services.assemble({ files: [{ name: 'main.asm', code }], entries: ['main.asm'] }, definition.settings.defaults)
		expect(program.diagnostics).toEqual([])
		const address = program.labels.get('item')!, image = program.image()
		const bytes = new Uint8Array(32)
		for (const section of image.sections) {
			for (let offset = 0; offset < bytes.length; offset++) {
				const index = address + offset - section.address
				if (index >= 0 && index < section.bytes.length) bytes[offset] = section.bytes[index]
			}
		}
		const memory = new RamInspector(bytes, { base: address, wordBytes: 1, littleEndian: true })
		const run = dataRuns(program.data).find(run => run.address === address)!
		expect(run.directive).toBe(directive)
		expect(valueOf(memory, run, address)).toBe(expected)
	} finally { services.dispose() }
})
