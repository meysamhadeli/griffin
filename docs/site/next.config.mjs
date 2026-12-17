import nextra from 'nextra'
import remarkAlert from 'remark-github-blockquote-alert'
import remarkDirective from 'remark-directive'
import { fileURLToPath } from 'node:url'
import remarkVitePressContainers from './remark-vitepress-containers.mjs'

const containerLoader = fileURLToPath(new URL('./vitepress-container-loader.cjs', import.meta.url))

const withNextra = nextra({
  defaultShowCopyCode: true,
  mdxOptions: {
    remarkPlugins: [remarkDirective, remarkVitePressContainers, remarkAlert]
  }
})

export default withNextra({
  output: 'export',
  basePath: process.env.DOCS_BASE_PATH || '',
  trailingSlash: true,
  images: { unoptimized: true },
  webpack(config) {
    config.module.rules.push({
      test: /\.mdx?$/,
      enforce: 'pre',
      use: [{ loader: containerLoader }]
    })
    return config
  }
})