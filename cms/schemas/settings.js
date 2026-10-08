import { loc } from './_fields'
export default {
  name: 'settings', title: 'Site settings', type: 'document',
  fields: [
    { name: 'whatsapp', title: 'WhatsApp (international, no +)', type: 'string' }, { name: 'phone', type: 'string' }, { name: 'email', type: 'string' },
    loc('address', 'Address'), loc('hours', 'Opening hours'),
    { name: 'mapQuery', title: 'Google Maps query or place', type: 'string' },
    { name: 'social', type: 'object', fields: ['instagram', 'facebook', 'tiktok'].map((n) => ({ name: n, type: 'url' })) },
  ],
}
