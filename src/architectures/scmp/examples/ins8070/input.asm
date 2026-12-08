; Interactive Input
; CPU: SC/MP III (INS8070)
; Read and echo a signed byte through the teaching monitor.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ld p2, =0x5000
	ld a, 0xfff2
	st a, 0xfff1
	st a, 0xfff3
