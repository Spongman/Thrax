; Factorial
; CPU: SC/MP III (INS8070)
; State labels name RAM; label-variables is the P2-relative displacement.
; Compute 5! = 120 and print the result.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ld p2, =0x5000
	ld ea, =1
	st ea, RESULT-variables, p2
	ld a, =5
	st a, N-variables, p2
	jsr factorial
	ld a, RESULT-variables, p2
	st a, 0xfff1
	st a, 0xfff3
factorial:
loop:
	ld ea, =0
	ld a, N-variables, p2
	ld t, ea
	ld ea, RESULT-variables, p2
	mpy ea, t
	ld ea, t
	st ea, RESULT-variables, p2
	dld a, N-variables, p2
	bnz loop
	ret

.data 0x5000
variables:
RESULT: .word 0
N: .byte 0
