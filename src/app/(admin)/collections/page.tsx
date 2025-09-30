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
import { Plus, Eye, Edit2, Trash2, Search, Globe, Lock, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type {
  AdminBoardsResponse,
  CollectionType,
  CreateBoardResponse,
} from "@/types";
import { toast } from "sonner";

export default function CollectionsPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [collections, setCollections] = useState<CollectionType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [newBoard, setNewBoard] = useState({
    name: "",
    description: "",
    visibility: "PUBLIC" as "PUBLIC" | "PRIVATE",
  });
  const [editBoard, setEditBoard] = useState<CollectionType | null>(null);

  // Load search query from sessionStorage on initial render
  useEffect(() => {
    const savedQuery = sessionStorage.getItem("adminCollectionsSearchQuery") || "";
    setSearchQuery(savedQuery);
  }, []);

  // Save search query to sessionStorage when it changes
  useEffect(() => {
    sessionStorage.setItem("adminCollectionsSearchQuery", searchQuery);
  }, [searchQuery]);

  // Fetch admin boards
  useEffect(() => {
    async function fetchAdminBoards() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/admin/board", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            toast.error("Unauthorized: Please log in");
          } else if (response.status === 403) {
            toast.error("Forbidden: Admin access required");
          } else {
            toast.error("Failed to fetch admin boards");
          }
        }

        const boards: AdminBoardsResponse =
          (await response.json()) as AdminBoardsResponse;
        const formattedCollections: CollectionType[] = boards.map((board) => ({
          id: board.id,
          name: board.name,
          description: board.description || "", // Use dynamic description from API
          visibility: board.visibility,
          created_at: board.createdAt,
          updated_at: board.createdAt, // Use createdAt since we don't have boardItems
          created_by: "admin",
          posts_count: 0, // Set to 0 since we don't have boardItems count
        }));

        setCollections(formattedCollections);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "An error occurred while fetching admin boards";
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    void fetchAdminBoards();
  }, []);

  // Handle creating a new admin board
  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsCreating(true);
      setError(null);

      const response = await fetch("/api/admin/board", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: newBoard.name,
          description: newBoard.description,
          visibility: newBoard.visibility,
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          toast.error("Unauthorized: Please log in");
        } else if (response.status === 403) {
          toast.error("Forbidden: Admin access required");
        } else if (response.status === 400) {
          toast.error("Invalid board name, description, or visibility");
        } else {
          toast.error("Failed to create admin board");
        }
        return;
      }

      toast.success("Admin board created successfully");

      const createdBoard: CreateBoardResponse =
        (await response.json()) as CreateBoardResponse;
      const newCollection: CollectionType = {
        id: createdBoard.id,
        name: createdBoard.name,
        description: createdBoard.description || "",
        visibility: createdBoard.visibility,
        created_at: createdBoard.createdAt,
        updated_at: createdBoard.createdAt,
        created_by: "admin",
        posts_count: 0,
      };

      setCollections([newCollection, ...collections]);
      setNewBoard({ name: "", description: "", visibility: "PUBLIC" });
      setIsCreateDialogOpen(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An error occurred while creating admin board";
      setError(message);
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  };

  // Handle updating an admin board
  const handleUpdateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBoard) return;

    try {
      setIsUpdating(true);
      setError(null);

      const response = await fetch("/api/admin/board", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boardId: editBoard.id,
          name: editBoard.name,
          description: editBoard.description,
          visibility: editBoard.visibility,
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          toast.error("Unauthorized: Please log in");
        } else if (response.status === 403) {
          toast.error("Forbidden: Admin access required");
        } else if (response.status === 400) {
          toast.error("Invalid board name, description, or visibility");
        } else if (response.status === 404) {
          toast.error("Admin board not found");
        } else {
          toast.error("Failed to update admin board");
        }
        return;
      }

      toast.success("Admin board updated successfully");

      const updatedBoard: CreateBoardResponse =
        (await response.json()) as CreateBoardResponse;
      setCollections(
        collections.map((collection) =>
          collection.id === updatedBoard.id
            ? {
                ...collection,
                name: updatedBoard.name,
                description: updatedBoard.description || "",
                visibility: updatedBoard.visibility,
              }
            : collection
        )
      );
      setEditBoard(null);
      setIsEditDialogOpen(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An error occurred while updating admin board";
      setError(message);
      toast.error(message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle deleting an admin board
  const handleDeleteBoard = async (boardId: string) => {
    try {
      setIsDeleting(boardId);
      setError(null);

      const response = await fetch("/api/admin/board", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ boardId }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          toast.error("Unauthorized: Please log in");
        } else if (response.status === 403) {
          toast.error("Forbidden: Admin access required");
        } else if (response.status === 400) {
          toast.error("Invalid board ID");
        } else if (response.status === 404) {
          toast.error("Admin board not found");
        } else {
          toast.error("Failed to delete admin board");
        }
        return;
      }

      toast.success("Admin board deleted successfully");

      setCollections(
        collections.filter((collection) => collection.id !== boardId)
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An error occurred while deleting admin board";
      setError(message);
      toast.error(message);
    } finally {
      setIsDeleting(null);
    }
  };

  const filteredCollections = collections.filter(
    (collection) =>
      collection.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      collection.description?.toLowerCase().includes(searchQuery.toLowerCase())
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
    <div className="mx-auto min-h-screen w-[95%] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Collections</h1>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
            <Input
              type="search"
              placeholder="Search collections..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <Dialog
            open={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
          >
            <DialogTrigger asChild>
              <Button
                className="flex items-center gap-2"
                onClick={() => setIsCreateDialogOpen(true)}
              >
                <Plus className="h-4 w-4" />
                New Collection
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Collection</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateBoard} className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <Input
                    placeholder="Enter collection name"
                    value={newBoard.name}
                    onChange={(e) =>
                      setNewBoard({ ...newBoard, name: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <Input
                    placeholder="Enter collection description"
                    value={newBoard.description}
                    onChange={(e) =>
                      setNewBoard({ ...newBoard, description: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Visibility</label>
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        id="public"
                        name="visibility"
                        value="PUBLIC"
                        checked={newBoard.visibility === "PUBLIC"}
                        onChange={() =>
                          setNewBoard({ ...newBoard, visibility: "PUBLIC" })
                        }
                        className="h-4 w-4"
                      />
                      <label htmlFor="public" className="text-sm text-gray-600">
                        Public
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        id="private"
                        name="visibility"
                        value="PRIVATE"
                        checked={newBoard.visibility === "PRIVATE"}
                        onChange={() =>
                          setNewBoard({ ...newBoard, visibility: "PRIVATE" })
                        }
                        className="h-4 w-4"
                      />
                      <label
                        htmlFor="private"
                        className="text-sm text-gray-600"
                      >
                        Private
                      </label>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCreateDialogOpen(false)}
                    disabled={isCreating}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isCreating}>
                    {isCreating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      "Create"
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Collection</DialogTitle>
          </DialogHeader>
          {editBoard && (
            <form onSubmit={handleUpdateBoard} className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Name</label>
                <Input
                  placeholder="Enter collection name"
                  value={editBoard.name}
                  onChange={(e) =>
                    setEditBoard({ ...editBoard, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Input
                  placeholder="Enter collection description"
                  value={editBoard.description}
                  onChange={(e) =>
                    setEditBoard({ ...editBoard, description: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Visibility</label>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      id="edit-public"
                      name="edit-visibility"
                      value="PUBLIC"
                      checked={editBoard.visibility === "PUBLIC"}
                      onChange={() =>
                        setEditBoard({ ...editBoard, visibility: "PUBLIC" })
                      }
                      className="h-4 w-4"
                    />
                    <label
                      htmlFor="edit-public"
                      className="text-sm text-gray-600"
                    >
                      Public
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      id="edit-private"
                      name="edit-visibility"
                      value="PRIVATE"
                      checked={editBoard.visibility === "PRIVATE"}
                      onChange={() =>
                        setEditBoard({ ...editBoard, visibility: "PRIVATE" })
                      }
                      className="h-4 w-4"
                    />
                    <label
                      htmlFor="edit-private"
                      className="text-sm text-gray-600"
                    >
                      Private
                    </label>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                  disabled={isUpdating}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isUpdating}>
                  {isUpdating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update"
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Empty state */}
      {filteredCollections.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-12">
          {collections.length === 0 ? (
            <>
              <h3 className="text-lg font-medium">No collections yet</h3>
              <p className="mt-1 text-sm text-gray-500">
                Create your first collection to start organizing content.
              </p>
              <Button
                onClick={() => setIsCreateDialogOpen(true)}
                className="mt-4 gap-2"
              >
                <Plus className="h-4 w-4" />
                New Collection
              </Button>
            </>
          ) : (
            <>
              <h3 className="text-lg font-medium">No matching collections</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try adjusting your search query.
              </p>
              <Button
                variant="outline"
                onClick={() => setSearchQuery("")}
                className="mt-4"
              >
                Reset Search
              </Button>
            </>
          )}
        </div>
      )}

      {/* Grid display */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredCollections.map((collection) => (
          <Card key={collection.id} className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{collection.name}</h3>
              <div className="rounded-full p-1">
                {collection.visibility === "PUBLIC" ? (
                  <Globe className="h-4 w-4 text-green-600" />
                ) : (
                  <Lock className="h-4 w-4 text-gray-600" />
                )}
              </div>
            </div>
            <p className="mt-2 text-sm text-gray-500">
              {collection.description || "No description"}
            </p>
            <div className="mt-4 flex items-center justify-between">
              <div className="text-sm text-gray-500">
                Updated{" "}
                {new Date(collection.updated_at).toLocaleDateString()}
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/collections/${collection.id}`}>
                  <Button variant="ghost" size="icon">
                    <Eye className="h-4 w-4" />
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setEditBoard(collection);
                    setIsEditDialogOpen(true);
                  }}
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteBoard(collection.id)}
                  disabled={isDeleting === collection.id}
                >
                  {isDeleting === collection.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
