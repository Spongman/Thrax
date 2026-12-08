; Interactive Input
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; Read and echo a signed byte through the teaching monitor.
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
	ld 2(p1)
	st 1(p1)
	halt
