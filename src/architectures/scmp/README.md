# National Semiconductor SC/MP family

The variants are ordered by generation: **SC/MP I (PMOS, ISP-8A/500)**,
**SC/MP II (INS8060)** and **SC/MP III (INS8070)**. SC/MP II remains the default.
INS8070, also called SC/MP-3, selects the incompatible later 70-Series ISA;
these are names for the same backend, rather than duplicate CPU selections.
ROM-equipped INS8072/73/74/75 devices are not separate profiles.

The original PMOS SC/MP and INS8060 share their software-visible instruction set,
register model and address rules. They use the same assembler, decoder, execution
engine, history schema and example text assets. Their electrical interfaces and
clock rates differ; this functional simulator does not model those differences.
INS8060 remains the default, preserving existing family selections. National's
[April 1977 newsletter](https://www.bitsavers.org/components/national/newsletter/Compute_V3N4_Apr77.pdf)
confirms object-code and software compatibility with the original SC/MP.

## Instruction coverage

Original SC/MP and INS8060 implement all 46 documented mnemonics: memory, immediate and extension
arithmetic/logic, decimal add, ILD/DLD, pointer exchanges, conditional transfers,
shifts/rotates, status control, SIO, DLY, HALT and NOP. The National `JS label`
pseudo emits seven bytes using P3. Displacement byte 0x80 substitutes signed E
for memory-reference instructions; literal -128 is therefore rejected in those
forms. Jump displacements remain literal signed bytes, including -128.
JS forms the link with page-local decrement, so targets exactly at a 4 KiB
boundary work too. Assembly sections are linear: an instruction or JS pseudo
that would cross a 4 KiB boundary is rejected. Use explicit `.org` sections
for page layouts; native execution still handles fetch wrapping correctly.

INS8070 decodes all 192 documented opcode bytes, including byte/word loads and
arithmetic, EA/T registers, direct-page access, both auto-index pointers, JSR/RET,
vector CALL, descending-stack PUSH/POP/PLI, BND and bounded SSM search. Reserved
opcodes fault atomically in all profiles. Original SC/MP/INS8060 reserved encodings are not
exposed as undocumented NOP aliases.

INS8060 binary addition includes CY/L; subtraction is complement-and-add, with
SCL establishing no incoming borrow. INS8070 ADD/SUB have no carry input.
Both implement carry and signed overflow for ordinary arithmetic, preserve
flags for Boolean operations and preserve read-only sense bits on status loads.

MPY accepts signed EA and a nonnegative T up to 32767, storing the high product
word in EA and the low word in T. DIV accepts unsigned EA and a divisor in
1..32767; this profile leaves the quotient in EA and remainder in T. Unsupported
multiplier/divisor inputs fault before retiring. MPY/DIV status outputs are not
modeled and leave S unchanged; programs must not rely on them. The instruction
hovers state these limits.

## Assembly and program-counter conventions

All variants reuse the configurable two-pass assembler and shared editor
providers. Use colon labels, `.equ`, `.text`, `.data`, `.org`, `.byte`, `.word`,
`.ascii`, `.asciz`, `.space` and `.include`. Integers support the common decimal,
`0x`/`$` hexadecimal and binary forms. Semicolons introduce comments. This is
not a complete implementation of National's historical assembler directives
or relocatable object format.

INS8060 syntax examples:

```asm
	ldi 0x42
	ld 4(p2)
	ld @-1(p2)
	ld E(p2)
	jz finished
	js routine
	xppc p3
```

INS8070 syntax examples:

```asm
	ld ea, =0x1234
	ld p2, =buffer
	ld a, @1, p2
	st ea, 0xffc0
	ld a, [direct_symbol]
	add ea, =3
	jsr routine
	call 15
	ret
```

INS8070 accepts `#` as an immediate-marker alternative to `=`. Auto-indexing
can be written `@disp, P2/P3` or `disp, @P2/P3`. A literal `0xFFxx` or bracketed
expression selects direct addressing. Other unqualified labels select PC-relative
addressing; explicitly name PC/SP/P2/P3 to encode a literal signed displacement.
Branches accept PC/P2/P3, but not SP. Both assemblers reject out-of-range
displacements rather than silently truncating them.

All variants pre-increment their native PC before opcode fetch. The shared debugger
instead displays the **next opcode address**, as it does for other CPUs. The
backend accounts for that difference in all PC-relative operands, pointer
exchanges, stack return addresses and absolute transfers. Native PC during an
instruction points at its last byte. INS8060 wraps instruction fetch and address
arithmetic inside the selected 4 KiB page; INS8070 wraps across the full 16 bits.
The assembler stores target-1 for INS8070 JMP/JSR; CALL vectors likewise contain
target-1. Explicit pointer-relative branch offsets are raw native displacements.

The workbench loads code at 0x1000 and defaults the bitmap to 0x4000. It starts
at the program entry rather than emulating power-on fetch at 0x0001. INS8070 SP
starts at 0xEFFF for examples; real hardware resets SP to zero. A/E/S and general
pointers start at zero. EA is a live E:A register view, including debugger edits.

## Shared debugger, tools and history

Execution, stepping, stop/pause, breakpoints, reversible edits, retained history,
console, source/symbol inspection and all common tool controllers use the shared
configured runtime. Each variant explicitly chooses its native register count
and two- or three-byte history instruction buffers. No per-step register objects
or CPU-specific history controller are introduced. History limits and memory
budgets keep the common workbench settings.

INS8070 JSR/CALL/RET and conventional INS8060 XPPC P3 linkage populate the shared
call stack. For link exchanges, the common runtime recognizes a matching saved
continuation as a return. XPPC P1/P2 remain general jumps. Nonstandard P3 jump
conventions cannot be distinguished perfectly from calls without debug metadata.
The recursive INS8060 example saves native P3 links on a software P1 stack;
INS8070 uses its hardware SP stack. Both pass common Step Over/Step Out tests.

Statistics, profile, cache, branch history and memory-reference tools consume
native dependency and memory events. Bitmap and Mandelbrot examples mark the
shared Bitmap Display as required. There is no timing/pipeline model or X-Ray
panel for this family.

## Workbench monitor and hardware limits

Four byte addresses are reserved for a small educational monitor:

| Address | Operation |
| --- | --- |
| 0xFFF0 | Store A to print its low byte as a character |
| 0xFFF1 | Store A to print a signed byte as a decimal line |
| 0xFFF2 | Read a signed input byte, suspended until input is accepted |
| 0xFFF3 | Store a byte to stop execution |

These ports are **workbench services**, not National CPU instructions or a model
of an MK14 board. Other addresses are writable RAM, including INS8070's internal
RAM range 0xFFC0..0xFFFF. The example variables occupy 0x5000; Mandelbrot computes
all pixels in guest assembly using signed Q8 arithmetic, 16 iterations, a step of
20/256 and the common MIPS palette. Original SC/MP and INS8060 use software
multiplication; INS8070 uses MPY. Compatible PMOS/INS8060 examples share `.asm`
text assets; INS8070 has its own ports.

Hardware interrupt delivery, DMA/multiprocessor bus arbitration, serial devices,
on-chip ROM/BASIC, electrical pins and cycle timing are not simulated. SIN is
held low for INS8060 SIO. DLY updates architectural state without a timed wait;
HALT stops the workbench rather than merely pulsing a hardware indication.

## Primary references

- National Semiconductor, [SC/MP Programming and Assembler Manual, February 1976](https://www.bitsavers.org/components/national/scmp/4200094B_SCMP_Programming_And_Assembler_Manual_Feb76.pdf).
- National Semiconductor, [INS8060 data sheet, January 1978](https://www.theoddys.com/acorn/semiconductor_datasheets/INS8060%20National%20Semiconductor.pdf).
- National Semiconductor, [70-Series Microprocessor User's Manual, 1979](https://8073sbc.wordpress.com/wp-content/uploads/2019/05/70-series_user_manual_bw-1979.pdf), especially Chapter 3 and the 192-opcode table in Appendix B.
- National Semiconductor, [INS8070-Series data sheet, October 1980](https://www.rbrobotics.com/Downloads/8073_ref_man.pdf).
