; Fibonacci
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; State labels name RAM; label-variables is the P2-relative displacement.
; Compute F(10) = 55 and print the result.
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
	ldi 0
	st PREVIOUS-variables(p2)
	ldi 1
	st CURRENT-variables(p2)
	ldi 10
	st COUNT-variables(p2)
loop:
	ld PREVIOUS-variables(p2)
	ccl
	add CURRENT-variables(p2)
	st NEXT-variables(p2)
	ld CURRENT-variables(p2)
	st PREVIOUS-variables(p2)
	ld NEXT-variables(p2)
	st CURRENT-variables(p2)
	dld COUNT-variables(p2)
	jnz loop
	ld PREVIOUS-variables(p2)
	st 1(p1)
	halt

.data 0x5000
variables:
PREVIOUS: .byte 0
CURRENT: .byte 0
COUNT: .byte 0
NEXT: .byte 0
