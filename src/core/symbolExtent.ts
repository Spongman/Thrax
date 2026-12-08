import type { DataDeclaration } from '../architectures/contracts'
import type { SourceIndex } from './sourceIndex'

interface DataExtent { address: number, length: number, elementBytes: number }

/** Keep only layout facts; no memory reads or type guesses from directive names. */
export function symbolDataExtents(data: readonly DataDeclaration[]): DataExtent[] {
	return data.map(entry => ({ address: entry.address, length: entry.byteLength ?? entry.bytes.length, elementBytes: entry.elementBytes ?? 1 }))
		.sort((a, b) => a.address - b.address)
}

/** One encoded instruction or one declared value, never a span to the next label. */
export function symbolByteLength(address: number, data: readonly DataExtent[], source: SourceIndex, instructionBytes: number): number {
	const site = source.lineForAddress(address)
	const instruction = site && source.rowsForLine(site.file, site.line).find(row => row.address === address && row.instruction !== null)
	if (instruction) return instruction.length ?? instructionBytes
	let low = 0, high = data.length - 1
	while (low <= high) {
		const middle = Math.floor((low + high) / 2), run = data[middle]
		if (address < run.address) high = middle - 1
		else if (address >= run.address + run.length) low = middle + 1
		else {
			const width = run.elementBytes
			if (!Number.isSafeInteger(width) || width <= 0 || (address - run.address) % width !== 0) return 1
			return Math.min(width, run.address + run.length - address)
		}
	}
	return 1
}
