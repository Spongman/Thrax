import type { CpuContext } from '../../core/configuredCpu'

export const A = 0, E = 1, S = 2, P1 = 3, P2 = 4, P3 = 5, T = 6
export const CY = 0x80, OV = 0x40
export const signed = (n: number) => n << 24 >> 24
export const pageAdd = (address: number, displacement: number) => (address & 0xf000) | ((address + displacement) & 0xfff)
export const ea = (c: CpuContext) => (c.r[E] << 8) | c.r[A]
export function setEa(c: CpuContext, value: number) { c.r[A] = value & 255; c.r[E] = value >>> 8 & 255 }
export function status(c: CpuContext, value: number) { c.r[S] = (c.r[S] & 0x30) | (value & 0xcf) }

/** Optional workbench monitor ports, not additional CPU opcodes. */
export function readByte(c: CpuContext, address: number): number {
	address &= 65535
	if (address === 0xfff2) {
		const value = c.inputInteger(8)
		c.read(address) // Notify shared memory observers only once input can retire.
		return value & 255
	}
	return c.read(address)
}
export function writeByte(c: CpuContext, address: number, value: number) {
	address &= 65535
	c.write(address, value)
	if (address === 0xfff0) c.output(String.fromCharCode(value & 255))
	if (address === 0xfff1) c.output(String(signed(value)) + '\n')
	if (address === 0xfff3) c.halt()
}

export function add(c: CpuContext, value: number, complement = false, bits = 8, carry = true) {
	const mask = bits === 8 ? 255 : 65535, sign = 1 << (bits - 1)
	const left = bits === 8 ? c.r[A] : ea(c), right = complement ? value ^ mask : value
	const sum = left + right + (carry ? c.r[S] >>> 7 : complement ? 1 : 0)
	c.r[S] = (c.r[S] & 0x3f) | (sum > mask ? CY : 0) | ((~(left ^ right) & (left ^ sum) & sign) ? OV : 0)
	if (bits === 8) c.r[A] = sum & mask
	else setEa(c, sum)
}

export function decimalAdd(c: CpuContext, value: number) {
	let sum = c.r[A] + value + (c.r[S] >>> 7)
	if ((c.r[A] & 15) + (value & 15) + (c.r[S] >>> 7) > 9) sum += 6
	if (sum > 0x99) sum += 0x60
	c.r[S] = (c.r[S] & 0x7f) | (sum > 255 ? CY : 0)
	c.r[A] = sum & 255
}

export function byteValue(n: number): number {
	if (!Number.isInteger(n) || n < -128 || n > 255) throw new Error('Byte operand is outside -128..255')
	return n & 255
}
export function wordValue(n: number): number {
	if (!Number.isInteger(n) || n < -32768 || n > 65535) throw new Error('Word operand is outside -32768..65535')
	return n & 65535
}
export function displacement(n: number): number {
	if (!Number.isInteger(n) || n < -128 || n > 127) throw new Error('Displacement is outside -128..127')
	return n & 255
}
