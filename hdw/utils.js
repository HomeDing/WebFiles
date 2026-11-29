// some utils

// convert a string to a boolean value where Boolean(v) doesn't cover everything.
export function toBool(s) {
  if (!s) { return false; }
  switch (s.toLowerCase().trim()) {
    case 'true':
    case 'yes':
      return true;
    case 'false':
    case 'no':
    case '0':
    case null:
      return false;
    default:
      return Boolean(s);
  }
} // toBool()


