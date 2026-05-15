export function getUserId(): string {
  let userId = localStorage.getItem("bootcamp_user_id");
  if (!userId) {
    userId = crypto.randomUUID();
    localStorage.setItem("bootcamp_user_id", userId);
  }
  return userId;
}
