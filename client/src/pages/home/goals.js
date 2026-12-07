const NO_DEADLINE = "9999-12-31";

export function nearestGoal(goals) {
  return goals
    .filter((goal) => goal.status === "active")
    .sort((a, b) => (a.deadline ?? NO_DEADLINE).localeCompare(b.deadline ?? NO_DEADLINE))[0];
}
