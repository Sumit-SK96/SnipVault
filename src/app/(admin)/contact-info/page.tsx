"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  Mail,
  User,
  MessageSquare,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Trash2,
  InboxIcon,
} from "lucide-react";
import { toast } from "sonner";

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isReplied: boolean;
  createdAt: string;
}

export default function ContactInfoPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  // Check if user is admin and fetch messages
  useEffect(() => {
    async function checkAdminAndFetchMessages() {
      try {
        setLoading(true);
        setError(null);

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setIsAdmin(false);
          return;
        }

        const response = await fetch("/api/admin/contact-us", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          setIsAdmin(true);
          const data = await response.json();
          setMessages(data.messages || []);
        } else {
          setIsAdmin(false);
          throw new Error("Failed to fetch messages");
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "An error occurred while fetching messages";
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    void checkAdminAndFetchMessages();
  }, []);

  // Toggle message reply status
  const toggleReplyStatus = async (id: string, currentStatus: boolean) => {
    if (!isAdmin) return;

    try {
      setError(null);
      const response = await fetch("/api/admin/contact-us", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id, isReplied: !currentStatus }),
      });

      if (!response.ok) {
        throw new Error("Failed to update message status");
      }

      setMessages(
        messages.map((msg) =>
          msg.id === id ? { ...msg, isReplied: !currentStatus } : msg
        )
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An error occurred while updating message";
      setError(message);
    }
  };

  // Delete message
  const deleteMessage = async (id: string) => {
    if (!isAdmin) return;

    toast.warning("Deleting the query");

    try {
      setError(null);
      const response = await fetch(`/api/admin/contact-us?id=${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to delete message");
      }

      setMessages(messages.filter((msg) => msg.id !== id));
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An error occurred while deleting message";
      setError(message);
    }
  };

  const filteredMessages = messages.filter((msg) =>
    msg.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    msg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    msg.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="mx-auto min-h-screen w-[95%] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4">
          <div className="w-full h-36 bg-gray-200 rounded-sm animate-pulse"></div>
          <div className="w-full h-36 bg-gray-200 rounded-sm animate-pulse"></div>
          <div className="w-full h-36 bg-gray-200 rounded-sm animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto min-h-screen w-[95%] px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen w-[95%] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Contact Messages</h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <Input
              placeholder="Search messages..."
              className="w-[300px] pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {messages.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <InboxIcon className="h-16 w-16 text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No messages yet</h3>
          <p className="mt-1 text-sm text-gray-500">
            Contact form submissions will appear here when users send messages.
          </p>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-500">
                    From
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-500">
                    Subject
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-500">
                    Message
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-500">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-500">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredMessages.map((msg) => (
                  <tr key={msg.id} className="border-b">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <div>
                          <div className="font-medium">{msg.name}</div>
                          <div className="flex items-center gap-1 text-sm text-gray-500">
                            <Mail className="h-3 w-3" />
                            {msg.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-gray-500" />
                        <span>{msg.subject}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="max-w-md truncate text-sm text-gray-600">
                        {msg.message}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          msg.isReplied
                            ? "bg-green-100 text-green-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {msg.isReplied ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {msg.isReplied ? "Replied" : "Pending"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <Clock className="h-3 w-3" />
                        {new Date(msg.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleReplyStatus(msg.id, msg.isReplied)}
                          className={`flex items-center gap-1 ${
                            msg.isReplied
                              ? "text-yellow-600 hover:text-yellow-700"
                              : "text-green-600 hover:text-green-700"
                          }`}
                        >
                          {msg.isReplied ? (
                            <>
                              <XCircle className="h-4 w-4" />
                              Mark Pending
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-4 w-4" />
                              Mark Replied
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteMessage(msg.id)}
                          className="flex items-center gap-1 text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
