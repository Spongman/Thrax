; Factorial
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; State labels name RAM; label-variables is the P2-relative displacement.
; Compute 5! = 120 and print the result.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ldi ((0xfff0) >> 8) & 255
	xpah p1
	ldi (0xfff0) & 255
	xpal p1
	ldi ((0x5000) >> 8) & 255
	xpah p2
	ldi (0x5000) & 255
	xpal p2
	ldi 5
	st N-variables(p2)
	ldi 1
	st RESULT-variables(p2)
loop:
	ld N-variables(p2)
	st COUNT-variables(p2)
	ldi 0
	st PRODUCT-variables(p2)
product_loop:
	ld PRODUCT-variables(p2)
	ccl
	add RESULT-variables(p2)
	st PRODUCT-variables(p2)
	dld COUNT-variables(p2)
	jnz product_loop
	ld PRODUCT-variables(p2)
	st RESULT-variables(p2)
	dld N-variables(p2)
	jnz loop
	ld RESULT-variables(p2)
	st 1(p1)
	halt

.data 0x5000
variables:
N: .byte 0
RESULT: .byte 0
COUNT: .byte 0
PRODUCT: .byte 0
