export * from './format'
export * from './resolveLanguage'

/** Namespaces owned by the foundation task; feature tasks add their own files under locales/<lng>/. */
export const FOUNDATION_NAMESPACES = ['common', 'nav'] as const
