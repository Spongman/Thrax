/**
 * What a symbol was declared as, and what is there now.
 *
 * The assembler already writes down which directive laid out each run of bytes,
 * so a name in the data segment can say more than an address: `.word` reads
 * back as a number, `.float` as a number with a point in it, `.asciiz` as the
 * string it holds.  The bytes are read from memory as it stands rather than
 * from the program, so a value written while the program runs is the value the
 * table shows.
 */

import type { DataDeclaration, MemoryInspector } from '../architectures/contracts'
import { bitsToDouble, bitsToSingle } from '../core/ieee754'
import { DEC_D, DEC_F, DEC_G, DEC_H, decToNumber } from '../core/decFloat'

/** One run of bytes a directive laid out, as the table looks them up. */
export interface DataRun {
	address: number
	directive: string
	length: number
	elementBytes?: number
}

/**
 * Runs in address order. An assembler's scalar width remains useful without a
 * directive name; untyped declarations can still show their raw bytes.
 */
export function dataRuns(entries: readonly DataDeclaration[]): DataRun[] {
	return entries
		.map((entry) => ({ address: entry.address, directive: entry.directive ?? (entry.elementBytes ? `int${entry.elementBytes * 8}` : 'bytes'), length: entry.byteLength ?? entry.bytes.length, elementBytes: entry.elementBytes }))
		.sort((left, right) => left.address - right.address)
}

/** The run `address` falls in, or undefined where nothing declared it. */
export function runAt(runs: readonly DataRun[], address: number): DataRun | undefined {
	const wanted = address
	let low = 0
	let high = runs.length - 1
	while (low <= high) {
		const middle = (low + high) >> 1
		const run = runs[middle]
		if (wanted < run.address) high = middle - 1
		else if (wanted >= run.address + run.length) low = middle + 1
		else return run
	}
	return undefined
}

/** A byte of memory, or undefined where nothing was written. */
const byteAt = (memory: MemoryInspector, address: number) => memory.byte(address)

/** `size` bytes from `address`, or null where memory does not hold them all. */
function readInteger(memory: MemoryInspector, address: number, size: number, signed: boolean): number | null {
	let value = 0
	for (let offset = 0; offset < size; offset++) {
		const byte = byteAt(memory, address + offset)
		if (byte === undefined) return null
		value += byte * 2 ** ((memory.littleEndian ? offset : size - 1 - offset) * 8)
	}
	if (!signed) return value
	const limit = 2 ** (size * 8)
	return value >= limit / 2 ? value - limit : value
}

/** The characters from `address`, stopping at a NUL or the end of the run. */
function readText(memory: MemoryInspector, address: number, length: number): string | null {
	let text = ''
	for (let offset = 0; offset < length; offset++) {
		const byte = byteAt(memory, address + offset)
		if (byte === undefined) return text.length > 0 ? text : null
		if (byte === 0) break
		text += byte >= 0x20 && byte < 0x7f ? String.fromCharCode(byte) : '.'
	}
	return text
}

/** How many decimals a float is worth showing before it reads as noise. */
const FLOAT_DIGITS = 6

function integerBits(memory: MemoryInspector, address: number, size: number): bigint | null {
	let value = 0n
	for (let offset = 0; offset < size; offset++) {
		const byte = byteAt(memory, address + offset)
		if (byte === undefined) return null
		value |= BigInt(byte) << BigInt((memory.littleEndian ? offset : size - 1 - offset) * 8)
	}
	return value
}

function integerText(memory: MemoryInspector, address: number, size: number): string | null {
	const value = integerBits(memory, address, size)
	return value === null ? null : BigInt.asIntN(size * 8, value).toString()
}

/**
 * What is stored at `address`, read the way its directive says.  Null where the
 * bytes are not in memory, so the table can leave the column empty rather than
 * show a zero nothing wrote.
 */
export function valueOf(memory: MemoryInspector, run: DataRun, address: number): string | null {
	const remaining = run.address + run.length - address
	switch (run.directive) {
		case '.byte': return integerText(memory, address, run.elementBytes ?? 1)
		case '.half': return integerText(memory, address, run.elementBytes ?? 2)
		case '.word': return integerText(memory, address, run.elementBytes ?? 4)
		case '.float': {
			const bits = readInteger(memory, address, 4, false)
			return bits === null ? null : trim(bitsToSingle(bits))
		}
		case '.double': {
			const low = readInteger(memory, address + (memory.littleEndian ? 0 : 4), 4, false)
			const high = readInteger(memory, address + (memory.littleEndian ? 4 : 0), 4, false)
			return low === null || high === null ? null : trim(bitsToDouble(low, high))
		}
		case '.flt2': case '.f_floating':
		case '.flt4': case '.d_floating':
		case '.g_floating': case '.h_floating': {
			const format = run.directive === '.h_floating' ? DEC_H : run.directive === '.g_floating' ? DEC_G
				: ['.flt4', '.d_floating'].includes(run.directive) ? DEC_D : DEC_F
			const bits = integerBits(memory, address, format.bytes)
			if (bits === null) return null
			const value = decToNumber(bits, format)
			return value === null ? 'reserved' : trim(value)
		}
		case '.ascii':
		case '.asciiz':
		case '.asciz':
		case '.string':
		case 'text': {
			const text = readText(memory, address, remaining)
			return text === null ? null : JSON.stringify(text)
		}
		case '.ascic': {
			const length = byteAt(memory, address)
			const text = length === undefined ? null : readText(memory, address + 1, Math.min(length, remaining - 1))
			return text === null ? null : JSON.stringify(text)
		}
		// Reserved rather than written: what is in it is whatever put it there.
		case '.space': case '.zero': case '.skip': case '.res': case 'rmb': case 'ds': case '.ds': case 'bss': return null
		case 'bytes': {
			const bytes: string[] = []
			for (let offset = 0; offset < Math.min(remaining, 16); offset++) {
				const byte = byteAt(memory, address + offset)
				if (byte === undefined) return bytes.length ? bytes.join(' ') : null
				bytes.push(byte.toString(16).padStart(2, '0'))
			}
			return bytes.join(' ') + (remaining > 16 ? ' …' : '')
		}
		default: return run.elementBytes !== undefined && run.elementBytes > 0 && run.elementBytes <= remaining
			? integerText(memory, address, run.elementBytes) : null
	}
}

function trim(value: number): string {
	if (!Number.isFinite(value)) return String(value)
	if (Number.isInteger(value)) return value.toFixed(1)
	return String(Number(value.toPrecision(FLOAT_DIGITS)))
}
