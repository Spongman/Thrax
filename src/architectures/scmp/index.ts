import { createConfiguredFamily } from '../../core/configuredFamily'
import { cpuHistorySchema, type CpuConfiguration } from '../../core/configuredCpu'
import { manifest } from './manifest'
import * as ins8060 from './ins8060'
import * as ins8070 from './ins8070'
import { help8060, help8070, link8060, link8070, reference8060, reference8070 } from './instructionHelp'
import { examples8060, examples8070 } from './examples'
import { A, E, S, P1, P2, P3, T, ea, pageAdd, setEa } from './operations'

export type Model = 'scmp' | 'ins8060' | 'ins8070'

const modelNames: Record<Model, string> = {
	scmp: 'SC/MP I (PMOS, ISP-8A/500)',
	ins8060: 'SC/MP II (INS8060)',
	ins8070: 'SC/MP III (INS8070)',
}

export function configuration(model: Model): CpuConfiguration {
	const later = model === 'ins8070', isa = later ? ins8070 : ins8060
	const registers: CpuConfiguration['registers'] = [
		{ id: 'a', name: 'A', bits: 8, bank: 'cpu', editable: true, aliases: ['ac'] },
		{ id: 'e', name: 'E', bits: 8, bank: 'cpu', editable: true },
		{ id: 's', name: 'S', bits: 8, bank: 'cpu', editable: true, role: 'flags' },
		{ id: later ? 'sp' : 'p1', name: later ? 'SP' : 'P1', bits: 16, bank: 'cpu', editable: true, ...(later ? { role: 'stackPointer' as const } : {}) },
		{ id: 'p2', name: 'P2', bits: 16, bank: 'cpu', editable: true },
		{ id: 'p3', name: 'P3', bits: 16, bank: 'cpu', editable: true, ...(!later ? { role: 'link' as const } : {}) },
		...(later ? [{ id: 't', name: 'T', bits: 16, bank: 'cpu', editable: true }, { id: 'ea', name: 'EA (E:A)', bits: 16, bank: 'cpu', editable: true }] : []),
	]
	return {
		...manifest, name: modelNames[model], language: `thrax-${model}`,
		reference: later ? reference8070 : reference8060, registers,
		pcBits: 16, memoryBytes: 65536, textBase: 0x1000, dataBase: 0x4000, wordBytes: 2, instructionAlignment: 1, littleEndian: true,
		historySchema: cpuHistorySchema({ registers: registers.length, wide: false, instructionBytes: later ? 3 : 2 }),
		examples: later ? examples8070 : examples8060, instructions: isa.instructions,
		instructionHelp: later ? help8070 : help8060, instructionLink: later ? link8070 : link8060,
		comments: [';'], instructionSize: isa.instructionSize, encode: isa.encode, decode: isa.decode,
		advance(c, size) { c.pc = later ? c.pc + size & 65535 : pageAdd(c.pc, size) },
		fallThrough(c, size) { return later ? c.pc + size & 65535 : pageAdd(c.pc, size) },
		fetchAddress(_c, address, offset) { return later ? address + offset & 65535 : pageAdd(address, offset) },
		readRegister: (c, index) => later && index === 7 ? ea(c) : c.r[index],
		writeRegister(c, index, value) {
			const n = Number(value)
			if (later && index === 7) setEa(c, n)
			else c.r[index] = n & (index <= S ? 255 : 65535)
		},
		reset(c) { c.r[A] = 0; c.r[E] = 0; c.r[S] = 0; c.r[P1] = later ? 0xefff : 0; c.r[P2] = 0; c.r[P3] = 0; if (later) c.r[T] = 0 },
	}
}

export default createConfiguredFamily({ id: manifest.id, name: manifest.name, defaultModel: 'ins8060', models: {
	scmp: { label: modelNames.scmp, configuration: configuration('scmp') },
	ins8060: { label: modelNames.ins8060, configuration: configuration('ins8060') },
	ins8070: { label: modelNames.ins8070, configuration: configuration('ins8070') },
} })
