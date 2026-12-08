; Loop Counter
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; State labels name RAM; label-variables is the P2-relative displacement.
; Print the integers 1 through 5.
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
	ldi 1
	st COUNTER-variables(p2)
loop:
	ld COUNTER-variables(p2)
	st 1(p1)
	ild COUNTER-variables(p2)
	xri 6
	jnz loop
	halt

.data 0x5000
variables:
COUNTER: .byte 0
