; Bitmap Display
; CPU: SC/MP I (PMOS) / SC/MP II (INS8060)
; State labels name RAM; label-variables is the P2-relative displacement.
; Draw a 32 x 32 RGB gradient at 0x4000. Open Bitmap Display.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ldi ((0x4000) >> 8) & 255
	xpah p1
	ldi (0x4000) & 255
	xpal p1
	ldi ((0x5000) >> 8) & 255
	xpah p2
	ldi (0x5000) & 255
	xpal p2
	ldi 0
	st ROW_INDEX-variables(p2)
row:
	ld ROW_INDEX-variables(p2)
	st SCRATCH-variables(p2)
	ccl
	add SCRATCH-variables(p2)
	st SCRATCH-variables(p2)
	ccl
	add SCRATCH-variables(p2)
	st SCRATCH-variables(p2)
	ccl
	add SCRATCH-variables(p2)
	st RED-variables(p2)
	ldi 0
	st COLUMN_INDEX-variables(p2)
column:
	ld COLUMN_INDEX-variables(p2)
	st SCRATCH-variables(p2)
	ccl
	add SCRATCH-variables(p2)
	st SCRATCH-variables(p2)
	ccl
	add SCRATCH-variables(p2)
	st SCRATCH-variables(p2)
	ccl
	add SCRATCH-variables(p2)
	st @1(p1)
	ldi 0
	st @1(p1)
	ld RED-variables(p2)
	st @1(p1)
	ldi 0
	st @1(p1)
	ild COLUMN_INDEX-variables(p2)
	xri 32
	jnz column
	ild ROW_INDEX-variables(p2)
	xri 32
	jnz row
	halt

.data 0x5000
variables:
ROW_INDEX: .byte 0
COLUMN_INDEX: .byte 0
SCRATCH: .byte 0
RED: .byte 0
