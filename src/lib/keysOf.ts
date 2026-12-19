/** The keys of an object, with their types kept. */
export const keysOf = <K extends string>(options: Record<K, unknown>) => Object.keys(options) as K[];
