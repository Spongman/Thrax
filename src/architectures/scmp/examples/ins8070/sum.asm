; Sum of Numbers
; CPU: SC/MP III (INS8070)
; Add 3 + 5 and print 8.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ld p2, =0x5000
	ld a, =3
	add a, =5
	st a, 0xfff1
	st a, 0xfff3
