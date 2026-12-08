# Pipeline view models and limits

The shared pipeline view displays one retired instruction stream. Stage timing,
dependency resources and availability come from the selected CPU backend. It does
not assume that every instruction set has a five-stage hardware implementation.
Speculative instructions that never retire are represented by control refill gaps,
rather than invented source rows. Counts begin when the tool starts watching.

| CPU model | Pipeline shown |
| --- | --- |
| MIPS, with or without delayed branching | Configurable five-stage, single-issue teaching model: IF, ID, EX, MEM, WB |
| MIT Beta | 6.004 pipelined Beta: IF, RF, ALU, MEM, WB; RF branch resolution and two load-to-use stalls with full bypass |
| ARM2 and ARM3 | Recorded fetch/decode/execute schedules from the simulator, including bus timing, multicycle execution, speculative fetch/refill and ARM3 cache effects |
| AArch32 and AArch64 | Explicitly hypothetical five-stage, single-issue teaching model; no specific Cortex core is selected |
| Classic AVR | Fetch/execute AVRe estimate; native multi-cycle operations, branch refill and one/two-word skips |
| Cortex-M0 | Fetch/decode/execute estimate; native multi-cycle transfers, control refill, fast multiplier and zero-wait-state memory |
| 6502/65C02/65C816, Z80, RV32IM/C, 68000/010/020, 6800/6809/68HC11, 8051, PowerPC, Alpha, 8086/8088/80186/80188 (with or without 8087), TMS9900, SPARC V8, SH-1/SH-2 and SC/MP-II / INS8070 | No pipeline timing model is currently supplied; the panel says so and shows no unrelated controls or timeline |

An unavailable view means timing is unimplemented in THRAX. It does not imply
that a physical processor has no pipeline. In particular, neither an ISA such as
RISC-V nor an architecture state such as AArch64 specifies a unique pipeline.
Arm distinguishes ISA behavior from implementation choices such as pipeline length
in its [CPU architecture overview](https://www.arm.com/architecture/cpu).
The Beta model follows MIT's [Pipelining the Beta](https://computation-structures.github.io/course/lectures/L15_Pipelining_the_Beta.html).

## Scheduling and dependencies

The estimate models are in order and single issue. A stage stays occupied while
an instruction waits. Results use the selected register-file/bypass policy;
branches or register jumps resolved in ID must receive operands in ID even when
ordinary ALU operands are consumed in EX. A redirect cannot fetch its target
before its resolution stage finishes an operand stall. A32 ALU-to-PC and
load-to-PC instructions also wait for their own EX or MEM result, even if direct
branches/jumps use an earlier stage. MIPS delay slots execute
before the target fetch is charged its remaining refill cost.

Dependencies include register pairs, overlapping lanes, flags and base writeback.
Mixed-result loads distinguish memory results from ALU base updates. Static
conditional-write metadata can conservatively name possible destinations. A32
predicate outcomes are recorded explicitly, so failed predicates read condition
flags without inventing data reads, writes or unconditional redirects; replay uses
the same outcomes. The added A32 history column is one typed byte per entry.

The teaching models assume one cycle per stage and do not implement a separate
floating-point unit, multiply/divide latency, cache misses, bus arbitration or
out-of-order execution. They illustrate the selected rules rather than predict
performance of a named hardware core. Hardware-specific timing requires a native
model, not just another mnemonic/dependency table.

ARM2/ARM3 use the simulator's recorded reference-clock schedule instead. Changing
a hypothetical predictor cannot change it, so prediction is disabled. Control
refill time is measured in reference-clock ticks, separately from the two discarded
prefetch words. Configured slow memory can therefore make a refill exceed two ticks.
These models retain their existing limits around board-level MEMC, DRAM refresh
and electrical clock phase. Interrupt/exception overhead can leave gaps between
retired rows; the timing breakdown is not an exhaustive accounting of every tick.

## History and performance

Rewind, replay and timing-setting changes rebuild through the common retained
instruction history. After eviction, a replay can reconstruct only the retained
prefix. A tool opened during a run starts from the instructions it observes.
Native schemas remain typed column stores. A32 execution descriptors and both
predicate outcomes are cached; no object is created for every repeated instruction.
An unavailable model does no scheduling or branch-log work. The shared scheduler
still checks the same bounded recent-producer window while its panel is open.

The timeline renders at most 256 cycle columns at once, with paging for long
operations. Its stage view and hazard report read the same schedule. Tests cover
every selectable CPU/code variant, source-stage occupancy, executed delay slots,
early branch operands, native slow-memory/cache schedules and history replay.

The capability/replay test covers every selectable CPU/code/optional-coprocessor
configuration. Architecture tests additionally check independent cycle expectations
for AVR skip widths, calls/returns, multiply, memory and stack traffic, and Cortex-M0
ALU chains, loads, branches, register lists, special-register and barrier operations.

## Short hardware pipeline estimates

Classic AVR follows Microchip's [AVRe instruction timing tables](https://ww1.microchip.com/downloads/en/DeviceDoc/AVR-Instruction-Set-Manual-DS40002198A.pdf)
and [fetch/execute overview](https://developerhelp.microchip.com/xwiki/bin/view/products/mcu-mpu/8-bit-avr/structure/instruction-timing/).
The execute stage includes register read and write back; adjacent ALU dependencies
do not introduce stalls. Memory, multiply and stack operations hold execute. Calls,
returns and jumps split their documented cost between execute and one refill cycle.
A taken skip discards one or two instruction words, according to the observed target.
The derived refill cost is packed with the decision in the active tool's existing
branch log for exact replay of the estimate,
including when its settings change. The model assumes a two-byte return address,
zero wait states and no interrupt or peripheral timing.

Cortex-M0 follows [ARM DDI 0432C, table 3-1](https://documentation-service.arm.com/static/5e8e294afd977155116a6a5b).
Loads/stores hold execute for two cycles; register-list transfers scale with the
number of registers. Taken branches refill for two cycles, BL adds an execution
cycle, and POP including PC adds the documented return overhead. Special-register
and barrier operations take four cycles. The multiplier uses the single-cycle
hardware option, rather than the alternative 32-cycle implementation. This estimate
excludes bus contention/wait states, exception/debug entry and time spent asleep.
Neither short hardware model offers a hypothetical branch predictor or alternate
bypass settings. They share the same timeline, scheduling, counters and history
controller as the existing models; their timing tables remain in their CPU directories.

SH-1/SH-2 need a separate treatment of mixed delayed/non-delayed transfers and
independent multiply/MAC resource occupancy before a hardware timing model is
credible. The 8086 family similarly needs a bus/prefetch-queue model. RISC-V,
SPARC, PowerPC and Alpha profiles select an ISA rather than a specific physical
core; pipeline depth and execution-unit timing cannot be inferred from that alone.
These profiles continue to report unavailable timing rather than borrowing an
unrelated five-stage model.
