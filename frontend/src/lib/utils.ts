export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function formatRoleLabel(role: string): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin';
    case 'organization':
      return 'Organization';
    case 'user':
      return 'User';
    default:
      return 'Guest';
  }
}
