import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { KeyActionPicker } from './KeyActionPicker'

describe('KeyActionPicker', () => {
  it('opens sequence assignments with searchable categorized keycodes', () => {
    const markup = renderToStaticMarkup(
      <KeyActionPicker
        open
        physicalKey={{
          position: 1,
          label: 'Esc',
          x: 0,
          y: 0,
          width: 1,
          height: 1,
        }}
        activeLayer={2}
        action={{ kind: 'emulate', delayMs: 25, keycodes: [43, 44] }}
        onClose={() => undefined}
        onSave={() => undefined}
      />,
    )

    expect(markup).toContain('Assign Esc')
    expect(markup).toContain('Right Fn')
    expect(markup).toContain('Search keys and functions')
    expect(markup).toContain('All categories')
    expect(markup).toContain('Record sequence')
    expect(markup).toContain('value="25"')
    expect(markup).toContain('Save assignment')
  })

  it('renders nothing while closed', () => {
    const markup = renderToStaticMarkup(
      <KeyActionPicker
        open={false}
        physicalKey={undefined}
        activeLayer={1}
        action={{ kind: 'unset' }}
        onClose={() => undefined}
        onSave={() => undefined}
      />,
    )

    expect(markup).toBe('')
  })

  it('opens macro assignments in macro mode with repeat controls', () => {
    const markup = renderToStaticMarkup(
      <KeyActionPicker
        open
        physicalKey={{
          position: 5,
          label: 'Tab',
          x: 0,
          y: 1,
          width: 1.5,
          height: 1,
        }}
        activeLayer={1}
        action={{
          kind: 'macro',
          repeatMode: 'count',
          repeatCount: 3,
          recordedDelay: false,
          automaticDelayMs: 30,
          events: [{ keycode: 43 }, { keycode: 44 }, { keycode: 45 }],
        }}
        onClose={() => undefined}
        onSave={() => undefined}
      />,
    )

    expect(markup).toContain('Assign Tab')
    expect(markup).toContain('Macro')
    expect(markup).toContain('Macro events')
    expect(markup).toContain('3/56')
    expect(markup).toContain('Repeat')
    expect(markup).toContain('value="count"')
    expect(markup).toContain('Times')
    expect(markup).toContain('value="3"')
    expect(markup).toContain('value="30"')
    expect(markup).toContain('Record macro')
  })

  it('shows hold repeat mode without count input', () => {
    const markup = renderToStaticMarkup(
      <KeyActionPicker
        open
        physicalKey={{
          position: 5,
          label: 'Tab',
          x: 0,
          y: 1,
          width: 1.5,
          height: 1,
        }}
        activeLayer={1}
        action={{
          kind: 'macro',
          repeatMode: 'hold',
          repeatCount: 1,
          recordedDelay: false,
          automaticDelayMs: 20,
          events: [{ keycode: 43 }],
        }}
        onClose={() => undefined}
        onSave={() => undefined}
      />,
    )

    expect(markup).toContain('value="hold"')
    expect(markup).not.toContain('Times')
  })

  it('shows toggle repeat mode without count input', () => {
    const markup = renderToStaticMarkup(
      <KeyActionPicker
        open
        physicalKey={{
          position: 5,
          label: 'Tab',
          x: 0,
          y: 1,
          width: 1.5,
          height: 1,
        }}
        activeLayer={1}
        action={{
          kind: 'macro',
          repeatMode: 'toggle',
          repeatCount: 1,
          recordedDelay: false,
          automaticDelayMs: 20,
          events: [{ keycode: 43 }],
        }}
        onClose={() => undefined}
        onSave={() => undefined}
      />,
    )

    expect(markup).toContain('value="toggle"')
    expect(markup).not.toContain('Times')
  })

  it('renders macro event chips with move and remove controls', () => {
    const markup = renderToStaticMarkup(
      <KeyActionPicker
        open
        physicalKey={{
          position: 5,
          label: 'Tab',
          x: 0,
          y: 1,
          width: 1.5,
          height: 1,
        }}
        activeLayer={1}
        action={{
          kind: 'macro',
          repeatMode: 'count',
          repeatCount: 1,
          recordedDelay: true,
          automaticDelayMs: 20,
          events: [
            { keycode: 43, delayMs: 10 },
            { keycode: 44 },
          ],
        }}
        onClose={() => undefined}
        onSave={() => undefined}
      />,
    )

    expect(markup).toContain('A')
    expect(markup).toContain('S')
    expect(markup).toContain('Move up')
    expect(markup).toContain('Move down')
    expect(markup).toContain('Remove A')
    expect(markup).toContain('Remove S')
    expect(markup).toContain('value="10"')
  })

  it('disables save when macro has no events', () => {
    const markup = renderToStaticMarkup(
      <KeyActionPicker
        open
        physicalKey={{
          position: 5,
          label: 'Tab',
          x: 0,
          y: 1,
          width: 1.5,
          height: 1,
        }}
        activeLayer={1}
        action={{
          kind: 'macro',
          repeatMode: 'count',
          repeatCount: 1,
          recordedDelay: false,
          automaticDelayMs: 20,
          events: [],
        }}
        onClose={() => undefined}
        onSave={() => undefined}
      />,
    )

    expect(markup).toContain('No events added')
    expect(markup).toContain('disabled')
  })
})
