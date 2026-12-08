; Sum of Numbers
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; Add 3 + 5 and print 8.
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
	ldi 3
	ccl
	adi 5
	st 1(p1)
	halt
