"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Search,
  Mail,
  User,
  Calendar,
  Shield,
  Edit2,
  Lock,
  Unlock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect } from "react";
import type { UsersResponse, UserType, UpdateUserResponse } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

const ITEMS_PER_PAGE = 10;

export default function UsersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [editUser, setEditUser] = useState<{
    id: string;
    role: string;
    disabled: boolean;
  } | null>(null);

  // Fetch all users
  useEffect(() => {
    async function fetchUsers() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/admin/user", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Unauthorized: Please log in");
          } else if (response.status === 403) {
            throw new Error("Forbidden: Admin access required");
          } else {
            throw new Error("Failed to fetch users");
          }
        }

        const usersData: UsersResponse =
          (await response.json()) as UsersResponse;
        // Add hardcoded subscription_tier (status removed as it's replaced by disabled)
        const formattedUsers = usersData.map((user) => ({
          ...user,
          subscription_tier: "free",
        }));
        setUsers(formattedUsers);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "An error occurred while fetching users";
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    void fetchUsers();
  }, []);

  // Handle updating a user's role or disabled status
  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;

    try {
      setError(null);

      const response = await fetch("/api/admin/user", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: editUser.id,
          role: editUser.role,
          disabled: editUser.disabled,
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Unauthorized: Please log in");
        } else if (response.status === 403) {
          throw new Error("Forbidden: Admin access required");
        } else if (response.status === 400) {
          throw new Error("Invalid input or cannot modify own account");
        } else if (response.status === 404) {
          throw new Error("User not found");
        } else {
          throw new Error("Failed to update user");
        }
      }

      const updatedUser: UpdateUserResponse =
        (await response.json()) as UpdateUserResponse;
      setUsers(
        users.map((user) =>
          user.id === updatedUser.id
            ? { ...updatedUser, subscription_tier: "free" }
            : user
        )
      );
      setEditUser(null); // Reset edit user data
      setIsDialogOpen(false); // Close modal
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An error occurred while updating user";
      setError(message);
    }
  };

  console.log(users);

  const filteredUsers = users.filter((user) =>
    user.name
      ? user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase())
      : user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination logic
  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedUsers = filteredUsers.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  if (loading) {
    return (
      <div className="mx-auto min-h-screen w-[95%] px-4 py-8 sm:px-6 lg:px-8">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-10 w-[300px]" />
          </div>
          <Card className="p-6">
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between">
                  <Skeleton className="h-12 w-full" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto min-h-screen w-[95%] px-4 py-8 sm:px-6 lg:px-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen w-[95%] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <Input
              placeholder="Search users..."
              className="w-[300px] pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                  User
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                  Subscription
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                  User Status
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                  Joined
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.map((user) => (
                <tr key={user.id} className="border-b transition-colors hover:bg-muted/50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                      <span className="font-medium">{user.name ?? "Unnamed"}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{user.email}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        user.role === "ADMIN"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100"
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800 dark:bg-gray-800 dark:text-gray-100">
                      {user.subscription_tier}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        user.disabled
                          ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100"
                          : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100"
                      }`}
                    >
                      {user.disabled ? "Disabled" : "Enabled"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Dialog
                      open={isDialogOpen && editUser?.id === user.id}
                      onOpenChange={(open) => {
                        setIsDialogOpen(open);
                        setEditUser(
                          open
                            ? {
                                id: user.id,
                                role: user.role,
                                disabled: user?.disabled,
                              }
                            : null
                        );
                      }}
                    >
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setIsDialogOpen(true);
                            setEditUser({
                              id: user.id,
                              role: user.role,
                              disabled: user?.disabled,
                            });
                          }}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Edit User</DialogTitle>
                        </DialogHeader>
                        <form
                          onSubmit={handleUpdateUser}
                          className="space-y-4 py-4"
                        >
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Role</label>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant={
                                  editUser?.role === "ADMIN"
                                    ? "default"
                                    : "outline"
                                }
                                className="flex items-center gap-2"
                                onClick={() =>
                                  setEditUser({ ...editUser!, role: "ADMIN" })
                                }
                              >
                                <Shield className="h-4 w-4" />
                                Admin
                              </Button>
                              <Button
                                type="button"
                                variant={
                                  editUser?.role === "USER"
                                    ? "default"
                                    : "outline"
                                }
                                className="flex items-center gap-2"
                                onClick={() =>
                                  setEditUser({ ...editUser!, role: "USER" })
                                }
                              >
                                <User className="h-4 w-4" />
                                User
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">
                              Status
                            </label>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant={
                                  editUser?.disabled ? "outline" : "default"
                                }
                                className="flex items-center gap-2"
                                onClick={() =>
                                  setEditUser({ ...editUser!, disabled: false })
                                }
                              >
                                <Unlock className="h-4 w-4" />
                                Enabled
                              </Button>
                              <Button
                                type="button"
                                variant={
                                  editUser?.disabled ? "default" : "outline"
                                }
                                className="flex items-center gap-2"
                                onClick={() =>
                                  setEditUser({ ...editUser!, disabled: true })
                                }
                              >
                                <Lock className="h-4 w-4" />
                                Disabled
                              </Button>
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              type="button"
                              onClick={() => {
                                setEditUser(null);
                                setIsDialogOpen(false);
                              }}
                            >
                              Cancel
                            </Button>
                            <Button type="submit">Update</Button>
                          </div>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="flex items-center justify-between border-t px-6 py-4">
          <div className="text-sm text-muted-foreground">
            Showing {startIndex + 1} to {Math.min(startIndex + ITEMS_PER_PAGE, filteredUsers.length)} of{" "}
            {filteredUsers.length} users
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
