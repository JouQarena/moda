import { loc, locBlocks, img, seo } from './_fields'
export default {
  name: 'about', title: 'About page', type: 'document',
  fields: [
    loc('heading', 'Heading'), loc('quote', 'Founder quote', 'text'), img('hero', 'Hero image'), img('storyImage', 'Story image'),
    locBlocks('story', 'Story'),
    { name: 'milestones', type: 'array', of: [{ type: 'object', fields: [{ name: 'year', type: 'string' }, loc('text', 'Text')] }] },
    { name: 'values', type: 'array', of: [{ type: 'object', fields: [{ name: 'icon', type: 'string' }, loc('title', 'Title'), loc('text', 'Text', 'text')] }] },
    seo,
  ],
}
