import React from 'react';
import { STAFF, useStaff } from './staff';
import { UserPhoto } from './UserPhoto';

/**
 * The signed-in staff member's photo from the backend (avatarUrl). Falls back to the default
 * illustrated avatar when there is no photo or the picture cannot be loaded.
 */
export const StaffAvatar: React.FC<{ size: number }> = ({ size }) => {
  useStaff();
  return <UserPhoto url={STAFF.avatarUrl} size={size} label={STAFF.name} />;
};
