import type { Metadata } from 'next'
import { StyleGuideContent } from './StyleGuideContent'

export const metadata: Metadata = {
  title: 'Style guide'
}

const StyleGuidePage = () => <StyleGuideContent />

export default StyleGuidePage
