; Hello, THRAX!
; CPU: SC/MP III (INS8070)
; Print a NUL-terminated string through the character monitor.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ld p2, =message
loop:
	ld a, @1, p2
	bz done
	st a, 0xfff0
	bra loop
done:
	st a, 0xfff3

.data
message: .asciz "Hello, THRAX!\n"
