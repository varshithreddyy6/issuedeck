import {
  Schema,
  model,
  type HydratedDocument,
  type Model,
  type Types,
} from 'mongoose';

export const ISSUE_STATUSES = ['open', 'in_progress', 'in_review', 'done'] as const;
export const ISSUE_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export const ISSUE_TYPES = ['bug', 'feature', 'task', 'chore'] as const;

export type IssueStatus = (typeof ISSUE_STATUSES)[number];
export type IssuePriority = (typeof ISSUE_PRIORITIES)[number];
export type IssueType = (typeof ISSUE_TYPES)[number];

/**
 * A tracked piece of work: bug report, feature, task or chore.
 * References the users who created it and (optionally) who it is assigned to.
 */
export interface IIssue {
  title: string;
  description: string;
  status: IssueStatus;
  priority: IssuePriority;
  type: IssueType;
  dueDate: Date | null;
  labels: string[];
  assignee: Types.ObjectId | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type IssueDocument = HydratedDocument<IIssue>;

const issueSchema = new Schema<IIssue>(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title must be at most 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [5000, 'Description must be at most 5000 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ISSUE_STATUSES,
        message: 'Status must be one of: open, in_progress, in_review, done',
      },
      default: 'open',
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: ISSUE_PRIORITIES,
        message: 'Priority must be one of: low, medium, high, urgent',
      },
      default: 'medium',
      index: true,
    },
    type: {
      type: String,
      enum: {
        values: ISSUE_TYPES,
        message: 'Type must be one of: bug, feature, task, chore',
      },
      default: 'task',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    labels: {
      type: [String],
      default: [],
      validate: {
        validator: (labels: string[]) => labels.length <= 10,
        message: 'An issue can have at most 10 labels',
      },
    },
    assignee: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Issue creator is required'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const record = ret as Record<string, unknown>;
        delete record.__v;
        return record;
      },
    },
  },
);

// Compound indexes for the most common list queries.
issueSchema.index({ createdBy: 1, createdAt: -1 });
issueSchema.index({ assignee: 1, status: 1 });
issueSchema.index({ status: 1, priority: 1 });
issueSchema.index({ dueDate: 1 });

export const Issue: Model<IIssue> = model<IIssue>('Issue', issueSchema);
