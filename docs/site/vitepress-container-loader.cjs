// Rewrites VitePress-style `::: tip Title` into the `:::tip[Title]` form that remark-directive parses.
const PATTERN = /^([ \t]*):::[ \t]*(tip|info|note|warning|danger|caution|important|details)(?:[ \t]+([^\r\n]+?))?[ \t]*\r?$/gm

module.exports = function vitePressContainerLoader(source) {
  return source.replace(PATTERN, (_, indent, name, title) =>
    `${indent}:::${name}${title ? `[${title}]` : ''}`
  )
}
