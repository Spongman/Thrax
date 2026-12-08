; Hello, THRAX!
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; Print a NUL-terminated string through the character monitor.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ldi ((0xfff0) >> 8) & 255
	xpah p1
	ldi (0xfff0) & 255
	xpal p1
	ldi ((message) >> 8) & 255
	xpah p2
	ldi (message) & 255
	xpal p2
loop:
	ld @1(p2)
	jz done
	st 0(p1)
	jmp loop
done:
	halt

.data
message: .asciz "Hello, THRAX!\n"
