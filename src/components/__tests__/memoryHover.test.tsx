import { WordMemory } from '../../architectures/mips/machine'
import { mipsProfile } from '../../architectures/mips/profile'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import EditableCell from '../EditableCell'
import MemoryView from '../MemoryView'

/**
 * The pointer finds a cell by `data-address`, so a cell drawn without one is
 * there to look at and nothing else: no tooltip, and no line lit in the editor.
 * Rendered to markup rather than driven, since the attributes are the whole of
 * what the hover depends on.
 */

describe('a hoverable cell', () => {
	it('publishes what it covers, so the pointer can find it', () => {
		const markup = renderToStaticMarkup(
			<EditableCell text="0000002a" editable={false} address={0x10010000} size={4} onCommit={() => true}>
				0000002a
			</EditableCell>
		)
		expect(markup).toContain(`data-address="${0x10010000}"`)
		expect(markup).toContain('data-size="4"')
	})

	it('still publishes them while it can be edited', () => {
		const markup = renderToStaticMarkup(
			<EditableCell text="0000002a" editable address={0x10010004} size={4} onCommit={() => true}>
				0000002a
			</EditableCell>
		)
		expect(markup).toContain(`data-address="${0x10010004}"`)
	})
})

describe('the memory view', () => {
	afterEach(() => vi.unstubAllGlobals())

	const render = (editable: boolean) => renderToStaticMarkup(
		<MemoryView
			memory={new WordMemory(new Map([[0x10010000 >>> 2, 42]]))}
			sections={mipsProfile('default').memorySections}
			pc={null}
			returnAddresses={new Set()}
			focusAddress={null}
			onHoverAddress={() => {}}
			editable={editable}
			onEditByte={() => true}
		/>
	)

	it('makes every word cell hoverable, not only the ascii column', () => {
		// A word is the only cell the editor can be told about: the source line is
		// lit for a four-byte group, so losing it loses the cross-highlight too.
		for (const editable of [false, true]) {
			const markup = render(editable)
			expect(markup, `editable=${editable}`).toContain('data-size="4"')
			expect(markup, `editable=${editable}`).toContain('data-size="1"')
		}
	})

	const start = 0x10010000
	const renderPointed = (address: number | null, radix: 8 | 16 = 16, size = 1) => renderToStaticMarkup(
		<MemoryView memory={new WordMemory(new Map([[start >>> 2, start + 1]]))}
			sections={[mipsProfile('default').memorySections.find(section => section.id === 'data')!]}
			pc={null} returnAddresses={new Set()} focusAddress={null}
			hoveredAddress={address} hoveredSize={size} onHoverAddress={() => {}} radix={radix} />
	)
	const highlighted = (markup: string, cellClass: string) => [...markup.matchAll(/<span\b[^>]*>/g)]
		.map(match => match[0])
		.filter(tag => new RegExp(`class="${cellClass}\\b[^"]*\\baddress-hovered\\b`).test(tag))

	it.each([1, 2, 4, 8])('highlights the exact hex byte and ASCII character within %i-byte groups', groupSize => {
		vi.stubGlobal('window', { localStorage: { getItem: (key: string) => key.endsWith('memory.groupSize') ? JSON.stringify(groupSize) : null } })
		for (let offset = 0; offset < groupSize; offset++) {
			const address = start + offset
			const markup = renderPointed(address)
			const bytes = highlighted(markup, 'memory-byte')
			const characters = highlighted(markup, 'memory-char')
			expect(bytes).toHaveLength(1)
			expect(bytes[0]).toContain(`data-byte="${address}"`)
			expect(characters).toHaveLength(1)
			expect(characters[0]).toContain(`data-address="${address}"`)
		}
	})

	it('keeps highlighting words holding an unaligned address', () => {
		const groups = highlighted(renderPointed(start + 1), 'memory-group')
		expect(groups).toHaveLength(1)
		expect(groups[0]).toContain(`data-address="${start}"`)
	})

	it('highlights the containing octal group and exact ASCII character for an unaligned address', () => {
		const address = start + 5
		const markup = renderPointed(address, 8)
		const groups = highlighted(markup, 'memory-group')
		expect(groups).toHaveLength(1)
		expect(groups[0]).toContain(`data-address="${start + 4}"`)
		expect(highlighted(markup, 'memory-char')[0]).toContain(`data-address="${address}"`)
	})

	it('does not highlight an address when nothing is hovered', () => {
		expect(renderPointed(null)).not.toContain('address-hovered')
	})

	it('does not treat every zero-filled group as a pointer to address zero', () => {
		const markup = renderToStaticMarkup(<MemoryView memory={new WordMemory(new Map())}
			sections={[{ id: 'zero', label: 'RAM', start: 0, end: 63 }]}
			pc={null} returnAddresses={new Set()} focusAddress={null}
			hoveredAddress={0} onHoverAddress={() => {}} />)
		expect(highlighted(markup, 'memory-group')).toHaveLength(0)
		expect(highlighted(markup, 'memory-byte')).toHaveLength(1)
		expect(highlighted(markup, 'memory-char')).toHaveLength(1)
	})

	it('highlights a typed value across group and row boundaries in both byte columns', () => {
		const markup = renderPointed(start + 2, 16, 8)
		for (const [cell, attribute] of [['memory-byte', 'data-byte'], ['memory-char', 'data-address']]) {
			const addresses = highlighted(markup, cell).map(tag => Number(new RegExp(`${attribute}="(\\d+)"`).exec(tag)![1])).sort((a, b) => a - b)
			expect(addresses).toEqual(Array.from({ length: 8 }, (_, index) => start + 2 + index))
		}
	})

	it('highlights each octal group intersected by a typed value', () => {
		const groups = highlighted(renderPointed(start + 2, 8, 8), 'memory-group')
		expect(groups).toHaveLength(3)
		for (const [index, group] of groups.entries()) expect(group).toContain(`data-address="${start + index * 4}"`)
	})
})
