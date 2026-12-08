import { describe, expect, it } from 'vitest'
import { SourceIndex } from '../sourceIndex'
import { symbolByteLength, symbolDataExtents } from '../symbolExtent'
import { activateArchitecture } from '../../architectures/registry'

describe('symbol hover extents', () => {
	const source = new SourceIndex('main.asm', [
		{ file: 'main.asm', line: 1, address: 0x1000, instruction: 0, length: 2 },
		{ file: 'main.asm', line: 1, address: 0x1002, instruction: 1, length: 3 },
		{ file: 'main.asm', line: 2, address: 0x1005, instruction: 2 },
	])
	const data = symbolDataExtents([
		{ address: 0x2003, bytes: new Uint8Array(16), elementBytes: 8 },
		{ address: 0x2000, bytes: new Uint8Array(3), elementBytes: 1 },
		{ address: 0x3000, bytes: new Uint8Array(100) },
	])

	it('uses one declared value rather than the full array or memory group', () => {
		expect(symbolByteLength(0x2001, data, source, 4)).toBe(1)
		expect(symbolByteLength(0x2003, data, source, 4)).toBe(8)
		expect(symbolByteLength(0x200b, data, source, 4)).toBe(8)
	})

	it('uses the first native instruction rather than a whole source line or block', () => {
		expect(symbolByteLength(0x1000, data, source, 4)).toBe(2)
		expect(symbolByteLength(0x1002, data, source, 4)).toBe(3)
		expect(symbolByteLength(0x1005, data, source, 4)).toBe(4)
	})

	it('uses one byte for unknown data, interior aliases, and labels past the code', () => {
		for (const address of [0x2004, 0x3000, 0x1009, 0x4000]) expect(symbolByteLength(address, data, source, 4)).toBe(1)
	})

	it.each([
		['mips', '.data\nvalue: .word 1, 2', 4],
		['mips', '.data\nvalue: .double 1.0, 2.0', 8],
		['avr', '.data\nvalue: .word 1, 2', 2],
		['scmp', '.data\nvalue: .word 1, 2', 2],
		['scmp', '.data\nvalue: .quad 1, 2', 8],
		['riscv', '.data\nvalue: .double 1.0, 2.0', 8],
		['pdp11', '.data\nvalue: .flt4 1.0', 8],
		['vax', '.data\nvalue: .double 1.0', 8],
	] as const)('preserves the native data width for %s: %s', async (id, code, width) => {
		const { definition } = await activateArchitecture(id), services = definition.createServices()
		try {
			const program = services.assemble({ files: [{ name: 'main.asm', code }], entries: ['main.asm'] }, definition.settings.defaults)
			expect(program.diagnostics).toEqual([])
			const address = program.labels.get('value')!
			expect(address).toBeTypeOf('number')
			expect(symbolByteLength(address, symbolDataExtents(program.data), program.sourceIndex, 4)).toBe(width)
		} finally { services.dispose() }
	})

	it('keeps SC/MP directive names and physical widths for shared symbol inspection', async () => {
		const { definition } = await activateArchitecture('scmp'), services = definition.createServices()
		try {
			const code = '.data\nnumber: .word -2, 3\nmessage: .asciz "Hi"\nreserved: .space 4'
			const program = services.assemble({ files: [{ name: 'main.asm', code }], entries: ['main.asm'] }, definition.settings.defaults)
			expect(program.diagnostics).toEqual([])
			expect(program.data.map(({ directive, elementBytes, bytes }) => [directive, elementBytes, bytes.length])).toEqual([
				['.word', 2, 2], ['.word', 2, 2], ['.asciz', 1, 3], ['.space', undefined, 4],
			])
		} finally { services.dispose() }
	})

	it('resolves SC/MP Mandelbrot coordinates to typed RAM locations', async () => {
		const { definition } = await activateArchitecture('scmp'), services = definition.createServices()
		try {
			for (const cpuModel of ['scmp', 'ins8060', 'ins8070']) {
				const settings = { cpuModel }, code = definition.variant!(settings).examples.mandelbrot.code
				const program = services.assemble({ files: [{ name: 'main.asm', code }], entries: ['main.asm'] }, settings)
				expect(program.diagnostics).toEqual([])
				expect(program.labels.get('CR')).toBe(0x5000)
				expect(program.labels.get('CI')).toBe(0x5002)
				for (const name of ['CR', 'CI']) expect(symbolByteLength(program.labels.get(name)!, symbolDataExtents(program.data), program.sourceIndex, 1)).toBe(2)
			}
		} finally { services.dispose() }
	})
})
