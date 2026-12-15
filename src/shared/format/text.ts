/** "MetroBoston" -> "Metro Boston", "CommunityCollege" -> "Community College". For enum values the API sends in PascalCase. */
export function spaced(value: string | null | undefined): string {
  return (value ?? '').replace(/([a-z])([A-Z])/g, '$1 $2');
}
