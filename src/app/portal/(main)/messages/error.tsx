'use client';

import { createPortalErrorPage } from '../../_create-error-page';

export default createPortalErrorPage({
  title: 'Failed to load messages',
  description: 'Could not load the contact messages. Please try again.',
  logLabel: 'Messages error',
});
