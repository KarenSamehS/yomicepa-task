/**
 * Length in characters as the API counts them (validator.js and MySQL utf8mb4 count code
 * points): an emoji is one character, while JavaScript's `.length` counts it as two.
 */
export const characterCount = (value: string) => [...value].length;
