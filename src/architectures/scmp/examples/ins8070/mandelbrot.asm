; Mandelbrot Set
; CPU: SC/MP III (INS8070)
; State labels name RAM; label-variables is the P2-relative displacement.
; FPU: none; signed 8.8 fixed point, truncating products toward zero.
; 32 x 32 pixels, 16 iterations, x in [-2.0, 0.5), y in [-1.25, 1.25).
; Step 20/256 and the same palette as the MIPS port.
; P2 addresses state at 0x5000; RGB32 bitmap at 0x4000. Open Bitmap Display.
; CR/CI are c; ZR/ZI are z; ZR2/ZI2 hold the squared components.

.equ MAXITER, 16
.text
_start:
	ld p2, =0x5000
	ld ea, =-320
	st ea, CI-variables, p2
	ld ea, =16384
	st ea, PIXEL_PTR-variables, p2
	ld a, =0
	st a, ROW_INDEX-variables, p2
row:
	ld ea, =-512
	st ea, CR-variables, p2
	ld a, =0
	st a, COLUMN_INDEX-variables, p2
column:
	ld ea, =0
	st ea, ZR-variables, p2
	ld ea, =0
	st ea, ZI-variables, p2
	ld a, =0
	st a, ITERATION-variables, p2
iterate:
	ld ea, ZR-variables, p2
	st ea, MULTIPLICAND-variables, p2
	ld ea, ZR-variables, p2
	st ea, MULTIPLIER-variables, p2
	jsr multiply
	ld ea, RESULT-variables, p2
	st ea, ZR2-variables, p2
	ld ea, ZI-variables, p2
	st ea, MULTIPLICAND-variables, p2
	ld ea, ZI-variables, p2
	st ea, MULTIPLIER-variables, p2
	jsr multiply
	ld ea, RESULT-variables, p2
	st ea, ZI2-variables, p2
	ld ea, ZR2-variables, p2
	add ea, ZI2-variables, p2
	st ea, TEMP-variables, p2
	ld a, TEMP-variables+1, p2
	sub a, =4
	ld a, s
	and a, =128
	bz continue_point
	jmp escaped
continue_point:
	ld ea, ZR-variables, p2
	st ea, MULTIPLICAND-variables, p2
	ld ea, ZI-variables, p2
	st ea, MULTIPLIER-variables, p2
	jsr multiply
	ld ea, RESULT-variables, p2
	st ea, TEMP-variables, p2
	ld ea, TEMP-variables, p2
	add ea, TEMP-variables, p2
	st ea, TEMP-variables, p2
	ld ea, TEMP-variables, p2
	add ea, CI-variables, p2
	st ea, ZI-variables, p2
	ld ea, ZR2-variables, p2
	sub ea, ZI2-variables, p2
	st ea, TEMP-variables, p2
	ld ea, TEMP-variables, p2
	add ea, CR-variables, p2
	st ea, ZR-variables, p2
	ild a, ITERATION-variables, p2
	xor a, =MAXITER
	bz inside
	jmp iterate
inside:
escaped:
	ld ea, PIXEL_PTR-variables, p2
	ld p3, ea
	ld ea, =palette
	st ea, TEMP-variables, p2
	ld ea, =0
	ld a, ITERATION-variables, p2
	sl ea
	sl ea
	add ea, TEMP-variables, p2
	pli p2, =0
	ld p2, ea
	ld a, @1, p2
	st a, @1, p3
	ld a, @1, p2
	st a, @1, p3
	ld a, @1, p2
	st a, @1, p3
	ld a, @1, p2
	st a, @1, p3
	pop p2
	ld ea, =4
	st ea, TEMP-variables, p2
	ld ea, PIXEL_PTR-variables, p2
	add ea, TEMP-variables, p2
	st ea, PIXEL_PTR-variables, p2
	ld ea, =20
	st ea, TEMP-variables, p2
	ld ea, CR-variables, p2
	add ea, TEMP-variables, p2
	st ea, CR-variables, p2
	ild a, COLUMN_INDEX-variables, p2
	xor a, =32
	bz next_row
	jmp column
next_row:
	ld ea, =20
	st ea, TEMP-variables, p2
	ld ea, CI-variables, p2
	add ea, TEMP-variables, p2
	st ea, CI-variables, p2
	ild a, ROW_INDEX-variables, p2
	xor a, =32
	bz finished
	jmp row
finished:
	st a, 0xfff3

; Signed 8.8 multiply: MULTIPLICAND * MULTIPLIER -> RESULT, truncating toward zero.
; The escape test bounds input magnitudes below 4096.
multiply:
	ld a, =0
	st a, SIGN-variables, p2
	ld a, MULTIPLICAND-variables+1, p2
	and a, =128
	bz a_positive
	ld ea, =0
	sub ea, MULTIPLICAND-variables, p2
	st ea, MULTIPLICAND-variables, p2
	ld a, SIGN-variables, p2
	xor a, =1
	st a, SIGN-variables, p2
a_positive:
	ld a, MULTIPLIER-variables+1, p2
	and a, =128
	bz b_positive
	ld ea, =0
	sub ea, MULTIPLIER-variables, p2
	st ea, MULTIPLIER-variables, p2
	ld a, SIGN-variables, p2
	xor a, =1
	st a, SIGN-variables, p2
b_positive:
	ld a, MULTIPLICAND-variables, p2
	or a, MULTIPLICAND-variables+1, p2
	bnz a_nonzero
	ld ea, =0
	st ea, RESULT-variables, p2
	ret
a_nonzero:
	ld a, MULTIPLIER-variables, p2
	or a, MULTIPLIER-variables+1, p2
	bnz b_nonzero
	ld ea, =0
	st ea, RESULT-variables, p2
	ret
b_nonzero:
	ld ea, MULTIPLICAND-variables, p2
	ld t, MULTIPLIER-variables, p2
	mpy ea, t
	st ea, PRODUCT_HI-variables, p2
	ld ea, t
	st ea, PRODUCT_LO-variables, p2
	ld a, PRODUCT_HI-variables, p2
	ld e, a
	ld a, PRODUCT_LO-variables+1, p2
	st ea, RESULT-variables, p2
	ld a, SIGN-variables, p2
	bz multiply_done
	ld ea, =0
	sub ea, RESULT-variables, p2
	st ea, RESULT-variables, p2
multiply_done:
	ret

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
