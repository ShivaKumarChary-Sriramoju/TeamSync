export default function usePermissions(roleOrWorkspace, userId) {
  let role = roleOrWorkspace;
  if (roleOrWorkspace && typeof roleOrWorkspace === 'object') {
    const members = roleOrWorkspace.members || (Array.isArray(roleOrWorkspace) ? roleOrWorkspace : []);
    const found = members.find((m) => {
      const mId = (m?.userId?._id || m?.userId || '').toString();
      const uId = (userId?._id || userId || '').toString();
      return mId && uId && mId === uId;
    });
    role = found?.role || roleOrWorkspace.role;
  }
  return {
    isAdmin: role === 'admin',
    isManager: role === 'manager',
    isMember: role === 'member',
    canManageMembers: role === 'admin',
    canDeleteWorkspace: role === 'admin',
    canManageTasks: role === 'admin' || role === 'manager',
  };
}
