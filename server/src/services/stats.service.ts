import { Issue, ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/issue.model';

/**
 * Aggregated dashboard statistics for the team workspace:
 * totals, breakdown by status/priority, overdue and due-soon counts,
 * plus the most recently updated issues.
 */
export async function getDashboardStats(currentUserId: string) {
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [statusCounts, priorityCounts, total, overdue, dueSoon, mine, recent] = await Promise.all([
    Issue.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Issue.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Issue.countDocuments({}),
    Issue.countDocuments({
      dueDate: { $lt: now },
      status: { $ne: 'done' },
    }),
    Issue.countDocuments({
      dueDate: { $gte: now, $lte: inSevenDays },
      status: { $ne: 'done' },
    }),
    Issue.countDocuments({
      $or: [{ createdBy: currentUserId }, { assignee: currentUserId }],
      status: { $ne: 'done' },
    }),
    Issue.find({})
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email')
      .lean(),
  ]);

  const byStatus = Object.fromEntries(
    ISSUE_STATUSES.map((status) => [
      status,
      statusCounts.find((entry) => entry._id === status)?.count ?? 0,
    ]),
  ) as Record<(typeof ISSUE_STATUSES)[number], number>;

  const byPriority = Object.fromEntries(
    ISSUE_PRIORITIES.map((priority) => [
      priority,
      priorityCounts.find((entry) => entry._id === priority)?.count ?? 0,
    ]),
  ) as Record<(typeof ISSUE_PRIORITIES)[number], number>;

  return {
    total,
    byStatus,
    byPriority,
    overdue,
    dueSoon,
    myOpenIssues: mine,
    recentIssues: recent,
    generatedAt: now,
  };
}
