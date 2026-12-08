; Fibonacci
; CPU: SC/MP III (INS8070)
; State labels name RAM; label-variables is the P2-relative displacement.
; Compute F(10) = 55 and print the result.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ld p2, =0x5000
	ld a, =0
	st a, PREVIOUS-variables, p2
	ld a, =1
	st a, CURRENT-variables, p2
	ld a, =10
	st a, COUNT-variables, p2
loop:
	ld a, PREVIOUS-variables, p2
	add a, CURRENT-variables, p2
	st a, NEXT-variables, p2
	ld a, CURRENT-variables, p2
	st a, PREVIOUS-variables, p2
	ld a, NEXT-variables, p2
	st a, CURRENT-variables, p2
	dld a, COUNT-variables, p2
	bnz loop
	ld a, PREVIOUS-variables, p2
	st a, 0xfff1
	st a, 0xfff3

.data 0x5000
variables:
PREVIOUS: .byte 0
CURRENT: .byte 0
COUNT: .byte 0
NEXT: .byte 0
