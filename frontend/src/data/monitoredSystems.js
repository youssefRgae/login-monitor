export const SYSTEM_NAMES = {
  LMS: 'Learning Management System',
  SIS: 'Student Information System',
}

export function describeSystem(system) {
  const name = SYSTEM_NAMES[system]
  return name ? `${name} (${system})` : 'System unavailable'
}
