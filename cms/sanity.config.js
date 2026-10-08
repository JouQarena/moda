// Sanity Studio — `cd cms && npm i && npx sanity dev`  (create project: `npx sanity init --env`)
import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { schemaTypes } from './schemas'
const singleton = (S, type, title) => S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type))
export default defineConfig({
  name: 'moda-sweets', title: 'Moda Sweets · مودا شوكليت',
  projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'your-project-id', dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  plugins: [structureTool({ structure: (S) => S.list().title('Content').items([
    singleton(S, 'settings', 'Site settings'), singleton(S, 'about', 'About page'), S.divider(),
    S.documentTypeListItem('offer').title('Offers'), S.documentTypeListItem('bundle').title('Bundles'), S.documentTypeListItem('post').title('Blog'),
    S.documentTypeListItem('policy').title('Policies'), S.documentTypeListItem('product').title('Products'),
  ]) })],
  schema: { types: schemaTypes },
})
