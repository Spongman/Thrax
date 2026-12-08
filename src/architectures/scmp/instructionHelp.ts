import { instructionHelpGroups, instructionLinks } from '../../core/instructionHelp'

export const reference8060 = 'https://www.bitsavers.org/components/national/scmp/4200094B_SCMP_Programming_And_Assembler_Manual_Feb76.pdf'
export const reference8070 = 'https://8073sbc.wordpress.com/wp-content/uploads/2019/05/70-series_user_manual_bw-1979.pdf'
const addressing8060 = ['Use label for a PC-relative address, disp(P0..P3) for a signed offset, or @disp(P1..P3) for auto-indexing. Address arithmetic wraps within a 4 KiB page. A displacement byte of 0x80 substitutes signed E; spell this E(Pn). Negative auto-index pre-decrements; nonnegative auto-index post-increments.']
export const help8060 = instructionHelpGroups([
	['ld st', 'address | disp(Pn) | @disp(Pn)', 'Load a memory byte into A, or store A to memory. Status flags are unchanged.', addressing8060],
	['and or xor', 'address | disp(Pn) | @disp(Pn)', 'Combine A with the memory byte using bitwise AND, inclusive OR or exclusive OR. Flags are unchanged.', addressing8060],
	['add cad', 'address | disp(Pn) | @disp(Pn)', 'ADD computes A + operand + CY/L. CAD computes A + complement(operand) + CY/L; set carry first for ordinary subtraction. Update carry and signed overflow.', addressing8060],
	['dad', 'address | disp(Pn) | @disp(Pn)', 'Add two packed-BCD digits and CY/L to A; update decimal carry and preserve overflow.', addressing8060],
	['ldi', 'byte', 'Load an immediate byte into A without changing flags.'],
	['ani ori xri', 'byte', 'Combine A with an immediate byte using AND, OR or XOR; flags are unchanged.'],
	['adi cai', 'byte', 'Add the immediate byte (ADI), or its complement (CAI), and CY/L into A. Update carry and signed overflow.'],
	['dai', 'byte', 'Add immediate packed BCD plus carry into A, updating decimal carry only.'],
	['ild dld', 'address | disp(Pn)', 'Increment/decrement a memory byte and load the result into A, without changing flags. No auto-index form.'],
	['jmp jp jz jnz', 'label | disp(Pn)', 'Transfer unconditionally, if A is nonnegative, zero, or nonzero. The target native P0 is incremented before the next fetch. Labels account for this automatically; explicit pointer displacements are encoded literally.'],
	['xpal xpah', 'P0..P3', 'Exchange A with the low/high byte of a pointer. P0 names the native program counter, pointing at the current instruction byte. Flags are unchanged.'],
	['xppc', 'P0..P3', 'Exchange the native program counter with a pointer; execution resumes at pointer + 1. XPPC P3 is conventionally used for calls and returns; there is no hardware stack.'],
	['js', 'label', 'National assembler subroutine pseudo: load P3 with the address preceding target within its 4 KiB page, then XPPC P3. Seven bytes (LDI/XPAH/LDI/XPAL/XPPC), clobbering A and P3.'],
	['lde', '', 'Copy E into A, preserving E and flags.'],
	['xae', '', 'Exchange A and E without changing flags.'],
	['ane ore xre', '', 'Combine A with E using AND, OR or XOR; E and flags are unchanged.'],
	['ade cae', '', 'Add E (ADE), or complement(E) (CAE), and CY/L into A. Update carry and signed overflow.'],
	['dae', '', 'Add packed-BCD E plus carry into A; update decimal carry and preserve overflow.'],
	['sr srl rr rrl', '', 'Shift or rotate A right. SR inserts zero; SRL inserts CY/L without changing it; RR wraps bit 0; RRL exchanges bit 0 with CY/L.'],
	['ccl scl', '', 'Clear/set CY/L without changing the other status bits.'],
	['dint ien', '', 'Clear/set interrupt enable. External interrupt delivery is not modeled by this standalone profile.'],
	['csa cas', '', 'Copy status to A or A to status. CAS preserves the read-only Sense A/B input bits.'],
	['sio', '', 'Shift E right through serial pins. This standalone profile holds SIN low; no external serial device is attached.'],
	['dly', 'byte', 'Execute the architectural delay operation, leaving A at 0xFF. Wall-clock/microcycle timing is not modeled.'],
	['nop', '', 'Advance to the next instruction without changing registers or flags.'],
	['halt', '', 'Assert the hardware halt indication; THRAX stops execution until reset or debugger control.'],
])
export const help8070 = instructionHelpGroups([
	['ld', 'dst, src | dst, =constant | dst, disp, ptr', 'Transfer byte A/E/S or word EA/T/SP/P2/P3 using the documented register combinations. Memory operands support PC/SP/P2/P3-relative, direct 0xFFxx and P2/P3 auto-index forms; word transfers are little-endian. Flags are unchanged; status loads preserve Sense A/B.'],
	['st', 'A|EA, address | A|EA, disp, ptr', 'Store A or EA to memory. Use @disp, P2/P3 for auto-indexing. Negative offsets pre-decrement and nonnegative offsets post-increment. Word stores wrap at 0xFFFF.'],
	['add sub', 'A|EA, E|=constant|address | A|EA, disp, ptr', 'Add/subtract an operand without carry input, unlike INS8060. Byte and word forms update carry and signed overflow. E is available only with A.'],
	['and or xor', 'A, E|=byte|address | A, disp, ptr', 'Perform byte Boolean operations on A without changing flags. AND S, =byte and OR S, =byte modify writable status bits.'],
	['xch', 'A, E | EA, PC|SP|P2|P3', 'Exchange registers without changing flags. Exchanging PC redirects execution to old EA + 1.'],
	['mpy', 'EA, T', 'Signed 16-bit EA times nonnegative 15-bit T; result high word enters EA and low word enters T. Negative multipliers fault in this profile. Multiply status outputs are unspecified by this profile and preserved.'],
	['div', 'EA, T', 'Divide unsigned EA by T in 1..32767. EA receives quotient and T receives remainder. Zero/unsupported divisors fault atomically. Divide status outputs are unspecified by this profile and preserved.'],
	['sr sl', 'A|EA', 'Shift A or EA right/left, inserting zero and preserving flags.'],
	['srl rr rrl', 'A', 'SRL shifts in CY/L without changing it; RR rotates bit 0 into bit 7; RRL exchanges bit 0 with CY/L.'],
	['push pop', 'A|EA|P2|P3', 'Push/pop a byte or little-endian word on the descending SP stack. PUSH PC is also supported; no POP SP/PC form exists.'],
	['pli', 'P2|P3, =word', 'Push the old pointer value onto the SP stack and load a new immediate pointer value.'],
	['bra bp bz bnz', 'label | disp, PC|P2|P3', 'Branch unconditionally or if A is nonnegative, zero or nonzero. Label targets account for PC pre-increment; explicit displacements are encoded literally.'],
	['bnd', 'label | disp, PC', 'Convert ASCII digit 0..9 to binary in A and fall through. Otherwise preserve A and take the PC-relative branch.'],
	['jmp jsr', 'label', 'Jump to an absolute address. JSR first pushes the last instruction-byte address; RET resumes after it. The assembler encodes target-1.'],
	['call', '0..15', 'Push the native PC and call through a little-endian vector at 0x20 + 2*n. Store target-1 in the vector.'],
	['ret', '', 'Pop the native PC and resume execution at the popped address plus one.'],
	['ild dld', 'A, address | A, disp, ptr', 'Increment/decrement a memory byte, store it back and load A. Flags are unchanged. Supports direct and auto-index forms.'],
	['ssm', 'P2|P3', 'Search up to 256 bytes for A. On success, leave the pointer one past the match and skip the next two code bytes. On failure leave the pointer at start+255.'],
	['nop', '', 'Advance without changing registers or flags. The INS8070 has no native HALT instruction; the examples stop through the workbench monitor port.'],
])

export const link8060 = instructionLinks(reference8060, Object.fromEntries(Object.entries({
	36: 'ld', 37: 'st and or xor', 38: 'dad add', 39: 'cad', 40: 'ild dld', 41: 'ldi ani ori xri', 42: 'dai adi cai', 43: 'jmp', 44: 'jp jz jnz', 45: 'lde xae ane ore', 46: 'xre dae ade cae', 47: 'xpal', 48: 'xpah xppc sio', 49: 'sr srl rr', 50: 'rrl halt', 51: 'ccl scl ien', 52: 'dint csa cas', 53: 'nop dly', 56: 'js',
}).flatMap(([page, names]) => names.split(' ').map(name => [name, Number(page)]))))
export const link8070 = instructionLinks(reference8070, Object.fromEntries(Object.entries({
	46: 'add', 49: 'and', 54: 'bnz bp', 55: 'bz bnd', 56: 'bra', 57: 'call', 58: 'dld', 61: 'xor', 64: 'xch', 65: 'ild', 66: 'jsr', 67: 'jmp', 68: 'ld', 77: 'mpy nop', 60: 'div', 78: 'or', 82: 'pop', 83: 'push', 84: 'pli', 85: 'ret rr', 86: 'rrl ssm', 87: 'sl sr', 88: 'srl', 89: 'st', 92: 'sub',
}).flatMap(([page, names]) => names.split(' ').map(name => [name, Number(page)]))))
