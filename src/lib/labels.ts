/*
 * Small interface text: buttons, section headings, and screen-reader names.
 * It rarely changes, so it lives here instead of Studio. Anything about Jake or
 * his work belongs in Studio.
 */

export const SITE_LABELS = {
  newTabNote: '(opens in a new tab)',
  navAriaLabel: 'Site sections',
  menuOpenLabel: 'Menu',
  menuCloseLabel: 'Close',
  contactSidebarLabel: 'Contact',
  notFoundTitle: 'No page here',
  notFoundBody: 'That address is not a page or a work short link on this site.',
  notFoundLinkLabel: 'Back to the portfolio',
} as const

export const ABOUT_LABELS = {
  stackHeading: 'Stack',
  experienceHeading: 'Experience',
  educationHeading: 'Education and certification',
  morePhotosLabel: 'More photos',
} as const

export const PHOTO_VIEWER_LABELS = {
  openPhotoLabel: 'View larger',
  previousPhotoLabel: 'Previous',
  nextPhotoLabel: 'Next',
  closePhotoLabel: 'Close',
} as const

export const PHOTOS_LABELS = {galleryAriaLabel: 'Photo gallery', ...PHOTO_VIEWER_LABELS} as const

export const PHOTO_MAP_LABELS = {
  layersAriaLabel: 'Map layers',
  photosLayerLabel: 'Photos',
  heatmapLayerLabel: 'Heatmap',
  photosInViewLabel: 'Photos in view',
  canvasLabel: 'Map: arrow keys move, plus and minus zoom',
  zoomInLabel: 'Zoom in',
  zoomOutLabel: 'Zoom out',
  unavailableNote: 'The map needs WebGL, which is not available here.',
} as const

export const WORK_FILTER_LABELS = {
  traitFilterAllLabel: 'All',
  traitFilterBusinessLabel: 'Business',
  traitFilterMapsLabel: 'Maps',
  traitFilterCreativeLabel: 'Creative',
  traitFilterClientWorkLabel: 'Client work',
  traitClientBadgeLabel: 'Client',
  traitFilterAriaLabel: 'Filter work by trait',
  traitFilterEmptyMessage: 'No work matches these filters.',
} as const

export const WORK_LABELS = {
  visitSiteLabel: 'Visit site',
  sourceLabel: 'GitHub source',
  builtWithHeading: 'Built with',
  howItWorksHeading: 'How it works',
  detailsLinkLabel: 'Details',
  galleryAriaLabel: 'Screenshots',
  ...PHOTO_VIEWER_LABELS,
} as const

export const CONTACT_FORM_LABELS = {
  modalTitle: 'Contact',
  nameLabel: 'Name',
  emailLabel: 'Email',
  messageLabel: 'Message',
  sendLabel: 'Send',
  successMessage: 'Thanks — your message was sent.',
  errorMessage: 'Something went wrong. Try again in a moment.',
  closeLabel: 'Close',
} as const

export type ContactFormLabels = {[K in keyof typeof CONTACT_FORM_LABELS]: string}
