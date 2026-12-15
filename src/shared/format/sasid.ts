export const maskSasid = (sasid: string): string => `${'*'.repeat(Math.max(0, sasid.length - 4))}${sasid.slice(-4)}`;
