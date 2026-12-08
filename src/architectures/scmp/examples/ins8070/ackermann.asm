; Ackermann
; CPU: SC/MP III (INS8070)
; State labels name RAM; label-variables is the P2-relative displacement.
; Compute A(3, 3) = 61 using native recursive calls.
; JSR/RET use the hardware SP stack.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ld sp, =0xefff
	ld p2, =0x5000
	ld a, =3
	st a, M-variables, p2
	st a, N-variables, p2
	jsr ackermann
	st a, 0xfff1
	st a, 0xfff3

ackermann:
	ld a, M-variables, p2
	bz base
	ld a, N-variables, p2
	bnz both_positive
	dld a, M-variables, p2
	ld a, =1
	st a, N-variables, p2
	jsr ackermann
	ret
both_positive:
	ld a, M-variables, p2
	push a
	dld a, N-variables, p2
	jsr ackermann
	st a, N-variables, p2
	pop a
	sub a, =1
	st a, M-variables, p2
	jsr ackermann
	ret
base:
	ld a, N-variables, p2
	add a, =1
	ret

.data 0x5000
variables:
M: .byte 0
N: .byte 0
