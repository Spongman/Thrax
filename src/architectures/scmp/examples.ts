import type { Example } from '../contracts'
import hello8060 from './examples/ins8060/hello.asm?raw'
import input8060 from './examples/ins8060/input.asm?raw'
import sum8060 from './examples/ins8060/sum.asm?raw'
import factorial8060 from './examples/ins8060/factorial.asm?raw'
import fibonacci8060 from './examples/ins8060/fibonacci.asm?raw'
import ackermann8060 from './examples/ins8060/ackermann.asm?raw'
import loop8060 from './examples/ins8060/loop.asm?raw'
import bitwise8060 from './examples/ins8060/bitwise.asm?raw'
import bitmap8060 from './examples/ins8060/bitmap.asm?raw'
import mandelbrot8060 from './examples/ins8060/mandelbrot.asm?raw'
import hello8070 from './examples/ins8070/hello.asm?raw'
import input8070 from './examples/ins8070/input.asm?raw'
import sum8070 from './examples/ins8070/sum.asm?raw'
import factorial8070 from './examples/ins8070/factorial.asm?raw'
import fibonacci8070 from './examples/ins8070/fibonacci.asm?raw'
import ackermann8070 from './examples/ins8070/ackermann.asm?raw'
import loop8070 from './examples/ins8070/loop.asm?raw'
import bitwise8070 from './examples/ins8070/bitwise.asm?raw'
import bitmap8070 from './examples/ins8070/bitmap.asm?raw'
import mandelbrot8070 from './examples/ins8070/mandelbrot.asm?raw'

export const examples8060: Readonly<Record<string, Example>> = {
	hello: { name: 'Hello, THRAX!', description: 'Print a NUL-terminated string through the byte monitor.', code: hello8060 },
	input: { name: 'Interactive Input', description: 'Read and print a signed byte through the monitor.', code: input8060 },
	sum: { name: 'Sum of Numbers', description: 'Add 3 and 5; prints 8.', code: sum8060 },
	factorial: { name: 'Factorial', description: 'Compute 5!; prints 120.', code: factorial8060 },
	fibonacci: { name: 'Fibonacci', description: 'Compute F(10); prints 55.', code: fibonacci8060 },
	ackermann: { name: 'Ackermann', description: 'Compute A(3, 3) = 61 with native recursive linkage and a saved return stack.', code: ackermann8060 },
	loop: { name: 'Loop Counter', description: 'Print 1 through 5 using conditional branches.', code: loop8060 },
	bitwise: { name: 'Bitwise Operations', description: 'AND, OR and XOR produce 8, 14 and 6.', code: bitwise8060 },
	bitmap: { name: 'Bitmap Display', description: 'Draw a 32 by 32 RGB gradient.', code: bitmap8060, tools: ['bitmap'] },
	mandelbrot: { name: 'Mandelbrot Set', description: '32 by 32 Q8 fixed-point arithmetic, 16 iterations and the MIPS palette.', code: mandelbrot8060, tools: ['bitmap'] },
}

export const examples8070: Readonly<Record<string, Example>> = {
	hello: { name: 'Hello, THRAX!', description: 'Print a NUL-terminated string through the byte monitor.', code: hello8070 },
	input: { name: 'Interactive Input', description: 'Read and print a signed byte through the monitor.', code: input8070 },
	sum: { name: 'Sum of Numbers', description: 'Add 3 and 5; prints 8.', code: sum8070 },
	factorial: { name: 'Factorial', description: 'Compute 5!; prints 120.', code: factorial8070 },
	fibonacci: { name: 'Fibonacci', description: 'Compute F(10); prints 55.', code: fibonacci8070 },
	ackermann: { name: 'Ackermann', description: 'Compute A(3, 3) = 61 with native recursive linkage and a saved return stack.', code: ackermann8070 },
	loop: { name: 'Loop Counter', description: 'Print 1 through 5 using conditional branches.', code: loop8070 },
	bitwise: { name: 'Bitwise Operations', description: 'AND, OR and XOR produce 8, 14 and 6.', code: bitwise8070 },
	bitmap: { name: 'Bitmap Display', description: 'Draw a 32 by 32 RGB gradient.', code: bitmap8070, tools: ['bitmap'] },
	mandelbrot: { name: 'Mandelbrot Set', description: '32 by 32 Q8 fixed-point arithmetic, 16 iterations and the MIPS palette.', code: mandelbrot8070, tools: ['bitmap'] },
}
