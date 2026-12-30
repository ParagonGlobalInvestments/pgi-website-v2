'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { toast } from 'sonner';
import { Inbox, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { usePortalUser } from '@/hooks/usePortalUser';
import {
  CONTACT_TOPIC_LABELS,
  type ContactMessage,
  type ContactTopic,
} from '@/lib/contact';
import MessagesLoading from './loading';

type Status = 'open' | 'handled';

interface MessageList {
  messages: ContactMessage[];
  total: number;
}

const TOPIC_BADGES: Record<ContactTopic, 'amber' | 'blue' | 'secondary'> = {
  sponsorship: 'amber',
  chapter: 'blue',
  general: 'secondary',
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new Error(json?.error || 'Something went wrong');
  }
  return json.data as T;
}

function replyHref({ email, topic }: ContactMessage) {
  const subject = `Re: ${CONTACT_TOPIC_LABELS[topic]} (Paragon Global Investments)`;
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}`;
}

export default function MessagesPage() {
  const { user, isLoading: userLoading } = usePortalUser();
  const isAdmin = user?.role === 'admin';
  const [status, setStatus] = useState<Status>('open');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ContactMessage | null>(null);

  const { data, error, mutate } = useSWR<MessageList, Error>(
    isAdmin ? `/api/admin/messages?status=${status}` : null,
    (url: string) => request<MessageList>(url)
  );

  if (userLoading) return <MessagesLoading />;
  if (!isAdmin)
    return (
      <div className="p-8 text-red-600 font-medium">
        Not authorized. Admin access required.
      </div>
    );

  /** Both actions take the message out of the current tab. */
  const run = async (id: string, init: RequestInit, done: string) => {
    setBusyId(id);
    try {
      await request(`/api/admin/messages/${id}`, init);
      toast.success(done);
      setDeleting(null);
      await mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusyId(null);
    }
  };

  const setHandled = (id: string, handled: boolean) =>
    run(
      id,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handled }),
      },
      handled ? 'Marked as handled' : 'Reopened'
    );

  return (
    <div className="space-y-6 min-w-0">
      <PortalPageHeader
        title="Messages"
        description="Messages sent through the public contact form."
      />

      <Tabs value={status} onValueChange={v => setStatus(v as Status)}>
        <TabsList>
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="handled">Handled</TabsTrigger>
        </TabsList>
      </Tabs>

      {error && !data ? (
        <Card>
          <CardContent className="p-6 text-sm text-red-600">
            {error.message}
          </CardContent>
        </Card>
      ) : !data ? (
        <Loader2
          className="h-6 w-6 animate-spin text-gray-400"
          aria-label="Loading messages"
        />
      ) : data.messages.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <Inbox className="h-10 w-10 text-gray-300" />
            <p className="font-medium text-gray-900">No {status} messages</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {data.total > data.messages.length && (
            <p className="text-sm text-gray-500">
              Showing the newest {data.messages.length} of {data.total}.
            </p>
          )}
          <ul className="space-y-4">
            {data.messages.map(m => (
              <li key={m.id}>
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 break-words">
                          {m.name}
                        </p>
                        <p className="text-sm text-gray-500 break-words">
                          {[m.email, m.school].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={TOPIC_BADGES[m.topic]}>
                          {CONTACT_TOPIC_LABELS[m.topic]}
                        </Badge>
                        <time
                          dateTime={m.created_at}
                          className="text-sm text-gray-500"
                        >
                          {new Date(m.created_at).toLocaleDateString('en-US', {
                            dateStyle: 'medium',
                          })}
                        </time>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                      {m.message}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm">
                        <a href={replyHref(m)}>Reply by email</a>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId !== null}
                        onClick={() => setHandled(m.id, !m.handled_at)}
                      >
                        {m.handled_at ? 'Reopen' : 'Mark as handled'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId !== null}
                        onClick={() => setDeleting(m)}
                      >
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog
        open={deleting !== null}
        onOpenChange={open => {
          if (!open && busyId === null) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this message?</DialogTitle>
            <DialogDescription>
              The message from {deleting?.name} will be permanently deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={busyId !== null}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busyId !== null}
              onClick={() =>
                deleting &&
                run(deleting.id, { method: 'DELETE' }, 'Message deleted')
              }
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
