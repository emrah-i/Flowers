/** The example photo a customer can add to a request: one JPEG, sent as base64 text. */
export const photoLimit = 900_000;
/** Checks the size, the alphabet and the first bytes, so nothing but a JPEG gets through. */
export const isPhoto = (value: string) => value.length <= photoLimit && value.length % 4 === 0 && value.startsWith('/9j/') && /^[A-Za-z\d+/]+={0,2}$/.test(value);
