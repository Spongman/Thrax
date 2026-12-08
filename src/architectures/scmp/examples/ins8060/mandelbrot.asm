; Mandelbrot Set
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; State labels name RAM; label-variables is the P2-relative displacement.
; FPU: none; signed 8.8 fixed point, truncating products toward zero.
; 32 x 32 pixels, 16 iterations, x in [-2.0, 0.5), y in [-1.25, 1.25).
; Step 20/256 and the same palette as the MIPS port.
; P2 addresses state at 0x5000; RGB32 bitmap at 0x4000. Open Bitmap Display.
; CR/CI are c; ZR/ZI are z; ZR2/ZI2 hold the squared components.

.equ MAXITER, 16
.text
_start:
	ldi ((0x5000) >> 8) & 255
	xpah p2
	ldi (0x5000) & 255
	xpal p2
	ldi (-320) & 255
	st CI-variables(p2)
	ldi ((-320) >> 8) & 255
	st CI-variables+1(p2)
	ldi (16384) & 255
	st PIXEL_PTR-variables(p2)
	ldi ((16384) >> 8) & 255
	st PIXEL_PTR-variables+1(p2)
	ldi 0
	st ROW_INDEX-variables(p2)
row:
	ldi (-512) & 255
	st CR-variables(p2)
	ldi ((-512) >> 8) & 255
	st CR-variables+1(p2)
	ldi 0
	st COLUMN_INDEX-variables(p2)
column:
	ldi (0) & 255
	st ZR-variables(p2)
	ldi ((0) >> 8) & 255
	st ZR-variables+1(p2)
	ldi (0) & 255
	st ZI-variables(p2)
	ldi ((0) >> 8) & 255
	st ZI-variables+1(p2)
	ldi 0
	st ITERATION-variables(p2)
iterate:
	ld ZR-variables(p2)
	st MULTIPLICAND-variables(p2)
	ld ZR-variables+1(p2)
	st MULTIPLICAND-variables+1(p2)
	ld ZR-variables(p2)
	st MULTIPLIER-variables(p2)
	ld ZR-variables+1(p2)
	st MULTIPLIER-variables+1(p2)
	js multiply
	ld RESULT-variables(p2)
	st ZR2-variables(p2)
	ld RESULT-variables+1(p2)
	st ZR2-variables+1(p2)
	ld ZI-variables(p2)
	st MULTIPLICAND-variables(p2)
	ld ZI-variables+1(p2)
	st MULTIPLICAND-variables+1(p2)
	ld ZI-variables(p2)
	st MULTIPLIER-variables(p2)
	ld ZI-variables+1(p2)
	st MULTIPLIER-variables+1(p2)
	js multiply
	ld RESULT-variables(p2)
	st ZI2-variables(p2)
	ld RESULT-variables+1(p2)
	st ZI2-variables+1(p2)
	ccl
	ld ZR2-variables(p2)
	add ZI2-variables(p2)
	st TEMP-variables(p2)
	ld ZR2-variables+1(p2)
	add ZI2-variables+1(p2)
	st TEMP-variables+1(p2)
	ld TEMP-variables+1(p2)
	scl
	cai 4
	csa
	ani 128
	jz continue_point
	ldi ((escaped - 1) >> 8) & 255
	xpah p1
	ldi (escaped - 1) & 255
	xpal p1
	xppc p1
continue_point:
	ld ZR-variables(p2)
	st MULTIPLICAND-variables(p2)
	ld ZR-variables+1(p2)
	st MULTIPLICAND-variables+1(p2)
	ld ZI-variables(p2)
	st MULTIPLIER-variables(p2)
	ld ZI-variables+1(p2)
	st MULTIPLIER-variables+1(p2)
	js multiply
	ld RESULT-variables(p2)
	st TEMP-variables(p2)
	ld RESULT-variables+1(p2)
	st TEMP-variables+1(p2)
	ccl
	ld TEMP-variables(p2)
	add TEMP-variables(p2)
	st TEMP-variables(p2)
	ld TEMP-variables+1(p2)
	add TEMP-variables+1(p2)
	st TEMP-variables+1(p2)
	ccl
	ld TEMP-variables(p2)
	add CI-variables(p2)
	st ZI-variables(p2)
	ld TEMP-variables+1(p2)
	add CI-variables+1(p2)
	st ZI-variables+1(p2)
	scl
	ld ZR2-variables(p2)
	cad ZI2-variables(p2)
	st TEMP-variables(p2)
	ld ZR2-variables+1(p2)
	cad ZI2-variables+1(p2)
	st TEMP-variables+1(p2)
	ccl
	ld TEMP-variables(p2)
	add CR-variables(p2)
	st ZR-variables(p2)
	ld TEMP-variables+1(p2)
	add CR-variables+1(p2)
	st ZR-variables+1(p2)
	ild ITERATION-variables(p2)
	xri MAXITER
	jz inside
	ldi ((iterate - 1) >> 8) & 255
	xpah p1
	ldi (iterate - 1) & 255
	xpal p1
	xppc p1
inside:
escaped:
	ld PIXEL_PTR-variables+1(p2)
	xpah p1
	ld PIXEL_PTR-variables(p2)
	xpal p1
	ld ITERATION-variables(p2)
	st SCRATCH-variables(p2)
	ccl
	add SCRATCH-variables(p2)
	st SCRATCH-variables(p2)
	ccl
	add SCRATCH-variables(p2)
	ccl
	adi palette-variables
	xae
	ld E(p2)
	st @1(p1)
	lde
	ccl
	adi 1
	xae
	ld E(p2)
	st @1(p1)
	lde
	ccl
	adi 1
	xae
	ld E(p2)
	st @1(p1)
	lde
	ccl
	adi 1
	xae
	ld E(p2)
	st @1(p1)
	ldi (4) & 255
	st TEMP-variables(p2)
	ldi ((4) >> 8) & 255
	st TEMP-variables+1(p2)
	ccl
	ld PIXEL_PTR-variables(p2)
	add TEMP-variables(p2)
	st PIXEL_PTR-variables(p2)
	ld PIXEL_PTR-variables+1(p2)
	add TEMP-variables+1(p2)
	st PIXEL_PTR-variables+1(p2)
	ldi (20) & 255
	st TEMP-variables(p2)
	ldi ((20) >> 8) & 255
	st TEMP-variables+1(p2)
	ccl
	ld CR-variables(p2)
	add TEMP-variables(p2)
	st CR-variables(p2)
	ld CR-variables+1(p2)
	add TEMP-variables+1(p2)
	st CR-variables+1(p2)
	ild COLUMN_INDEX-variables(p2)
	xri 32
	jz next_row
	ldi ((column - 1) >> 8) & 255
	xpah p1
	ldi (column - 1) & 255
	xpal p1
	xppc p1
next_row:
	ldi (20) & 255
	st TEMP-variables(p2)
	ldi ((20) >> 8) & 255
	st TEMP-variables+1(p2)
	ccl
	ld CI-variables(p2)
	add TEMP-variables(p2)
	st CI-variables(p2)
	ld CI-variables+1(p2)
	add TEMP-variables+1(p2)
	st CI-variables+1(p2)
	ild ROW_INDEX-variables(p2)
	xri 32
	jz finished
	ldi ((row - 1) >> 8) & 255
	xpah p1
	ldi (row - 1) & 255
	xpal p1
	xppc p1
finished:
	halt

; Signed 8.8 multiply: MULTIPLICAND * MULTIPLIER -> RESULT, truncating toward zero.
; The escape test bounds input magnitudes below 4096.
multiply:
	ldi 0
	st SIGN-variables(p2)
	ld MULTIPLICAND-variables+1(p2)
	ani 128
	jz a_positive
	scl
	ldi 0
	cad MULTIPLICAND-variables(p2)
	st MULTIPLICAND-variables(p2)
	ldi 0
	cad MULTIPLICAND-variables+1(p2)
	st MULTIPLICAND-variables+1(p2)
	ld SIGN-variables(p2)
	xri 1
	st SIGN-variables(p2)
a_positive:
	ld MULTIPLIER-variables+1(p2)
	ani 128
	jz b_positive
	scl
	ldi 0
	cad MULTIPLIER-variables(p2)
	st MULTIPLIER-variables(p2)
	ldi 0
	cad MULTIPLIER-variables+1(p2)
	st MULTIPLIER-variables+1(p2)
	ld SIGN-variables(p2)
	xri 1
	st SIGN-variables(p2)
b_positive:
	ld MULTIPLICAND-variables(p2)
	or MULTIPLICAND-variables+1(p2)
	jnz a_nonzero
	ldi (0) & 255
	st RESULT-variables(p2)
	ldi ((0) >> 8) & 255
	st RESULT-variables+1(p2)
	xppc p3
a_nonzero:
	ld MULTIPLIER-variables(p2)
	or MULTIPLIER-variables+1(p2)
	jnz b_nonzero
	ldi (0) & 255
	st RESULT-variables(p2)
	ldi ((0) >> 8) & 255
	st RESULT-variables+1(p2)
	xppc p3
b_nonzero:
	ldi (0) & 255
	st PRODUCT_HI-variables(p2)
	ldi ((0) >> 8) & 255
	st PRODUCT_HI-variables+1(p2)
	ld MULTIPLIER-variables(p2)
	st PRODUCT_LO-variables(p2)
	ld MULTIPLIER-variables+1(p2)
	st PRODUCT_LO-variables+1(p2)
	ldi 12
	st BITS-variables(p2)
multiply_bit:
	ld PRODUCT_LO-variables(p2)
	ani 1
	jz zero_bit
	ccl
	ld PRODUCT_HI-variables(p2)
	add MULTIPLICAND-variables(p2)
	st PRODUCT_HI-variables(p2)
	ld PRODUCT_HI-variables+1(p2)
	add MULTIPLICAND-variables+1(p2)
	st PRODUCT_HI-variables+1(p2)
	jmp shift_product
zero_bit:
	ccl
shift_product:
	ld PRODUCT_HI-variables+1(p2)
	rrl
	st PRODUCT_HI-variables+1(p2)
	ld PRODUCT_HI-variables(p2)
	rrl
	st PRODUCT_HI-variables(p2)
	ld PRODUCT_LO-variables+1(p2)
	rrl
	st PRODUCT_LO-variables+1(p2)
	ld PRODUCT_LO-variables(p2)
	rrl
	st PRODUCT_LO-variables(p2)
	dld BITS-variables(p2)
	jnz multiply_bit
	ldi 4
	st BITS-variables(p2)
scale_product:
	ccl
	ld PRODUCT_HI-variables+1(p2)
	rrl
	st PRODUCT_HI-variables+1(p2)
	ld PRODUCT_HI-variables(p2)
	rrl
	st PRODUCT_HI-variables(p2)
	ld PRODUCT_LO-variables+1(p2)
	rrl
	st PRODUCT_LO-variables+1(p2)
	dld BITS-variables(p2)
	jnz scale_product
	ld PRODUCT_LO-variables+1(p2)
	st RESULT-variables(p2)
	ld PRODUCT_HI-variables(p2)
	st RESULT-variables+1(p2)
	ld SIGN-variables(p2)
	jz multiply_done
	scl
	ldi 0
	cad RESULT-variables(p2)
	st RESULT-variables(p2)
	ldi 0
	cad RESULT-variables+1(p2)
	st RESULT-variables+1(p2)
multiply_done:
	xppc p3

.data 0x5000
variables:
CR: .word 0
CI: .word 0
ZR: .word 0
ZI: .word 0
ZR2: .word 0
ZI2: .word 0
MULTIPLICAND: .word 0
MULTIPLIER: .word 0
PRODUCT_HI: .word 0
PRODUCT_LO: .word 0
RESULT: .word 0
SIGN: .byte 0
BITS: .byte 0
ITERATION: .byte 0
ROW_INDEX: .byte 0
COLUMN_INDEX: .byte 0
	.space 1
PIXEL_PTR: .word 0
	.space 1
SCRATCH: .byte 0
	.space 2
TEMP: .word 0
	.space 12
palette:
	.byte 0x30, 0x00, 0x00, 0x00
	.byte 0x4a, 0x10, 0x00, 0x00
	.byte 0x66, 0x1f, 0x00, 0x00
	.byte 0x80, 0x30, 0x00, 0x00
	.byte 0xa0, 0x44, 0x00, 0x00
	.byte 0xbd, 0x59, 0x00, 0x00
	.byte 0xd4, 0x72, 0x1a, 0x00
	.byte 0xe0, 0x8c, 0x3d, 0x00
	.byte 0xea, 0xa6, 0x62, 0x00
	.byte 0xf2, 0xbf, 0x86, 0x00
	.byte 0xf7, 0xd5, 0xa8, 0x00
	.byte 0xfb, 0xe6, 0xc6, 0x00
	.byte 0xfd, 0xf1, 0xde, 0x00
	.byte 0xfe, 0xf8, 0xef, 0x00
	.byte 0xff, 0xfc, 0xf8, 0x00
	.byte 0xff, 0xff, 0xff, 0x00
	.byte 0x00, 0x00, 0x00, 0x00
