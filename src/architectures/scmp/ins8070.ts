import type { CpuContext, CpuEncodingContext, CpuInstruction } from '../../core/configuredCpu'
import { A, E, S, P1 as SP, P2, P3, T, CY, add, ea, setEa, signed, status, readByte, writeByte, byteValue, wordValue, displacement } from './operations'

export const instructions = ['ld', 'st', 'add', 'sub', 'mpy', 'div', 'and', 'or', 'xor', 'xch', 'sr', 'srl', 'rr', 'rrl', 'sl', 'ssm', 'bnd', 'push', 'pli', 'pop', 'bra', 'bp', 'bz', 'bnz', 'jmp', 'jsr', 'call', 'ret', 'ild', 'dld', 'nop']
const registers: Record<string, number> = { pc: 0, sp: 1, p2: 2, p3: 3 }
const implicit: Record<string, number> = {
	nop: 0x00, ret: 0x5c, 'xch a,e': 0x01, 'ld a,s': 0x06, 'ld s,a': 0x07,
	'push ea': 0x08, 'ld t,ea': 0x09, 'push a': 0x0a, 'ld ea,t': 0x0b,
	'sr ea': 0x0c, 'div ea,t': 0x0d, 'sl a': 0x0e, 'sl ea': 0x0f, 'mpy ea,t': 0x2c,
	'ssm p2': 0x2e, 'ssm p3': 0x2f, 'pop a': 0x38, 'pop ea': 0x3a,
	'sr a': 0x3c, 'srl a': 0x3d, 'rr a': 0x3e, 'rrl a': 0x3f,
	'ld a,e': 0x40, 'ld e,a': 0x48, 'and a,e': 0x50, 'or a,e': 0x58,
	'xor a,e': 0x60, 'add a,e': 0x70, 'sub a,e': 0x78,
}
for (const [r, n] of Object.entries(registers)) {
	implicit[`ld ea,${r}`] = 0x30 | n
	implicit[`ld ${r},ea`] = 0x44 | n
	implicit[`xch ea,${r}`] = 0x4c | n
	if (n !== 1) implicit[`push ${r}`] = 0x54 | n
	if (n > 1) implicit[`pop ${r}`] = 0x5c | n
}
const implicitNames = new Map(Object.entries(implicit).map(([text, opcode]) => [opcode, text]))
const branchCodes: Record<string, number> = { bra: 0x74, bp: 0x64, bz: 0x6c, bnz: 0x7c, bnd: 0x2d }
const memoryCodes: Record<string, number> = {
	'ld a': 0xc0, 'ld ea': 0x80, 'ld t': 0xa0, 'st a': 0xc8, 'st ea': 0x88,
	'add a': 0xf0, 'add ea': 0xb0, 'sub a': 0xf8, 'sub ea': 0xb8,
	'and a': 0xd0, 'or a': 0xd8, 'xor a': 0xe0, 'ild a': 0x90, 'dld a': 0x98,
}
interface Form { opcode: number; size: number; value?: string; relative?: boolean; target?: boolean; direct?: boolean; displacement?: boolean }

function form(name: string, args: readonly string[]): Form {
	if (!instructions.includes(name)) throw new Error(`Unknown INS8070 instruction '${name}'`)
	const operands = args.map(s => s.trim()), lower = operands.map(s => s.toLowerCase()), key = name + (lower.length ? ' ' + lower.join(',') : '')
	if (key in implicit) return { opcode: implicit[key], size: 1 }
	if (name === 'call' && args.length === 1) return { opcode: 0x10, size: 1, value: args[0] }
	if ((name === 'jmp' || name === 'jsr') && args.length === 1) return { opcode: name === 'jmp' ? 0x24 : 0x20, size: 3, value: args[0], target: true }
	if ((name === 'ld' && Object.prototype.hasOwnProperty.call(registers, lower[0]) && lower[0] !== 'pc' || name === 'pli' && ['p2', 'p3'].includes(lower[0])) && args.length === 2 && /^[=#]/.test(args[1])) {
		return { opcode: (name === 'pli' ? 0x20 : 0x24) | registers[lower[0]], size: 3, value: args[1].slice(1) }
	}
	if (['and', 'or'].includes(name) && lower[0] === 's' && args.length === 2 && /^[=#]/.test(args[1])) return { opcode: name === 'and' ? 0x39 : 0x3b, size: 2, value: args[1].slice(1) }
	const branch = name in branchCodes
	const base = branch ? branchCodes[name] : memoryCodes[`${name} ${lower[0]}`]
	const offset = branch ? 0 : 1, parts = operands.slice(offset)
	if (base === undefined || !parts.length || parts.length > 2) throw new Error(`Invalid INS8070 operands for ${name.toUpperCase()}`)
	const expression = parts[0], immediate = /^[=#]/.test(expression)
	if (immediate) {
		if (branch || ['st', 'ild', 'dld'].includes(name)) throw new Error('Immediate mode is not available here')
		if (parts.length !== 1) throw new Error('Immediate mode takes no pointer')
		return { opcode: base | 4, size: ['ea', 't'].includes(lower[0]) ? 3 : 2, value: expression.slice(1) }
	}
	if (parts.length === 2) {
		const ptr = parts[1].replace(/^@/, '').toLowerCase(), auto = parts[1].startsWith('@') || expression.startsWith('@')
		if (!Object.prototype.hasOwnProperty.call(registers, ptr) || branch && ptr === 'sp' || name === 'bnd' && ptr !== 'pc' || auto && !['p2', 'p3'].includes(ptr)) throw new Error('Invalid addressing pointer')
		return { opcode: base | registers[ptr] | (auto ? 4 : 0), size: 2, value: expression.replace(/^@/, ''), displacement: true }
	}
	const direct = !branch && (/^\[.*\]$/.test(expression) || /^0x[fF][fF][\da-fA-F]{2}$/.test(expression))
	return { opcode: base | (direct ? 5 : 0), size: 2, value: expression.replace(/^\[(.*)\]$/, '$1'), relative: !direct, target: branch, direct }
}

export const instructionSize = (name: string, args: readonly string[]) => form(name, args).size
export function encode(name: string, args: readonly string[], ctx: CpuEncodingContext): number[] {
	const f = form(name, args)
	if (f.value === undefined) return [f.opcode]
	let n = ctx.value(f.value)
	if (name === 'call') { if (!Number.isInteger(n) || n < 0 || n > 15) throw new Error('CALL vector must be 0..15'); return [0x10 | n] }
	if (f.relative) { n = ((n - (ctx.address + (f.target ? 2 : 1)) + 32768) & 65535) - 32768; n = displacement(n) }
	else if (f.direct) { if (n < 0xff00 || n > 0xffff) throw new Error('Direct address must be 0xFF00..0xFFFF'); n &= 255 }
	else if (f.target) n = wordValue(n) - 1 & 65535
	else if (f.displacement) n = displacement(n)
	else n = f.size === 3 ? wordValue(n) : byteValue(n)
	return f.size === 3 ? [f.opcode, n & 255, n >>> 8] : [f.opcode, n & 255]
}

const regIds = ['PC', 'sp', 'p2', 'p3']
export function decode(memory: Uint8Array, address: number): CpuInstruction {
	const opcode = memory[address], operand = memory[address + 1 & 65535], word = operand | (memory[address + 2 & 65535] << 8)
	const p = opcode & 3, mode = opcode & 7, reg = SP + p - 1
	const readWord = (c: CpuContext, at: number) => readByte(c, at) | (readByte(c, at + 1) << 8)
	const writeWord = (c: CpuContext, at: number, value: number) => { writeByte(c, at, value); writeByte(c, at + 1, value >>> 8) }
	const pointer = (c: CpuContext, n = p) => n === 0 ? c.pc - 1 & 65535 : c.r[SP + n - 1]
	const setPointer = (c: CpuContext, value: number, n = p) => { if (n === 0) c.pc = value + 1 & 65535; else c.r[SP + n - 1] = value & 65535 }
	const push = (c: CpuContext, value: number, bytes: number) => { for (let b = bytes - 1; b >= 0; b--) { c.r[SP] = c.r[SP] - 1 & 65535; writeByte(c, c.r[SP], value >>> (b * 8)) } }
	const pop = (c: CpuContext, bytes: number) => { const value = bytes === 1 ? readByte(c, c.r[SP]) : readWord(c, c.r[SP]); c.r[SP] = c.r[SP] + bytes & 65535; return value }
	let text = implicitNames.get(opcode), size = 1, kind: CpuInstruction['kind'] = 'alu', execute: CpuInstruction['execute']
	const reads: string[] = [], writes: string[] = []
	if (text) {
		const [name, operands = ''] = text.split(' '), parts = operands.split(',')
		const resources = (r: string) => r === 'ea' ? ['a', 'e'] : [r === 'pc' ? 'PC' : r]
		if (name === 'ld' || name === 'xch') {
			reads.push(...resources(parts[1])); writes.push(...resources(parts[0]))
			if (name === 'xch') { reads.push(...resources(parts[0])); writes.push(...resources(parts[1])) }
			if (parts.includes('pc') && (parts[0] === 'pc' || name === 'xch')) kind = 'jump'
		} else if (name === 'push' || name === 'pop' || name === 'ret') {
			reads.push('sp', ...(name === 'push' ? resources(parts[0]) : [])); writes.push('sp', ...(name === 'pop' ? resources(parts[0]) : [])); kind = name === 'ret' ? 'return' : name === 'push' ? 'store' : 'load'
		} else if (['add', 'sub', 'and', 'or', 'xor'].includes(name)) {
			reads.push('a', 'e'); writes.push('a', ...(['add', 'sub'].includes(name) ? ['s'] : []))
		} else if (['mpy', 'div'].includes(name)) { reads.push('a', 'e', 't'); writes.push('a', 'e', 't') }
		else if (name === 'ssm') { reads.push('a', parts[0]); writes.push(parts[0]); kind = 'branch' }
		else if (name !== 'nop') { reads.push(...resources(parts[0]), 's'); writes.push(...resources(parts[0]), ...(name === 'rrl' ? ['s'] : [])) }
		execute = c => {
			const get = (r: string) => r === 'a' ? c.r[A] : r === 'e' ? c.r[E] : r === 's' ? c.r[S] : r === 't' ? c.r[T] : r === 'ea' ? ea(c) : pointer(c, registers[r])
			const put = (r: string, value: number) => { if (r === 'ea') setEa(c, value); else if (r === 'a') c.r[A] = value & 255; else if (r === 'e') c.r[E] = value & 255; else if (r === 's') status(c, value); else if (r === 't') c.r[T] = value & 65535; else setPointer(c, value, registers[r]) }
			if (name === 'ld') put(parts[0], get(parts[1]))
			else if (name === 'xch') { const first = get(parts[0]), second = get(parts[1]); put(parts[0], second); put(parts[1], first) }
			else if (name === 'push') push(c, get(parts[0]), parts[0] === 'a' ? 1 : 2)
			else if (name === 'pop') put(parts[0], pop(c, parts[0] === 'a' ? 1 : 2))
			else if (name === 'ret') c.ret(pop(c, 2) + 1 & 65535)
			else if (name === 'add' || name === 'sub') add(c, c.r[E], name === 'sub', 8, false)
			else if (name === 'and') c.r[A] &= c.r[E]
			else if (name === 'or') c.r[A] |= c.r[E]
			else if (name === 'xor') c.r[A] ^= c.r[E]
			else if (name === 'mpy') {
				if (c.r[T] > 32767) throw new Error('MPY requires a nonnegative 15-bit multiplier in T')
				const product = (ea(c) << 16 >> 16) * c.r[T]; setEa(c, product >>> 16); c.r[T] = product & 65535
			} else if (name === 'div') {
				if (!c.r[T] || c.r[T] > 32767) throw new Error('DIV requires a divisor in 1..32767')
				const dividend = ea(c), divisor = c.r[T]; setEa(c, Math.trunc(dividend / divisor)); c.r[T] = dividend % divisor
			} else if (name === 'ssm') {
				const r = parts[0] === 'p2' ? P2 : P3, start = c.r[r]; let match = false
				for (let i = 0; i < 256; i++) { c.r[r] = start + i & 65535; if (readByte(c, c.r[r]) === c.r[A]) { c.r[r] = c.r[r] + 1 & 65535; match = true; break } }
				c.branch(c.pc + 2 & 65535, match)
			} else if (name === 'sr') put(parts[0], get(parts[0]) >>> 1)
			else if (name === 'sl') put(parts[0], get(parts[0]) << 1)
			else if (name === 'srl') c.r[A] = (c.r[A] >>> 1) | (c.r[S] & CY)
			else if (name === 'rr') c.r[A] = (c.r[A] >>> 1) | (c.r[A] << 7 & 255)
			else if (name === 'rrl') { const a = c.r[A]; c.r[A] = (a >>> 1) | (c.r[S] & CY); c.r[S] = (c.r[S] & 127) | ((a & 1) << 7) }
		}
	} else if (opcode >= 0x10 && opcode <= 0x1f || opcode === 0x20 || opcode === 0x24) {
		const call = opcode !== 0x24; size = opcode < 0x20 ? 1 : 3; kind = call ? 'call' : 'jump'
		text = opcode < 0x20 ? `call ${opcode & 15}` : `${call ? 'jsr' : 'jmp'} 0x${(word + 1 & 65535).toString(16)}`
		if (call) { reads.push('sp'); writes.push('sp') }
		execute = c => { const target = (opcode < 0x20 ? readWord(c, 0x20 + (opcode & 15) * 2) : word) + 1 & 65535; if (call) { push(c, c.pc - 1 & 65535, 2); c.call(target) } else c.pc = target }
	} else if (opcode >= 0x22 && opcode <= 0x27 && opcode !== 0x24) {
		const pli = opcode < 0x24; size = 3; text = `${pli ? 'pli' : 'ld'} ${regIds[p]},=0x${word.toString(16)}`
		if (pli) { reads.push('sp', regIds[p]); writes.push('sp') } writes.push(regIds[p])
		execute = c => { if (pli) push(c, c.r[reg], 2); c.r[reg] = word }
	} else if (opcode === 0x39 || opcode === 0x3b) {
		size = 2; text = `${opcode === 0x39 ? 'and' : 'or'} s,=0x${operand.toString(16)}`; reads.push('s'); writes.push('s')
		execute = c => status(c, opcode === 0x39 ? c.r[S] & operand : c.r[S] | operand)
	} else if (opcode === 0x2d || [0x64, 0x6c, 0x74, 0x7c].includes(opcode & 0xfc) && p !== 1) {
		const name = opcode === 0x2d ? 'bnd' : Object.entries(branchCodes).find(([, code]) => code === (opcode & 0xfc))![0]
		size = 2; text = `${name} ${signed(operand)},${opcode === 0x2d ? 'pc' : regIds[p]}`; reads.push('a', opcode === 0x2d ? 'PC' : regIds[p]); kind = name === 'bra' ? 'jump' : 'branch'
		if (name === 'bnd') writes.push('a')
		execute = c => {
			let taken = name === 'bra' || (name === 'bp' ? c.r[A] < 128 : name === 'bz' ? c.r[A] === 0 : c.r[A] !== 0)
			if (name === 'bnd') { taken = c.r[A] < 0x30 || c.r[A] > 0x39; if (!taken) c.r[A] -= 0x30 }
			c.branch((opcode === 0x2d ? c.pc - 1 : pointer(c)) + signed(operand) + 1 & 65535, taken)
		}
	} else {
		const base = opcode & 0xf8, entry = Object.entries(memoryCodes).find(([, code]) => code === base)
		if (!entry || mode === 4 && ['st', 'ild', 'dld'].includes(entry[0].split(' ')[0])) throw new Error(`Undefined INS8070 opcode 0x${opcode.toString(16)}`)
		const [name, dst] = entry[0].split(' '), wide = dst !== 'a', immediate = mode === 4
		size = immediate && wide ? 3 : 2
		text = `${name} ${dst},${immediate ? '=0x' + (wide ? word : operand).toString(16) : mode === 5 ? '0x' + (0xff00 | operand).toString(16) : `${mode >= 6 ? '@' : ''}${signed(operand)},${regIds[p]}`}`
		if (!immediate && mode !== 5) reads.push(regIds[p])
		if (mode >= 6) writes.push(regIds[p])
		const resources = wide && dst === 'ea' ? ['a', 'e'] : [dst]
		reads.push(...(name === 'ld' || name === 'ild' || name === 'dld' ? [] : resources))
		writes.push(...(name === 'st' ? [] : resources), ...(['add', 'sub'].includes(name) ? ['s'] : []))
		kind = name === 'st' ? 'store' : ['ld', 'ild', 'dld'].includes(name) ? 'load' : 'alu'
		execute = c => {
			const d = signed(operand), base = pointer(c), target = mode === 5 ? 0xff00 | operand : mode >= 6 && d >= 0 ? base : base + d & 65535
			if (mode >= 6) c.r[reg] = base + d & 65535
			const value = immediate ? wide ? word : operand : name === 'st' ? 0 : wide ? readWord(c, target) : readByte(c, target)
			if (name === 'st') { if (wide) writeWord(c, target, ea(c)); else writeByte(c, target, c.r[A]) }
			else if (name === 'ld') { if (dst === 'ea') setEa(c, value); else c.r[dst === 't' ? T : A] = value }
			else if (name === 'ild' || name === 'dld') { const v = value + (name === 'ild' ? 1 : -1) & 255; writeByte(c, target, v); c.r[A] = v }
			else if (name === 'add' || name === 'sub') add(c, value, name === 'sub', wide ? 16 : 8, false)
			else if (name === 'and') c.r[A] &= value
			else if (name === 'or') c.r[A] |= value
			else if (name === 'xor') c.r[A] ^= value
		}
	}
	if (writes.includes('a') || writes.includes('e')) writes.push('ea')
	return { size, text, kind, call: kind === 'call', reads, writes, execute }
}
