; Bitwise Operations
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; Print 12 AND 10 = 8, 12 OR 10 = 14, and 12 XOR 10 = 6.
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
	ldi 12
	ani 10
	st 1(p1)
	ldi 12
	ori 10
	st 1(p1)
	ldi 12
	xri 10
	st 1(p1)
	halt
