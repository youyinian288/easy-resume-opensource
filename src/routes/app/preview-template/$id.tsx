import { createFileRoute } from '@tanstack/react-router'
import appCss from '@/app/globals.css?url'
import { ensureLocaleMessages } from '@/i18n/messages'
import IframeTemplateViewer from '../../../components/preview/IframeTemplateViewer'

export const Route = createFileRoute('/app/preview-template/$id')({
  loader: async () => {
    await Promise.all([
      ensureLocaleMessages('zh'),
      ensureLocaleMessages('en'),
    ])
  },
  head: () => ({
    meta: [{ name: 'robots', content: 'noindex,nofollow' }],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  ssr: false,
  component: IframeTemplateViewer,
})
