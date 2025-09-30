"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { AdminBoardsResponse, CollectionType, SocialPost } from "@/types";
import { useAuth } from "@/hooks/useAuth";

interface SaveToAdminCollectionDialogProps {
  open: boolean;
  onClose: () => void;
  post: SocialPost;
  platform: any;
}

export default function SaveToAdminCollectionDialog({
  open,
  onClose,
  post,
  platform,
}: SaveToAdminCollectionDialogProps) {

  const { user } = useAuth();
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collections, setCollections] = useState<CollectionType[]>([]);


  const handleToggle = (id: string) => {
    // console.log("id", id);
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]
    );
  };

  useEffect(() => {
    async function fetchAdminBoards() {
      try {
        setLoading(true);
        setError(null);

        console.log("Fetching admin boards...");
        const response = await fetch("/api/admin/board", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        console.log("Response status:", response.status);
        
        if (!response.ok) {
          if (response.status === 401) {
            toast.error("Unauthorized: Please log in");
            throw new Error("Unauthorized");
          } else if (response.status === 403) {
            toast.error("Forbidden: Admin access required");
            throw new Error("Forbidden");
          } else {
            toast.error("Failed to fetch admin boards");
            throw new Error("Failed to fetch admin boards");
          }
        }

        const data = await response.json();
        console.log("Received boards data:", data);

        if (!Array.isArray(data)) {
          console.error("Invalid response format:", data);
          throw new Error("Invalid response format from server");
        }

        const boards: AdminBoardsResponse = data;
        const formattedCollections: CollectionType[] = boards.map((board) => ({
          id: board.id,
          name: board.name,
          description: board.description || "",
          visibility: board.visibility,
          created_at: board.createdAt,
          updated_at:
            board.boardItems?.length > 0
              ? board.boardItems.reduce(
                  (latest, item) =>
                    new Date(item.addedAt) > new Date(latest)
                      ? item.addedAt
                      : latest,
                  board.createdAt
                )
              : board.createdAt,
          created_by: "admin",
          posts_count: board.boardItems?.length || 0,
        }));

        console.log("Formatted collections:", formattedCollections);
        setCollections(formattedCollections);
      } catch (err: unknown) {
        console.error("Error in fetchAdminBoards:", err);
        const message =
          err instanceof Error
            ? err.message
            : "An error occurred while fetching admin boards";
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    }

    if (open) {  // Only fetch when dialog is open
      void fetchAdminBoards();
    }
  }, [open]); // Add open to dependency array

  const handleBookmark = async () => {
    try {
      console.log("selected", selected);
      const savePromises = selected.map(async (collectionId) => {
        const response = await fetch(`/api/admin/board-items`, {
          method: "POST",
          body: JSON.stringify({
            adminBoardId: collectionId,
            url: post.postUrl,
            type: "IMAGE",
            thumbnail: post.postThumbnail,
            platform: platform,
            likes: post.likes,
            comments: post.comments,
            shares: post.shares,
            bookmarks: post.bookmarks,
            createdAt: post.createdAt,
          }),
        });

        if (!response.ok) {
          throw new Error(`Failed to save post to collection ${collections.find(collection => collection.id === collectionId)?.name}`);
        }
      });

      await Promise.all(savePromises);
      toast.success(
        `Post saved to ${selected.length} collection${selected.length > 1 ? "s" : ""}`
      );
      onClose();
    } catch (error) {
      console.error("Error saving post to collections", error);
      toast.error("Error saving post to collections");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogHeader>
        {/* <DialogTitle>Save to Board</DialogTitle> */}
      </DialogHeader>
      <DialogContent className="w-full max-w-sm py-10">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onClose();
          }}
        >
          <div className="max-h-72 overflow-y-auto px-4">
            {loading && (
              <div className="py-8 text-center text-gray-500">
                Loading boards...
              </div>
            )}
            {error && (
              <div className="py-8 text-center text-red-500">{error}</div>
            )}
            {!loading && !error && (
              <>
                {collections.map((collection) => (
                  <div key={collection.id} className="mb-2">
                    <label
                      key={collection.id}
                      className="flex cursor-pointer items-center gap-2 py-2"
                    >
                      <Checkbox
                        checked={selected.includes(collection.id)}
                        onCheckedChange={() => handleToggle(collection.id)}
                        id={collection.id}
                        aria-label={collection.name}
                        />
                        <span>{collection.name}</span>
                      </label>
                      <p className="text-sm text-gray-500 ml-6">Description: {collection.description}</p>
                    </div>
                  ))}
                {collections.length === 0 && (
                  <div className="py-8 text-center text-gray-500">
                    No collections found.
                  </div>
                )}
              </>
            )}
          </div>
          <div className="p-4 pt-2">
            <Button
              type="submit"
              className="w-full"
              disabled={loading}
              onClick={handleBookmark}
            >
              Save to Board
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
