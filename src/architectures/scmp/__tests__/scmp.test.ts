import { describe, expect, it } from 'vitest'
import type { InstructionInfo } from '../../contracts'
import definition, { configuration, type Model } from '../index'
import { createConfiguredArchitecture } from '../../../core/configuredCpu'
import { encode as encode8060 } from '../ins8060'
import { decode as decode8070, encode as encode8070 } from '../ins8070'

function load(model: Model, code: string) {
	const services = createConfiguredArchitecture(configuration(model)).createServices()
	const settings = { cpuModel: model }
	const program = services.assemble({ files: [{ name: 'main.asm', code }], entries: ['main.asm'] }, settings)
	expect(program.diagnostics).toEqual([])
	const machine = services.createMachine(program, settings, { speed: null, historyLimit: 1000 })
	return { services, machine, program }
}

function finish(machine: ReturnType<typeof load>['machine']) {
	let steps = 0
	while (!machine.halted && !machine.pendingInput && steps++ < 200_000) machine.step()
	expect(steps).toBeLessThan(200_000)
}

const ctx = { address: 0x1000, value: (s: string) => Number(s) }
describe('SC/MP family', () => {
	it('selects INS8060 by default and treats INS8070/SC/MP-3 as one variant', () => {
		expect(definition.settings.defaults.cpuModel).toBe('ins8060')
		expect(configuration('ins8070').name).toBe('SC/MP III (INS8070)')
	})

	it('encodes independent INS8060 manual patterns', () => {
		expect(encode8060('ldi', ['0x42'], ctx)).toEqual([0xc4, 0x42])
		expect(encode8060('ld', ['@-1(P2)'], ctx)).toEqual([0xc6, 0xff])
		expect(encode8060('ld', ['E(P1)'], ctx)).toEqual([0xc1, 0x80])
		expect(encode8060('xppc', ['P3'], ctx)).toEqual([0x3f])
		expect(encode8060('jmp', ['0x1014'], ctx)).toEqual([0x90, 0x12])
		expect(encode8060('js', ['0x1234'], ctx)).toEqual([0xc4, 0x12, 0x37, 0xc4, 0x33, 0x33, 0x3f])
		expect(encode8060('js', ['0x2000'], ctx)).toEqual([0xc4, 0x2f, 0x37, 0xc4, 0xff, 0x33, 0x3f])
		expect(() => encode8060('ldi', ['1'], { ...ctx, address: 0x1fff })).toThrow('assembly page')
		expect(() => encode8060('ld', ['-128(P2)'], ctx)).toThrow('substitutes E')
		expect(() => encode8060('ld', ['@1(P0)'], ctx)).toThrow('Auto-indexing')
	})

	it('shares the compatible PMOS instruction engine and text examples with INS8060', () => {
		const original = configuration('scmp'), second = configuration('ins8060')
		expect(original.name).toBe('SC/MP I (PMOS, ISP-8A/500)')
		expect(original.language).not.toBe(second.language)
		expect(original.encode).toBe(second.encode)
		expect(original.decode).toBe(second.decode)
		expect(original.instructions).toBe(second.instructions)
		expect(original.examples).toBe(second.examples)
		expect(original.historySchema).toEqual(second.historySchema)
	})

	it('encodes independent 70-Series appendix B patterns', () => {
		expect(encode8070('ld', ['EA', '=0x1234'], ctx)).toEqual([0x84, 0x34, 0x12])
		expect(encode8070('ld', ['SP', '=0xefff'], ctx)).toEqual([0x25, 0xff, 0xef])
		expect(encode8070('ld', ['A', '@-1', 'P3'], ctx)).toEqual([0xc7, 0xff])
		expect(encode8070('st', ['EA', '0xffc0'], ctx)).toEqual([0x8d, 0xc0])
		expect(encode8070('mpy', ['EA', 'T'], ctx)).toEqual([0x2c])
		expect(encode8070('jsr', ['0x1234'], ctx)).toEqual([0x20, 0x33, 0x12])
		expect(encode8070('call', ['15'], ctx)).toEqual([0x1f])
		expect(encode8070('pli', ['P3', '=0x1234'], ctx)).toEqual([0x23, 0x34, 0x12])
		expect(() => encode8070('call', ['16'], ctx)).toThrow('0..15')
		expect(() => encode8070('st', ['A', '=1'], ctx)).toThrow('Immediate')
		expect(() => encode8070('bra', ['128', 'PC'], ctx)).toThrow('Displacement')
	})

	it('decodes exactly the 192 opcode bytes listed in 70-Series appendix B', () => {
		const single = [0x00, 0x01, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f,
			0x20, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x2c, 0x2d, 0x2e, 0x2f,
			0x30, 0x31, 0x32, 0x33, 0x38, 0x39, 0x3a, 0x3b, 0x3c, 0x3d, 0x3e, 0x3f,
			0x40, 0x44, 0x45, 0x46, 0x47, 0x48, 0x4c, 0x4d, 0x4e, 0x4f,
			0x50, 0x54, 0x56, 0x57, 0x58, 0x5c, 0x5e, 0x5f,
			0x60, 0x64, 0x66, 0x67, 0x6c, 0x6e, 0x6f, 0x70, 0x74, 0x76, 0x77, 0x78, 0x7c, 0x7e, 0x7f]
		const ranges = [[0x10, 0x1f], [0x80, 0x8b], [0x8d, 0x93], [0x95, 0x9b], [0x9d, 0xa7], [0xb0, 0xcb], [0xcd, 0xe7], [0xf0, 0xff]]
		const expected = new Set([...single, ...ranges.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i))])
		expect(expected.size).toBe(192)
		const memory = new Uint8Array(65536)
		for (let opcode = 0; opcode < 256; opcode++) {
			memory[0] = opcode
			if (expected.has(opcode)) expect(decode8070(memory, 0).size, opcode.toString(16)).toBeGreaterThan(0)
			else expect(() => decode8070(memory, 0), opcode.toString(16)).toThrow('Undefined')
		}
	})

	it.each(['scmp', 'ins8060'] as const)('wraps %s instruction fetch within its 4 KiB page', model => {
		const { machine, services } = load(model, 'halt')
		try {
			machine.writeByte(0x1fff, 0xc4); machine.writeByte(0x1000, 0x42)
			machine.setProgramCounter(0x1fff); machine.step()
			expect(machine.registerValues().a).toBe(0x42)
			expect(machine.pc).toBe(0x1001)
			machine.stepBack(); expect(machine.pc).toBe(0x1fff)
		} finally { machine.dispose(); services.dispose() }
	})

	it('uses E substitution and page-local pre/post indexing without changing the page field', () => {
		const { machine, services } = load('ins8060', 'ld E(p1)\nld @1(p1)\nld @-1(p1)\nhalt')
		try {
			machine.writeRegister('p1', 0x2fff); machine.writeRegister('e', 1)
			machine.writeByte(0x2000, 0x42); machine.writeByte(0x2fff, 0x55)
			machine.step(); expect(machine.registerValues()).toMatchObject({ a: 0x42, p1: 0x2fff })
			machine.step(); expect(machine.registerValues()).toMatchObject({ a: 0x55, p1: 0x2000 })
			machine.step(); expect(machine.registerValues()).toMatchObject({ a: 0x55, p1: 0x2fff })
		} finally { machine.dispose(); services.dispose() }
	})

	it('implements INS8060 carry-in, decimal carry, overflow and read-only sense bits', () => {
		const { machine, services } = load('ins8060', 'scl\nldi 0x7f\nadi 0\nldi 0x99\ndai 1\nldi 0\ncas\nhalt')
		try {
			machine.step(); machine.step(); machine.step()
			expect(machine.registerValues()).toMatchObject({ a: 0x80, s: 0x40 })
			machine.step(); machine.step(); expect(machine.registerValues()).toMatchObject({ a: 0, s: 0xc0 })
			machine.writeRegister('s', 0x30); machine.step(); machine.step()
			expect(machine.registerValues().s).toBe(0x30)
		} finally { machine.dispose(); services.dispose() }
	})

	it('tracks XPPC P3 exchange calls and returns through shared history', () => {
		const { machine, services } = load('ins8060', 'js sub\nhalt\nsub: ldi 42\nxppc p3')
		try {
			for (let n = 0; n < 5; n++) machine.step()
			expect(machine.callStack).toHaveLength(1)
			const frames = structuredClone(machine.callStack)
			machine.step(); machine.step(); expect(machine.callStack).toHaveLength(0)
			machine.stepBack(); expect(machine.callStack).toEqual(frames)
			machine.step(); expect(machine.callStack).toHaveLength(0)
			expect(machine.registerValues().a).toBe(42)
		} finally { machine.dispose(); services.dispose() }
	})

	it('distinguishes INS8070 ADD from carry-in arithmetic and supports multiply/divide', () => {
		const { machine, services } = load('ins8070', 'or s, =0x80\nld a, =0x7f\nadd a, =1\nld ea, =-1234\nld t, =23\nmpy ea, t\nld ea, =1000\nld t, =7\ndiv ea, t\nst a, 0xfff3')
		try {
			machine.step(); machine.step(); machine.step(); expect(machine.registerValues()).toMatchObject({ a: 128, s: 0x40 })
			machine.step(); machine.step(); machine.step(); expect(machine.registerValues()).toMatchObject({ ea: 65535, t: (-1234 * 23) & 65535 })
			machine.step(); machine.step(); machine.step(); expect(machine.registerValues()).toMatchObject({ ea: 142, t: 6 })
		} finally { machine.dispose(); services.dispose() }
	})

	it('pushes native return addresses for INS8070 JSR/CALL and restores SP on return', () => {
		const { machine, services, program } = load('ins8070', 'jsr sub\ncall 15\nst a, 0xfff3\nsub: ld a, =42\nret')
		try {
			const sub = program.labels.get('sub')! - 1
			machine.writeByte(0x3e, sub & 255); machine.writeByte(0x3f, sub >>> 8)
			machine.step(); expect(machine.inspectMemory().byte(0xeffd)).toBe(0x02); expect(machine.inspectMemory().byte(0xeffe)).toBe(0x10)
			machine.step(); machine.step(); expect(machine.registerValues().sp).toBe(0xefff)
			machine.step(); expect(machine.callStack).toHaveLength(1)
			finish(machine); expect(machine.callStack).toHaveLength(0); expect(machine.registerValues()).toMatchObject({ a: 42, sp: 0xefff })
		} finally { machine.dispose(); services.dispose() }
	})

	it('wraps INS8070 word memory and pre-increment PC over the full 16-bit address space', () => {
		const { machine, services } = load('ins8070', 'ld ea, 0, p2')
		try {
			machine.writeRegister('p2', 0xffff); machine.writeByte(0xffff, 0x34); machine.writeByte(0, 0x12)
			machine.step(); expect(machine.registerValues().ea).toBe(0x1234)
			machine.writeByte(0xffff, 0xc4); machine.writeByte(0, 0x56); machine.setProgramCounter(0xffff); machine.step()
			expect(machine.pc).toBe(1); expect(machine.registerValues().a).toBe(0x56)
		} finally { machine.dispose(); services.dispose() }
	})

	it.each([true, false])('implements SSM skip and bounded pointer update: match=%s', match => {
		const { machine, services } = load('ins8070', 'ssm p2\nld a, =7\nst a, 0xfff3')
		try {
			machine.writeRegister('p2', 0x4000); machine.writeRegister('a', 42)
			if (match) machine.writeByte(0x4005, 42)
			machine.step(); expect(machine.registerValues().p2).toBe(match ? 0x4006 : 0x40ff)
			expect(machine.pc).toBe(match ? 0x1003 : 0x1001)
			finish(machine); expect(machine.registerValues().a).toBe(match ? 42 : 7)
		} finally { machine.dispose(); services.dispose() }
	})

	it('faults unsupported INS8070 division atomically and rejects the other ISA', () => {
		const { machine, services } = load('ins8070', 'div ea, t')
		try {
			machine.writeRegister('ea', 123); machine.writeRegister('t', 0)
			const before = machine.registerValues(), count = machine.history.length
			expect(() => machine.step()).toThrow('divisor')
			expect(machine.registerValues()).toEqual(before); expect(machine.history.length).toBe(count)
			expect(() => encode8070('ldi', ['1'], ctx)).toThrow('Unknown')
			expect(() => encode8060('jsr', ['1'], ctx)).toThrow('Unknown')
		} finally { machine.dispose(); services.dispose() }
	})

	for (const model of ['scmp', 'ins8060', 'ins8070'] as const) describe(model, () => {
		it('names every changed physical/derived register for shared instruction tools', () => {
			for (const topic of ['sum', 'factorial', 'fibonacci', 'loop', 'bitwise', 'ackermann', 'mandelbrot']) {
				const { machine, services } = load(model, definition.variant!({ cpuModel: model }).examples[topic].code)
				try {
					const instructions = machine.toolConfig().instructions!
					let info: InstructionInfo | undefined
					machine.observers.push({ onInstruction: (_at, decoded) => { info = instructions.describe(decoded) } })
					for (let step = 0; step < 400 && !machine.halted; step++) {
						const before = machine.registerValues(); machine.step(); const after = machine.registerValues()
						for (const [index, name] of instructions.registerNames.entries()) if (before[name] !== after[name]) expect(info!.writes, `${model}/${topic}/${step}/${name}`).toContain(index)
					}
				} finally { machine.dispose(); services.dispose() }
			}
		})

		it('renders every Mandelbrot pixel with native signed Q8 arithmetic', () => {
			const example = definition.variant!({ cpuModel: model }).examples.mandelbrot
			const { services, machine } = load(model, example.code)
			try {
				let steps = 0
				while (!machine.halted && steps++ < 10_000_000) machine.step()
				expect(steps).toBeLessThan(10_000_000)
				const palette = [0x000030, 0x00104a, 0x001f66, 0x003080, 0x0044a0, 0x0059bd, 0x1a72d4, 0x3d8ce0, 0x62a6ea, 0x86bff2, 0xa8d5f7, 0xc6e6fb, 0xdef1fd, 0xeff8fe, 0xf8fcff, 0xffffff, 0]
				const memory = machine.inspectMemory()
				for (let row = 0; row < 32; row++) for (let col = 0; col < 32; col++) {
					let x = 0, y = 0, iteration = 0
					for (; iteration < 16; iteration++) {
						const xx = Math.trunc(x * x / 256), yy = Math.trunc(y * y / 256)
						if (xx + yy >= 1024) break
						y = 2 * Math.trunc(x * y / 256) - 320 + row * 20
						x = xx - yy - 512 + col * 20
					}
					const actual = Array.from({ length: 4 }, (_, b) => memory.byte(0x4000 + 4 * (row * 32 + col) + b)! * 2 ** (8 * b)).reduce((a, b) => a + b, 0)
					expect(actual, `${row},${col}`).toBe(palette[iteration])
				}
			} finally { machine.dispose(); services.dispose() }
		}, 30_000)

		it.each(['hello', 'sum', 'factorial', 'fibonacci', 'loop', 'bitwise', 'input', 'bitmap', 'ackermann'])('executes the %s example using native instructions', key => {
			const code = definition.variant!({ cpuModel: model }).examples[key].code
			const { services, machine } = load(model, code)
			try {
				finish(machine)
				if (key === 'input') { expect(machine.pendingInput).not.toBeNull(); machine.provideInput('-17'); finish(machine) }
				expect(machine.halted).toBe(true)
				const expected: Record<string, string> = { hello: 'Hello, THRAX!\n', sum: '8\n', factorial: '120\n', fibonacci: '55\n', loop: '1\n2\n3\n4\n5\n', bitwise: '8\n14\n6\n', input: '-17\n', ackermann: '61\n' }
				if (key in expected) expect(machine.console).toBe(expected[key])
				if (key === 'bitmap') {
					const memory = machine.inspectMemory()
					for (let row = 0; row < 32; row++) for (let col = 0; col < 32; col++) expect(Array.from({ length: 4 }, (_, b) => memory.byte(0x4000 + 4 * (row * 32 + col) + b)! * 2 ** (8 * b)).reduce((a, b) => a + b, 0)).toBe((row << 19) | (col << 3))
				}
				const values = machine.registerValues(), output = machine.console
				const count = Math.min(machine.historyCursor, 20)
				for (let n = 0; n < count; n++) expect(machine.stepBack()).toBe(true)
				for (let n = 0; n < count; n++) machine.step()
				expect(machine.registerValues()).toEqual(values)
				expect(machine.console).toBe(output)
			} finally { machine.dispose(); services.dispose() }
		})
	})
})
