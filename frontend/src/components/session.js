export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("queuesync-user") || "null");
  } catch {
    return null;
  }
}

export function homeForRole(role) {
  if (role === "admin") return "/admin";
  if (role === "staff") return "/tokens";
  return "/user";
}
