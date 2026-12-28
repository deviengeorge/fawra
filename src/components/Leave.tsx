import { Navigate, useLocation } from 'react-router';

/**
 * Redirect away from a screen whose session is gone. Keyed by location: deleting from a sheet also goes
 * back to close it, which lands on the same screen again, and it has to redirect a second time.
 */
export const Leave = ({ to }: { to: string }) => <Navigate key={useLocation().key} to={to} replace />;
