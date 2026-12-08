; Ackermann
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; State labels name RAM; label-variables is the P2-relative displacement.
; Compute A(3, 3) = 61 using native recursive calls.
; XPPC P3 links are saved on a software P1 stack.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ldi 0xef
	xpah p1
	ldi 0xff
	xpal p1
	ldi 0x50
	xpah p2
	ldi 0
	xpal p2
	ldi 3
	st M-variables(p2)
	st N-variables(p2)
	js ackermann
	st RESULT-variables(p2)
	ldi 0xff
	xpah p1
	ldi 0xf0
	xpal p1
	ld RESULT-variables(p2)
	st 1(p1)
	halt

ackermann:
	xpal p3
	st @-1(p1)
	xpah p3
	st @-1(p1)
	ld M-variables(p2)
	jnz m_positive
	ld N-variables(p2)
	ccl
	adi 1
	jmp ackermann_return
m_positive:
	ld N-variables(p2)
	jnz both_positive
	dld M-variables(p2)
	ldi 1
	st N-variables(p2)
	js ackermann
	jmp ackermann_return
both_positive:
	ld M-variables(p2)
	st @-1(p1)
	dld N-variables(p2)
	js ackermann
	st N-variables(p2)
	ld @1(p1)
	st M-variables(p2)
	dld M-variables(p2)
	js ackermann
ackermann_return:
	st RESULT-variables(p2)
	ld @1(p1)
	xpah p3
	ld @1(p1)
	xpal p3
	ld RESULT-variables(p2)
	xppc p3

.data 0x5000
variables:
M: .byte 0
N: .byte 0
RESULT: .byte 0
