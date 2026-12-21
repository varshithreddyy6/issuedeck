/**
 * Client-side form validation mirroring the server's Zod rules.
 * Server-side validation remains authoritative; this provides fast feedback.
 */

export interface FieldErrors {
  [field: string]: string;
}

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export function validateLogin(values: { email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Enter a valid email address';
  if (!values.password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister(values: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  if (!name) errors.name = 'Name is required';
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters';
  else if (name.length > 80) errors.name = 'Name must be at most 80 characters';

  if (!values.email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Enter a valid email address';

  if (!values.password) errors.password = 'Password is required';
  else if (values.password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (values.password.length > 72) errors.password = 'Password must be at most 72 characters';

  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match';
  }
  return errors;
}

export function validateIssueForm(values: {
  title: string;
  description: string;
  dueDate: string;
  labels: string[];
}): FieldErrors {
  const errors: FieldErrors = {};
  const title = values.title.trim();
  if (!title) errors.title = 'Title is required';
  else if (title.length < 3) errors.title = 'Title must be at least 3 characters';
  else if (title.length > 150) errors.title = 'Title must be at most 150 characters';

  if (values.description.length > 5000) {
    errors.description = 'Description must be at most 5000 characters';
  }

  if (values.dueDate && Number.isNaN(new Date(values.dueDate).getTime())) {
    errors.dueDate = 'Enter a valid date';
  }

  if (values.labels.length > 10) errors.labels = 'An issue can have at most 10 labels';
  return errors;
}

export function validateComment(body: string): string | undefined {
  const trimmed = body.trim();
  if (!trimmed) return 'Comment cannot be empty';
  if (trimmed.length > 2000) return 'Comment must be at most 2000 characters';
  return undefined;
}
