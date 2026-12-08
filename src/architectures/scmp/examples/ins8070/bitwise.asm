; Bitwise Operations
; CPU: SC/MP III (INS8070)
; Print 12 AND 10 = 8, 12 OR 10 = 14, and 12 XOR 10 = 6.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ld p2, =0x5000
	ld a, =12
	and a, =10
	st a, 0xfff1
	ld a, =12
	or a, =10
	st a, 0xfff1
	ld a, =12
	xor a, =10
	st a, 0xfff1
	st a, 0xfff3
