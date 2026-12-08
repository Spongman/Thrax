; Bitmap Display
; CPU: SC/MP III (INS8070)
; State labels name RAM; label-variables is the P2-relative displacement.
; Draw a 32 x 32 RGB gradient at 0x4000. Open Bitmap Display.
; Monitor: FFF0 character, FFF1 signed byte, FFF2 input, FFF3 stop.

.text
_start:
	ld p3, =0x4000
	ld p2, =0x5000
	ld a, =0
	st a, ROW_INDEX-variables, p2
row:
	ld a, ROW_INDEX-variables, p2
	st a, SCRATCH-variables, p2
	add a, SCRATCH-variables, p2
	st a, SCRATCH-variables, p2
	add a, SCRATCH-variables, p2
	st a, SCRATCH-variables, p2
	add a, SCRATCH-variables, p2
	st a, RED-variables, p2
	ld a, =0
	st a, COLUMN_INDEX-variables, p2
column:
	ld a, COLUMN_INDEX-variables, p2
	st a, SCRATCH-variables, p2
	add a, SCRATCH-variables, p2
	st a, SCRATCH-variables, p2
	add a, SCRATCH-variables, p2
	st a, SCRATCH-variables, p2
	add a, SCRATCH-variables, p2
	st a, @1, p3
	ld a, =0
	st a, @1, p3
	ld a, RED-variables, p2
	st a, @1, p3
	ld a, =0
	st a, @1, p3
	ild a, COLUMN_INDEX-variables, p2
	xor a, =32
	bnz column
	ild a, ROW_INDEX-variables, p2
	xor a, =32
	bnz row
	st a, 0xfff3

.data 0x5000
variables:
ROW_INDEX: .byte 0
COLUMN_INDEX: .byte 0
SCRATCH: .byte 0
RED: .byte 0
