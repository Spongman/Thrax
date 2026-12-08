import type { CpuContext, CpuEncodingContext, CpuInstruction } from '../../core/configuredCpu'
import { A, E, S, P1, CY, add, decimalAdd, pageAdd, signed, status, readByte, writeByte, byteValue, displacement } from './operations'

const single: Record<string, number> = {
	halt: 0x00, xae: 0x01, ccl: 0x02, scl: 0x03, dint: 0x04, ien: 0x05, csa: 0x06, cas: 0x07,
	nop: 0x08, sio: 0x19, sr: 0x1c, srl: 0x1d, rr: 0x1e, rrl: 0x1f,
	lde: 0x40, ane: 0x50, ore: 0x58, xre: 0x60, dae: 0x68, ade: 0x70, cae: 0x78,
}
const memory: Record<string, number> = { ld: 0xc0, st: 0xc8, and: 0xd0, or: 0xd8, xor: 0xe0, dad: 0xe8, add: 0xf0, cad: 0xf8, ild: 0xa8, dld: 0xb8 }
const immediate: Record<string, number> = { ldi: 0xc4, ani: 0xd4, ori: 0xdc, xri: 0xe4, dai: 0xec, adi: 0xf4, cai: 0xfc, dly: 0x8f }
const jumps: Record<string, number> = { jmp: 0x90, jp: 0x94, jz: 0x98, jnz: 0x9c }
const pointers: Record<string, number> = { xpal: 0x30, xpah: 0x34, xppc: 0x3c }
export const instructions = [...Object.keys(single), ...Object.keys(memory), ...Object.keys(immediate), ...Object.keys(jumps), ...Object.keys(pointers), 'js']
const names = new Map([...Object.entries(single), ...Object.entries(immediate)].map(([name, opcode]) => [opcode, name]))
const pointer = (s: string) => { const m = /^(?:p)?([0-3])$/i.exec(s); if (!m) throw new Error('Expected P0..P3'); return Number(m[1]) }

export function instructionSize(name: string, operands: readonly string[]) {
	if (!instructions.includes(name)) throw new Error(`Unknown INS8060 instruction '${name}'`)
	if (name === 'js') { if (operands.length !== 1) throw new Error('JS needs a target'); return 7 }
	if (name in single) { if (operands.length) throw new Error(`${name.toUpperCase()} takes no operands`); return 1 }
	if (name in pointers) { if (operands.length !== 1) throw new Error('Pointer instruction needs P0..P3'); pointer(operands[0]); return 1 }
	if (name in memory || name in jumps || name in immediate) { if (operands.length !== 1) throw new Error(`${name.toUpperCase()} needs one operand`); return 2 }
	throw new Error(`Unknown INS8060 instruction '${name}'`)
}

export function encode(name: string, operands: readonly string[], ctx: CpuEncodingContext): number[] {
	const size = instructionSize(name, operands)
	if ((ctx.address & 0xfff) + size > 4096) throw new Error('INS8060 instruction or pseudo crosses a 4 KiB assembly page')
	if (name in single) return [single[name]]
	if (name in pointers) return [pointers[name] | pointer(operands[0])]
	if (name === 'js') {
		const destination = ctx.value(operands[0])
		if (!Number.isInteger(destination) || destination < 0 || destination > 65535) throw new Error('JS target is outside 16-bit memory')
		const target = pageAdd(destination, -1)
		return [0xc4, target >>> 8, 0x37, 0xc4, target & 255, 0x33, 0x3f]
	}
	if (name in immediate) return [immediate[name], byteValue(ctx.value(operands[0].replace(/^#/, '')))]
	const match = /^(@)?\s*(.*?)\s*\(\s*(p?[0-3])\s*\)$/i.exec(operands[0])
	const p = match ? pointer(match[3]) : 0, auto = !!match?.[1], branch = name in jumps
	if (auto && (p === 0 || branch || name === 'ild' || name === 'dld')) throw new Error('Auto-indexing is not available for this instruction/pointer')
	const text = match ? match[2] : operands[0]
	let d = /^e$/i.test(text) ? 0x80 : ctx.value(text)
	if (!match) {
		const base = pageAdd(ctx.address, branch ? 2 : 1)
		if ((d & 0xf000) !== (base & 0xf000)) throw new Error('PC-relative target is outside the current 4 KiB page')
		d = ((d - base + 2048) & 4095) - 2048
	}
	if (/^e$/i.test(text) && branch) throw new Error('Jump displacements do not substitute E')
	if (d === -128 && !branch) throw new Error('INS8060 displacement -128 substitutes E; write E(Pn) explicitly')
	const encoded = /^e$/i.test(text) ? 128 : displacement(d)
	return [(branch ? jumps[name] : memory[name]) | p | (auto ? 4 : 0), encoded]
}

export function decode(memoryBytes: Uint8Array, address: number): CpuInstruction {
	const opcode = memoryBytes[address], operand = memoryBytes[pageAdd(address, 1)], size = opcode & 128 ? 2 : 1
	const p = opcode & 3, reg = p ? P1 + p - 1 : -1
	const ptrId = p ? `p${p}` : 'PC'
	let name = names.get(opcode), kind: CpuInstruction['kind'] = 'alu'
	const reads: string[] = [], writes: string[] = []
	let operands = '', execute: CpuInstruction['execute']
	const pointerValue = (c: CpuContext) => p ? c.r[reg] : pageAdd(c.pc, -1)
	const setPointer = (c: CpuContext, value: number) => { if (p) c.r[reg] = value & 65535; else c.pc = pageAdd(value, 1) }
	const operate = (c: CpuContext, operation: string, value: number) => {
		switch (operation) {
			case 'ld': c.r[A] = value; break
			case 'and': c.r[A] &= value; break
			case 'or': c.r[A] |= value; break
			case 'xor': c.r[A] ^= value; break
			case 'add': add(c, value); break
			case 'cad': add(c, value, true); break
			case 'dad': decimalAdd(c, value); break
		}
	}
	if (name && opcode < 128) {
		execute = c => {
			switch (name) {
				case 'halt': c.halt(); break
				case 'xae': { const a = c.r[A]; c.r[A] = c.r[E]; c.r[E] = a; break }
				case 'ccl': c.r[S] &= ~CY; break
				case 'scl': c.r[S] |= CY; break
				case 'dint': c.r[S] &= ~8; break
				case 'ien': c.r[S] |= 8; break
				case 'csa': c.r[A] = c.r[S]; break
				case 'cas': status(c, c.r[A]); break
				case 'sio': c.r[E] >>>= 1; break // SIN is held low in the standalone profile.
				case 'sr': c.r[A] >>>= 1; break
				case 'srl': c.r[A] = (c.r[A] >>> 1) | (c.r[S] & CY); break
				case 'rr': c.r[A] = (c.r[A] >>> 1) | (c.r[A] << 7 & 255); break
				case 'rrl': { const a = c.r[A]; c.r[A] = (a >>> 1) | (c.r[S] & CY); c.r[S] = (c.r[S] & 127) | ((a & 1) << 7); break }
				case 'lde': operate(c, 'ld', c.r[E]); break
				case 'ane': operate(c, 'and', c.r[E]); break
				case 'ore': operate(c, 'or', c.r[E]); break
				case 'xre': operate(c, 'xor', c.r[E]); break
				case 'dae': operate(c, 'dad', c.r[E]); break
				case 'ade': operate(c, 'add', c.r[E]); break
				case 'cae': operate(c, 'cad', c.r[E]); break
			}
		}
		if (name === 'xae') { reads.push('a', 'e'); writes.push('a', 'e') }
		else if (['ccl', 'scl', 'dint', 'ien'].includes(name)) { reads.push('s'); writes.push('s') }
		else if (name === 'csa') { reads.push('s'); writes.push('a') }
		else if (name === 'cas') { reads.push('a', 's'); writes.push('s') }
		else if (name === 'sio') { reads.push('e'); writes.push('e') }
		else if (['sr', 'rr', 'srl', 'rrl'].includes(name)) { reads.push('a', ...(['srl', 'rrl'].includes(name) ? ['s'] : [])); writes.push('a', ...(name === 'rrl' ? ['s'] : [])) }
		else if (name === 'lde') { reads.push('e'); writes.push('a') }
		else if (['ane', 'ore', 'xre', 'dae', 'ade', 'cae'].includes(name)) { const flags = ['dae', 'ade', 'cae'].includes(name); reads.push('a', 'e', ...(flags ? ['s'] : [])); writes.push('a', ...(flags ? ['s'] : [])) }
	} else if (name) {
		operands = `0x${operand.toString(16)}`
		if (name === 'dly') { reads.push('a'); writes.push('a'); execute = c => { c.r[A] = 255 } }
		else {
			const operation = ({ ldi: 'ld', ani: 'and', ori: 'or', xri: 'xor', dai: 'dad', adi: 'add', cai: 'cad' } as Record<string, string>)[name]
			const flags = ['dai', 'adi', 'cai'].includes(name)
			reads.push(...(name === 'ldi' ? [] : ['a']), ...(flags ? ['s'] : [])); writes.push('a', ...(flags ? ['s'] : []))
			execute = c => operate(c, operation, operand)
		}
	} else if ((opcode & 0xfc) === 0x30 || (opcode & 0xfc) === 0x34 || (opcode & 0xfc) === 0x3c) {
		name = (opcode & 0xfc) === 0x30 ? 'xpal' : (opcode & 0xfc) === 0x34 ? 'xpah' : 'xppc'
		operands = `P${p}`; reads.push(ptrId, ...(name === 'xppc' ? ['PC'] : ['a'])); writes.push(ptrId, ...(name === 'xppc' ? ['PC'] : ['a']))
		kind = name === 'xppc' ? 'jump' : 'alu'
		execute = c => {
			const old = pointerValue(c)
			if (name === 'xppc') {
				const current = pageAdd(c.pc, -1)
				setPointer(c, current)
				if (p === 3) c.call(pageAdd(old, 1), c.pc, true)
				else c.pc = pageAdd(old, 1)
			} else {
				const shift = name === 'xpah' ? 8 : 0, a = c.r[A]
				c.r[A] = old >>> shift & 255
				setPointer(c, (old & ~(255 << shift)) | (a << shift))
			}
		}
	} else if ((opcode & 0xf0) === 0x90) {
		name = ['jmp', 'jp', 'jz', 'jnz'][(opcode >>> 2) & 3]
		operands = `${signed(operand)}(P${p})`; reads.push(ptrId, ...(name === 'jmp' ? [] : ['a'])); kind = name === 'jmp' ? 'jump' : 'branch'
		execute = c => {
			const target = pageAdd(pointerValue(c), signed(operand) + 1)
			c.branch(target, name === 'jmp' || (name === 'jp' ? c.r[A] < 128 : name === 'jz' ? c.r[A] === 0 : c.r[A] !== 0))
		}
	} else {
		const base = opcode & 0xf8
		name = Object.entries(memory).find(([, code]) => code === base)?.[0]
		if (!name || ((name === 'ild' || name === 'dld') && (opcode & 4)) || ((opcode & 4) && !p)) throw new Error(`Undefined INS8060 opcode 0x${opcode.toString(16)}`)
		const operation = name, auto = !!(opcode & 4)
		operands = `${auto ? '@' : ''}${operand === 128 ? 'E' : signed(operand)}(P${p})`
		reads.push(ptrId, ...(operand === 128 ? ['e'] : []), ...(operation === 'ld' || operation === 'ild' || operation === 'dld' ? [] : ['a']), ...(['add', 'cad', 'dad'].includes(operation) ? ['s'] : []))
		writes.push(...(operation === 'st' ? [] : ['a']), ...(auto ? [ptrId] : []), ...(['add', 'cad', 'dad'].includes(operation) ? ['s'] : []))
		kind = operation === 'st' ? 'store' : operation === 'ld' || operation === 'ild' || operation === 'dld' ? 'load' : 'alu'
		execute = c => {
			const d = signed(operand === 128 ? c.r[E] : operand), base = pointerValue(c)
			const target = auto && d >= 0 ? base : pageAdd(base, d)
			if (auto) setPointer(c, pageAdd(base, d))
			if (operation === 'st') writeByte(c, target, c.r[A])
			else if (operation === 'ild' || operation === 'dld') { const v = readByte(c, target) + (operation === 'ild' ? 1 : -1) & 255; writeByte(c, target, v); c.r[A] = v }
			else operate(c, operation, readByte(c, target))
		}
	}
	return { size, text: `${name}${operands ? ' ' + operands : ''}`, kind, call: name === 'xppc' && p === 3, reads, writes, execute }
}
