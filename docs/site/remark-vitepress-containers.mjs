import { visit } from 'unist-util-visit'

// VitePress container name -> alert style used by app/alerts.css
const ALERT_TYPES = {
  tip: 'tip',
  info: 'note',
  note: 'note',
  important: 'important',
  warning: 'warning',
  danger: 'caution',
  caution: 'caution'
}

const DEFAULT_TITLES = {
  tip: 'Tip',
  info: 'Info',
  note: 'Note',
  important: 'Important',
  warning: 'Warning',
  danger: 'Danger',
  caution: 'Caution'
}

const toText = (node) =>
  node.value ?? (node.children ?? []).map(toText).join('')

// remark-directive stores the text after `::: name` as a paragraph flagged with directiveLabel.
const takeCustomTitle = (node) => {
  const first = node.children[0]
  if (first?.type === 'paragraph' && first.data?.directiveLabel) {
    node.children.shift()
    return toText(first).trim()
  }
  return undefined
}

const titleNode = (hName, className, text) => ({
  type: 'paragraph',
  data: { hName, hProperties: { className: [className] } },
  children: [{ type: 'text', value: text }]
})

export default function remarkVitePressContainers() {
  return (tree) => {
    visit(tree, 'containerDirective', (node) => {
      const custom = takeCustomTitle(node)

      if (node.name === 'details') {
        const summary = titleNode('summary', 'details-summary', custom || 'Details')
        node.children.unshift(summary)
        node.data = { hName: 'details', hProperties: { className: ['custom-block', 'details'] } }
        return
      }

      const type = ALERT_TYPES[node.name]
      if (!type) return

      const title = custom || DEFAULT_TITLES[node.name]
      node.children.unshift(titleNode('p', 'markdown-alert-title', title))
      node.data = {
        hName: 'div',
        hProperties: { className: ['markdown-alert', `markdown-alert-${type}`] }
      }
    })
  }
}
