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
import type { Folder, Platform } from "@prisma/client";
import { useAuth } from "@/hooks/useAuth";
import type { SocialPost } from "@/types";
import { ChevronRight, ChevronDown } from "lucide-react";

interface Board {
  id: string;
  name: string;
  section?: string;
}

interface SaveToBoardDialogProps {
  open: boolean;
  onClose: () => void;
  post: SocialPost;
  platform: any;
}

export default function SaveToBoardDialog({
  open,
  onClose,
  post,
  platform,
}: SaveToBoardDialogProps) {
  const { user } = useAuth();
  console.log("user", user);

  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [mappedData, setMappedData] = useState<
    { folder: Folder; boards: Board[] }[]
  >([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  const handleToggle = (id: string) => {
    // console.log("id", id);
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]
    );
  };

  const toggleFolder = (folderId: string) => {
    setExpandedFolders(prev => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(folderId)) {
        newExpanded.delete(folderId);
      } else {
        newExpanded.add(folderId);
      }
      return newExpanded;
    });
  };

  // console.log("selected", selected);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      // Fetch folders
      const foldersResponse = await fetch(`/api/folders?userId=${user.id}`);
      const foldersData = (await foldersResponse.json()) as Folder[];
      setFolders(foldersData);

      console.log("foldersData", foldersData);

      // Fetch boards for each folder
      const boardsPromises = foldersData.map(async (folder) => {
        const response = await fetch(`/api/boards?folderId=${folder.id}`);
        const boardsData = (await response.json()) as Board[];
        return { folder, boards: boardsData };
      });

      const folderBoardsData = await Promise.all(boardsPromises);
      setMappedData(folderBoardsData);
      
      // Expand all folders by default
      setExpandedFolders(new Set(foldersData.map(folder => folder.id)));
    };

    void fetchData();
  }, [user]);

  const handleBookmark = async () => {
    try {
      const savePromises = selected.map(async (boardId) => {
        const response = await fetch(`/api/board-items`, {
          method: "POST",
          body: JSON.stringify({
            boardId,
            url: post.postUrl,
            type: "IMAGE",
            thumbnail: post.postThumbnail,
            platform: platform,
            likes: post?.likes,
            comments: post?.comments,
            shares: post?.shares,
            bookmarks: post?.bookmarks,
            createdAt: post?.createdAt,
            userId: user?.id,
          }),
        });

        if (!response.ok) {
          const errorResponse = (await response.json()) as { message: string };
          if (response.status === 400) {
            throw new Error(`Bad request: ${errorResponse?.message}`);
          } else if (response.status === 401) {
            throw new Error(`Unauthorized: ${errorResponse?.message}`);
          } else if (response.status === 403) {
            throw new Error(`Forbidden: ${errorResponse?.message}`);
          } else if (response.status === 404) {
            throw new Error(`Not found: ${errorResponse?.message}`);
          } else if (response.status === 409) {
            throw new Error(`Post already exists on the board`);
          } else if (response.status === 500) {
            throw new Error(`Internal server error: ${errorResponse?.message}`);
          } else {
            throw new Error(`Unknown error: ${errorResponse?.message}`);
          }
        }
      });

      await Promise.all(savePromises);
      toast.success(
        `Post saved to ${selected.length} board${selected.length > 1 ? "s" : ""}`
      );

      setSelected([]);
      onClose();
    } catch (error) {
      // console.error("Error saving post to boards", error);
      toast.error(
        "Error saving post to boards. It might already be saved to a board."
      );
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
                {mappedData.map((data) => (
                  <div key={data.folder.id} className="mb-4">
                    <div 
                      className="flex items-center cursor-pointer my-2 font-medium text-gray-700"
                      onClick={() => toggleFolder(data.folder.id)}
                    >
                      {expandedFolders.has(data.folder.id) ? (
                        <ChevronDown className="h-4 w-4 mr-1" />
                      ) : (
                        <ChevronRight className="h-4 w-4 mr-1" />
                      )}
                      <span>{data.folder.name}</span>
                    </div>
                    
                    {expandedFolders.has(data.folder.id) && (
                      <div className="ml-5 border-l pl-3">
                        {data.boards.map((board) => (
                          <label
                            key={board.id}
                            className="flex cursor-pointer items-center gap-2 py-2"
                          >
                            <Checkbox
                              checked={selected.includes(board.id)}
                              onCheckedChange={() => handleToggle(board.id)}
                              id={board.id}
                              aria-label={board.name}
                            />
                            <span>{board.name}</span>
                          </label>
                        ))}
                        {data.boards.length === 0 && (
                          <div className="py-2 text-sm text-gray-500">
                            No boards in this folder
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {mappedData.length === 0 && (
                  <div className="py-8 text-center text-gray-500">
                    No folders found.
                  </div>
                )}
              </>
            )}
          </div>
          <div className="p-4 pt-2">
            <Button
              type="submit"
              className="w-full"
              disabled={loading || selected.length === 0}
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
