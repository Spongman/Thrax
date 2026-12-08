; Loop Counter
; CPU: SC/MP III (INS8070)
; State labels name RAM; label-variables is the P2-relative displacement.
; Print the integers 1 through 5.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ld p2, =0x5000
	ld a, =1
	st a, COUNTER-variables, p2
loop:
	ld a, COUNTER-variables, p2
	st a, 0xfff1
	ild a, COUNTER-variables, p2
	xor a, =6
	bnz loop
	st a, 0xfff3

.data 0x5000
variables:
COUNTER: .byte 0
